import type { TokenCount, UsageReport } from '../../types';
import { esc, setHtml } from './dom';
import { vscode } from './host';

const TOOLS = [
  { key: 'claude', name: 'Claude' },
  { key: 'openai', name: 'Codex' }
] as const;
type Day = UsageReport['days'][number];
type Tally = Pick<Day, 'claude' | 'openai'>;

const TOP_PROJECTS = 6;
const $ = (id: string) => document.getElementById(id);
const written = (t: Tally) => t.claude.written + t.openai.written;
const compact = (n: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const full = (n: number) => new Intl.NumberFormat('en').format(n);
const dateOf = (iso: string) => new Date(iso + 'T00:00');
const dayName = (iso: string) => dateOf(iso).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' });

/** Rounds up to 1, 2 or 5 × a power of ten, so the axis reads cleanly. */
export function niceMax(n: number): number {
  if (n <= 0) return 1;
  const step = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 5, 10].map((m) => m * step).find((m) => m >= n)!;
}

export function openUsage(): void {
  $('usage-modal')?.classList.add('open');
  $('btn-close-usage')?.focus();
  // The last report stays up while a newer one is read.
  if (!$('usage-body')?.childElementCount) setHtml($('usage-body'), '<p class="usage-note">Reading your session logs…</p>');
  vscode.postMessage({ type: 'loadUsage' });
}

export function closeUsage(): void {
  const modal = $('usage-modal');
  if (!modal?.classList.contains('open')) return;
  modal.classList.remove('open');
  $('btn-open-usage')?.focus();
}

export function renderUsage(report: UsageReport): void {
  const sum = (pick: (t: TokenCount) => number) =>
    report.days.reduce((n, d) => n + pick(d.claude) + pick(d.openai), 0);
  const total = sum((t) => t.written);
  const note =
    '<p class="usage-note">Counted from the logs Claude Code and Codex keep on this computer. AntiGravity doesn’t record token counts in a readable form, so it isn’t included.</p>';
  if (!total) {
    setHtml($('usage-body'), '<p class="usage-empty">No Claude Code or Codex usage in the last ' + report.days.length + ' days.</p>' + note);
    return;
  }
  const busiest = report.days.reduce((a, b) => (written(b) > written(a) ? b : a));
  const tile = (label: string, value: string, detail: string) =>
    `<div class="usage-tile"><span>${label}</span><strong>${value}</strong><small>${detail}</small></div>`;
  setHtml(
    $('usage-body'),
    `<div class="usage-tiles">
      ${tile('Written', compact(total), 'tokens by the agents')}
      ${tile('Read', compact(sum((t) => t.read)), 'incl. cached context')}
      ${tile('Busiest day', compact(written(busiest)), dayName(busiest.date))}
    </div>
    ${dailyChart(report.days)}
    ${projectList(report.projects)}
    ${table(report.days)}
    ${note}`
  );
}

function dailyChart(days: Day[]): string {
  const max = niceMax(Math.max(...days.map(written)));
  const columns = days
    .map((d, i) => {
      // A sliver too thin to see is left to the tooltip and table.
      const parts = TOOLS.filter((t) => d[t.key].written > max * 0.015)
        .map((t) => `<i data-tool="${t.key}" style="height:${((d[t.key].written / max) * 100).toFixed(2)}%"></i>`)
        .join('');
      const rows = TOOLS.map((t) => `<span><i data-tool="${t.key}"></i>${t.name}<b>${full(d[t.key].written)}</b></span>`).join('');
      const label = `${dayName(d.date)}: ${TOOLS.map((t) => `${t.name} ${full(d[t.key].written)}`).join(', ')} tokens written`;
      const side = i < days.length / 3 ? 'start' : i > (days.length * 2) / 3 ? 'end' : 'mid';
      return `<li tabindex="0" aria-label="${esc(label)}"><span class="usage-stack">${parts}</span>
        <span class="usage-tip" data-side="${side}" aria-hidden="true"><em>${dayName(d.date)}</em>${rows}</span></li>`;
    })
    .join('');
  return `<section aria-label="Tokens written per day">
    <div class="usage-head"><h3>Tokens written per day</h3>
      <span class="usage-legend">${TOOLS.map((t) => `<span><i data-tool="${t.key}"></i>${t.name}</span>`).join('')}</span></div>
    <div class="usage-plot">
      <div class="usage-axis" aria-hidden="true"><span>${compact(max)}</span><span>${compact(max / 2)}</span><span>0</span></div>
      <ol class="usage-columns">${columns}</ol>
    </div>
    <div class="usage-range" aria-hidden="true"><span>${dayName(days[0].date)}</span><span>Today</span></div>
  </section>`;
}

function projectList(projects: UsageReport['projects']): string {
  const ranked = projects.filter((p) => written(p) > 0);
  const top = ranked.slice(0, TOP_PROJECTS);
  const rest = ranked.slice(TOP_PROJECTS);
  const max = written(top[0]);
  const row = (name: string, t: Tally) =>
    `<li><span class="usage-project" title="${esc(name)}">${esc(name)}</span><b>${compact(written(t))}</b>
      <span class="usage-bar">${TOOLS.filter((x) => t[x.key].written > 0)
        .map((x) => `<i data-tool="${x.key}" style="width:${((t[x.key].written / max) * 100).toFixed(2)}%"></i>`)
        .join('')}</span></li>`;
  const more = rest.length
    ? `<p class="usage-note">${rest.length} more ${rest.length === 1 ? 'project' : 'projects'}: ${compact(rest.reduce((n, p) => n + written(p), 0))}</p>`
    : '';
  return `<section aria-label="Tokens written by project"><div class="usage-head"><h3>By project</h3></div>
    <ol class="usage-projects">${top.map((p) => row(p.name, p)).join('')}</ol>${more}</section>`;
}

function table(days: Day[]): string {
  const rows = [...days]
    .reverse()
    .map((d) => `<tr><th scope="row">${dayName(d.date)}</th>${TOOLS.map((t) => `<td>${full(d[t.key].written)}</td><td>${full(d[t.key].read)}</td>`).join('')}</tr>`)
    .join('');
  return `<details class="usage-table"><summary>Show as a table</summary><div><table>
    <thead><tr><th scope="col">Day</th>${TOOLS.map((t) => `<th scope="col">${t.name} written</th><th scope="col">${t.name} read</th>`).join('')}</tr></thead>
    <tbody>${rows}</tbody></table></div></details>`;
}
