import * as vscode from 'vscode';
import { AccountManager } from '../services/AccountManager';
import { QuotaTracker } from '../services/QuotaTracker';
import { ExtensionMessage, WebviewMessage } from '../types';
import { getWebviewContent } from '../webview/getWebviewContent';
import { handleWebviewMessage } from './handleWebviewMessage';
import { pageAssets } from './pageAssets';

/** The dashboard in the sidebar. */
export class KafgirViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'kafgir.view';
  private view?: vscode.WebviewView;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly accountManager: AccountManager,
    private readonly quotaTracker: QuotaTracker,
    private readonly version: string
  ) {
    accountManager.onDidUpdate((payload) => this.postMessage({ type: 'stateUpdate', payload }));
    accountManager.onDidActivity((payload) => this.postMessage({ type: 'activityUpdate', payload }));
  }

  public resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view;
    view.webview.options = { enableScripts: true, localResourceRoots: [this.extensionUri] };
    view.webview.html = getWebviewContent(JSON.stringify(this.accountManager.getAppState()), {
      assets: pageAssets(view.webview, this.extensionUri, 'dashboard'),
      version: this.version,
      sidebar: true
    });
    view.webview.onDidReceiveMessage((msg: WebviewMessage) =>
      handleWebviewMessage(msg, (m) => this.postMessage(m), this.accountManager, this.quotaTracker)
    );
  }

  public postMessage(message: ExtensionMessage): void {
    void this.view?.webview.postMessage(message);
  }
}
