import * as vscode from 'vscode';
import { availableTools, focusTool, isInside } from '../services/agentPanels';
import { recentSessions, RecentSession, saveHandoff, writeHandoff } from '../services/Handoff';
import { duration } from '../shared/forecast';
import { TOOL_NAME } from '../shared/providers';
import { AIProvider } from '../types';

/** Picks a recent session, writes its notes, and offers to continue in another tool. */
export async function handOff(dir: string, from?: AIProvider): Promise<void> {
  const all = await recentSessions();
  const sessions = all.filter((s) => !from || s.provider === from);
  if (!sessions.length) {
    vscode.window.showInformationMessage(
      `Kafgir: No ${from ? `${TOOL_NAME[from]} ` : ''}sessions from the last 24 hours to hand off.`
    );
    return;
  }
  const folders = (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.fsPath);
  const here = (s: RecentSession) => folders.some((f) => s.cwd && isInside(s.cwd, f));
  const pick = await vscode.window.showQuickPick(
    [...sessions.filter(here), ...sessions.filter((s) => !here(s))].map((session) => ({
      label: session.title,
      description: `${TOOL_NAME[session.provider]}, ${duration(Date.now() - session.at)} ago${here(session) ? ', this project' : ''}`,
      detail: session.asked ? `Last asked: ${session.asked.slice(0, 120)}` : session.cwd,
      session
    })),
    { title: 'Hand off a task', placeHolder: 'Which session should another tool take over?', matchOnDescription: true, matchOnDetail: true }
  );
  if (!pick) return;

  const text = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: 'Kafgir: Writing the handoff…' },
    () => writeHandoff(pick.session)
  );
  if (!text) {
    vscode.window.showWarningMessage('Kafgir: That session has no messages to hand off yet.');
    return;
  }
  const file = saveHandoff(dir, text, pick.session);
  await vscode.env.clipboard.writeText(text);
  await vscode.window.showTextDocument(vscode.Uri.file(file), { preview: true });

  const others = (await availableTools()).filter((t) => t !== pick.session.provider);
  const button = (t: AIProvider) => `Open ${TOOL_NAME[t]}`;
  const choice = await vscode.window.showInformationMessage(
    'Kafgir: Handoff copied. Look it over for anything private, then paste it into the tool that takes over.',
    ...others.map(button)
  );
  const next = others.find((t) => button(t) === choice);
  if (next) await focusTool(next);
}
