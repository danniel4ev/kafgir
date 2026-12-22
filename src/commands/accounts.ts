import * as vscode from 'vscode';
import { AccountManager, OpResult } from '../services/AccountManager';
import { QuotaTracker } from '../services/QuotaTracker';
import { duration } from '../shared/forecast';
import { LASTS_CAP_MS, metricOf, rankAccounts } from '../shared/planner';
import { PROVIDER_LABEL, PROVIDERS, TOOL_NAME } from '../shared/providers';
import { AccountProfile } from '../types';

type Item = vscode.QuickPickItem & { run?: () => unknown };

const separator = (label: string): Item => ({ label, kind: vscode.QuickPickItemKind.Separator });

function limitsText(p: AccountProfile): string {
  const left = (window: 'session' | 'weekly') => {
    const m = metricOf(p, window);
    return m ? `${m.remainingPercent}%` : '—';
  };
  return p.quota?.source === 'live' ? `5h ${left('session')}, weekly ${left('weekly')}` : 'No usage data';
}

/** Everything in the Command Palette that has to do with accounts. */
export class AccountCommands {
  constructor(
    private readonly accounts: AccountManager,
    private readonly quotas: QuotaTracker
  ) {}

  public async switchTo(profileId: string): Promise<void> {
    const res = await this.accounts.switchAccount(profileId);
    if (res.requiresAuth && res.profile) {
      const pick = await vscode.window.showWarningMessage(`Kafgir: ${res.message}`, 'Sign In');
      if (pick) await this.accounts.beginAddAccount(res.profile.provider, { profileId: res.profile.id });
    } else if (res.success) {
      vscode.window.showInformationMessage(`Kafgir: ${res.message}`);
    } else {
      vscode.window.showErrorMessage(`Kafgir: ${res.message}`);
    }
  }

  /** Switch accounts, or do one of the things people come here for. */
  public async pick(): Promise<void> {
    const command = (label: string, id: string): Item => ({ label, run: () => vscode.commands.executeCommand(id) });
    const profiles = this.accounts.getProfiles();
    const items: Item[] = [
      ...PROVIDERS.flatMap((provider) => {
        const own = profiles.filter((p) => p.provider === provider);
        return own.length ? [separator(PROVIDER_LABEL[provider]), ...own.map((p) => this.accountItem(p))] : [];
      }),
      ...this.presetItems(),
      separator('More'),
      command('$(kafgir-skimmer) Open dashboard', 'kafgir.openDashboard'),
      command('$(add) Add an account', 'kafgir.addAccount'),
      command('$(search) Find signed-in accounts', 'kafgir.scanAccounts'),
      command('$(refresh) Refresh quotas', 'kafgir.refreshQuotas')
    ];
    const picked = await vscode.window.showQuickPick(items, {
      placeHolder: 'Pick the account to use',
      matchOnDescription: true
    });
    await picked?.run?.();
  }

  public async pickPreset(): Promise<void> {
    const items = this.presetItems().filter((i) => i.run);
    if (!items.length) {
      vscode.window.showInformationMessage('Kafgir: No accounts saved yet.');
      return;
    }
    const picked = await vscode.window.showQuickPick(items, { placeHolder: 'Switch every tool at once' });
    await picked?.run?.();
  }

  public async add(): Promise<void> {
    const picked = await vscode.window.showQuickPick(
      PROVIDERS.map((provider) => {
        const active = this.accounts.getActiveProfile(provider);
        return { label: PROVIDER_LABEL[provider], description: active ? `now ${active.email}` : 'signed out', provider };
      }),
      { placeHolder: 'Which tool do you want to add an account for?' }
    );
    if (!picked) return;
    const nickname = await vscode.window.showInputBox({
      prompt: 'Nickname for the new account (optional)',
      placeHolder: 'For example Work. Leave empty to use the account name.'
    });
    if (nickname !== undefined) await this.accounts.beginAddAccount(picked.provider, { nickname });
  }

  /** Ranks the accounts for a big task. `showPlan` opens the timeline. */
  public async recommend(showPlan: () => void): Promise<void> {
    const ranked = rankAccounts(this.accounts.getProfiles());
    if (!ranked.length) {
      vscode.window.showInformationMessage('Kafgir: No usage numbers yet. Sign in to a tool and sync quotas first.');
      return;
    }
    const items: Item[] = ranked.map(({ profile, left, lastsMs }, i) => ({
      label: `${i === 0 ? '$(star-full) ' : ''}${TOOL_NAME[profile.provider]}: ${profile.name}`,
      description: `${left}% left${profile.isActive ? ', signed in now' : ''}`,
      detail: left <= 0 ? 'Used up for now' : `Good for about ${lastsMs >= LASTS_CAP_MS ? '5 hours or more' : duration(lastsMs)}`,
      run: profile.isActive ? undefined : () => this.switchTo(profile.id)
    }));
    const picked = await vscode.window.showQuickPick([...items, { label: '$(calendar) See when limits reset', run: showPlan }], {
      title: 'Which account should I use?',
      placeHolder: 'Best first, judged by what is left, your pace and the next resets'
    });
    await picked?.run?.();
  }

  public async scan(): Promise<void> {
    const { count, imported } = await this.withProgress('Looking for signed-in accounts…', async () => {
      const res = await this.accounts.syncAll();
      await this.quotas.refreshAll();
      return res;
    });
    vscode.window.showInformationMessage(
      count ? `Kafgir: Signed in to ${imported.join(', ')}.` : 'Kafgir: None of the tools is signed in.'
    );
  }

  public async refresh(): Promise<void> {
    await this.withProgress('Refreshing quotas…', () => this.quotas.refreshAll());
  }

  private accountItem(p: AccountProfile): Item {
    return {
      label: `${p.isActive ? '$(check) ' : ''}${p.name}`,
      description: `${limitsText(p)} · ${p.email}`,
      run: () => this.switchTo(p.id)
    };
  }

  private presetItems(): Item[] {
    const presets = this.accounts.getPresets();
    if (!presets.length) return [];
    return [
      separator('All tools at once'),
      ...presets.map((preset) => ({
        label: preset.name,
        description: preset.description,
        run: async () => this.report(await this.accounts.switchPreset(preset.id))
      }))
    ];
  }

  private report(res: OpResult): void {
    const show = res.success ? vscode.window.showInformationMessage : vscode.window.showWarningMessage;
    show(`Kafgir: ${res.message}`);
  }

  private withProgress<T>(title: string, task: () => Promise<T>): Thenable<T> {
    return vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Kafgir: ${title}` }, task);
  }
}
