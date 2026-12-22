import * as path from 'path';
import * as vscode from 'vscode';
import { AccountCommands } from './commands/accounts';
import { registerClaudeLiveUsage } from './commands/claudeLiveUsage';
import { handOff } from './commands/handoff';
import { KafgirPanel } from './providers/KafgirPanel';
import { KafgirStageProvider } from './providers/KafgirStageProvider';
import { KafgirViewProvider } from './providers/KafgirViewProvider';
import { AccountManager } from './services/AccountManager';
import { Claims } from './services/Claims';
import { CompanionController } from './services/CompanionController';
import { CompanionProgress } from './services/CompanionProgress';
import { QuotaAlerts } from './services/QuotaAlerts';
import { QuotaTracker } from './services/QuotaTracker';
import { SkillTracker } from './services/SkillTracker';
import { StatusBarManager } from './services/StatusBarManager';
import { TurnNotifier } from './services/TurnNotifier';
import { AIProvider, ExtensionMessage } from './types';

/** Markers that keep several windows from saying the same thing are kept this long. */
const CLAIM_TTL_MS = 14 * 24 * 3_600_000;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const version: string = context.extension.packageJSON.version;
  const command = vscode.commands.registerCommand;

  const accountManager = new AccountManager(context);
  context.subscriptions.push(accountManager);
  try {
    await accountManager.initialize();
  } catch (err) {
    console.error('[Kafgir] Initialization failed:', err);
  }
  const inDataDir = (name: string) => path.join(accountManager.getDataDir(), name);

  const quotaTracker = new QuotaTracker(accountManager);
  quotaTracker.start();
  const skillTracker = new SkillTracker(accountManager);
  skillTracker.start();
  context.subscriptions.push({ dispose: () => quotaTracker.stop() }, { dispose: () => skillTracker.stop() });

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

  registerClaudeLiveUsage(context, accountManager, quotaTracker);
  const accounts = new AccountCommands(accountManager, quotaTracker);

  // Low-quota warnings, and word when an agent finishes or needs you.
  const claims = new Claims(inDataDir('claims'));
  claims.prune(CLAIM_TTL_MS);
  const quotaAlerts = new QuotaAlerts(claims, (id) => accounts.switchTo(id));
  const companions = new CompanionController(new CompanionProgress(inDataDir('companions.json'), claims));
  const turnNotifier = new TurnNotifier(claims, (e) => {
    companions.notifyTurn(e).catch((err) => console.error('[Kafgir] Could not save companion progress:', err));
  });
  accountManager.setCompanionProvider(() => companions.getState());
  companions.sync(accountManager.getAppState());
  context.subscriptions.push(
    companions,
    turnNotifier,
    accountManager.onDidUpdate((state) => {
      quotaAlerts.check(state);
      turnNotifier.observe(state);
    }),
    vscode.window.onDidChangeWindowState((w) => {
      if (w.focused) quotaAlerts.check(accountManager.getAppState());
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('kafgir.fieryIntensity')) accountManager.refreshViews();
    }),
    new StatusBarManager(accountManager)
  );

  const sidebar = new KafgirViewProvider(context.extensionUri, accountManager, quotaTracker, version);
  const stage = new KafgirStageProvider(context.extensionUri, accountManager, quotaTracker);
  const openDashboard = () => KafgirPanel.createOrShow(context.extensionUri, accountManager, quotaTracker, version);
  const openPlan = () => openDashboard().postMessage({ type: 'openPlan' });
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(KafgirViewProvider.viewType, sidebar),
    vscode.window.registerWebviewViewProvider(KafgirStageProvider.viewType, stage),
    accountManager.onDidUpdate((state) => companions.sync(state)),
    accountManager.onDidSwitch((provider) => companions.notifySwitch(provider)),
    companions.onDidUpdate(() => accountManager.refreshViews()),
    companions.onDidEvent((payload) => {
      const message: ExtensionMessage = { type: 'companionEvent', payload };
      for (const view of [sidebar, stage, KafgirPanel.currentPanel]) view?.postMessage(message);
    })
  );

  context.subscriptions.push(
    command('kafgir.openDashboard', () => void openDashboard()),
    command('kafgir.openPlan', openPlan),
    command('kafgir.weeklyRecap', () => openDashboard().postMessage({ type: 'openRecap' })),
    command('kafgir.openStage', () => vscode.commands.executeCommand('workbench.view.extension.kafgir-stage-panel')),

    command('kafgir.switchAccount', () => accounts.pick()),
    command('kafgir.quickSwitchPreset', () => accounts.pickPreset()),
    command('kafgir.addAccount', () => accounts.add()),
    command('kafgir.recommendAccount', () => accounts.recommend(openPlan)),
    command('kafgir.scanAccounts', () => accounts.scan()),
    command('kafgir.refreshQuotas', () => accounts.refresh()),
    command('kafgir.handoff', (from?: AIProvider) => handOff(inDataDir('handoffs'), from)),
    command('kafgir.restartExtensionHost', () => accountManager.restartExtensionHost()),

    command('kafgir.pickCompanion', () => companions.pickCompanion()),
    command('kafgir.cycleCompanion', () => companions.cycleCompanion()),
    command('kafgir.pickOutfit', () => companions.pickOutfit()),

    // Not in the Command Palette: sent by the views.
    command('kafgir.refreshSkills', () => skillTracker.refresh()),
    command('kafgir.companionInteract', () => companions.notifyInteract())
  );
}

export function deactivate(): void {
  // Everything is disposed through context.subscriptions.
}
