import * as vscode from 'vscode';
import { AccountManager } from '../services/AccountManager';
import { QuotaTracker } from '../services/QuotaTracker';
import { getWebviewContent } from '../webview/getWebviewContent';
import { WebviewMessage } from '../types';
import { handleWebviewMessage } from './handleWebviewMessage';

export class KafgirViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'kafgir.view';
  private _view?: vscode.WebviewView;

  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly accountManager: AccountManager,
    private readonly quotaTracker: QuotaTracker
  ) {
    this.accountManager.onDidUpdate((state) => {
      if (this._view) {
        this._view.webview.postMessage({
          type: 'telemetryUpdate',
          payload: state
        });
      }
    });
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
    webviewView.webview.html = getWebviewContent(JSON.stringify(state), false);

    webviewView.webview.onDidReceiveMessage(async (data: WebviewMessage) => {
      await this.handleMessage(data);
    });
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
