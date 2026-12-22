import * as vscode from 'vscode';
import { AccountManager } from '../services/AccountManager';
import { QuotaTracker } from '../services/QuotaTracker';
import { getWebviewContent } from '../webview/getWebviewContent';
import { WebviewMessage } from '../types';
import { handleWebviewMessage } from './handleWebviewMessage';
import { pageAssets } from './pageAssets';

export class KafgirPanel {
  public static currentPanel: KafgirPanel | undefined;
  public static readonly viewType = 'kafgir.dashboardPanel';

  private readonly _panel: vscode.WebviewPanel;
  private readonly _extensionUri: vscode.Uri;
  private _disposables: vscode.Disposable[] = [];
  /** Messages sent before the page could listen. */
  private _waiting?: { type: string; payload?: unknown }[] = [];

  public static createOrShow(
    extensionUri: vscode.Uri,
    accountManager: AccountManager,
    quotaTracker: QuotaTracker,
    version: string
  ): KafgirPanel {
    const column = vscode.window.activeTextEditor
      ? vscode.window.activeTextEditor.viewColumn
      : undefined;

    if (KafgirPanel.currentPanel) {
      KafgirPanel.currentPanel._panel.reveal(column);
      return KafgirPanel.currentPanel;
    }

    const panel = vscode.window.createWebviewPanel(
      KafgirPanel.viewType,
      'Kafgir (کفگیر) // Command Center',
      column || vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [extensionUri]
      }
    );

    KafgirPanel.currentPanel = new KafgirPanel(panel, extensionUri, accountManager, quotaTracker, version);
    return KafgirPanel.currentPanel;
  }

  private constructor(
    panel: vscode.WebviewPanel,
    extensionUri: vscode.Uri,
    private readonly accountManager: AccountManager,
    private readonly quotaTracker: QuotaTracker,
    private readonly version: string
  ) {
    this._panel = panel;
    this._extensionUri = extensionUri;

    this.update();

    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

    this.accountManager.onDidUpdate((state) => {
      this._panel.webview.postMessage({
        type: 'telemetryUpdate',
        payload: state
      });
    }, null, this._disposables);

    this.accountManager.onDidActivity(
      (payload) => this.postMessage({ type: 'activityUpdate', payload }),
      null,
      this._disposables
    );

    this._panel.webview.onDidReceiveMessage(
      async (data: WebviewMessage) => {
        await this.handleMessage(data);
      },
      null,
      this._disposables
    );
  }

  private update(): void {
    const state = this.accountManager.getTelemetryState();
    this._panel.webview.html = getWebviewContent(JSON.stringify(state), {
      assets: pageAssets(this._panel.webview, this._extensionUri, 'dashboard'),
      version: this.version
    });
  }

  public postMessage(message: { type: string; payload?: unknown }): void {
    if (this._waiting) this._waiting.push(message);
    else void this._panel.webview.postMessage(message);
  }

  private sendTelemetry(): void {
    this._panel.webview.postMessage({
      type: 'telemetryUpdate',
      payload: this.accountManager.getTelemetryState()
    });
  }

  private async handleMessage(msg: WebviewMessage): Promise<void> {
    if (msg.type === 'ready') {
      const waiting = this._waiting ?? [];
      this._waiting = undefined;
      waiting.forEach((m) => this.postMessage(m));
    }
    await handleWebviewMessage(msg, (m) => this._panel.webview.postMessage(m), this.accountManager, this.quotaTracker);
  }

  public dispose(): void {
    KafgirPanel.currentPanel = undefined;
    this._panel.dispose();
    while (this._disposables.length) {
      const x = this._disposables.pop();
      if (x) {
        x.dispose();
      }
    }
  }
}
