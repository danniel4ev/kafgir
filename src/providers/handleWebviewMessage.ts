import * as vscode from 'vscode';
import { AccountManager } from '../services/AccountManager';
import { QuotaTracker } from '../services/QuotaTracker';
import { openProject } from '../services/agentPanels';
import { UsageLedger } from '../services/UsageLedger';
import { saveRecap } from './saveRecap';
import { isProvider } from '../shared/providers';
import { ExtensionMessage, WebviewMessage } from '../types';

/** Read on demand, and shared so the sidebar and dashboard don't each parse the logs. */
const usageLedger = new UsageLedger();

/** Shared by the sidebar, the dashboard and the Stage. */
export async function handleWebviewMessage(
  msg: WebviewMessage,
  post: (m: ExtensionMessage) => void,
  accountManager: AccountManager,
  quotaTracker: QuotaTracker
): Promise<void> {
  const sendState = () => post({ type: 'stateUpdate', payload: accountManager.getAppState() });

  switch (msg.type) {
    case 'ready':
      sendState();
      break;

    case 'scanAccounts': {
      const res = await accountManager.syncAll();
      await quotaTracker.refreshAll();
      sendState();
      post({ type: 'scanSuccess', payload: { message: `Found ${res.count} signed-in ${res.count === 1 ? 'account' : 'accounts'}.` } });
      break;
    }

    case 'switchAccount': {
      const res = await accountManager.switchAccount(msg.payload?.profileId);
      sendState();
      if (res.success) {
        post({ type: 'switchSuccess', payload: { message: res.message } });
      } else if (res.requiresAuth && res.profile) {
        post({ type: 'notification', payload: { message: res.message } });
        const pick = await vscode.window.showWarningMessage(`Kafgir: ${res.message}`, 'Sign In');
        if (pick === 'Sign In') {
          await accountManager.beginAddAccount(res.profile.provider, { profileId: res.profile.id });
        }
      } else {
        post({ type: 'switchError', payload: { message: res.message } });
        vscode.window.showErrorMessage(`Kafgir: ${res.message}`);
      }
      break;
    }

    case 'addAccount': {
      if (!isProvider(msg.payload?.provider)) break;
      await accountManager.beginAddAccount(msg.payload.provider, { nickname: msg.payload?.name });
      sendState();
      break;
    }

    case 'signIn': {
      const profile = accountManager.getProfile(msg.payload?.profileId);
      if (!profile) break;
      await accountManager.beginAddAccount(profile.provider, { profileId: profile.id });
      sendState();
      break;
    }

    case 'cancelLogin': {
      if (isProvider(msg.payload?.provider)) await accountManager.cancelLogin(msg.payload.provider);
      sendState();
      break;
    }

    case 'deleteProfile': {
      const res = await accountManager.deleteProfile(msg.payload?.profileId);
      sendState();
      post({ type: 'notification', payload: { message: res.message } });
      break;
    }

    case 'refreshQuotas':
      await Promise.all([
        quotaTracker.refreshAll(),
        vscode.commands.executeCommand('kafgir.refreshSkills').then(undefined, () => undefined)
      ]);
      sendState();
      break;

    case 'enableClaudeLiveUsage':
      await vscode.commands.executeCommand('kafgir.enableClaudeLiveUsage');
      break;

    case 'restartExtensionHost':
      await accountManager.restartExtensionHost();
      break;

    case 'loadUsage':
      post({ type: 'usageReport', payload: await usageLedger.report() });
      break;

    case 'openProject':
      if (isProvider(msg.payload?.provider)) {
        await openProject(accountManager.getAppState(), msg.payload.provider, String(msg.payload.id));
      }
      break;

    case 'handoff':
      await vscode.commands.executeCommand('kafgir.handoff', isProvider(msg.payload?.provider) ? msg.payload.provider : undefined);
      break;

    case 'presets':
      await vscode.commands.executeCommand('kafgir.quickSwitchPreset');
      break;

    case 'saveRecap':
      await saveRecap(msg.payload?.png);
      break;

    case 'pickOutfit':
      await vscode.commands.executeCommand('kafgir.pickOutfit');
      break;

    case 'toggleSound':
      await vscode.workspace
        .getConfiguration('kafgir')
        .update('soundEffects', !!msg.payload?.enabled, vscode.ConfigurationTarget.Global);
      break;

    case 'cycleCompanion':
      await vscode.commands.executeCommand('kafgir.cycleCompanion');
      break;

    case 'pickCompanion':
      await vscode.commands.executeCommand('kafgir.pickCompanion');
      break;

    case 'companionInteract':
      await vscode.commands.executeCommand('kafgir.companionInteract');
      break;
  }
}
