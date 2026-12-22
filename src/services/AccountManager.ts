import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import * as vscode from 'vscode';
import * as claudeStatusLine from './auth/claudeStatusLine';
import {
  AccountProfile,
  ActivityState,
  AIProvider,
  CompanionState,
  GlobalPreset,
  PendingLoginInfo,
  ProviderQuota,
  TelemetryState
} from '../types';
import { adapters, AuthBundle, PROVIDERS } from './auth/adapters';
import { CredentialVault } from './auth/CredentialVault';
import { ensureDir, readJson, removeFile, shortHash, writeFileAtomic } from './auth/fsUtil';
import { agyCurrentUser } from './auth/agyHub';

const STATE_VERSION = 2;
/** Background re-save of live logins, so refreshed tokens never go stale in the vault. */
const SYNC_INTERVAL_MS = 60_000;
/** Activity is repeated this often even when unchanged, so a view can tell when we've gone away. */
const ACTIVITY_BEAT_MS = 10_000;
const LOGIN_POLL_MS = 2_000;
/** Give up waiting for a sign-in after this long and restore the previous account. */
const LOGIN_TIMEOUT_MS = 15 * 60_000;
/** How long after a restart we wait for AntiGravity to report which account it loaded. */
const VERIFY_TIMEOUT_MS = 90_000;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface PendingLogin extends PendingLoginInfo {
  /** Account that was signed in before; restored if the user cancels. */
  previousProfileId?: string;
  /** Set when re-signing an existing profile ("Sign in again"). */
  expectedProfileId?: string;
  nickname?: string;
}

export interface OpResult {
  success: boolean;
  message: string;
  requiresAuth?: boolean;
  profile?: AccountProfile;
}

export const PROVIDER_LABEL: Record<AIProvider, string> = {
  openai: 'Codex',
  gemini: 'AntiGravity',
  claude: 'Claude Code'
};

const PLACEHOLDER_EMAIL = /^developer@(gmail\.com|openai\.com|claude\.ai|account\.com)$/i;

export function defaultQuota(provider: AIProvider, plan?: string): ProviderQuota {
  const now = Date.now();
  const planName = plan || (provider === 'claude' ? 'Claude' : provider === 'openai' ? 'ChatGPT' : 'Google account');
  const none = { remainingPercent: 0, usedPercent: 0, resetLabel: 'No data', available: false };
  return {
    sessionLimit: { name: provider === 'claude' ? 'Session (5h)' : '5-Hour Limit', ...none },
    weeklyLimit: { name: provider === 'claude' ? 'Weekly (7d)' : 'Weekly Limit', ...none },
    planName,
    remainingQuotaLabel: 'No usage data',
    source: 'none',
    requestsLimit: 2000,
    requestsRemaining: 2000,
    tokensLimit: 1_000_000,
    tokensRemaining: 1_000_000,
    resetTimeRemaining: 'Live',
    resetTimestamp: now + 5 * 3600_000,
    history: [],
    status: 'healthy',
    tierName: planName
  };
}

export class AccountManager implements vscode.Disposable {
  private profiles: AccountProfile[] = [];
  private presets: GlobalPreset[] = [];
  private activePresetId?: string;

  private readonly rootDir: string;
  private readonly statePath: string;
  private readonly vault: CredentialVault;
  private companionProvider?: () => CompanionState | undefined;

  private queue: Promise<unknown> = Promise.resolve();
  private syncTimer?: NodeJS.Timeout;
  private readonly watching = new Set<AIProvider>();
  private disposed = false;

  private readonly onDidSwitchEmitter = new vscode.EventEmitter<AIProvider>();
  /** Fires once a switched (or newly added) account is confirmed active, so quotas can refresh. */
  public readonly onDidSwitch = this.onDidSwitchEmitter.event;

  private readonly onDidUpdateEmitter = new vscode.EventEmitter<TelemetryState>();
  public readonly onDidUpdate = this.onDidUpdateEmitter.event;

  constructor(private readonly context?: vscode.ExtensionContext) {
    this.rootDir = path.join(os.homedir(), '.kafgir');
    ensureDir(this.rootDir);
    this.statePath = path.join(this.rootDir, 'profiles.json');
    this.vault = new CredentialVault(path.join(this.rootDir, 'vault'));
    this.readStateFromDisk();
  }

