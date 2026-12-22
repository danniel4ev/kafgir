import * as vscode from 'vscode';
import { duration, forecast, QuotaWindow, TOOL_NAME } from '../shared/forecast';
import { AccountProfile, LimitMetric, TelemetryState } from '../types';
import { Claims } from './Claims';

/** An alert is armed again once the window has recovered by this much. */
const REARM_MARGIN = 10;
/** Another account is worth offering when it has at least this much more left than the alert level. */
const BETTER_BY = 15;

export interface LowQuota {
  profile: AccountProfile;
  window: QuotaWindow;
  metric: LimitMetric;
}

const metricOf = (p: AccountProfile, w: QuotaWindow): LimitMetric | undefined => {
  const m = w === 'session' ? p.quota?.sessionLimit : p.quota?.weeklyLimit;
  return p.quota?.source === 'live' && m && m.available !== false ? m : undefined;
};

/** What an account can still be used for: the tighter of its two windows. */
export function remainingOf(p: AccountProfile): number | undefined {
  const left = [metricOf(p, 'session'), metricOf(p, 'weekly')].flatMap((m) => (m ? [m.remainingPercent] : []));
  return left.length ? Math.min(...left) : undefined;
}

/** The signed-out account of the same tool with the most quota left, if it's clearly better. */
export function bestAlternative(profiles: AccountProfile[], low: AccountProfile, threshold: number): AccountProfile | undefined {
  return profiles
    .filter((p) => p.provider === low.provider && !p.isActive && p.hasLogin && (remainingOf(p) ?? 0) >= threshold + BETTER_BY)
    .sort((a, b) => remainingOf(b)! - remainingOf(a)!)[0];
}

export function describeLow({ profile, window, metric }: LowQuota, now = Date.now()): string {
  const name = TOOL_NAME[profile.provider];
  const limit = window === 'session' ? '5-hour' : 'weekly';
  const resets = metric.resetTimestamp && metric.resetTimestamp > now ? `, resets in ${duration(metric.resetTimestamp - now)}` : '';
  const ahead = forecast(profile.quota, window);
  const pace = ahead?.beforeReset && ahead.emptyAt > now ? ` At this pace it runs out in about ${duration(ahead.emptyAt - now)}.` : '';
  return metric.remainingPercent <= 0
    ? `${name} has used up its ${limit} limit${resets}.`
    : `${name} has ${metric.remainingPercent}% of its ${limit} limit left${resets}.${pace}`;
}

/** Warns once when the signed-in account runs low, and offers the best other account. */
export class QuotaAlerts {
  constructor(private claims: Claims, private switchTo: (profileId: string) => Promise<void>) {}

  public check(state: TelemetryState): void {
    const threshold = vscode.workspace.getConfiguration('kafgir').get<number>('lowQuotaAlert', 15);
    if (!(threshold > 0)) return;
    for (const profile of state.profiles) {
      if (!profile.isActive || profile.quota?.stale) continue;
      for (const window of ['session', 'weekly'] as const) {
        const metric = metricOf(profile, window);
        if (!metric) continue;
        const key = `low:${profile.id}:${window}`;
        if (metric.remainingPercent > threshold + REARM_MARGIN) this.claims.release(key);
        // Wait for a window someone is looking at; the next update tries again.
        else if (metric.remainingPercent <= threshold && vscode.window.state.focused && this.claims.take(key)) {
          void this.warn({ profile, window, metric }, state, threshold);
        }
      }
    }
  }

  private async warn(low: LowQuota, state: TelemetryState, threshold: number): Promise<void> {
    const text = `Kafgir: ${describeLow(low)}`;
    const other = bestAlternative(state.profiles, low.profile, threshold);
    if (!other) {
      const pick = await vscode.window.showWarningMessage(text, 'Open Kafgir');
      if (pick) await vscode.commands.executeCommand('kafgir.openDashboard');
      return;
    }
    const working = (state.skills?.[low.profile.provider]?.busySessions ?? 0) > 0;
    const caution = working ? ' An agent is working right now; switching may interrupt it.' : '';
    const button = `Switch to ${other.name} (${remainingOf(other)}% left)`;
    if ((await vscode.window.showWarningMessage(text + caution, button, 'Not Now')) === button) await this.switchTo(other.id);
  }
}
