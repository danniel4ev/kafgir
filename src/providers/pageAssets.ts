import * as vscode from 'vscode';
import { PageAssets } from '../webview/page';

export function pageAssets(webview: vscode.Webview, extensionUri: vscode.Uri, page: 'dashboard' | 'stage'): PageAssets {
  const url = (file: string) => webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'dist', 'webview', file)).toString();
  return { script: url(`${page}.js`), style: url(`${page}.css`), source: webview.cspSource };
}
