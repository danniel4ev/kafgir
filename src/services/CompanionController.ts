import * as vscode from 'vscode';
import {
  AIProvider,
  CompanionFrequency,
  CompanionId,
  CompanionMode,
  CompanionMood,
  CompanionSettings,
  CompanionState,
  Growth,
  AppState
} from '../types';
import {
  COMPANION_IDS,
  COMPANION_ROSTER,
  CompanionMeta,
  isCompanionId,
  nextCompanionId,
  pickCharacterForContext
} from '../webview/companions';
import { currentStreak, isUnlocked, levelOf, OUTFITS, unlockText, wornOutfit } from '../shared/progress';
import { PROVIDERS, TOOL_NAME } from '../shared/providers';
import { CompanionProgress } from './CompanionProgress';
import { TurnEvent } from './TurnNotifier';

export const SLEEPY_IDLE_MS = 2 * 60_000;
export const FROZEN_IDLE_MS = 10 * 60_000;
export const TYPING_BURST_WINDOW_MS = 12_000;
export const CELEBRATE_DURATION_MS = 5_000;
export const WELLNESS_INTERVAL_MINUTES = 90;
const MODE_LABEL: Record<CompanionMode, string> = {
  all: 'On the Stage and the quota cards',
  stage: 'Only on the Stage',
  perches: 'Only on the quota cards',
  off: 'Nowhere'
};
const HEALTH_TICK_MS = 15_000;
const AUTO_ROTATE_MS = 10 * 60_000;

export function isLateNightHour(hour: number): boolean {
  return hour >= 23 || hour < 5;
}

export interface MoodInputs {
  now: number;
  lastActivityAt: number;
  recentEditCount: number;
  typingReactive: boolean;
  busyProviders: AIProvider[];
  quotaAlert: 'healthy' | 'warning' | 'critical';
  celebrateUntil: number;
}

export function computeCompanionMood(input: MoodInputs): CompanionMood {
  const { now, lastActivityAt, recentEditCount, typingReactive, busyProviders, quotaAlert, celebrateUntil } = input;
  if (now < celebrateUntil) return 'celebrate';
  const idleMs = Math.max(0, now - lastActivityAt);
  const hasBusyAi = busyProviders.length > 0;

  if (typingReactive && recentEditCount >= 3 && idleMs < TYPING_BURST_WINDOW_MS) {
    return 'typing';
  }
  if (!hasBusyAi && idleMs >= FROZEN_IDLE_MS) return 'frozen';
  if (!hasBusyAi && idleMs >= SLEEPY_IDLE_MS) return 'sleepy';
  if (quotaAlert === 'critical') return 'critical';
  if (quotaAlert === 'warning') return 'warning';
  return 'active';
}

export function readCompanionSettings(): CompanionSettings {
  const cfg = vscode.workspace.getConfiguration('kafgir');
  const rawMode = cfg.get<string>('companionsMode', 'all');
  const mode: CompanionMode =
    rawMode === 'all' || rawMode === 'stage' || rawMode === 'perches' || rawMode === 'off'
      ? rawMode
      : rawMode === 'statusbar'
        ? 'stage'
        : 'all';

  const rawChar = cfg.get<string>('companionCharacter', 'auto');
  const character: 'auto' | CompanionId = rawChar === 'auto' || isCompanionId(rawChar) ? rawChar : 'auto';

  const rawMax = cfg.get<number>('companionsMaxPets', 3);
  const maxPets = Math.max(1, Math.min(6, Math.round(Number.isFinite(rawMax) ? rawMax : 3)));

  const rawFreq = cfg.get<string>('companionsFrequency', 'normal');
  const frequency: CompanionFrequency =
    rawFreq === 'calm' || rawFreq === 'normal' || rawFreq === 'lively' ? rawFreq : 'normal';

  return {
    mode,
    character,
    maxPets,
    frequency,
    typingReactive: cfg.get<boolean>('companionsTypingReactive', true),
    speechBubbles: cfg.get<boolean>('companionsSpeechBubbles', true)
  };
}

