import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { AccountManager } from './AccountManager';
import { AccountProfile, AIProvider, LimitMetric, ProviderQuota } from '../types';
import { adapters, claudeAdapter } from './auth/adapters';
import { parseJson } from './auth/fsUtil';
import { readJson } from './auth/fsUtil';
import { agyCurrentUser, agyQuotaSummary } from './auth/agyHub';
import * as claudeStatusLine from './auth/claudeStatusLine';

interface Window {
  usedPercent: number;
  resetsAt?: number; // epoch ms
}

interface Usage {
  session?: Window;
  weekly?: Window;
  observedAt: number;
  /** Shown under the meters (e.g. AntiGravity's Claude & GPT group). */
  extra?: string;
  plan?: string;
  /** True when the numbers come straight from the provider's usage API (now or on an earlier tick). */
  live?: boolean;
}

/** Older than this, numbers are shown as last-known rather than current. */
const STALE_AFTER_MS = 15 * 60_000;
/** Older than this, numbers are not shown at all: they no longer describe the current windows. */
const MAX_AGE_MS = 3 * 3_600_000;

/** Why there's no usage, when we know (shown instead of the generic hint). */
type NoUsage = { reason: string };

/**
 * Reads real usage numbers the tools cache on disk. Nothing is guessed: when a tool
 * doesn't expose usage locally (AntiGravity), the quota is marked as unavailable.
 *   Claude Code → the newest of: the limits Claude Code passes its status line (saved by Kafgir's
 *                 status-line script, when enabled), the usage endpoint /usage calls (heavily
 *                 rate-limited), our last live reading, and `cachedUsageUtilization` in .claude.json
 *   Codex       → the usage endpoint Codex's /status uses (with its own signed-in token),
 *                 falling back to the latest `rate_limits` event in ~/.codex/sessions/**.jsonl
 *   AntiGravity → the local `agy` API (RetrieveUserQuotaSummary), only after it confirms
 *                 it's signed in as the same account
 */
export class QuotaTracker {
  private timer?: NodeJS.Timeout;
  private pollIntervalMs = 60000;

  constructor(private accountManager: AccountManager) {
    this.updateInterval();
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('kafgir.pollInterval')) {
        this.updateInterval();
        this.start();
      }
    });
  }

  private updateInterval(): void {
    const seconds = vscode.workspace.getConfiguration('kafgir').get<number>('pollInterval', 60);
    this.pollIntervalMs = Math.max(10, seconds) * 1000;
  }

  public start(): void {
    this.stop();
    this.tick();
    this.timer = setInterval(() => this.tick(), this.pollIntervalMs);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  private tick(): void {
    this.refreshAll().catch((err) => console.error('[Kafgir] Quota refresh failed:', err));
  }

  public async refreshAll(): Promise<void> {
    const providers: AIProvider[] = ['openai', 'gemini', 'claude'];
    for (const p of providers) await this.refreshProvider(p);
  }

  /** Syncs one tool's quota for its active account and updates the UI. */
  public async refreshProvider(p: AIProvider): Promise<void> {
    {
      const profile = this.accountManager.getActiveProfile(p);
      if (!profile) return;
      let usage: Usage | NoUsage | undefined =
        p === 'claude'
          ? newest(await fetchClaudeUsage(profile), readClaudeStatusLine(profile), readClaudeUsage(profile))
          : p === 'openai'
          ? (await fetchCodexUsage(profile)) ?? readCodexUsage(profile)
          : await readAntigravityUsage(profile);
      // A failed live request must not replace a newer reading with an older cached one.
      const previous = previousUsage(profile);
      if (previous && (!usage || (!('reason' in usage) && usage.observedAt < previous.observedAt))) {
        usage = previous;
      }
      const quota = buildQuota(profile, usage);
      this.accountManager.updateProfile(profile.id, { quota: quota as ProviderQuota });
    }
  }
}

// ───────────────────────── sources ─────────────────────────

/** GET with a short timeout; undefined on any failure (offline, expired token, …). */
async function getJson(
  url: string,
  headers: Record<string, string>,
  onStatus?: (status: number) => void
): Promise<any | undefined> {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(6000) });
    onStatus?.(res.status);
    return res.ok ? await res.json() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The usage endpoint rate-limits hard (polling every minute gets 429s). Ask at most every
 * few minutes, back off further after each 429, and reuse the last live reading in between.
 */
const CLAUDE_MIN_GAP_MS = 3 * 60_000;
let claudeNextFetchAt = 0;
let claudeBackoffMs = 0;

