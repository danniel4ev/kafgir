import * as vscode from 'vscode';
import { AccountManager } from '../services/AccountManager';
import { QuotaTracker } from '../services/QuotaTracker';
import { ExtensionMessage, WebviewMessage } from '../types';
import { getStageContent } from '../webview/getStageContent';
import { handleWebviewMessage } from './handleWebviewMessage';
import { pageAssets } from './pageAssets';

/** The companions' Stage in the bottom panel. */
export class KafgirStageProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'kafgir.stage';
  private view?: vscode.WebviewView;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly accountManager: AccountManager,
    private readonly quotaTracker: QuotaTracker
  ) {
    accountManager.onDidUpdate((payload) => this.postMessage({ type: 'stateUpdate', payload }));
  }

  public resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view;
    view.webview.options = { enableScripts: true, localResourceRoots: [this.extensionUri] };
    view.webview.html = getStageContent(
      JSON.stringify(this.accountManager.getAppState()),
      pageAssets(view.webview, this.extensionUri, 'stage')
    );
    view.webview.onDidReceiveMessage((msg: WebviewMessage) =>
      handleWebviewMessage(msg, (m) => this.postMessage(m), this.accountManager, this.quotaTracker)
    );
  }

  public postMessage(message: ExtensionMessage): void {
    void this.view?.webview.postMessage(message);
  }
}
