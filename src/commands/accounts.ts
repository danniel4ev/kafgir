import * as vscode from 'vscode';
import { AccountManager, OpResult } from '../services/AccountManager';
import { QuotaTracker } from '../services/QuotaTracker';
import { duration } from '../shared/forecast';
import { LASTS_CAP_MS, metricOf, rankAccounts } from '../shared/planner';
import { PROVIDER_LABEL, PROVIDERS, TOOL_NAME } from '../shared/providers';
import { AccountProfile, Preset } from '../types';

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
      separator('All tools at once'),
      ...this.accounts.getPresets().map((p) => this.presetItem(p)),
      command('$(edit) Add or edit presets', 'kafgir.quickSwitchPreset'),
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

  /** Switch every tool at once, or add, change and delete the presets for that. */
  public async pickPreset(): Promise<void> {
    if (!this.accounts.getProfiles().length) {
      vscode.window.showInformationMessage('Kafgir: No accounts saved yet.');
      return;
    }
    const edit = { iconPath: new vscode.ThemeIcon('edit'), tooltip: 'Edit' };
    const remove = { iconPath: new vscode.ThemeIcon('trash'), tooltip: 'Delete' };
    const list = vscode.window.createQuickPick<Item & { preset?: Preset }>();
    list.title = 'Presets';
    list.placeholder = 'Switch every tool at once';
    list.matchOnDescription = true;
    list.items = [
      ...this.accounts.getPresets().map((preset) => ({ ...this.presetItem(preset), preset, buttons: [edit, remove] })),
      { label: '$(add) New preset', run: () => this.editPreset() }
    ];
    const run = await new Promise<(() => unknown) | undefined>((resolve) => {
      const close = (next?: () => unknown) => {
        resolve(next);
        list.hide();
      };
      list.onDidAccept(() => close(list.selectedItems[0]?.run));
      list.onDidTriggerItemButton(({ button, item }) =>
        close(() => (button === edit ? this.editPreset(item.preset) : this.deletePreset(item.preset!)))
      );
      list.onDidHide(() => {
        resolve(undefined);
        list.dispose();
      });
      list.show();
    });
    await run?.();
  }

  /** Asks for an account per tool, then a name. Escape at any point changes nothing. */
  private async editPreset(preset?: Preset): Promise<void> {
    const profiles = this.accounts.getProfiles();
    const tools = PROVIDERS.filter((provider) => profiles.some((p) => p.provider === provider));
    const title = preset ? `Edit “${preset.name}”` : 'New preset';
    const profileIds: Preset['profileIds'] = {};
    for (const [i, provider] of tools.entries()) {
      const own = profiles.filter((p) => p.provider === provider);
      const current = preset ? preset.profileIds[provider] : own.find((p) => p.isActive)?.id;
      const items = [
        ...own.map((p) => ({ label: p.name, description: p.email, id: p.id as string | undefined })),
        { label: 'Leave as it is', description: `Don’t switch ${TOOL_NAME[provider]}`, id: undefined }
      ];
      // The current choice goes first, so Enter keeps it.
      items.sort((a, b) => Number(b.id === (current || undefined)) - Number(a.id === (current || undefined)));
      items[0] = { ...items[0], label: `$(check) ${items[0].label}` };
      const picked = await vscode.window.showQuickPick(items, {
        title: `${title} (${i + 1} of ${tools.length + 1})`,
        placeHolder: `${PROVIDER_LABEL[provider]} account`
      });
      if (!picked) return;
      if (picked.id) profileIds[provider] = picked.id;
    }
    if (!Object.keys(profileIds).length) {
      vscode.window.showWarningMessage('Kafgir: A preset needs at least one account. Nothing was saved.');
      return;
    }
    const name = await vscode.window.showInputBox({
      title: `${title} (${tools.length + 1} of ${tools.length + 1})`,
      prompt: 'Name of the preset',
      placeHolder: 'For example Work',
      value: preset?.name,
      validateInput: (v) => (v.trim() ? undefined : 'Give it a name')
    });
    if (!name) return;
    const saved = await this.accounts.savePreset({ id: preset?.id, name, profileIds });
    if (saved) vscode.window.showInformationMessage(`Kafgir: Saved preset “${saved.name}”.`);
    else vscode.window.showWarningMessage('Kafgir: Those accounts are no longer saved, so neither is the preset.');
  }

  private async deletePreset(preset: Preset): Promise<void> {
    const choice = await vscode.window.showWarningMessage(
      `Delete the preset “${preset.name}”?`,
      { modal: true, detail: 'Its accounts stay saved.' },
      'Delete'
    );
    if (choice) await this.accounts.deletePreset(preset.id);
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

  private presetItem(preset: Preset): Item {
    const chosen = PROVIDERS.flatMap((provider) => this.accounts.getProfile(preset.profileIds[provider] ?? '') ?? []);
    const current = chosen.length > 0 && chosen.every((p) => p.isActive);
    return {
      label: `${current ? '$(check) ' : ''}${preset.name}`,
      description: chosen.map((p) => `${TOOL_NAME[p.provider]}: ${p.name}`).join(', '),
      run: async () => this.report(await this.accounts.switchPreset(preset.id))
    };
  }

  private report(res: OpResult): void {
    const show = res.success ? vscode.window.showInformationMessage : vscode.window.showWarningMessage;
    show(`Kafgir: ${res.message}`);
  }

  private withProgress<T>(title: string, task: () => Promise<T>): Thenable<T> {
    return vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Kafgir: ${title}` }, task);
  }
}