/** Live Claude usage for the signed-in account. Read-only, same request as Claude Code's /usage. */
async function fetchClaudeUsage(profile: AccountProfile): Promise<Usage | undefined> {
  if (Date.now() < claudeNextFetchAt) return undefined;
  const live = await adapters.claude.readLive();
  if (!live || adapters.claude.identify(live)?.email.toLowerCase() !== profile.email.toLowerCase()) return undefined;
  const oauth = parseJson(live.credentials)?.claudeAiOauth;
  // Expired tokens are refreshed by Claude Code itself the next time it runs.
  if (!oauth?.accessToken || (oauth.expiresAt && oauth.expiresAt < Date.now())) return undefined;
  let status = 0;
  const data = await getJson(
    'https://api.anthropic.com/api/oauth/usage',
    { Authorization: `Bearer ${oauth.accessToken}`, 'anthropic-beta': 'oauth-2025-04-20' },
    (s) => (status = s)
  );
  if (status === 429) {
    claudeBackoffMs = Math.min(30 * 60_000, Math.max(5 * 60_000, claudeBackoffMs * 2));
    claudeNextFetchAt = Date.now() + claudeBackoffMs;
  } else if (data) {
    claudeBackoffMs = 0;
    claudeNextFetchAt = Date.now() + CLAUDE_MIN_GAP_MS;
  }
  if (!data) return undefined;
  const session = claudeWindow(data.five_hour);
  const weekly = claudeWindow(data.seven_day);
  return session || weekly ? { session, weekly, observedAt: Date.now(), live: true } : undefined;
}

function claudeWindow(w: any): Window | undefined {
  return w && typeof w.utilization === 'number'
    ? { usedPercent: w.utilization, resetsAt: w.resets_at ? Date.parse(w.resets_at) : undefined }
    : undefined;
}

function newest(...found: (Usage | undefined)[]): Usage | undefined {
  return found.reduce<Usage | undefined>((a, b) => (b && (!a || b.observedAt > a.observedAt) ? b : a), undefined);
}

/** What Claude Code last passed its status line, if written after this account was switched in. */
function readClaudeStatusLine(profile: AccountProfile): Usage | undefined {
  const l = claudeStatusLine.readLimits();
  if (!l || (profile.activeSince && l.observedAt < profile.activeSince)) return undefined;
  return { session: l.fiveHour, weekly: l.sevenDay, observedAt: l.observedAt, live: true };
}

/**
 * Our own last reading from the usage API for this account, so a failed request doesn't fall
 * back to older data. Only readings stamped with `liveAt` qualify (never cache-derived ones).
 */
function previousUsage(profile: AccountProfile): Usage | undefined {
  const q = profile.quota;
  if (!q || q.source !== 'live' || !q.liveAt) return undefined;
  const win = (m: LimitMetric | undefined): Window | undefined =>
    m && m.available !== false ? { usedPercent: m.usedPercent, resetsAt: m.resetTimestamp } : undefined;
  const session = win(q.sessionLimit);
  const weekly = win(q.weeklyLimit);
  if (!session && !weekly) return undefined;
  return { session, weekly, observedAt: q.liveAt, plan: q.planName || undefined, live: true };
}

/** Live Codex usage for the signed-in account. Read-only, same request as Codex's /status. */
async function fetchCodexUsage(profile: AccountProfile): Promise<Usage | undefined> {
  const live = await adapters.openai.readLive();
  if (!live || adapters.openai.identify(live)?.email.toLowerCase() !== profile.email.toLowerCase()) return undefined;
  const tokens = parseJson(live['auth.json'])?.tokens;
  if (!tokens?.access_token) return undefined;
  const headers: Record<string, string> = { Authorization: `Bearer ${tokens.access_token}`, 'User-Agent': 'codex_cli_rs' };
  if (tokens.account_id) headers['ChatGPT-Account-Id'] = tokens.account_id;
  const data = await getJson('https://chatgpt.com/backend-api/wham/usage', headers);
  const rl = data?.rate_limit;
  if (!rl) return undefined;
  if (data.email && String(data.email).toLowerCase() !== profile.email.toLowerCase()) return undefined;
  const win = (w: any): Window | undefined =>
    w && typeof w.used_percent === 'number'
      ? { usedPercent: w.used_percent, resetsAt: w.reset_at ? w.reset_at * 1000 : undefined }
      : undefined;
  const plan = typeof data.plan_type === 'string' && data.plan_type
    ? `ChatGPT ${data.plan_type.charAt(0).toUpperCase()}${data.plan_type.slice(1)}`
    : undefined;
  return {
    session: win(rl.primary_window),
    weekly: win(rl.secondary_window),
    observedAt: Date.now(),
    live: true,
    plan,
    extra: rl.limit_reached ? 'Limit reached' : undefined
  };
}