  /** Call once on activation: migrates old data, imports live logins, resumes any sign-in in progress. */
  public async initialize(): Promise<void> {
    await this.exclusive(async () => {
      await this.migrateLegacyState();
      for (const p of PROVIDERS) await this.syncLiveUnlocked(p);
      this.rebuildDefaultPresets();
      this.saveState();
    });
    this.initialized = true;
    this.resumePendingLogins();
    for (const p of PROVIDERS) this.confirmSwitch(p);
    this.syncTimer = setInterval(() => {
      this.syncAll({ warnExternal: true }).catch((err) => console.warn('[Kafgir] Background sync failed:', err));
    }, SYNC_INTERVAL_MS);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.syncTimer) clearInterval(this.syncTimer);
    this.onDidUpdateEmitter.dispose();
    this.onDidSwitchEmitter.dispose();
    this.onDidActivityEmitter.dispose();
  }

  // ───────────────────────── state ─────────────────────────

  /** All mutations run one at a time; several clicks can't interleave file writes. */
  private exclusive<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.queue.then(fn, fn);
    this.queue = result.catch(() => undefined);
    return result;
  }

  /** Re-read profiles.json: another VS Code window may have changed it. */
  private readStateFromDisk(): void {
    const data = readJson(this.statePath);
    if (!data) return;
    this.profiles = Array.isArray(data.profiles) ? data.profiles : [];
    this.presets = Array.isArray(data.presets) ? data.presets : [];
    this.activePresetId = data.activePresetId;

    // An outdated Kafgir (e.g. in another editor) rewrites this file in the old format,
    // with made-up quota numbers and tokens. Undo that here and warn once.
    const legacyWriter = this.initialized && data.version !== STATE_VERSION;
    for (const p of this.profiles as any[]) {
      // The vault is the source of truth for "has a saved login".
      p.hasLogin = this.vault.has(p.provider, p.id);
      if ('credentials' in p) delete p.credentials;
      if (legacyWriter) {
        p.quota = defaultQuota(p.provider);
        p.tier = p.quota.planName;
      }
    }
    if (legacyWriter) {
      this.saveState(); // rewrite in the current format, without secrets
      this.warnLegacyWriter();
    }
  }

  private warnedLegacy = false;
  private initialized = false;

  private warnLegacyWriter(): void {
    if (this.warnedLegacy) return;
    this.warnedLegacy = true;
    vscode.window.showWarningMessage(
      'Kafgir: An older version of Kafgir is running in another editor window (for example Antigravity IDE) and is overwriting your saved accounts. Update or disable it there.'
    );
  }

  public saveState(): void {
    const data = {
      version: STATE_VERSION,
      profiles: this.profiles,
      presets: this.presets,
      activePresetId: this.activePresetId,
      savedAt: new Date().toISOString()
    };
    // Synchronous temp-file + rename: profiles.json holds no secrets, but must never be half-written.
    const tmp = `${this.statePath}.${process.pid}.tmp`;
    try {
      fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tmp, this.statePath);
    } catch {
      try {
        fs.writeFileSync(this.statePath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
      } catch (err) {
        console.error('[Kafgir] Failed to save state:', err);
      }
    }
    this.notifyUpdate();
  }

  /** Re-sends state to the views (e.g. after a setting outside profiles.json changed). */
  public refreshViews(): void {
    this.notifyUpdate();
  }

  private notifyUpdate(): void {
    if (!this.disposed) this.onDidUpdateEmitter.fire(this.getTelemetryState());
  }

  // ───────────────────────── live login ⇄ vault ─────────────────────────

  private findByEmail(provider: AIProvider, email: string): AccountProfile | undefined {
    const e = email.toLowerCase();
    return this.profiles.find((p) => p.provider === provider && p.email.toLowerCase() === e);
  }

  private setActive(provider: AIProvider, profileId?: string): void {
    for (const p of this.profiles) {
      if (p.provider === provider) p.isActive = p.id === profileId;
    }
  }

  /**
   * Reads the login the tool is using right now and saves it to the vault under the
   * matching account (creating the account if it's new). This is the "backup" step
   * before every switch, and it keeps refreshed tokens up to date.
   */
  private async syncLiveUnlocked(provider: AIProvider): Promise<AccountProfile | undefined> {
    const adapter = adapters[provider];
    const live = await adapter.readLive();

    if (!live) {
      // Signed out. While a sign-in is pending that's expected; otherwise nobody is active.
      if (!this.readPending(provider)) this.setActive(provider, undefined);
      return undefined;
    }

    const who = adapter.identify(live);
    if (!who) return undefined; // tool is still writing its login; try again later

    let profile = this.findByEmail(provider, who.email);
    if (!profile) {
      const id = `${provider}-${shortHash(who.email.toLowerCase(), 10)}`;
      profile = {
        id,
        name: who.name || who.email.split('@')[0],
        provider,
        email: who.email,
        tier: who.plan || defaultQuota(provider).planName,
        avatarSeed: id,
        isActive: false,
        hasLogin: false,
        quota: defaultQuota(provider, who.plan),
        lastUsedTimestamp: Date.now()
      };
      this.profiles.push(profile);
    }

    const fingerprint = adapter.fingerprint(live);
    if (this.vault.meta(provider, profile.id)?.fingerprint !== fingerprint) {
      await this.vault.save(provider, profile.id, live, { email: who.email, fingerprint });
      profile.loginSavedAt = Date.now();
    }
    profile.hasLogin = true;
    if (who.plan) {
      profile.tier = who.plan;
      profile.quota = { ...profile.quota, planName: who.plan, tierName: who.plan };
    }
    this.setActive(provider, profile.id);
    return profile;
  }

  /** Re-imports every tool's live login. Used by "Scan" and the background timer. */
  public syncAll(opts: { warnExternal?: boolean } = {}): Promise<{ count: number; imported: string[] }> {
    return this.exclusive(async () => {
      this.readStateFromDisk();
      const imported: string[] = [];
      for (const p of PROVIDERS) {
        const before = this.getActiveProfile(p);
        const prof = await this.syncLiveUnlocked(p);
        if (prof) imported.push(`${PROVIDER_LABEL[p]}: ${prof.email}`);
        // The login changed without Kafgir: usually another editor window running the
        // tool saved its own (older) account back. Make that visible instead of silent.
        if (opts.warnExternal && before && prof && before.id !== prof.id && !this.readPending(p)) {
          this.warnExternalChange(p, before, prof);
        }
      }
      this.rebuildDefaultPresets();
      this.saveState();
      return { count: imported.length, imported };
    });
  }

  // ───────────────────────── switching ─────────────────────────

  /**
   * Switch = save the live login, put the target's saved login in its place, verify it,
   * then restart extensions so the tool picks it up.
   */
  public async switchAccount(profileId: string, opts: { restart?: boolean } = {}): Promise<OpResult> {
    const result = await this.exclusive(() => this.switchUnlocked(profileId));
    if (result.success && opts.restart !== false && !result.message.includes('already')) {
      await this.applyToExtensions();
    }
    return result;
  }

  private async switchUnlocked(profileId: string): Promise<OpResult> {
    this.readStateFromDisk();
    const target = this.profiles.find((p) => p.id === profileId);
    if (!target) return { success: false, message: 'Account not found.' };

    const provider = target.provider;
    const adapter = adapters[provider];
    const label = PROVIDER_LABEL[provider];

    // 1. Back up whatever is signed in right now (with its latest tokens).
    await this.syncLiveUnlocked(provider);
    if (target.isActive) {
      this.saveState();
      return { success: true, message: `${label} is already using ${target.email}.` };
    }

    // 2. Load the target's saved login.
    const bundle = this.vault.load(provider, target.id);
    if (!bundle) {
      target.hasLogin = false;
      this.saveState();
      return {
        success: false,
        requiresAuth: true,
        profile: target,
        message: `${target.email} has no saved ${label} login yet. Sign in once to save it.`
      };
    }

    // 3. Swap it in, then read it back to make sure the tool will see the right account.
    await adapter.prepareForChange?.();
    const previous = await adapter.readLive();
    const liveEmail = async () => {
      const check = await adapter.readLive();
      return check ? adapter.identify(check)?.email?.toLowerCase() : undefined;
    };
    try {
      // A background process (AntiGravity's agy, a running CLI) can save its own login over
      // ours right after we write. Write, wait a moment, and check it stuck; retry once.
      let stuck = false;
      for (let attempt = 0; attempt < 2 && !stuck; attempt++) {
        if (attempt > 0) await adapter.prepareForChange?.();
        await adapter.writeLive(bundle);
        await sleep(1200);
        stuck = (await liveEmail()) === target.email.toLowerCase();
      }
      if (!stuck) {
        const who = await liveEmail();
        throw new Error(
          who
            ? `${label} keeps restoring ${who}. Close other editor windows that use ${label} and try again`
            : 'the saved login could not be written'
        );
      }
    } catch (err: any) {
      await this.restoreLive(provider, previous);
      this.saveState();
      return { success: false, message: `Couldn't switch ${label} to ${target.email}: ${err?.message ?? err}` };
    }

    // A switch overrides any sign-in that was waiting for this tool.
    await removeFile(this.pendingPath(provider));
    // After the restart, confirm the tool really loaded this account, then refresh its quota.
    await writeFileAtomic(this.confirmPath(provider), JSON.stringify({ email: target.email, at: Date.now() }));

    this.setActive(provider, target.id);
    target.lastUsedTimestamp = Date.now();
    target.activeSince = Date.now();
    target.quota = { ...target.quota, ...defaultQuota(provider, target.tier), tokensLimit: target.quota?.tokensLimit ?? 1_000_000 };
    this.saveState();
    return { success: true, message: `${label} switched to ${target.name} (${target.email}).` };
  }

  private async restoreLive(provider: AIProvider, bundle: AuthBundle | null): Promise<void> {
    try {
      if (bundle) await adapters[provider].writeLive(bundle);
      else await adapters[provider].clearLive();
    } catch (err) {
      console.error(`[Kafgir] Failed to restore ${provider} login:`, err);
    }
  }

  public async switchPreset(presetId: string): Promise<OpResult> {
    const preset = this.presets.find((p) => p.id === presetId);
    if (!preset) return { success: false, message: 'Preset not found.' };

    const done: string[] = [];
    const failed: string[] = [];
    let changed = false;
    for (const provider of PROVIDERS) {
      const id = preset.profileIds[provider];
      if (!id) continue;
      const res = await this.switchAccount(id, { restart: false });
      if (res.success) {
        done.push(PROVIDER_LABEL[provider]);
        if (!res.message.includes('already')) changed = true;
      } else {
        failed.push(`${PROVIDER_LABEL[provider]} (${res.message})`);
      }
    }
    await this.exclusive(async () => {
      this.readStateFromDisk();
      this.activePresetId = preset.id;
      this.saveState();
    });
    if (changed) await this.applyToExtensions();

    const msg = `Preset "${preset.name}": ${done.length ? `switched ${done.join(', ')}` : 'nothing switched'}` +
      (failed.length ? `. Failed: ${failed.join('; ')}` : '.');
    return { success: failed.length === 0, message: msg };
  }

  private confirmPath(provider: AIProvider): string {
    return path.join(this.rootDir, `confirm-switch-${provider}.json`);
  }

  /**
   * Runs after the restart that follows a switch. Confirms the tool really uses the new
   * account (AntiGravity: ask its own API, since its login lives in a background process;
   * Codex/Claude: their login file), then fires onDidSwitch so the quota is synced once.
   */
  private async confirmSwitch(provider: AIProvider): Promise<void> {
    const marker = readJson<{ email: string; at: number }>(this.confirmPath(provider));
    if (!marker) return;
    await removeFile(this.confirmPath(provider));
    if (Date.now() - marker.at > 5 * 60_000) return;
    const want = marker.email.toLowerCase();
    const label = PROVIDER_LABEL[provider];

    let actual: string | undefined;
    if (provider === 'gemini') {
      const deadline = Date.now() + VERIFY_TIMEOUT_MS;
      while (!this.disposed && Date.now() < deadline && !actual) {
        actual = (await agyCurrentUser())?.email?.toLowerCase();
        if (!actual) await sleep(3000);
      }
      if (!actual) return; // AntiGravity never came up; the regular quota timer will catch up
    } else {
      actual = this.getActiveProfile(provider)?.email.toLowerCase();
    }

    if (actual === want) {
      if (provider === 'gemini') vscode.window.showInformationMessage(`Kafgir: AntiGravity is now using ${marker.email}.`);
      this.onDidSwitchEmitter.fire(provider);
      return;
    }

    const target = this.profiles.find((p) => p.provider === provider && p.email.toLowerCase() === want);
    const pick = await vscode.window.showWarningMessage(
      `Kafgir: ${label} is still signed in as ${actual ?? 'nobody'}, not ${marker.email}. ` +
        `Another editor window running ${label} may have restored it.`,
      ...(target ? ['Try Again'] : [])
    );
    if (pick === 'Try Again' && target) {
      const res = await this.switchAccount(target.id);
      if (!res.success) vscode.window.showErrorMessage(`Kafgir: ${res.message}`);
    }
  }

  private warnedExternal = new Set<string>();

  private warnExternalChange(provider: AIProvider, from: AccountProfile, to: AccountProfile): void {
    const key = `${provider}:${to.id}`;
    if (this.warnedExternal.has(key)) return;
    this.warnedExternal.add(key);
    const label = PROVIDER_LABEL[provider];
    vscode.window
      .showWarningMessage(
        `Kafgir: ${label} changed from ${from.email} to ${to.email} outside Kafgir. ` +
          `If you didn't do this, another editor window running ${label} probably saved its own login back.`,
        `Switch Back to ${from.email}`
      )
      .then(async (pick) => {
        if (!pick) return;
        const res = await this.switchAccount(from.id);
        if (!res.success) vscode.window.showErrorMessage(`Kafgir: ${res.message}`);
      });
    this.onDidSwitchEmitter.fire(provider);
  }

  // ───────────────────────── adding accounts ─────────────────────────

  private pendingPath(provider: AIProvider): string {
    return path.join(this.rootDir, `pending-login-${provider}.json`);
  }

  private readPending(provider: AIProvider): PendingLogin | null {
    return readJson<PendingLogin>(this.pendingPath(provider));
  }

  /**
   * Asks for confirmation, saves the current login, signs the tool out, and restarts
   * extensions so the tool shows its sign-in screen. Kafgir (restarted too) then
   * picks up the pending sign-in from disk and saves the new login when it appears.
   */
  public async beginAddAccount(
    provider: AIProvider,
    opts: { nickname?: string; profileId?: string } = {}
  ): Promise<void> {
    const label = PROVIDER_LABEL[provider];
    const current = this.getActiveProfile(provider);
    const choice = await vscode.window.showWarningMessage(
      `Sign in to a ${label} account?`,
      {
        modal: true,
        detail:
          (current ? `Your current login (${current.email}) is saved first, so you can switch back anytime.\n\n` : '') +
          `Kafgir will sign ${label} out and restart extensions. Then sign in with the account you want to add, in ${label}'s own panel. Kafgir saves it automatically.`
      },
      'Continue'
    );
    if (choice !== 'Continue') return;

    const res = await this.exclusive(() => this.startLoginUnlocked(provider, opts));
    if (!res.success) {
      vscode.window.showErrorMessage(res.message);
      return;
    }
    await this.restartExtensionHost();
  }

  private async startLoginUnlocked(
    provider: AIProvider,
    opts: { nickname?: string; profileId?: string }
  ): Promise<OpResult> {
    this.readStateFromDisk();
    const adapter = adapters[provider];
    const before = await this.syncLiveUnlocked(provider); // backup

    const pending: PendingLogin = {
      provider,
      startedAt: Date.now(),
      previousProfileId: before?.id,
      expectedProfileId: opts.profileId,
      nickname: opts.nickname?.trim() || undefined
    };
    await writeFileAtomic(this.pendingPath(provider), JSON.stringify(pending, null, 2));

    await adapter.prepareForChange?.();
    const previous = await adapter.readLive();
    try {
      await adapter.clearLive();
      if (await adapter.readLive()) throw new Error('the login is still present after removing it');
    } catch (err: any) {
      await this.restoreLive(provider, previous);
      await removeFile(this.pendingPath(provider));
      return { success: false, message: `Couldn't sign ${PROVIDER_LABEL[provider]} out: ${err?.message ?? err}` };
    }

    this.setActive(provider, undefined);
    this.saveState();
    return { success: true, message: 'ok' };
  }

  /** Called on activation: show a waiting notification for each sign-in in progress. */
  private resumePendingLogins(): void {
    for (const provider of PROVIDERS) {
      const pending = this.readPending(provider);
      if (pending) this.watchPendingLogin(provider, pending);
    }
  }

  private watchPendingLogin(provider: AIProvider, pending: PendingLogin): void {
    if (this.watching.has(provider)) return;
    this.watching.add(provider);
    const label = PROVIDER_LABEL[provider];

    vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: `Kafgir: Sign in to ${label} now. The new account is saved as soon as you finish.`,
        cancellable: true
      },
      (_progress, token) =>
        new Promise<void>((resolve) => {
          let busy = false;
          const finish = () => {
            clearInterval(timer);
            this.watching.delete(provider);
            resolve();
          };

          const tick = async () => {
            if (busy || this.disposed) return;
            busy = true;
            try {
              if (Date.now() - pending.startedAt > LOGIN_TIMEOUT_MS) {
                finish();
                await this.cancelLogin(provider, 'timeout');
                return;
              }
              const outcome = await this.tryCompleteLogin(provider);
              if (outcome === 'waiting') return;
              finish();
              if (outcome !== 'gone') this.announceNewLogin(outcome);
              else {
                this.readStateFromDisk(); // another window finished it
                this.notifyUpdate();
              }
            } catch (err) {
              console.warn('[Kafgir] Sign-in watcher error:', err);
            } finally {
              busy = false;
            }
          };

          const timer = setInterval(tick, LOGIN_POLL_MS);
          token.onCancellationRequested(() => {
            finish();
            this.cancelLogin(provider, 'user');
          });
          tick();
        })
    );
    this.notifyUpdate();
  }

  /**
   * Claims the pending marker by renaming it. Rename is atomic, so with several
   * VS Code windows open only one of them completes the sign-in.
   */
  private claimPending(provider: AIProvider): string | null {
    const claimed = `${this.pendingPath(provider)}.${process.pid}.claimed`;
    try {
      fs.renameSync(this.pendingPath(provider), claimed);
      return claimed;
    } catch {
      return null;
    }
  }

  private tryCompleteLogin(
    provider: AIProvider
  ): Promise<'waiting' | 'gone' | { profile: AccountProfile; isNew: boolean; pending: PendingLogin }> {
    return this.exclusive(async () => {
      const pending = this.readPending(provider);
      if (!pending) return 'gone' as const;

      const adapter = adapters[provider];
      const live = await adapter.readLive();
      const who = live ? adapter.identify(live) : null;
      if (!who) return 'waiting' as const;

      const claimed = this.claimPending(provider);
      if (!claimed) return 'gone' as const;

      try {
        this.readStateFromDisk();
        const existed = !!this.findByEmail(provider, who.email);
        const profile = await this.syncLiveUnlocked(provider);
        if (!profile) return 'waiting' as const;
        if (!existed && pending.nickname) profile.name = pending.nickname;
        profile.lastUsedTimestamp = Date.now();
        profile.activeSince = Date.now();
        this.rebuildDefaultPresets();
        this.saveState();
        this.onDidSwitchEmitter.fire(provider);
        return { profile, isNew: !existed, pending };
      } finally {
        await removeFile(claimed);
      }
    });
  }

  private announceNewLogin(res: { profile: AccountProfile; isNew: boolean; pending: PendingLogin }): void {
    const { profile, isNew, pending } = res;
    const label = PROVIDER_LABEL[profile.provider];
    const expected = pending.expectedProfileId
      ? this.profiles.find((p) => p.id === pending.expectedProfileId)
      : undefined;

    if (expected && expected.id !== profile.id) {
      vscode.window.showWarningMessage(
        `Kafgir: You signed in to ${label} as ${profile.email}, not ${expected.email}. Saved it as a separate account.`
      );
      return;
    }
    vscode.window.showInformationMessage(
      isNew
        ? `Kafgir: Added ${label} account ${profile.email}. You can now switch to it in one click.`
        : `Kafgir: Saved the new ${label} login for ${profile.email}.`
    );
  }

  /** Abandons a sign-in and puts the previous account back. */
  public async cancelLogin(provider: AIProvider, reason: 'user' | 'timeout' = 'user'): Promise<void> {
    const outcome = await this.exclusive(async () => {
      const pending = this.readPending(provider);
      if (!pending) return null;

      // They may have finished signing in just before cancelling: keep that login.
      const adapter = adapters[provider];
      const live = await adapter.readLive();
      if (live && adapter.identify(live)) return 'completed' as const;

      const claimed = this.claimPending(provider);
      if (!claimed) return null;
      try {
        this.readStateFromDisk();
        const prev = pending.previousProfileId
          ? this.profiles.find((p) => p.id === pending.previousProfileId)
          : undefined;
        const bundle = prev ? this.vault.load(provider, prev.id) : null;
        if (prev && bundle) {
          await adapter.prepareForChange?.();
          await adapter.writeLive(bundle);
          this.setActive(provider, prev.id);
        }
        this.saveState();
        return prev && bundle ? prev : ('none' as const);
      } finally {
        await removeFile(claimed);
      }
    });

    if (outcome === 'completed') {
      const res = await this.tryCompleteLogin(provider);
      if (typeof res === 'object') this.announceNewLogin(res);
      return;
    }
    if (!outcome) return;

    const label = PROVIDER_LABEL[provider];
    const why = reason === 'timeout' ? 'Sign-in timed out' : 'Sign-in cancelled';
    const restored = outcome === 'none' ? '' : ` Restored ${outcome.email}.`;
    const pick = await vscode.window.showInformationMessage(
      `Kafgir: ${why}.${restored} Restart extensions so ${label} picks it up.`,
      'Restart Extensions'
    );
    if (pick === 'Restart Extensions') await this.restartExtensionHost();
  }

  // ───────────────────────── profile CRUD ─────────────────────────

  public getProfiles(): AccountProfile[] {
    return [...this.profiles];
  }

  public getProfile(id: string): AccountProfile | undefined {
    return this.profiles.find((p) => p.id === id);
  }

  public getActiveProfile(provider: AIProvider): AccountProfile | undefined {
    return this.profiles.find((p) => p.provider === provider && p.isActive);
  }

  /** The login saved for an account, or null. */
  public savedLogin(profile: AccountProfile): AuthBundle | null {
    return this.vault.load(profile.provider, profile.id);
  }

  public getPresets(): GlobalPreset[] {
    return [...this.presets];
  }

  public getActivePreset(): GlobalPreset | undefined {
    return this.presets.find((pr) => pr.id === this.activePresetId);
  }

  /** Only cosmetic fields can be edited; identity and login state come from the real login. */
  public updateProfile(id: string, updates: Partial<AccountProfile>): boolean {
    this.readStateFromDisk();
    const profile = this.profiles.find((p) => p.id === id);
    if (!profile) return false;
    if (typeof updates.name === 'string' && updates.name.trim()) profile.name = updates.name.trim();
    if (typeof updates.notes === 'string') profile.notes = updates.notes;
    if (typeof updates.colorAccent === 'string') profile.colorAccent = updates.colorAccent;
    if (updates.quota) profile.quota = { ...profile.quota, ...updates.quota };
    this.saveState();
    return true;
  }

  public deleteProfile(id: string): Promise<OpResult> {
    return this.exclusive(async () => {
      this.readStateFromDisk();
      const target = this.profiles.find((p) => p.id === id);
      if (!target) return { success: false, message: 'Account not found.' };
      if (target.isActive) {
        return {
          success: false,
          message: `${target.email} is signed in to ${PROVIDER_LABEL[target.provider]} right now. Switch to another account before removing it.`
        };
      }
      await this.vault.remove(target.provider, target.id);
      this.profiles = this.profiles.filter((p) => p.id !== id);
      for (const preset of this.presets) {
        if (preset.profileIds[target.provider] === id) preset.profileIds[target.provider] = '';
      }
      this.saveState();
      return { success: true, message: `Removed ${target.email} and its saved login.` };
    });
  }

  public simulateTokenBurn(provider: AIProvider, tokensToBurn = 45000): void {
    const active = this.getActiveProfile(provider);
    if (!active) return;
    active.quota.tokensRemaining = Math.max(0, active.quota.tokensRemaining - tokensToBurn);
    active.quota.requestsRemaining = Math.max(0, active.quota.requestsRemaining - 1);
    const pct = (active.quota.tokensRemaining / active.quota.tokensLimit) * 100;
    active.quota.status = pct < 25 ? 'critical' : pct < 55 ? 'warning' : 'healthy';
    this.saveState();
  }

  private rebuildDefaultPresets(): void {
    if (this.presets.length > 0) return;
    const pick = (prov: AIProvider) =>
      (this.profiles.find((p) => p.provider === prov && p.isActive) ?? this.profiles.find((p) => p.provider === prov))?.id ?? '';
    const ids = { openai: pick('openai'), gemini: pick('gemini'), claude: pick('claude') };
    if (!ids.openai && !ids.gemini && !ids.claude) return;
    this.presets = [
      {
        id: 'preset-primary',
        name: 'Primary System Suite',
        description: 'Accounts signed in on this machine',
        icon: 'briefcase',
        profileIds: ids
      }
    ];
    this.activePresetId = 'preset-primary';
  }

  // ───────────────────────── extensions ─────────────────────────

  /** Restarts extensions (if enabled) so the tools read their new login. */
  private async applyToExtensions(): Promise<void> {
    const auto = vscode.workspace.getConfiguration('kafgir').get<boolean>('autoRestartExtensionHostOnSwitch', true);
    if (auto) {
      // Small delay so the success message reaches the UI first.
      setTimeout(() => this.restartExtensionHost(), 400);
      return;
    }
    vscode.window
      .showInformationMessage('Kafgir: Restart extensions to apply the account switch.', 'Restart Extensions')
      .then((pick) => {
        if (pick) this.restartExtensionHost();
      });
  }

  public async restartExtensionHost(): Promise<void> {
    const all = await vscode.commands.getCommands(true);
    if (all.includes('workbench.action.restartExtensionHost')) {
      await vscode.commands.executeCommand('workbench.action.restartExtensionHost');
    } else {
      await vscode.commands.executeCommand('workbench.action.reloadWindow');
    }
  }

  private skillReports: TelemetryState['skills'] = {};
  private activityKey = '';
  private activitySentAt = 0;
  private readonly onDidActivityEmitter = new vscode.EventEmitter<ActivityState>();
  /** Small, frequent signal that drives the "agent is working" animation without re-rendering the views. */
  public readonly onDidActivity = this.onDidActivityEmitter.event;

  /** Live skill activity lives only in memory; it's re-read from the tools' own session logs. */
  public setSkillReports(reports: TelemetryState['skills']): void {
    // Timestamps move on every poll while an agent works; only what the views print is a change.
    const shown = (r: TelemetryState['skills']) =>
      JSON.stringify(r, (k, v) => (k === 'lastActivity' || k === 'activeAt' ? undefined : v));
    const changed = shown(reports) !== shown(this.skillReports);
    this.skillReports = reports;
    if (changed) this.notifyUpdate();

    const key = PROVIDERS.map((p) => `${reports?.[p]?.busySessions ?? 0}:${reports?.[p]?.activeAt ?? 0}`).join();
    const beat = Date.now() - this.activitySentAt >= ACTIVITY_BEAT_MS;
    if ((key !== this.activityKey || beat) && !this.disposed) {
      this.activityKey = key;
      this.activitySentAt = Date.now();
      this.onDidActivityEmitter.fire(this.getActivity());
    }
  }

  private getActivity(): ActivityState {
    const out: ActivityState = {};
    for (const p of PROVIDERS) {
      const r = this.skillReports?.[p];
      if (r) out[p] = { busy: (r.busySessions ?? 0) > 0, quietMs: Math.max(0, Date.now() - (r.activeAt ?? 0)) };
    }
    return out;
  }

  public setCompanionProvider(fn: () => CompanionState | undefined): void {
    this.companionProvider = fn;
  }

  public getTelemetryState(): TelemetryState {
    const config = vscode.workspace.getConfiguration('kafgir');
    let pendingLogin: PendingLoginInfo | undefined;
    for (const p of PROVIDERS) {
      const pending = this.readPending(p);
      if (pending) {
        pendingLogin = { provider: pending.provider, startedAt: pending.startedAt };
        break;
      }
    }
    return {
      profiles: this.profiles,
      globalPresets: this.presets,
      activePresetId: this.activePresetId,
      lastUpdated: Date.now(),
      soundEnabled: config.get<boolean>('soundEffects', true),
      fieryIntensity: config.get<'adaptive' | 'hyper' | 'calm' | 'minimal'>('fieryIntensity', 'adaptive'),
      autoSwapCli: true,
      isDevelopment: this.context?.extensionMode === vscode.ExtensionMode.Development,
      pendingLogin,
      skills: this.skillReports,
      activity: this.getActivity(),
      claudeLiveUsage: claudeStatusLine.isInstalled(),
      companions: this.companionProvider?.()
    };
  }

  // ───────────────────────── migration from v1 ─────────────────────────

  /**
   * v1 kept tokens (and API keys) inside profiles.json. Move any real login into the
   * vault, drop the secrets, and remove duplicates and placeholder accounts.
   */
  private async migrateLegacyState(): Promise<void> {
    const raw = readJson(this.statePath);
    if (!raw || raw.version === STATE_VERSION) return;

    const legacy: any[] = Array.isArray(raw.profiles) ? raw.profiles : [];
    const snapshotsDir = path.join(this.rootDir, 'profiles');
    const kept: AccountProfile[] = [];

    for (const old of legacy) {
      const provider: AIProvider = old.provider;
      if (!adapters[provider] || typeof old.email !== 'string') continue;
      if (kept.some((k) => k.provider === provider && k.email.toLowerCase() === old.email.toLowerCase())) continue;

      const snapshot = readJson(path.join(snapshotsDir, provider, `${old.id}.json`));
      const candidates = [old.credentials, snapshot?.credentials].filter(Boolean);
      if (!this.vault.has(provider, old.id)) {
        for (const creds of candidates) {
          const bundle = legacyBundle(provider, creds);
          const who = bundle ? adapters[provider].identify(bundle) : null;
          // Only keep a login that really belongs to this account (v1 sometimes mixed them up).
          if (bundle && who && who.email.toLowerCase() === old.email.toLowerCase()) {
            await this.vault.save(provider, old.id, bundle, {
              email: who.email,
              fingerprint: adapters[provider].fingerprint(bundle)
            });
            break;
          }
        }
      }

      const hasLogin = this.vault.has(provider, old.id);
      if (!hasLogin && PLACEHOLDER_EMAIL.test(old.email)) continue;

      const { credentials: _drop, ...rest } = old;
      kept.push({ ...rest, hasLogin, isActive: false, quota: old.quota ?? defaultQuota(provider, old.tier) });
    }

    this.profiles = kept;
    this.presets = Array.isArray(raw.presets) ? raw.presets : [];
    this.activePresetId = raw.activePresetId;
    for (const preset of this.presets) {
      for (const prov of PROVIDERS) {
        if (preset.profileIds?.[prov] && !kept.some((k) => k.id === preset.profileIds[prov])) {
          preset.profileIds[prov] = '';
        }
      }
    }
    this.saveState();
  }

  public getVaultRoot(): string {
    return path.join(this.rootDir, 'vault');
  }
}