function buildStatusText(
  mood: CompanionMood,
  busyProviders: AIProvider[],
  quotaAlert: 'healthy' | 'warning' | 'critical',
  isLateNight: boolean,
  lastSwitchProvider?: AIProvider
): string {
  if (mood === 'celebrate') {
    return `${lastSwitchProvider ? TOOL_NAME[lastSwitchProvider] : 'Account'} switched!`;
  }
  if (mood === 'typing') return 'Typing fast!';
  if (mood === 'frozen') return 'Fast asleep';
  if (mood === 'sleepy') return 'Sleepy';
  if (mood === 'critical' || quotaAlert === 'critical') return 'Quota nearly gone';
  if (mood === 'warning' || quotaAlert === 'warning') return 'Quota running low';
  if (busyProviders.length > 0) {
    const label = TOOL_NAME[busyProviders[0]];
    return busyProviders.length > 1 ? `${label} +${busyProviders.length - 1} working!` : `${label} is working!`;
  }
  if (isLateNight) return 'Up late';
  return 'Ready';
}

export class CompanionController implements vscode.Disposable {
  private readonly statusBarItem: vscode.StatusBarItem;
  private readonly onDidUpdateEmitter = new vscode.EventEmitter<CompanionState>();
  public readonly onDidUpdate = this.onDidUpdateEmitter.event;

  private readonly onDidEventEmitter = new vscode.EventEmitter<{ kind: string; text?: string }>();
  public readonly onDidEvent = this.onDidEventEmitter.event;

  private readonly disposables: vscode.Disposable[] = [];
  private settings: CompanionSettings;
  private activeCharacter: CompanionId = 'cat';
  private rotationIndex = 0;
  private editTimestamps: number[] = [];
  private lastActivityAt = Date.now();
  private celebrateUntil = 0;
  private lastSwitchAt?: number;
  private lastSwitchProvider?: AIProvider;
  private busyProviders: AIProvider[] = [];
  private quotaAlert: 'healthy' | 'warning' | 'critical' = 'healthy';
  private activeMs = 0;
  private wellnessTick = 0;
  private lastHealthAt = Date.now();
  private lastEmitAt = 0;
  private lastEmitted = '';
  private lastRotateAt = Date.now();
  private healthTimer?: NodeJS.Timeout;
  private disposed = false;

