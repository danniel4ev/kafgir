import type { AccountProfile, AppState } from '../../types';
import { duration } from '../../shared/forecast';
import { TOOL_NAME } from '../../shared/providers';
import { Advice, bestMoment, LASTS_CAP_MS, metricOf, rankAccounts, timeline } from '../../shared/planner';
import { esc, setHtml } from './dom';
import { vscode } from './host';
import { openModal } from './modal';

const HOUR = 3_600_000;
const VIEWS = [
  { id: 'hours', label: 'Next 6 hours', ms: 6 * HOUR },
  { id: 'days', label: 'Next 7 days', ms: 7 * 24 * HOUR }
] as const;

let current: () => AppState;
let view: (typeof VIEWS)[number] = VIEWS[0];
const body = () => document.getElementById('plan-body');

export function initPlan(state: () => AppState): void {
  current = state;
  body()?.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLElement>('[data-view], [data-use]');
    if (btn?.dataset.view) {
      view = VIEWS.find((v) => v.id === btn.dataset.view)!;
      renderPlan();
    } else if (btn?.dataset.use) {
      vscode.postMessage({ type: 'switchAccount', payload: { profileId: btn.dataset.use } });
    }
  });
  document.getElementById('btn-handoff')?.addEventListener('click', () => vscode.postMessage({ type: 'handoff' }));
  setInterval(renderPlan, 30_000);
}

export function openPlan(): void {
  openModal('plan-modal');
  renderPlan();
}

const clock = (t: number, now: number): string =>
  new Date(t).toLocaleString('en', { ...(t - now > 20 * HOUR ? { weekday: 'short' } : {}), hour: 'numeric', minute: '2-digit' });
const nameOf = (p: AccountProfile): string => `${TOOL_NAME[p.provider]}: ${p.name}`;
const lastsText = (a: Advice): string =>
  a.left <= 0 && a.lastsMs <= 0 ? 'Used up for now' : a.lastsMs >= LASTS_CAP_MS ? 'Good for 5 hours or more' : `Good for about ${duration(a.lastsMs)}`;

/** Does nothing while the plan is closed. */
export function renderPlan(): void {
  if (!document.getElementById('plan-modal')?.classList.contains('open')) return;
  const profiles = current().profiles;
  const now = Date.now();
  const until = now + view.ms;
  const ranked = rankAccounts(profiles, now);
  const unknown = profiles.filter((p) => !ranked.some((a) => a.profile.id === p.id));
  // Rewriting the list would drop keyboard focus from the button just pressed.
  const focused = (document.activeElement as HTMLElement)?.dataset;
  const refocus = focused?.view ? `[data-view="${focused.view}"]` : focused?.use ? `[data-use="${CSS.escape(focused.use)}"]` : '';

  if (!ranked.length) {
    setHtml(body(), '<p class="usage-empty">No usage numbers yet. Sign in to a tool and sync quotas to plan ahead.</p>');
    return;
  }
  setHtml(body(), pick(ranked[0], now) + schedule(ranked, profiles, now, until) + footnote(ranked, unknown));
  if (refocus && document.activeElement === document.body) body()?.querySelector<HTMLElement>(refocus)?.focus();
}

function pick(best: Advice, now: number): string {
  const { profile, left } = best;
  if (best.lastsMs <= 0) {
    return `<section class="plan-pick"><div><span>Best for a big task</span><strong>Everything is used up</strong>
      <small>See below for when the next limit resets.</small></div></section>`;
  }
  const session = metricOf(profile, 'session');
  const weekly = metricOf(profile, 'weekly');
  const tight = !session || (weekly && weekly.remainingPercent < session.remainingPercent) ? { m: weekly!, name: 'weekly' } : { m: session, name: '5-hour' };
  const resets = tight.m.resetTimestamp && tight.m.resetTimestamp > now ? `, resets ${clock(tight.m.resetTimestamp, now)}` : '';
  return `<section class="plan-pick"><div><span>Best for a big task</span><strong>${esc(nameOf(profile))}</strong>
      <small>${lastsText(best)}. ${left}% of its ${tight.name} limit left${resets}.</small></div>
      ${profile.isActive ? '<em>Signed in now</em>' : `<button type="button" class="btn btn-primary btn-sm" data-use="${esc(profile.id)}">Switch</button>`}
    </section>`;
}

function schedule(ranked: Advice[], profiles: AccountProfile[], now: number, until: number): string {
  const best = bestMoment(profiles, now, until)!;
  const when =
    best.at <= now
      ? 'You won’t have more room than right now.'
      : `You’ll have the most room from <b>${clock(best.at, now)}</b>, in ${duration(best.at - now)}.`;
  const rows = ranked
    .map((a) => {
      const parts = timeline(a.profile, now, until);
      const spoken = parts.map((s, i) => `${i ? `from ${clock(s.from, now)}` : 'now'} ${s.left}%`).join(', ');
      const bars = parts
        .map((s, i) => {
          const share = (s.to - s.from) / (until - now);
          const tip = `${i ? clock(s.from, now) : 'Now'} to ${clock(s.to, now)}: ${s.left}% available`;
          return `<i style="flex-grow:${share.toFixed(4)};--left:${(s.left / 100).toFixed(2)}" title="${tip}">${share > 0.11 ? `${s.left}%` : ''}</i>`;
        })
        .join('');
      return `<li><span class="plan-name" title="${esc(a.profile.email)}">${esc(nameOf(a.profile))}</span>
        <small>${a.profile.isActive ? 'Signed in now. ' : ''}${lastsText(a)}</small>
        ${a.profile.isActive || a === ranked[0] ? '' : `<button type="button" data-use="${esc(a.profile.id)}" aria-label="Switch to ${esc(nameOf(a.profile))}">Switch</button>`}
        <span class="plan-bar" role="img" aria-label="Available: ${esc(spoken)}">${bars}</span></li>`;
    })
    .join('');
  return `<section aria-label="When limits reset"><div class="usage-head"><h3>When there’s room</h3>
      <span class="plan-views">${VIEWS.map((v) => `<button type="button" data-view="${v.id}" aria-pressed="${v === view}">${v.label}</button>`).join('')}</span></div>
    <p class="plan-when">${when}</p>
    <ol class="plan-rows">${rows}</ol>
    <div class="usage-range plan-range" aria-hidden="true"><span>Now</span><span>${clock((now + until) / 2, now)}</span><span>${clock(until, now)}</span></div>
  </section>`;
}

function footnote(ranked: Advice[], unknown: AccountProfile[]): string {
  const measured = ranked.filter((a) => a.measured).length;
  const basis =
    measured === ranked.length
      ? 'Times use your recent pace.'
      : `${measured ? 'Times use your recent pace where there is one. Otherwise they' : 'There’s no recent pace to go by, so times'} assume steady work that would use a full 5-hour limit in 5 hours.`;
  const missing = unknown.length ? ` Not shown, because there’s no usage reading or saved login: ${esc(unknown.map(nameOf).join(', '))}.` : '';
  return `<p class="usage-note">Bars show the tighter of the two limits, if you use nothing until then. ${basis}${missing}</p>`;
}
