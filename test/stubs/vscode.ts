/** Just enough of the VS Code API for the services to run under `node --test`. */
export class EventEmitter<T> {
  private listeners: ((e: T) => void)[] = [];
  event = (fn: (e: T) => void) => {
    this.listeners.push(fn);
    return { dispose: () => undefined };
  };
  fire(e: T): void {
    for (const l of this.listeners) l(e);
  }
  dispose(): void {
    this.listeners = [];
  }
}
const nothing = async () => undefined;
export const window = {
  state: { focused: true },
  showInformationMessage: nothing,
  showWarningMessage: nothing,
  showErrorMessage: nothing,
  createStatusBarItem: () => ({ show: () => undefined, dispose: () => undefined })
};
export const workspace = {
  getConfiguration: (section = '') => ({
    get: (_k: string, fallback: unknown) => fallback,
    inspect: (k: string) => ({ globalValue: settings[`${section}.${k}`] }),
    update: async (k: string, v: unknown) => void (settings[`${section}.${k}`] = v)
  }),
  onDidChangeConfiguration: () => ({ dispose: () => undefined }),
  onDidChangeTextDocument: () => ({ dispose: () => undefined })
};
/** What a test pretends is in settings.json, by full key. */
export const settings: Record<string, unknown> = {};
export const extensions = { getExtension: (_id: string): unknown => undefined };
export const commands = { getCommands: async () => [], executeCommand: nothing };
export const StatusBarAlignment = { Left: 1, Right: 2 };
export const ConfigurationTarget = { Global: 1, Workspace: 2, WorkspaceFolder: 3 };
export const QuickPickItemKind = { Separator: -1, Default: 0 };
export class ThemeColor {
  constructor(readonly id: string) {}
}
export class MarkdownString {
  constructor(readonly value: string) {}
}
export const ProgressLocation = { Notification: 15 };
export const ExtensionMode = { Production: 1, Development: 2, Test: 3 };
export const Uri = { file: (fsPath: string) => ({ fsPath }) };
