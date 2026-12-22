import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { localDate } from '../shared/progress';

const MAX_BYTES = 10 * 1024 * 1024;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** The image a page sent, or undefined if it isn't a PNG of a sensible size. */
export function decodePng(dataUrl: unknown): Buffer | undefined {
  const base64 = typeof dataUrl === 'string' && /^data:image\/png;base64,([A-Za-z0-9+/]+=*)$/.exec(dataUrl)?.[1];
  if (!base64 || base64.length > MAX_BYTES * 1.4) return undefined;
  const bytes = Buffer.from(base64, 'base64');
  return bytes.subarray(0, PNG.length).equals(PNG) ? bytes : undefined;
}

export async function saveRecap(dataUrl: unknown): Promise<void> {
  const bytes = decodePng(dataUrl);
  if (!bytes) {
    vscode.window.showErrorMessage("Kafgir: Couldn't save the recap: the image didn't come through.");
    return;
  }
  const target = await vscode.window.showSaveDialog({
    defaultUri: vscode.Uri.file(path.join(os.homedir(), 'Downloads', `kafgir-week-${localDate(new Date())}.png`)),
    filters: { 'PNG image': ['png'] }
  });
  if (!target) return;
  try {
    await vscode.workspace.fs.writeFile(target, bytes);
  } catch (err: any) {
    vscode.window.showErrorMessage(`Kafgir: Couldn't save the recap: ${err?.message ?? err}`);
    return;
  }
  const pick = await vscode.window.showInformationMessage('Kafgir: Recap saved.', 'Show File');
  if (pick) await vscode.commands.executeCommand('revealFileInOS', target);
}
