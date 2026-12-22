import * as vscode from 'vscode';
import { AccountManager } from '../services/AccountManager';
import { QuotaTracker } from '../services/QuotaTracker';
import { ExtensionMessage, WebviewMessage } from '../types';
import { getWebviewContent } from '../webview/getWebviewContent';
import { handleWebviewMessage } from './handleWebviewMessage';
import { pageAssets } from './pageAssets';

/** The dashboard in an editor tab. There is at most one per window. */
export class KafgirPanel {
  public static currentPanel: KafgirPanel | undefined;
  private static readonly viewType = 'kafgir.dashboardPanel';

  private readonly disposables: vscode.Disposable[] = [];
  /** Messages sent before the page could listen. */
  private waiting?: ExtensionMessage[] = [];

  public static createOrShow(
    extensionUri: vscode.Uri,
    accountManager: AccountManager,
    quotaTracker: QuotaTracker,
    version: string
  ): KafgirPanel {
    const column = vscode.window.activeTextEditor?.viewColumn;
    if (KafgirPanel.currentPanel) {
      KafgirPanel.currentPanel.panel.reveal(column);
      return KafgirPanel.currentPanel;
    }
    const panel = vscode.window.createWebviewPanel(KafgirPanel.viewType, 'Kafgir', column ?? vscode.ViewColumn.One, {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: [extensionUri]
    });
    KafgirPanel.currentPanel = new KafgirPanel(panel, extensionUri, accountManager, quotaTracker, version);
    return KafgirPanel.currentPanel;
  }

  private constructor(
    private readonly panel: vscode.WebviewPanel,
    extensionUri: vscode.Uri,
    accountManager: AccountManager,
    quotaTracker: QuotaTracker,
    version: string
  ) {
    const { webview } = panel;
    webview.html = getWebviewContent(JSON.stringify(accountManager.getAppState()), {
      assets: pageAssets(webview, extensionUri, 'dashboard'),
      version
    });
    this.disposables.push(
      panel.onDidDispose(() => this.dispose()),
      accountManager.onDidUpdate((payload) => void webview.postMessage({ type: 'stateUpdate', payload })),
      accountManager.onDidActivity((payload) => this.postMessage({ type: 'activityUpdate', payload })),
      webview.onDidReceiveMessage(async (msg: WebviewMessage) => {
        if (msg.type === 'ready') this.flush();
        await handleWebviewMessage(msg, (m) => void webview.postMessage(m), accountManager, quotaTracker);
      })
    );
  }

  public postMessage(message: ExtensionMessage): void {
    if (this.waiting) this.waiting.push(message);
    else void this.panel.webview.postMessage(message);
  }

  private flush(): void {
    const waiting = this.waiting ?? [];
    this.waiting = undefined;
    waiting.forEach((m) => this.postMessage(m));
  }

  private dispose(): void {
    KafgirPanel.currentPanel = undefined;
    this.disposables.forEach((d) => d.dispose());
  }
}
