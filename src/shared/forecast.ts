import { LimitMetric, ProviderQuota, QuotaHistoryItem } from '../types';

/** Shared by the extension and the webviews, so an alert and the card always say the same thing. */

export type QuotaWindow = 'session' | 'weekly';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const KEEP_MS = 24 * HOUR;
const MAX_SAMPLES = 240;
/** An unchanged reading is still noted this often, so pauses count towards the pace. */
const REPEAT_MS = 10 * MINUTE;

/** The pace is measured over the last `over`, once there's at least `atLeast` of it. */
const PACE: Record<QuotaWindow, { over: number; atLeast: number }> = {
  session: { over: HOUR, atLeast: 10 * MINUTE },
  weekly: { over: 24 * HOUR, atLeast: 3 * HOUR }
};

const usedOf = (m: LimitMetric | undefined): number | undefined => (m && m.available !== false ? m.usedPercent : undefined);

/** Adds a quota reading to the account's history. Returns the same array when there's nothing new. */
export function withSample(history: QuotaHistoryItem[] | undefined, quota: Partial<ProviderQuota>): QuotaHistoryItem[] {
  // Accounts saved by older versions can hold entries in a shape that was never used.
  const past = (history ?? []).filter((h) => typeof h?.at === 'number');
  if (quota.source !== 'live' || !quota.updatedAt) return past;
  const next: QuotaHistoryItem = { at: quota.updatedAt, session: usedOf(quota.sessionLimit), weekly: usedOf(quota.weeklyLimit) };
  const last = past.at(-1);
  if (last && next.at <= last.at) return past;
  if (last && last.session === next.session && last.weekly === next.weekly && next.at - last.at < REPEAT_MS) return past;
  return [...past.filter((h) => next.at - h.at < KEEP_MS), next].slice(-MAX_SAMPLES);
}

export interface Forecast {
  /** When the window runs out at the recent pace. */
  emptyAt: number;
  /** False: it resets before that. */
  beforeReset: boolean;
}

/** Percent used per millisecond lately. Undefined when there's too little history to tell. */
export function paceOf(quota: ProviderQuota | undefined, window: QuotaWindow): { perMs: number } | undefined {
  const used = usedOf(window === 'session' ? quota?.sessionLimit : quota?.weeklyLimit);
  if (!quota || quota.source !== 'live' || quota.stale || used === undefined || !quota.updatedAt) return undefined;

  const { over, atLeast } = PACE[window];
  const now = quota.updatedAt;
  let from = now;
  let start = used;
  for (const h of [...(quota.history ?? [])].reverse()) {
    const v = h[window];
    if (v === undefined || h.at > now) continue;
    if (v > start) break; // usage went down since: the window reset here
    start = v;
    from = Math.max(h.at, now - over);
    if (h.at <= now - over) break;
  }
  // Readings are whole percents, so a one-point step says little about the pace.
  return now - from < atLeast || used - start < 2 ? undefined : { perMs: (used - start) / (now - from) };
}

/** Undefined when the pace is unknown, or usage is (nearly) flat: no guess is shown then. */
export function forecast(quota: ProviderQuota | undefined, window: QuotaWindow): Forecast | undefined {
  const metric = window === 'session' ? quota?.sessionLimit : quota?.weeklyLimit;
  const pace = paceOf(quota, window);
  if (!pace || !metric || metric.usedPercent >= 100) return undefined;
  const emptyAt = quota!.updatedAt! + (100 - metric.usedPercent) / pace.perMs;
  return { emptyAt, beforeReset: !metric.resetTimestamp || emptyAt < metric.resetTimestamp };
}

export function duration(ms: number): string {
  const min = Math.max(1, Math.round(ms / MINUTE));
  if (min < 60) return `${min} min`;
  if (min < 48 * 60) return min % 60 && min < 10 * 60 ? `${Math.floor(min / 60)}h ${min % 60}m` : `${Math.round(min / 60)}h`;
  return `${Math.round(min / 1440)} days`;
}

/** "The skimmer hit the bottom of the pot!": what you say in Persian when something has run out. */
export const SCRAPED = 'کفگیر خورد ته دیگ!';
