import * as vscode from 'vscode';
import { duration } from '../shared/forecast';
import { TOOL_NAME } from '../shared/providers';
import { AgentTurn, AIProvider, AppState } from '../types';
import { run } from './auth/fsUtil';
import { Claims } from './Claims';

/** A pause this short is a gap between two turns, or a prompt answered straight away. */
const SETTLE_MS = 3000;
/** Windows notice the same event within a few seconds of each other. */
const SAME_EVENT_MS = 20_000;

export type TurnEvent = { kind: 'done' | 'waiting'; provider: AIProvider; id: string; label: string; tookMs: number; reason?: string };

/** Turns session states into "it finished" and "it needs you", ignoring blips. */
export class TurnWatcher {
  private seen = new Map<string, { since: number; state: AgentTurn['state']; timer?: NodeJS.Timeout }>();

  constructor(private onEvent: (e: TurnEvent) => void, private settleMs = SETTLE_MS) {}

  public observe(skills: AppState['skills'], now = Date.now()): void {
    const open = new Set<string>();
    for (const [provider, report] of Object.entries(skills ?? {}) as [AIProvider, { turns?: AgentTurn[] }][]) {
      for (const turn of report?.turns ?? []) {
        const key = `${provider}:${turn.id}`;
        open.add(key);
        const cur = this.seen.get(key);
        if (cur?.state === turn.state) continue;
        clearTimeout(cur?.timer);
        if (turn.state === 'working') {
          // Coming back from a question or a blip continues the same turn.
          this.seen.set(key, { since: cur?.since ?? now, state: 'working' });
          continue;
        }
        if (!cur || turn.state === 'stalled') {
          this.seen.delete(key); // never seen working, or abandoned: nothing to announce
          continue;
        }
        cur.state = turn.state;
        cur.timer = setTimeout(() => {
          if (turn.state === 'idle') this.seen.delete(key);
          this.onEvent({
            kind: turn.state === 'idle' ? 'done' : 'waiting',
            provider,
            id: turn.id,
            label: turn.label,
            tookMs: now - cur.since,
            reason: turn.waitingFor
          });
        }, this.settleMs);
      }
    }
    for (const [key, cur] of this.seen) {
      if (open.has(key)) continue;
      clearTimeout(cur.timer);
      this.seen.delete(key); // session closed
    }
  }

  public dispose(): void {
    for (const cur of this.seen.values()) clearTimeout(cur.timer);
    this.seen.clear();
  }
}

export function describeTurn(e: TurnEvent): { title: string; body: string } {
  const tool = TOOL_NAME[e.provider];
  if (e.kind === 'done') return { title: `${tool} is done`, body: `${e.label} · took ${duration(e.tookMs)}` };
  const why = e.reason === 'permission prompt' ? 'needs your approval' : e.reason === 'input needed' ? 'has a question' : 'is waiting for you';
  return { title: `${tool} ${why}`, body: e.label };
}

/** Tells you when an agent finishes a long turn or needs you, by default only while you're in another app. */
export class TurnNotifier implements vscode.Disposable {
  private watcher = new TurnWatcher((e) => {
    this.onEvent?.(e);
    void this.handle(e);
  });

  /** `onEvent` hears every event, whatever the notification settings. */
  constructor(private claims: Claims, private onEvent?: (e: TurnEvent) => void) {}

  public observe(state: AppState): void {
    this.watcher.observe(state.skills);
  }

  private async handle(e: TurnEvent): Promise<void> {
    const cfg = vscode.workspace.getConfiguration('kafgir');
    const mode = cfg.get<string>('agentNotifications', 'away');
    if (mode === 'off') return;
    if (e.kind === 'done' && e.tookMs < cfg.get<number>('agentNotificationsMinSeconds', 60) * 1000) return;

    // The window you're in goes first: if you're looking at VS Code, the others stay quiet.
    const focused = vscode.window.state.focused;
    if (!focused) await new Promise((r) => setTimeout(r, 1000));
    if (!this.claims.takeFor(`turn:${e.kind}:${e.provider}:${e.id}`, SAME_EVENT_MS)) return;
    if (focused && mode !== 'always') return;

    const { title, body } = describeTurn(e);
    if (focused || !(await systemNotification(title, body))) {
      void vscode.window.showInformationMessage(`Kafgir: ${title} (${body})`);
    }
  }

  public dispose(): void {
    this.watcher.dispose();
  }
}

/** VS Code can't raise system notifications, so ask the OS. False where that isn't possible. */
async function systemNotification(title: string, body: string): Promise<boolean> {
  if (process.platform === 'darwin') {
    // Text is passed as arguments, never as part of the script.
    const script = ['on run a', 'display notification (item 2 of a) with title (item 1 of a) subtitle "Kafgir"', 'end run'];
    return (await run('osascript', [...script.flatMap((l) => ['-e', l]), title, body], undefined, 5000)).code === 0;
  }
  if (process.platform === 'linux') {
    return (await run('notify-send', ['--app-name=Kafgir', '--', title, body], undefined, 5000)).code === 0;
  }
  return false;
}
