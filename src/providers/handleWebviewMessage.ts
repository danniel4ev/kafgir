import * as vscode from 'vscode';
import { AccountManager } from '../services/AccountManager';
import { QuotaTracker } from '../services/QuotaTracker';
import { openProject } from '../services/agentPanels';
import { UsageLedger } from '../services/UsageLedger';
import { saveRecap } from './saveRecap';
import { AIProvider, ExtensionMessage, WebviewMessage } from '../types';

const PROVIDERS: AIProvider[] = ['openai', 'gemini', 'claude'];
/** Read on demand, and shared so the sidebar and dashboard don't each parse the logs. */
const usageLedger = new UsageLedger();
const isProvider = (v: unknown): v is AIProvider => PROVIDERS.includes(v as AIProvider);

/** Shared by the sidebar view and the full dashboard panel. */
export async function handleWebviewMessage(
  msg: WebviewMessage,
  post: (m: ExtensionMessage) => void,
  accountManager: AccountManager,
  quotaTracker: QuotaTracker
): Promise<void> {
  const sendTelemetry = () => post({ type: 'telemetryUpdate', payload: accountManager.getTelemetryState() });

  switch (msg.type) {
    case 'ready':
      sendTelemetry();
      break;

    case 'scanAccounts': {
      const res = await accountManager.syncAll();
      await quotaTracker.refreshAll();
      sendTelemetry();
      post({ type: 'scanSuccess', payload: { message: `Found ${res.count} signed-in account(s).` } });
      break;
    }

    case 'switchAccount': {
      const res = await accountManager.switchAccount(msg.payload?.profileId);
      sendTelemetry();
      if (res.success) {
        post({ type: 'switchSuccess', payload: { message: res.message } });
      } else if (res.requiresAuth && res.profile) {
        post({ type: 'notification', payload: { message: res.message, icon: '⚠️' } });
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
      sendTelemetry();
      break;
    }

    case 'signIn': {
      const profile = accountManager.getProfile(msg.payload?.profileId);
      if (!profile) break;
      await accountManager.beginAddAccount(profile.provider, { profileId: profile.id });
      sendTelemetry();
      break;
    }

    case 'cancelLogin': {
      if (isProvider(msg.payload?.provider)) await accountManager.cancelLogin(msg.payload.provider);
      sendTelemetry();
      break;
    }

    case 'deleteProfile': {
      const res = await accountManager.deleteProfile(msg.payload?.profileId);
      sendTelemetry();
      post({ type: 'notification', payload: { message: res.message, icon: res.success ? '🗑️' : '⚠️' } });
      break;
    }

    case 'updateProfile': {
      accountManager.updateProfile(msg.payload?.id, msg.payload?.updates ?? {});
      sendTelemetry();
      break;
    }

    case 'switchPreset': {
      const res = await accountManager.switchPreset(msg.payload?.presetId);
      sendTelemetry();
      post({ type: res.success ? 'switchSuccess' : 'notification', payload: { message: res.message, icon: '⚠️' } });
      break;
    }

    case 'refreshQuotas':
      await Promise.all([
        quotaTracker.refreshAll(),
        vscode.commands.executeCommand('kafgir.refreshSkills').then(undefined, () => undefined)
      ]);
      sendTelemetry();
      break;

    case 'enableClaudeLiveUsage':
      await vscode.commands.executeCommand('kafgir.enableClaudeLiveUsage');
      break;

    case 'restartExtensionHost':
      await accountManager.restartExtensionHost();
      break;

    case 'openExternalUrl':
      if (typeof msg.payload?.url === 'string' && /^https:\/\//.test(msg.payload.url)) {
        vscode.env.openExternal(vscode.Uri.parse(msg.payload.url));
      }
      break;

    case 'loadUsage':
      post({ type: 'usageReport', payload: await usageLedger.report() });
      break;

    case 'openProject':
      if (isProvider(msg.payload?.provider)) {
        await openProject(accountManager.getTelemetryState(), msg.payload.provider, String(msg.payload.id));
      }
      break;

    case 'handoff':
      await vscode.commands.executeCommand('kafgir.handoff', isProvider(msg.payload?.provider) ? msg.payload.provider : undefined);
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

    case 'openStage':
      await vscode.commands.executeCommand('kafgir.openStage');
      break;
  }
}