/**
 * Claude Code's own cache. It is only refreshed when /usage is opened, so it is stamped
 * with its real fetch time (never "now") and ignored when it belongs to another account.
 */
function readClaudeUsage(profile: AccountProfile): Usage | undefined {
  const cfg = readJson(claudeAdapter.configPath);
  const cached = cfg?.cachedUsageUtilization;
  const util = cached?.utilization;
  if (!util) return undefined;
  const owner = cfg?.oauthAccount;
  if (cached.accountUuid && owner?.accountUuid && cached.accountUuid !== owner.accountUuid) return undefined;
  if (owner?.emailAddress && owner.emailAddress.toLowerCase() !== profile.email.toLowerCase()) return undefined;
  const observedAt = typeof cached.fetchedAtMs === 'number' ? cached.fetchedAtMs : 0;
  if (!observedAt || (profile.activeSince && observedAt < profile.activeSince)) return undefined;
  const session = claudeWindow(util.five_hour);
  const weekly = claudeWindow(util.seven_day);
  return session || weekly ? { session, weekly, observedAt } : undefined;
}

/** Newest Codex session files first (sessions/YYYY/MM/DD/*.jsonl). */
function recentCodexSessionFiles(limit: number): string[] {
  const root = path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'sessions');
  const out: string[] = [];
  const desc = (dir: string) => {
    try {
      return fs.readdirSync(dir).sort().reverse();
    } catch {
      return [];
    }
  };
  for (const y of desc(root)) {
    for (const m of desc(path.join(root, y))) {
      for (const d of desc(path.join(root, y, m))) {
        const dayDir = path.join(root, y, m, d);
        const files = desc(dayDir)
          .filter((f) => f.endsWith('.jsonl'))
          .map((f) => path.join(dayDir, f))
          .map((f) => ({ f, t: safeMtime(f) }))
          .sort((a, b) => b.t - a.t)
          .map((x) => x.f);
        out.push(...files);
        if (out.length >= limit) return out.slice(0, limit);
      }
    }
  }
  return out;
}

function safeMtime(f: string): number {
  try {
    return fs.statSync(f).mtimeMs;
  } catch {
    return 0;
  }
}

/** Reads only the tail of a (possibly large) session log. */
function readTail(file: string, bytes = 512 * 1024): string {
  try {
    const fd = fs.openSync(file, 'r');
    try {
      const size = fs.fstatSync(fd).size;
      const start = Math.max(0, size - bytes);
      const buf = Buffer.alloc(size - start);
      fs.readSync(fd, buf, 0, buf.length, start);
      return buf.toString('utf8');
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return '';
  }
}

function readCodexUsage(profile: AccountProfile): Usage | undefined {
  for (const file of recentCodexSessionFiles(6)) {
    const lines = readTail(file).split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      if (!lines[i].includes('"rate_limits"')) continue;
      let evt: any;
      try {
        evt = JSON.parse(lines[i]);
      } catch {
        continue;
      }
      const rl = evt?.payload?.rate_limits;
      if (!rl) continue;
      const observedAt = Date.parse(evt.timestamp) || safeMtime(file);
      // Numbers recorded before this account was switched in belong to another account.
      if (profile.activeSince && observedAt < profile.activeSince) return undefined;
      const win = (w: any): Window | undefined =>
        w && typeof w.used_percent === 'number'
          ? { usedPercent: w.used_percent, resetsAt: w.resets_at ? w.resets_at * 1000 : undefined }
          : undefined;
      return { session: win(rl.primary), weekly: win(rl.secondary), observedAt };
    }
  }
  return undefined;
}

async function readAntigravityUsage(profile: AccountProfile): Promise<Usage | NoUsage | undefined> {
  const user = await agyCurrentUser();
  if (!user) return { reason: 'Open the AntiGravity panel once to load usage' };
  if (user.email && user.email.toLowerCase() !== profile.email.toLowerCase()) {
    return { reason: `AntiGravity is signed in as ${user.email}` };
  }
  const groups = await agyQuotaSummary();
  if (!groups || groups.length === 0) return undefined;

  const toWindow = (b?: { remainingFraction: number; resetTime?: string }): Window | undefined =>
    b ? { usedPercent: (1 - b.remainingFraction) * 100, resetsAt: b.resetTime ? Date.parse(b.resetTime) : undefined } : undefined;
  const bucket = (g: (typeof groups)[number] | undefined, w: string) => g?.buckets.find((b) => b.window === w);

  const gemini = groups.find((g) => /gemini/i.test(g.displayName)) ?? groups[0];
  const others = groups.filter((g) => g !== gemini);
  const extra = others
    .map((g) => {
      const pct = (w: string) => {
        const b = bucket(g, w);
        return b ? `${Math.round(b.remainingFraction * 100)}%` : '—';
      };
      const name = /claude|gpt/i.test(g.displayName) ? 'Claude & GPT' : g.displayName;
      return `${name}: ${pct('5h')} 5h • ${pct('weekly')} wk`;
    })
    .join('  |  ');

  return {
    session: toWindow(bucket(gemini, '5h')),
    weekly: toWindow(bucket(gemini, 'weekly')),
    observedAt: Date.now(),
    live: true,
    extra: extra || undefined,
    plan: user.planName ? `Google AI ${user.planName}` : undefined
  };
}