  constructor(private progress?: CompanionProgress) {
    this.settings = readCompanionSettings();
    this.activeCharacter = pickCharacterForContext(this.settings.character, this.rotationIndex, []);

    // Sits right beside the quota item.
    this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 99);
    this.statusBarItem.command = 'kafgir.openStage';

    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument((evt) => {
        // Only the time is noted, never what was typed.
        if (evt.contentChanges.length === 0) return;
        // Output channels are documents too: a chatty log is not someone typing.
        if (evt.document.uri.scheme === 'output') return;
        this.recordTypingActivity();
      }),
      vscode.workspace.onDidChangeConfiguration((evt) => {
        if (evt.affectsConfiguration('kafgir.companions') || evt.affectsConfiguration('kafgir.companionCharacter')) {
          this.reloadSettings();
        }
      })
    );

    this.healthTimer = setInterval(() => this.onHealthTick(), HEALTH_TICK_MS);
    this.renderStatusBar();
  }

  public sync(app: AppState): void {
    const busy = PROVIDERS.filter((p) => {
      const report = app.skills?.[p];
      return (report?.busySessions ?? 0) > 0 || report?.sessions?.some((s) => s.busy);
    });

    let alert: 'healthy' | 'warning' | 'critical' = 'healthy';
    for (const profile of app.profiles) {
      if (!profile.isActive) continue;
      if (profile.quota?.status === 'critical') alert = 'critical';
      else if (profile.quota?.status === 'warning' && alert === 'healthy') alert = 'warning';
    }

    // The state just sent carried our previous state, so send the new one on every change.
    const changed = busy.join() !== this.busyProviders.join() || alert !== this.quotaAlert;
    // Working right up to now counts as activity: companions doze off after the agent stops, not at once.
    if (busy.length > 0 || this.busyProviders.length > 0) this.lastActivityAt = Date.now();
    this.busyProviders = busy;
    this.quotaAlert = alert;

    this.renderStatusBar();
    // After this round of updates, so no view gets the older state last.
    if (changed) queueMicrotask(() => this.emit(true));
  }

  public notifySwitch(provider: AIProvider): void {
    const now = Date.now();
    this.lastActivityAt = now;
    this.lastSwitchAt = now;
    this.lastSwitchProvider = provider;
    this.celebrateUntil = now + CELEBRATE_DURATION_MS;
    this.renderStatusBar();
    this.emit(true);
    this.onDidEventEmitter.fire({ kind: 'celebrate' });
  }

  /** An agent finished a turn: companions earn XP, and say so when it unlocks something. */
  public async notifyTurn(e: TurnEvent): Promise<void> {
    const reached = await this.progress?.finished(e);
    this.emit(false);
    if (!reached) return;
    this.celebrateUntil = Date.now() + CELEBRATE_DURATION_MS;
    this.emit(true);
    this.onDidEventEmitter.fire({ kind: 'levelUp', text: reached });
  }

  public async pickOutfit(): Promise<void> {
    const growth = this.progress?.get();
    if (!growth) return;
    const { level, into, needed } = levelOf(growth.xp);
    const mark = (id: Growth['outfit']) => (growth.outfit === id ? '$(check) ' : '');
    const items: (vscode.QuickPickItem & { outfit?: Growth['outfit'] })[] = [
      { label: `${mark('auto')}Latest unlocked`, description: 'Changes as your companions grow', outfit: 'auto' },
      { label: `${mark('none')}Nothing`, outfit: 'none' },
      { label: 'Outfits', kind: vscode.QuickPickItemKind.Separator },
      ...OUTFITS.map((o) =>
        isUnlocked(o, growth)
          ? { label: `${mark(o.id)}${o.name}`, description: wornOutfit(growth) === o.id ? 'Wearing it now' : undefined, outfit: o.id }
          : { label: `$(lock) ${o.name}`, description: `Unlocks at: ${unlockText(o)}` }
      )
    ];
    const pick = await vscode.window.showQuickPick(items, {
      title: `Companion outfits: level ${level}, ${into} of ${needed} XP, ${currentStreak(growth)}-day streak`,
      placeHolder: 'Companions earn XP each time an agent finishes a turn'
    });
    if (!pick) return;
    if (!pick.outfit) {
      void vscode.window.showInformationMessage(`Kafgir: Still locked. ${pick.description}.`);
      return;
    }
    await this.progress!.wear(pick.outfit);
    this.emit(true);
    this.onDidEventEmitter.fire({ kind: 'cycle' });
  }

  public notifyInteract(): void {
    this.lastActivityAt = Date.now();
    this.renderStatusBar();
  }

  public async cycleCompanion(): Promise<void> {
    this.lastActivityAt = Date.now();
    const next = nextCompanionId(this.activeCharacter);
    this.activeCharacter = next;
    this.rotationIndex = COMPANION_IDS.indexOf(next);
    this.celebrateUntil = Date.now() + 2200;

    if (this.settings.character !== 'auto') {
      await vscode.workspace
        .getConfiguration('kafgir')
        .update('companionCharacter', next, vscode.ConfigurationTarget.Global);
      this.settings.character = next;
    }

    this.renderStatusBar();
    this.emit(true);
    this.onDidEventEmitter.fire({ kind: 'cycle' });
  }

  public async pickCompanion(): Promise<void> {
    type Item = vscode.QuickPickItem & { character?: CompanionSettings['character']; mode?: CompanionMode };
    const separator = (label: string): Item => ({ label, kind: vscode.QuickPickItemKind.Separator });
    const mark = (on: boolean) => (on ? '$(check) ' : '');
    const group = (name: CompanionMeta['group']): Item[] =>
      COMPANION_IDS.filter((id) => COMPANION_ROSTER[id].group === name).map((id) => {
        const { face, name: label, tagline } = COMPANION_ROSTER[id];
        return { label: `${mark(this.settings.character === id)}${face}  ${label}`, description: tagline, character: id };
      });
    const items: Item[] = [
      {
        label: `${mark(this.settings.character === 'auto')}Auto`,
        description: 'Takes turns, and features the tool that is working',
        character: 'auto'
      },
      separator('Animals'),
      ...group('animal'),
      separator('Retro games'),
      ...group('retro'),
      separator('AI tools'),
      ...group('familiar'),
      separator('Where they appear'),
      ...(Object.keys(MODE_LABEL) as CompanionMode[]).map((mode) => ({
        label: `${mark(this.settings.mode === mode)}${MODE_LABEL[mode]}`,
        mode
      }))
    ];

    const pick = await vscode.window.showQuickPick(items, {
      placeHolder: 'Pick a companion, or where they appear'
    });
    if (!pick) return;

    const cfg = vscode.workspace.getConfiguration('kafgir');
    if (pick.character) {
      await cfg.update('companionCharacter', pick.character, vscode.ConfigurationTarget.Global);
      this.celebrateUntil = Date.now() + 2000;
      this.onDidEventEmitter.fire({ kind: 'cycle' });
    } else if (pick.mode) {
      await cfg.update('companionsMode', pick.mode, vscode.ConfigurationTarget.Global);
    }
    this.reloadSettings();
  }

  public getState(): CompanionState {
    const now = Date.now();
    this.pruneEdits(now);
    const mood = computeCompanionMood({
      now,
      lastActivityAt: this.lastActivityAt,
      recentEditCount: this.editTimestamps.length,
      typingReactive: this.settings.typingReactive,
      busyProviders: this.busyProviders,
      quotaAlert: this.quotaAlert,
      celebrateUntil: this.celebrateUntil
    });
    const isLateNight = isLateNightHour(new Date(now).getHours());
    const statusText = buildStatusText(
      mood,
      this.busyProviders,
      this.quotaAlert,
      isLateNight,
      this.lastSwitchProvider
    );

    return {
      settings: { ...this.settings },
      activeCharacter: this.activeCharacter,
      mood,
      isLateNight,
      sessionMinutes: Math.floor(this.activeMs / 60_000),
      wellnessTick: this.wellnessTick,
      busyProviders: [...this.busyProviders],
      quotaAlert: this.quotaAlert,
      lastSwitchAt: this.lastSwitchAt,
      lastSwitchProvider: this.lastSwitchProvider,
      statusText,
      growth: this.progress?.get()
    };
  }

  private recordTypingActivity(): void {
    const now = Date.now();
    this.lastActivityAt = now;
    if (this.settings.typingReactive) {
      this.editTimestamps.push(now);
      this.pruneEdits(now);
    }
    if (now - this.lastEmitAt > 1500) {
      this.renderStatusBar();
      this.emit(false);
    }
  }

  private pruneEdits(now: number): void {
    const cutoff = now - TYPING_BURST_WINDOW_MS;
    if (this.editTimestamps.length > 0 && this.editTimestamps[0] < cutoff) {
      this.editTimestamps = this.editTimestamps.filter((t) => t >= cutoff);
    }
  }

  private reloadSettings(): void {
    this.settings = readCompanionSettings();
    if (this.settings.character !== 'auto') {
      this.activeCharacter = this.settings.character;
    } else {
      this.activeCharacter = pickCharacterForContext('auto', this.rotationIndex, this.busyProviders);
    }
    this.renderStatusBar();
    this.emit(true);
  }

  private onHealthTick(): void {
    const now = Date.now();
    const dt = Math.min(60_000, now - this.lastHealthAt);
    this.lastHealthAt = now;

    const state = this.getState();
    if (state.mood !== 'sleepy' && state.mood !== 'frozen') {
      this.activeMs += dt;
      const nextTick = Math.floor(this.activeMs / (WELLNESS_INTERVAL_MINUTES * 60_000));
      if (nextTick > this.wellnessTick) {
        this.wellnessTick = nextTick;
        this.onDidEventEmitter.fire({ kind: 'wellness' });
      }
    }

    if (this.settings.character === 'auto' && now - this.lastRotateAt >= AUTO_ROTATE_MS && state.mood !== 'frozen') {
      this.lastRotateAt = now;
      this.rotationIndex++;
      this.activeCharacter = pickCharacterForContext('auto', this.rotationIndex, this.busyProviders);
    }

    this.renderStatusBar();
    this.emit(false);
  }

  private renderStatusBar(): void {
    const mode = this.settings.mode;
    if (mode !== 'all' && mode !== 'stage') {
      this.statusBarItem.hide();
      return;
    }

    const state = this.getState();
    const meta = COMPANION_ROSTER[state.activeCharacter] ?? COMPANION_ROSTER.cat;
    this.statusBarItem.text = '$(sparkle) Stage';

    this.statusBarItem.tooltip = new vscode.MarkdownString(
      `**Kafgir Stage**\n\n${meta.name}: ${state.statusText}\n\n` +
        (state.sessionMinutes > 0 ? `Active for ${state.sessionMinutes} min\n\n` : '') +
        `Click to open the Stage.`
    );
    this.statusBarItem.show();
  }

  private emit(force: boolean): void {
    const now = Date.now();
    if (!force && now - this.lastEmitAt < 1000) return;
    this.lastEmitAt = now;
    const state = this.getState();
    const key = JSON.stringify(state);
    if (!force && key === this.lastEmitted) return;
    this.lastEmitted = key;
    if (!this.disposed) this.onDidUpdateEmitter.fire(state);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.healthTimer) clearInterval(this.healthTimer);
    this.statusBarItem.dispose();
    this.onDidUpdateEmitter.dispose();
    this.onDidEventEmitter.dispose();
    for (const d of this.disposables) d.dispose();
  }
}
