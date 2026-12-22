import * as vscode from 'vscode';
import { AccountManager } from '../services/AccountManager';
import { QuotaTracker } from '../services/QuotaTracker';
import { getWebviewContent } from '../webview/getWebviewContent';
import { WebviewMessage } from '../types';
import { handleWebviewMessage } from './handleWebviewMessage';
import { pageAssets } from './pageAssets';

export class KafgirViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'kafgir.view';
  private _view?: vscode.WebviewView;

  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly accountManager: AccountManager,
    private readonly quotaTracker: QuotaTracker,
    private readonly version: string
  ) {
    this.accountManager.onDidUpdate((state) => {
      if (this._view) {
        this._view.webview.postMessage({
          type: 'telemetryUpdate',
          payload: state
        });
      }
    });
    this.accountManager.onDidActivity((payload) => this.postMessage({ type: 'activityUpdate', payload }));
  }

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ): void {
    this._view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri]
    };

    const state = this.accountManager.getTelemetryState();
    webviewView.webview.html = getWebviewContent(JSON.stringify(state), {
      assets: pageAssets(webviewView.webview, this._extensionUri, 'dashboard'),
      version: this.version,
      sidebar: true
    });

    webviewView.webview.onDidReceiveMessage(async (data: WebviewMessage) => {
      await this.handleMessage(data);
    });
  }

  public postMessage(message: { type: string; payload?: unknown }): void {
    if (this._view) {
      void this._view.webview.postMessage(message);
    }
  }

  private sendTelemetry(): void {
    if (this._view) {
      this._view.webview.postMessage({
        type: 'telemetryUpdate',
        payload: this.accountManager.getTelemetryState()
      });
    }
  }

  private async handleMessage(msg: WebviewMessage): Promise<void> {
    await handleWebviewMessage(msg, (m) => this._view?.webview.postMessage(m), this.accountManager, this.quotaTracker);
  }
}
