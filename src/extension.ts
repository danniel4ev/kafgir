import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { AccountManager, PROVIDER_LABEL } from './services/AccountManager';
import { QuotaTracker } from './services/QuotaTracker';
import { SkillTracker } from './services/SkillTracker';
import { CompanionController } from './services/CompanionController';
import { Claims } from './services/Claims';
import { QuotaAlerts } from './services/QuotaAlerts';
import { TurnNotifier } from './services/TurnNotifier';
import { CompanionProgress } from './services/CompanionProgress';
import { handOff } from './handoffCommand';
import { duration, TOOL_NAME } from './shared/forecast';
import { LASTS_CAP_MS, rankAccounts } from './shared/planner';
import { AIProvider } from './types';
import * as claudeStatusLine from './services/auth/claudeStatusLine';
import { StatusBarManager } from './services/StatusBarManager';
import { KafgirViewProvider } from './providers/KafgirViewProvider';
import { KafgirStageProvider } from './providers/KafgirStageProvider';
import { KafgirPanel } from './providers/KafgirPanel';

export async function activate(context: vscode.ExtensionContext) {
  console.log('[Kafgir] Activating Kafgir (کفگیر) AI Quota & Account Switcher...');

  const version: string = context.extension.packageJSON.version;

  // Initialize Core Services
  const accountManager = new AccountManager(context);
  context.subscriptions.push(accountManager);
  try {
    await accountManager.initialize();
  } catch (err) {
    console.error('[Kafgir] Initialization failed:', err);
  }
  const quotaTracker = new QuotaTracker(accountManager);
  quotaTracker.start();
  context.subscriptions.push({ dispose: () => quotaTracker.stop() });

  const skillTracker = new SkillTracker(accountManager);
  skillTracker.start();
  context.subscriptions.push(
    { dispose: () => skillTracker.stop() },
    // Internal: lets "Sync Quotas" in the webview rescan skills too.
    vscode.commands.registerCommand('kafgir.refreshSkills', () => skillTracker.refresh())
  );

  // After a confirmed switch, sync that tool's quota right away, then twice more while the
  // tool finishes loading (Claude Code and Codex write fresh usage shortly after starting).
  const followUps: NodeJS.Timeout[] = [];
  context.subscriptions.push(
    accountManager.onDidSwitch((provider) => {
      const sync = () => quotaTracker.refreshProvider(provider).catch(() => undefined);
      sync();
      followUps.push(setTimeout(sync, 10_000), setTimeout(sync, 30_000));
    }),
    { dispose: () => followUps.forEach(clearTimeout) }
  );

  // Live Claude usage: Claude Code's usage API rate-limits hard, so (with consent) read the
  // limits Claude Code itself passes to its status line.
  const setClaudeLiveUsage = async (on: boolean) => {
    try {
      if (on) await claudeStatusLine.install();
      else await claudeStatusLine.uninstall();
    } catch (err: any) {
      vscode.window.showErrorMessage(`Kafgir: Couldn't update Claude Code's status line: ${err?.message ?? err}`);
      return;
    }
    await context.globalState.update('kafgir.claudeLiveUsagePrompted', true);
    accountManager.refreshViews();
    void quotaTracker.refreshProvider('claude');
    vscode.window.showInformationMessage(
      on
        ? 'Kafgir: Live Claude usage is on. Numbers update whenever Claude Code is in use.'
        : 'Kafgir: Live Claude usage is off. Your previous status line was restored.'
    );
  };
  context.subscriptions.push(
    vscode.commands.registerCommand('kafgir.enableClaudeLiveUsage', () => setClaudeLiveUsage(true)),
    vscode.commands.registerCommand('kafgir.disableClaudeLiveUsage', () => setClaudeLiveUsage(false))
  );
  // Pick up Claude Code's status-line updates within a couple of seconds.
  let claudeDebounce: NodeJS.Timeout | undefined;
  const onStatusFile = () => {
    clearTimeout(claudeDebounce);
    claudeDebounce = setTimeout(() => void quotaTracker.refreshProvider('claude').catch(() => undefined), 1500);
  };
  try {
    const dir = path.dirname(claudeStatusLine.statusFile());
    fs.mkdirSync(dir, { recursive: true });
    const watcher = fs.watch(dir, (_e, name) => {
      if (name && String(name) === path.basename(claudeStatusLine.statusFile())) onStatusFile();
    });
    context.subscriptions.push({ dispose: () => { watcher.close(); clearTimeout(claudeDebounce); } });
  } catch {
    /* polling still picks it up */
  }

  if (
    accountManager.getActiveProfile('claude') &&
    !claudeStatusLine.isInstalled() &&
    !context.globalState.get('kafgir.claudeLiveUsagePrompted')
  ) {
    void vscode.window
      .showInformationMessage(
        "Kafgir: Claude's usage API is rate-limited, so its numbers can lag. Read live usage from Claude Code's status line instead? This adds a small script to ~/.claude/settings.json; an existing status line keeps working.",
        'Enable',
        'Not now'
      )
      .then(async (choice) => {
        if (choice === 'Enable') await setClaudeLiveUsage(true);
        else if (choice === 'Not now') await context.globalState.update('kafgir.claudeLiveUsagePrompted', true);
      });
  }

  const switchTo = async (profileId: string): Promise<void> => {
    const res = await accountManager.switchAccount(profileId);
    if (res.success) {
      vscode.window.showInformationMessage(`Kafgir: ${res.message}`);
    } else if (res.requiresAuth && res.profile) {
      const pick = await vscode.window.showWarningMessage(`Kafgir: ${res.message}`, 'Sign In');
      if (pick === 'Sign In') {
        await accountManager.beginAddAccount(res.profile.provider, { profileId: res.profile.id });
      }
    } else {
      vscode.window.showErrorMessage(`Kafgir: ${res.message}`);
    }
  };

  // Low-quota warnings, and word when an agent finishes or needs you.
  const claims = new Claims(path.join(accountManager.getDataDir(), 'claims'));
  claims.prune(14 * 24 * 3_600_000);
  const quotaAlerts = new QuotaAlerts(claims, switchTo);
  const progress = new CompanionProgress(path.join(accountManager.getDataDir(), 'companions.json'), claims);
  const companionController = new CompanionController(progress);
  const turnNotifier = new TurnNotifier(claims, (e) => {
    companionController.notifyTurn(e).catch((err) => console.error('[Kafgir] Could not save companion progress:', err));
  });
  context.subscriptions.push(
    turnNotifier,
    accountManager.onDidUpdate((state) => {
      quotaAlerts.check(state);
      turnNotifier.observe(state);
    }),
    vscode.window.onDidChangeWindowState((w) => {
      if (w.focused) quotaAlerts.check(accountManager.getTelemetryState());
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('kafgir.fieryIntensity')) accountManager.refreshViews();
    })
  );

  const statusBarManager = new StatusBarManager(accountManager);
  context.subscriptions.push(statusBarManager);

  // Initialize animated coding companions (webviews + dedicated status bar item)
  accountManager.setCompanionProvider(() => companionController.getState());
  context.subscriptions.push(companionController);

  // Register Sidebar Webview Provider
  const viewProvider = new KafgirViewProvider(context.extensionUri, accountManager, quotaTracker, version);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(KafgirViewProvider.viewType, viewProvider)
  );

  // Register Full-Width Bottom Panel Stage Provider
  const stageProvider = new KafgirStageProvider(context.extensionUri, accountManager, quotaTracker);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(KafgirStageProvider.viewType, stageProvider)
  );

  // Sync companion state with Kafgir telemetry, account switches & events
  companionController.syncFromTelemetry(accountManager.getTelemetryState());
  context.subscriptions.push(
    accountManager.onDidUpdate((state) => companionController.syncFromTelemetry(state)),
    accountManager.onDidSwitch((provider) => companionController.notifySwitch(provider)),
    companionController.onDidUpdate(() => accountManager.refreshViews()),
    companionController.onDidEvent((payload) => {
      viewProvider.postMessage({ type: 'companionEvent', payload });
      stageProvider.postMessage({ type: 'companionEvent', payload });
      KafgirPanel.currentPanel?.postMessage({ type: 'companionEvent', payload });
    }),
    vscode.commands.registerCommand('kafgir.cycleCompanion', () => companionController.cycleCompanion()),
    vscode.commands.registerCommand('kafgir.pickCompanion', () => companionController.pickCompanion()),
    vscode.commands.registerCommand('kafgir.pickOutfit', () => companionController.pickOutfit()),
    vscode.commands.registerCommand('kafgir.companionInteract', () => companionController.notifyInteract()),
    vscode.commands.registerCommand('kafgir.openStage', async () => {
      await vscode.commands.executeCommand('workbench.view.extension.kafgir-stage-panel');
    })
  );

  // Command: Open Full Command Center Tab
  context.subscriptions.push(
    vscode.commands.registerCommand('kafgir.openDashboard', () => {
      KafgirPanel.createOrShow(context.extensionUri, accountManager, quotaTracker, version);
    })
  );

  // Planner, recap and handoff
  const openDashboardAt = (type: 'openPlan' | 'openRecap') =>
    KafgirPanel.createOrShow(context.extensionUri, accountManager, quotaTracker, version).postMessage({ type });
  context.subscriptions.push(
    vscode.commands.registerCommand('kafgir.openPlan', () => openDashboardAt('openPlan')),
    vscode.commands.registerCommand('kafgir.weeklyRecap', () => openDashboardAt('openRecap')),
    vscode.commands.registerCommand('kafgir.handoff', (from?: AIProvider) =>
      handOff(path.join(accountManager.getDataDir(), 'handoffs'), from)
    ),
    vscode.commands.registerCommand('kafgir.recommendAccount', async () => {
      const ranked = rankAccounts(accountManager.getProfiles());
      if (!ranked.length) {
        vscode.window.showInformationMessage('Kafgir: No usage numbers yet. Sign in to a tool and sync quotas first.');
        return;
      }
      const pick = await vscode.window.showQuickPick(
        [
          ...ranked.map(({ profile, left, lastsMs }, i) => ({
            label: `${i === 0 ? '$(star-full) ' : ''}${TOOL_NAME[profile.provider]}: ${profile.name}`,
            description: `${left}% left${profile.isActive ? ', signed in now' : ''}`,
            detail: left <= 0 ? 'Used up for now' : `Good for about ${lastsMs >= LASTS_CAP_MS ? '5 hours or more' : duration(lastsMs)}`,
            profile
          })),
          { label: '$(calendar) See when limits reset', profile: undefined }
        ],
        { title: 'Which account should I use?', placeHolder: 'Best first, judged by what is left, your pace and the next resets' }
      );
      if (!pick) return;
      if (!pick.profile) openDashboardAt('openPlan');
      else if (!pick.profile.isActive) await switchTo(pick.profile.id);
    })
  );

  // Command: Scan System Accounts
  context.subscriptions.push(
    vscode.commands.registerCommand('kafgir.scanAccounts', async () => {
      vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: 'Kafgir (کفگیر): Scanning system credentials...'
        },
        async () => {
          const res = await accountManager.syncAll();
          await quotaTracker.refreshAll();
          vscode.window.showInformationMessage(
            `Kafgir (کفگیر): Found ${res.count} signed-in account(s)${res.imported.length ? `: ${res.imported.join(', ')}` : '.'}`
          );
        }
      );
    })
  );

  // Command: QuickPick 1-Click Account Switcher
  context.subscriptions.push(
    vscode.commands.registerCommand('kafgir.switchAccount', async () => {
      const profiles = accountManager.getProfiles();
      const items: (vscode.QuickPickItem & { profileId?: string; isAction?: boolean })[] = [];

      // Add Presets header
      const presets = accountManager.getPresets();
      const activePreset = accountManager.getActivePreset();
      if (presets.length > 0) {
        items.push({
          label: '🌐 ALL-IN-ONE GLOBAL PRESETS',
          kind: vscode.QuickPickItemKind.Separator
        });

        presets.forEach((pr) => {
          const isCurrent = pr.id === activePreset?.id;
          items.push({
            label: `${isCurrent ? '⚡ ' : ''}${pr.name}`,
            description: pr.description,
            detail: isCurrent ? 'ACTIVE PRESET' : undefined,
            profileId: `preset:${pr.id}`
          });
        });
      }

      // Providers header
      items.push({
        label: '🤖 DETECTED ACCOUNTS & SWITCHER',
        kind: vscode.QuickPickItemKind.Separator
      });

      profiles.forEach((p) => {
        const providerName =
          p.provider === 'openai' ? 'Codex / OpenAI' : p.provider === 'gemini' ? 'AntiGravity / Gemini' : 'Claude Code';
        const remPct = p.quota?.tokensLimit
          ? Math.round((p.quota.tokensRemaining / p.quota.tokensLimit) * 100)
          : '--';
        items.push({
          label: `${p.isActive ? '🔥 ' : '   '}[${providerName}] ${p.name}`,
          description: `${remPct}% rem (${p.quota.tokensRemaining.toLocaleString()} tok) | ${p.email}`,
          detail: `Tier: ${p.tier} | Reset: ${p.quota.resetTimeRemaining || 'Live'} ${p.isActive ? '• [CURRENTLY ACTIVE]' : ''}`,
          profileId: p.id
        });
      });

      // Actions
      items.push({
        label: '⚡ QUICK ACTIONS',
        kind: vscode.QuickPickItemKind.Separator
      });
      items.push({
        label: '$(search) Scan System for New Accounts',
        description: 'Save the accounts currently signed in to Claude Code, Codex, and AntiGravity',
        isAction: true,
        profileId: 'action:scan'
      });
      items.push({
        label: '$(flame) Open Kafgir Command Center',
        description: 'Launch fiery dashboard with live telemetry meters',
        isAction: true,
        profileId: 'action:openDashboard'
      });
      items.push({
        label: '$(add) Add New Account Profile',
        description: 'Sign in to another account and save it for 1-click switching',
        isAction: true,
        profileId: 'action:add'
      });
      items.push({
        label: '$(sync) Refresh All Quotas',
        description: 'Sync live telemetry for Codex, AntiGravity, and Claude Code',
        isAction: true,
        profileId: 'action:refresh'
      });

      const selected = await vscode.window.showQuickPick(items, {
        placeHolder: 'Kafgir (کفگیر): Select an AI account profile or preset to switch in 1-click...',
        matchOnDescription: true,
        matchOnDetail: true
      });

      if (!selected || !selected.profileId) return;

      if (selected.profileId.startsWith('preset:')) {
        const presetId = selected.profileId.replace('preset:', '');
        const res = await accountManager.switchPreset(presetId);
        (res.success ? vscode.window.showInformationMessage : vscode.window.showWarningMessage)(`Kafgir: ${res.message}`);
      } else if (selected.profileId === 'action:scan') {
        vscode.commands.executeCommand('kafgir.scanAccounts');
      } else if (selected.profileId === 'action:openDashboard') {
        vscode.commands.executeCommand('kafgir.openDashboard');
      } else if (selected.profileId === 'action:add') {
        vscode.commands.executeCommand('kafgir.addAccount');
      } else if (selected.profileId === 'action:refresh') {
        vscode.commands.executeCommand('kafgir.refreshQuotas');
      } else {
        await switchTo(selected.profileId);
      }
    })
  );

  // Command: Refresh Quotas
  context.subscriptions.push(
    vscode.commands.registerCommand('kafgir.refreshQuotas', async () => {
      vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: 'Kafgir (کفگیر): Synchronizing AI Quotas...'
        },
        async () => {
          await quotaTracker.refreshAll();
          vscode.window.showInformationMessage('Kafgir: All quotas and rate-limits refreshed.');
        }
      );
    })
  );

  // Command: Add Account — sign in through the tool itself; Kafgir saves the login.
  context.subscriptions.push(
    vscode.commands.registerCommand('kafgir.addAccount', async () => {
      const providerPick = await vscode.window.showQuickPick(
        (['claude', 'openai', 'gemini'] as const).map((provider) => ({
          label: PROVIDER_LABEL[provider],
          description: accountManager.getActiveProfile(provider)?.email
            ? `currently ${accountManager.getActiveProfile(provider)!.email}`
            : 'signed out',
          provider
        })),
        { placeHolder: 'Kafgir: Which tool do you want to add an account for?' }
      );
      if (!providerPick) return;

      const nickname = await vscode.window.showInputBox({
        prompt: 'Nickname for the new account (optional)',
        placeHolder: 'e.g. Work, Personal. Leave empty to use the account name.'
      });
      if (nickname === undefined) return;

      await accountManager.beginAddAccount(providerPick.provider, { nickname });
    })
  );

  // Command: Quick Switch Preset
  context.subscriptions.push(
    vscode.commands.registerCommand('kafgir.quickSwitchPreset', async () => {
      const presets = accountManager.getPresets();
      const items = presets.map((pr) => ({
        label: pr.name,
        description: pr.description,
        presetId: pr.id
      }));

      const pick = await vscode.window.showQuickPick(items, {
        placeHolder: 'Kafgir (کفگیر): Select All-in-One Global Preset...'
      });

      if (pick) {
        const res = await accountManager.switchPreset(pick.presetId);
        (res.success ? vscode.window.showInformationMessage : vscode.window.showWarningMessage)(`Kafgir: ${res.message}`);
      }
    })
  );

  // Command: Restart Extension Host (Hot-Reload AI Services)
  context.subscriptions.push(
    vscode.commands.registerCommand('kafgir.restartExtensionHost', async () => {
      await accountManager.restartExtensionHost();
    })
  );

  console.log('[Kafgir] Extension successfully activated.');
}

export function deactivate() {
  console.log('[Kafgir] Deactivating...');
}
