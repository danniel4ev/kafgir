import type { AppState, UsageReport } from '../../types';
import { currentStreak, levelOf, wornOutfit } from '../../shared/progress';
import { SKIMMER } from '../logo';
import { spriteRuns } from '../outfits';
import { vscode } from './host';
import { openModal } from './modal';
import { compact, written } from './usageView';

const W = 1080;
const H = 1350;
const EDGE = 84;
const BODY = '"Atkinson Hyperlegible Next"';
const INK = '#f8efe1';
const DIM = '#bfae99';
const SAFFRON = '#f2a93b';
const TOOLS = [
  { key: 'claude', name: 'Claude', color: '#d97757' },
  { key: 'openai', name: 'Codex', color: '#14a89a' }
] as const;

const $ = (id: string) => document.getElementById(id);
const dateOf = (iso: string) => new Date(iso + 'T00:00');
const day = (iso: string, o: Intl.DateTimeFormatOptions) => dateOf(iso).toLocaleDateString('en', o);

let current: () => AppState;
let report: UsageReport | undefined;

export function initRecap(state: () => AppState): void {
  current = state;
  $('btn-open-recap')?.addEventListener('click', openRecap);
  $('recap-hide-project')?.addEventListener('change', () => void draw());
  $('btn-save-recap')?.addEventListener('click', () => {
    vscode.postMessage({ type: 'saveRecap', payload: { png: ($('recap-canvas') as HTMLCanvasElement).toDataURL('image/png') } });
  });
}

export function openRecap(): void {
  openModal('recap-modal');
  if (report) void draw();
  vscode.postMessage({ type: 'loadUsage' });
}

export function renderRecap(next: UsageReport): void {
  report = next;
  if ($('recap-modal')?.classList.contains('open')) void draw();
}