/** Rebuilds a login bundle from v1's in-profile credential blob. API keys are dropped. */
function legacyBundle(provider: AIProvider, c: any): AuthBundle | null {
  if (!c || typeof c !== 'object') return null;
  if (provider === 'openai') {
    const base = c.rawAuth && typeof c.rawAuth === 'object' ? { ...c.rawAuth } : {};
    const tokens = base.tokens ?? c.tokens;
    if (!tokens || !(tokens.refresh_token || tokens.access_token)) return null;
    for (const k of ['active_profile_id', 'last_swapped', 'api_key', 'openai_api_key']) delete base[k];
    const auth = { ...base, auth_mode: 'chatgpt', OPENAI_API_KEY: null, tokens };
    return { 'auth.json': JSON.stringify(auth, null, 2) };
  }
  if (provider === 'gemini') {
    const bundle: AuthBundle = {};
    if (c.jetskiToken?.token) bundle['jetski-standalone-oauth-token'] = JSON.stringify(c.jetskiToken);
    if (c.oauthCreds && (c.oauthCreds.refresh_token || c.oauthCreds.access_token)) {
      const oc = { ...c.oauthCreds };
      for (const k of ['active_profile_id', 'swapped_at', 'account_email', 'api_key']) delete oc[k];
      bundle['oauth_creds.json'] = JSON.stringify(oc, null, 2);
    }
    if (Object.keys(bundle).length === 0) return null;
    if (c.googleAccounts) bundle['google_accounts.json'] = JSON.stringify(c.googleAccounts, null, 2);
    return bundle;
  }
  // v1 never captured Claude's real tokens (they live in the Keychain), so nothing to migrate.
  return null;
}