// ───────────────────────── quota model ─────────────────────────

const PROVIDER_NAME: Record<AIProvider, string> = { claude: 'Claude Code', openai: 'Codex', gemini: 'AntiGravity' };

function formatCountdown(targetMs?: number): string {
  if (!targetMs) return '';
  const diff = targetMs - Date.now();
  if (diff <= 0) return 'Reset';
  const days = Math.floor(diff / 86_400_000);
  if (days >= 2) return `Resets in ${days}d`;
  const hours = Math.floor(diff / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  return hours > 0 ? `Resets in ${hours}h ${mins}m` : `Resets in ${mins}m`;
}

function formatAge(ms: number): string {
  const mins = Math.round(ms / 60_000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  return hours < 48 ? `${hours}h ago` : `${Math.round(hours / 24)}d ago`;
}

function toMetric(name: string, w: Window | undefined): LimitMetric {
  if (!w) return { name, remainingPercent: 0, usedPercent: 0, resetLabel: 'No data', available: false };
  // A window whose reset time has passed is fully available again.
  const expired = w.resetsAt !== undefined && w.resetsAt <= Date.now();
  const used = expired ? 0 : Math.min(100, Math.max(0, Math.round(w.usedPercent)));
  return {
    name,
    usedPercent: used,
    remainingPercent: 100 - used,
    resetLabel: expired ? 'Reset' : formatCountdown(w.resetsAt) || 'Live',
    resetsAt: w.resetsAt && !expired ? new Date(w.resetsAt).toISOString() : undefined,
    resetTimestamp: expired ? undefined : w.resetsAt,
    available: true
  };
}

function buildQuota(profile: AccountProfile, found: Usage | NoUsage | undefined): Partial<ProviderQuota> {
  let usage = found && !('reason' in found) ? found : undefined;
  let reason = found && 'reason' in found ? found.reason : undefined;
  if (usage && Date.now() - usage.observedAt > MAX_AGE_MS) {
    reason = `Last reading is ${formatAge(Date.now() - usage.observedAt).replace(' ago', '')} old. ${
      profile.provider === 'claude' && !claudeStatusLine.isInstalled()
        ? 'Enable live Claude usage to keep it current'
        : `Use ${PROVIDER_NAME[profile.provider]} to refresh it`
    }`;
    usage = undefined;
  }
  const names =
    profile.provider === 'claude'
      ? { s: 'Session (5h)', w: 'Weekly (7d)' }
      : { s: '5-Hour Limit', w: 'Weekly Limit' };

  if (!usage) {
    return {
      source: 'none',
      sessionLimit: toMetric(names.s, undefined),
      weeklyLimit: toMetric(names.w, undefined),
      remainingQuotaLabel: 'No usage data',
      extraUsageInfo:
        reason ??
        `No usage recorded yet. Use ${PROVIDER_NAME[profile.provider]} once to see limits`,
      status: 'healthy'
    };
  }

  const sessionLimit = toMetric(names.s, usage.session);
  const weeklyLimit = toMetric(names.w, usage.weekly);
  const lowest = Math.min(
    sessionLimit.available ? sessionLimit.remainingPercent : 100,
    weeklyLimit.available ? weeklyLimit.remainingPercent : 100
  );
  const ageMs = Math.max(0, Date.now() - usage.observedAt);
  const stale = ageMs > STALE_AFTER_MS;
  return {
    source: 'live',
    updatedAt: usage.observedAt,
    liveAt: usage.live ? usage.observedAt : undefined,
    stale,
    sessionLimit,
    weeklyLimit,
    remainingQuotaLabel: `${sessionLimit.remainingPercent}% session • ${weeklyLimit.remainingPercent}% weekly`,
    extraUsageInfo: usage.extra ?? `Updated ${formatAge(ageMs)}`,
    ...(usage.plan ? { planName: usage.plan, tierName: usage.plan } : {}),
    tokensRemaining: Math.round(((profile.quota?.tokensLimit || 1_000_000) * lowest) / 100),
    status: lowest < 25 ? 'critical' : lowest < 60 ? 'warning' : 'healthy'
  };
}
