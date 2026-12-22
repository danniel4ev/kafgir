import * as vscode from 'vscode';
import { PROVIDER_LABEL, PROVIDERS } from '../shared/providers';
import { AccountProfile, AIProvider, AppState, LimitMetric } from '../types';
import { AccountManager } from './AccountManager';

const SHORT: Record<AIProvider, string> = { openai: 'C', gemini: 'A', claude: 'Cl' };

const known = (m?: LimitMetric): m is LimitMetric => Boolean(m && m.available !== false);

/** What's left of the signed-in accounts' limits. The bar shows the 5-hour window, the tooltip both. */
export class StatusBarManager implements vscode.Disposable {
  private readonly item: vscode.StatusBarItem;
  private readonly subscription: vscode.Disposable;

  constructor(accountManager: AccountManager) {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    this.item.command = 'kafgir.switchAccount';
    this.subscription = accountManager.onDidUpdate((state) => this.update(state));
    this.update(accountManager.getAppState());
    this.item.show();
  }

  private update(state: AppState): void {
    const active = PROVIDERS.map((provider) => ({
      provider,
      profile: state.profiles.find((p) => p.provider === provider && p.isActive)
    }));

    // "—" means the plan has no 5-hour limit. Tools without real numbers are left out.
    const parts = active
      .filter(({ profile }) => profile?.quota?.source === 'live')
      .map(({ provider, profile }) => {
        const m = profile!.quota.sessionLimit;
        return `${SHORT[provider]}:${known(m) ? `${m.remainingPercent}%` : '—'}`;
      });
    this.item.text = ['$(kafgir-skimmer) Kafgir', parts.join(' | ')].join(' ').trim();

    const statuses = active.map(({ profile }) => profile?.quota?.status);
    this.item.backgroundColor = statuses.includes('critical')
      ? new vscode.ThemeColor('statusBarItem.errorBackground')
      : statuses.includes('warning')
        ? new vscode.ThemeColor('statusBarItem.warningBackground')
        : undefined;

    this.item.tooltip = new vscode.MarkdownString(
      `**Kafgir: what’s left**\n\n` +
        active.map(({ provider, profile }) => `- **${PROVIDER_LABEL[provider]}**: ${describe(profile)}`).join('\n') +
        `\n\nClick to switch accounts.`
    );
  }

  public dispose(): void {
    this.subscription.dispose();
    this.item.dispose();
  }
}

function describe(profile?: AccountProfile): string {
  if (!profile) return 'not signed in';
  const window = (name: string, m?: LimitMetric) =>
    known(m) ? `${name} \`${m.remainingPercent}%\` (${m.resetLabel})` : `${name} —`;
  const limits =
    profile.quota?.source === 'live'
      ? `${window('5h', profile.quota.sessionLimit)} · ${window('Weekly', profile.quota.weeklyLimit)}`
      : 'no usage data';
  return `${limits}, *${profile.name} (${profile.email})*`;
}
