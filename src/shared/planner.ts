import { AccountProfile, AIProvider, LimitMetric, ProviderQuota } from '../types';
import { paceOf, QuotaWindow } from './forecast';

/** Which account to work with, and when there will be more room. Shared by the extension and the webviews. */

const HOUR = 3_600_000;
const SESSION_MS = 5 * HOUR;
/** Estimates stop here: further out they'd say more about the assumptions than the account. */
export const LASTS_CAP_MS = 5 * HOUR;
/** With no pace to go by: a full 5-hour limit lasts its five hours. */
const STEADY_PACE = 100 / SESSION_MS;

export const metricOf = (p: AccountProfile, w: QuotaWindow): LimitMetric | undefined => {
  const m = w === 'session' ? p.quota?.sessionLimit : p.quota?.weeklyLimit;
  return p.quota?.source === 'live' && m && m.available !== false ? m : undefined;
};

/** Percent left in a window at `at` if nothing is used until then. Undefined when the tool doesn't report it. */
function leftAt(p: AccountProfile, w: QuotaWindow, at: number): number | undefined {
  const m = metricOf(p, w);
  return m && (m.resetTimestamp && m.resetTimestamp <= at ? 100 : m.remainingPercent);
}

/** What an account can still be used for: the tighter of its two windows. */
export function remainingOf(p: AccountProfile, at?: number): number | undefined {
  const left = (['session', 'weekly'] as const).flatMap((w) => {
    const v = at === undefined ? metricOf(p, w)?.remainingPercent : leftAt(p, w, at);
    return v === undefined ? [] : [v];
  });
  return left.length ? Math.min(...left) : undefined;
}

/** At this little left on the signed-in account, a tool's companions look worn out. */
const TIRED_AT = 15;
export function isTired(profiles: AccountProfile[], provider: AIProvider): boolean {
  const active = profiles.find((p) => p.provider === provider && p.isActive);
  return ((active && remainingOf(active)) ?? 100) <= TIRED_AT;
}

export interface Advice {
  profile: AccountProfile;
  /** Percent left right now, in the tighter window. */
  left: number;
  /** How long it should keep going, up to LASTS_CAP_MS. */
  lastsMs: number;
  /** The estimate uses a pace seen on this tool; otherwise it assumes steady work. */
  measured: boolean;
}

/** How long an account lasts from now, counting on its 5-hour limit refilling along the way. */
function lasts(p: AccountProfile, now: number, session: number, weekly: number | undefined): number {
  let end = LASTS_CAP_MS;
  const s = leftAt(p, 'session', now);
  if (s !== undefined) {
    const reset = metricOf(p, 'session')!.resetTimestamp;
    const empty = s / session;
    const refills = reset && reset > now && reset - now <= empty;
    end = Math.min(end, refills ? reset - now + 100 / session : empty);
  }
  const w = leftAt(p, 'weekly', now);
  if (w === undefined) return end;
  if (w <= 0) return 0;
  if (weekly) {
    const reset = metricOf(p, 'weekly')!.resetTimestamp;
    if (!(reset && reset > now && reset - now <= w / weekly)) end = Math.min(end, w / weekly);
  }
  return end;
}

/** Accounts you could use right away, the one that lasts longest first. */
export function rankAccounts(profiles: AccountProfile[], now = Date.now()): Advice[] {
  const pace = (q: ProviderQuota, w: QuotaWindow) => paceOf(q, w)?.perMs || undefined;
  return profiles
    .flatMap((profile): Advice[] => {
      const left = remainingOf(profile, now);
      if (left === undefined || !(profile.hasLogin || profile.isActive)) return [];
      // A pace seen on another plan says little: the same work is a different share of its limit.
      const current = profiles.find((p) => p.provider === profile.provider && p.isActive);
      const like = current?.quota?.planName === profile.quota.planName ? current : undefined;
      const seen = (w: QuotaWindow) => pace(profile.quota, w) ?? (like && pace(like.quota, w));
      const session = seen('session');
      return [{ profile, left, lastsMs: lasts(profile, now, session ?? STEADY_PACE, seen('weekly')), measured: session !== undefined }];
    })
    .sort(
      (a, b) =>
        b.lastsMs - a.lastsMs ||
        // Equally good: no reason to leave the account you're on.
        Number(b.profile.isActive) - Number(a.profile.isActive) ||
        b.left - a.left ||
        a.profile.id.localeCompare(b.profile.id)
    );
}

export interface Stretch {
  from: number;
  to: number;
  /** Percent usable during it, if nothing more is used. */
  left: number;
}

/** What an account has to offer from now until `until`, split where a limit resets. */
export function timeline(p: AccountProfile, now: number, until: number): Stretch[] {
  if (remainingOf(p) === undefined) return [];
  const cuts = (['session', 'weekly'] as const)
    .flatMap((w) => metricOf(p, w)?.resetTimestamp ?? [])
    .filter((t) => t > now && t < until)
    .sort((a, b) => a - b);
  const out: Stretch[] = [];
  let from = now;
  for (const to of [...cuts, until]) {
    const left = remainingOf(p, from)!;
    const last = out.at(-1);
    if (last?.left === left) last.to = to;
    else if (to > from) out.push({ from, to, left });
    from = to;
  }
  return out;
}

/** The first moment the most quota is available at once, over one tool's accounts or all of them. */
export function bestMoment(profiles: AccountProfile[], now: number, until: number, provider?: AIProvider): { at: number; total: number } | undefined {
  const usable = profiles.filter((p) => (p.hasLogin || p.isActive) && (!provider || p.provider === provider) && remainingOf(p) !== undefined);
  if (!usable.length) return undefined;
  const moments = [now, ...usable.flatMap((p) => timeline(p, now, until).map((s) => s.from))].sort((a, b) => a - b);
  let best = { at: now, total: -1 };
  for (const at of moments) {
    const total = usable.reduce((n, p) => n + remainingOf(p, at)!, 0);
    if (total > best.total) best = { at, total };
  }
  return best;
}
