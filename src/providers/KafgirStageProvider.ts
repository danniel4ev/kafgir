import * as vscode from 'vscode';
import { AccountManager } from '../services/AccountManager';
import { QuotaTracker } from '../services/QuotaTracker';
import { getStageContent } from '../webview/getStageContent';
import { WebviewMessage } from '../types';
import { handleWebviewMessage } from './handleWebviewMessage';
import { pageAssets } from './pageAssets';

export class KafgirStageProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'kafgir.stage';
  private _view?: vscode.WebviewView;

  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly accountManager: AccountManager,
    private readonly quotaTracker: QuotaTracker
  ) {
    this.accountManager.onDidUpdate((state) => {
      if (this._view) {
        void this._view.webview.postMessage({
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
    webviewView.webview.html = getStageContent(
      JSON.stringify(state),
      pageAssets(webviewView.webview, this._extensionUri, 'stage')
    );

    webviewView.webview.onDidReceiveMessage(async (data: WebviewMessage) => {
      await handleWebviewMessage(
        data,
        (m) => this._view?.webview.postMessage(m),
        this.accountManager,
        this.quotaTracker
      );
    });
  }

  public postMessage(message: { type: string; payload?: unknown }): void {
    if (this._view) {
      void this._view.webview.postMessage(message);
    }
  }
}
