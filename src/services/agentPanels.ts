import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { TOOL_NAME } from '../shared/forecast';
import { AIProvider, TelemetryState } from '../types';

/** What brings each tool's panel to the front, best first. */
const FOCUS: Record<AIProvider, string[]> = {
  claude: ['claude-vscode.sidebar.open', 'claude-vscode.focus'],
  openai: ['chatgpt.openSidebar'],
  gemini: ['antigravity.panel.focus', 'antigravity.toggleChatFocus']
};

export async function availableTools(): Promise<AIProvider[]> {
  const known = new Set(await vscode.commands.getCommands(true));
  return (Object.keys(FOCUS) as AIProvider[]).filter((p) => FOCUS[p].some((c) => known.has(c)));
}

/** Shows a tool's panel in this window. */
export async function focusTool(provider: AIProvider): Promise<void> {
  const known = new Set(await vscode.commands.getCommands(true));
  const command = FOCUS[provider].find((c) => known.has(c));
  if (command) await vscode.commands.executeCommand(command);
  else void vscode.window.showInformationMessage(`Kafgir: ${TOOL_NAME[provider]} isn't running as an extension in this window.`);
}

export const isInside = (dir: string, folder: string): boolean => {
  const rel = path.relative(folder, dir);
  return !rel || (!path.isAbsolute(rel) && rel.split(path.sep)[0] !== '..');
};

/** Goes to where an agent is working: its panel when the project is open here, its own window otherwise. */
export async function openProject(state: TelemetryState, provider: AIProvider, id: string): Promise<void> {
  // The page only names a session; the folder always comes from what Kafgir itself found.
  const turn = state.skills?.[provider]?.turns?.find((t) => t.id === id);
  if (!turn) return;
  const here = (vscode.workspace.workspaceFolders ?? []).some((f) => turn.cwd && isInside(turn.cwd, f.uri.fsPath));
  if (here || !turn.cwd) return focusTool(provider);
  if (!fs.existsSync(turn.cwd)) {
    void vscode.window.showWarningMessage(`Kafgir: ${turn.cwd} doesn't exist any more.`);
    return;
  }
  await vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(turn.cwd), { forceNewWindow: true });
}
