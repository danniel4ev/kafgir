import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { AccountManager } from '../services/AccountManager';
import * as claudeStatusLine from '../services/auth/claudeStatusLine';
import { QuotaTracker } from '../services/QuotaTracker';

const ASKED = 'kafgir.claudeLiveUsagePrompted';

/**
 * Claude's usage API rate-limits hard, so (with consent) Kafgir reads the limits Claude Code
 * itself passes to its status line.
 */
export function registerClaudeLiveUsage(
  context: vscode.ExtensionContext,
  accountManager: AccountManager,
  quotaTracker: QuotaTracker
): void {
  const refresh = () => void quotaTracker.refreshProvider('claude').catch(() => undefined);

  const turn = async (on: boolean) => {
    try {
      if (on) await claudeStatusLine.install();
      else await claudeStatusLine.uninstall();
    } catch (err: any) {
      vscode.window.showErrorMessage(`Kafgir: Couldn't update Claude Code's status line: ${err?.message ?? err}`);
      return;
    }
    await context.globalState.update(ASKED, true);
    accountManager.refreshViews();
    refresh();
    vscode.window.showInformationMessage(
      on
        ? 'Kafgir: Live Claude usage is on. Numbers update whenever Claude Code is in use.'
        : 'Kafgir: Live Claude usage is off. Your previous status line was restored.'
    );
  };
  context.subscriptions.push(
    vscode.commands.registerCommand('kafgir.enableClaudeLiveUsage', () => turn(true)),
    vscode.commands.registerCommand('kafgir.disableClaudeLiveUsage', () => turn(false))
  );

  watchStatusFile(context, refresh);

  if (accountManager.getActiveProfile('claude') && !claudeStatusLine.isInstalled() && !context.globalState.get(ASKED)) {
    void vscode.window
      .showInformationMessage(
        "Kafgir: Claude's usage API is rate-limited, so its numbers can lag. Read live usage from Claude Code's status line instead? This adds a small script to ~/.claude/settings.json; an existing status line keeps working.",
        'Enable',
        'Not now'
      )
      .then(async (choice) => {
        if (choice === 'Enable') await turn(true);
        else if (choice === 'Not now') await context.globalState.update(ASKED, true);
      });
  }
}

/** Picks up what the status-line script writes within a couple of seconds. */
function watchStatusFile(context: vscode.ExtensionContext, onChange: () => void): void {
  const file = claudeStatusLine.statusFile();
  let debounce: NodeJS.Timeout | undefined;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const watcher = fs.watch(path.dirname(file), (_event, name) => {
      if (String(name) !== path.basename(file)) return;
      clearTimeout(debounce);
      debounce = setTimeout(onChange, 1500);
    });
    context.subscriptions.push({
      dispose: () => {
        watcher.close();
        clearTimeout(debounce);
      }
    });
  } catch {
    /* polling still picks it up */
  }
}