async function draw(): Promise<void> {
  const days = report!.days.slice(-7);
  const total = days.reduce((n, d) => n + written(d), 0);
  const note = $('recap-note')!;
  const canvas = $('recap-canvas') as HTMLCanvasElement;
  canvas.hidden = $('recap-actions')!.hidden = !total;
  note.hidden = total > 0;
  if (!total) {
    note.textContent = 'No Claude Code or Codex work in the last 7 days, so there’s nothing to recap yet.';
    return;
  }
  // A canvas doesn't wait for web fonts by itself.
  await Promise.all(['800 90px Outfit', `500 30px ${BODY}`, '600 30px Vazirmatn'].map((f) => document.fonts.load(f).catch(() => [])));

  const hideProject = ($('recap-hide-project') as HTMLInputElement).checked;
  const project = report!.week.projects.find((p) => written(p) > 0);
  const skill = report!.week.skills[0];
  const busiest = days.reduce((a, b) => (written(b) > written(a) ? b : a));
  const facts: [string, string][] = [
    ...(project && !hideProject ? [['Top project', project.name] as [string, string]] : []),
    ['Busiest day', `${day(busiest.date, { weekday: 'long' })}, ${compact(written(busiest))}`],
    ...(skill ? [['Go-to skill', `${skill.name}, ${skill.uses}×`] as [string, string]] : [])
  ];

  const c = canvas.getContext('2d')!;
  const text = (s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left', max = W - EDGE - x) => {
    c.font = `${font}, Vazirmatn, sans-serif`;
    c.fillStyle = color;
    c.textAlign = align;
    let t = s;
    while (align === 'left' && c.measureText(t).width > max && t.length > 1) t = t.slice(0, t.endsWith('…') ? -2 : -1).trimEnd() + '…';
    c.fillText(t, x, y);
    return c.measureText(t).width;
  };

  c.fillStyle = '#14100e';
  c.fillRect(0, 0, W, H);
  // The Stage's night sky.
  for (let i = 0; i < 46; i++) {
    c.fillStyle = `rgba(255, 233, 204, ${0.12 + (i % 5) * 0.06})`;
    const size = i % 6 ? 4 : 7;
    const [x, y] = [Math.round(((i * 397) % W) / 4) * 4, Math.round(((i * 211) % 560) / 4) * 4];
    if (x > 780 || y < 80) c.fillRect(x, y, size, size); // clear of the headline
  }

  text(`${day(days[0].date, { month: 'long', day: 'numeric' })} to ${day(days[6].date, { month: 'long', day: 'numeric' })}`, EDGE, 124, `500 32px ${BODY}`, DIM);
  text('My week with AI', EDGE, 212, '800 84px Outfit', INK);
  const big = text(compact(total), EDGE - 6, 424, '800 190px Outfit', INK);
  text('tokens written', EDGE + big + 20, 424, `500 36px ${BODY}`, DIM);

  // Seven days, stacked by tool.
  const base = 760;
  const tall = 210;
  const step = (W - EDGE * 2) / 7;
  const most = written(busiest);
  days.forEach((d, i) => {
    const middle = EDGE + step * (i + 0.5);
    const shown = TOOLS.filter((t) => d[t.key].written / most > 0.015);
    let y = base;
    shown.forEach((t, k) => {
      const h = Math.max(6, (d[t.key].written / most) * tall);
      c.fillStyle = t.color;
      c.beginPath();
      c.roundRect(middle - 32, y - h, 64, h - (k ? 4 : 0), k === shown.length - 1 ? [10, 10, 0, 0] : 0);
      c.fill();
      y -= h;
    });
    if (d === busiest) text(compact(most), middle, y - 18, `600 28px ${BODY}`, INK, 'center');
    text(day(d.date, { weekday: 'short' }), middle, base + 46, `500 28px ${BODY}`, d === busiest ? INK : DIM, 'center');
  });
  c.fillStyle = 'rgba(255, 233, 204, 0.2)';
  c.fillRect(EDGE, base, W - EDGE * 2, 2);
  let x = EDGE;
  for (const t of TOOLS.filter((t) => days.some((d) => d[t.key].written))) {
    c.fillStyle = t.color;
    c.fillRect(x, base + 82, 22, 22);
    x += 34 + text(t.name, x + 34, base + 102, `500 28px ${BODY}`, DIM) + 36;
  }

  facts.forEach(([label, value], i) => {
    const y = 960 + i * 72;
    text(label, EDGE, y, `500 32px ${BODY}`, DIM);
    text(value, EDGE + 240, y, '700 42px Outfit', INK);
  });

  // The lead companion, on the ground, with what it has earned.
  const ground = 1252;
  c.fillStyle = '#2a1f18';
  c.fillRect(0, ground, W, H - ground);
  c.fillStyle = '#c97f4f';
  c.fillRect(0, ground, W, 3);
  const companions = current().companions;
  const growth = companions?.growth;
  const px = 13;
  for (const r of spriteRuns(companions?.activeCharacter ?? 'cat', 'happy', wornOutfit(growth))) {
    c.fillStyle = r.fill;
    c.fillRect(W - EDGE - 12 * px + r.x * px, ground - 12 * px + r.y * px, r.width * px, px);
  }
  if (growth?.turns) {
    const streak = currentStreak(growth);
    text(`Level ${levelOf(growth.xp).level}${streak > 1 ? `, ${streak} days in a row` : ''}`, EDGE, ground - 28, `600 32px ${BODY}`, INK, 'left', 560);
  }
  c.save();
  c.translate(EDGE, ground + 30);
  c.scale(1.75, 1.75);
  c.fillStyle = SAFFRON;
  c.fill(new Path2D(SKIMMER));
  c.restore();
  text('Made with Kafgir from Claude Code and Codex logs', EDGE + 56, ground + 60, `500 26px ${BODY}`, DIM);

  canvas.setAttribute(
    'aria-label',
    `My week with AI: ${compact(total)} tokens written. ${facts.map(([k, v]) => `${k}: ${v}`).join('. ')}.`
  );
}
