import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';
import * as crypto from 'crypto';
import { AIProvider } from '../../types';
import {
  decodeJwt,
  parseJson,
  readJson,
  readText,
  removeFile,
  shortHash,
  updateJsonFile,
  writeFileAtomic
} from './fsUtil';
import { keyringDelete, keyringGet, keyringSet, macKeychain } from './keyring';
import { stopStaleAgyHubs } from './processes';

/**
 * A saved login: raw file contents keyed by part name.
 * Stored as-is in the vault so the target tool gets back exactly what it wrote.
 */
export type AuthBundle = Record<string, string>;

export interface AccountIdentity {
  email: string;
  name?: string;
  plan?: string;
}

export interface AuthAdapter {
  readonly provider: AIProvider;
  readonly label: string;
  /** The login currently on disk, or null when the tool is signed out. */
  readLive(): Promise<AuthBundle | null>;
  /** Replaces the live login with `bundle`. */
  writeLive(bundle: AuthBundle): Promise<void>;
  /** Signs the tool out by removing its login (machine-wide settings are kept). */
  clearLive(): Promise<void>;
  /** Who this login belongs to. Null while the tool hasn't finished writing it. */
  identify(bundle: AuthBundle): AccountIdentity | null;
  /** Changes whenever the tokens change, so we only re-save when needed. */
  fingerprint(bundle: AuthBundle): string;
  /** Stops anything that could write an old login back while we change it. */
  prepareForChange?(): Promise<void>;
}

const home = () => os.homedir();
const isMac = () => process.platform === 'darwin';

// ─────────────────────────────── Claude Code ───────────────────────────────
//
// Login tokens: macOS Keychain item "Claude Code-credentials"; elsewhere
// <configDir>/.credentials.json. Identity: `oauthAccount` in .claude.json.
// The credentials object also holds machine-wide MCP server tokens (mcpOAuth),
// so we only move the account keys and leave the rest alone.

const CLAUDE_ACCOUNT_KEYS = ['claudeAiOauth', 'organizationUuid'];
const CLAUDE_KEYCHAIN_BASE = 'Claude Code-credentials';

class ClaudeAdapter implements AuthAdapter {
  readonly provider = 'claude' as const;
  readonly label = 'Claude Code';

  private get customDir(): string | undefined {
    return process.env.CLAUDE_CONFIG_DIR || undefined;
  }
  private get configDir(): string {
    return this.customDir ?? path.join(home(), '.claude');
  }
  private get credentialsFile(): string {
    return path.join(this.configDir, '.credentials.json');
  }
  private get globalConfigFile(): string {
    return this.customDir ? path.join(this.customDir, '.claude.json') : path.join(home(), '.claude.json');
  }
  /**
   * Claude Code names the Keychain item after the config dir when CLAUDE_CONFIG_DIR is set.
   * Never fall back to the default item then: it belongs to a different Claude setup.
   */
  private keychainServices(): string[] {
    if (!this.customDir) return [CLAUDE_KEYCHAIN_BASE];
    const suffix = crypto.createHash('sha256').update(this.customDir).digest('hex').slice(0, 8);
    return [`${CLAUDE_KEYCHAIN_BASE}-${suffix}`];
  }

  // --- raw credential store (Keychain on macOS, file elsewhere) ---

  private async readKeychain(): Promise<{ service: string; data: any } | null> {
    for (const service of this.keychainServices()) {
      const data = parseJson(await macKeychain.get(service));
      if (data) return { service, data };
    }
    return null;
  }

  private async writeKeychain(service: string, data: any): Promise<boolean> {
    const account = process.env.USER || os.userInfo().username;
    return macKeychain.set(service, account, JSON.stringify(data));
  }

  private async deleteKeychain(service: string): Promise<void> {
    await macKeychain.delete(service);
  }

  private async readStore(): Promise<{ data: any; service?: string } | null> {
    if (isMac()) {
      const kc = await this.readKeychain();
      if (kc) return kc;
    }
    const data = readJson(this.credentialsFile);
    return data ? { data } : null;
  }

  private async writeStore(data: any, preferredService?: string): Promise<void> {
    const empty = Object.keys(data).length === 0;
    if (isMac()) {
      const service = preferredService ?? this.keychainServices()[0];
      if (empty) {
        await this.deleteKeychain(service);
        await removeFile(this.credentialsFile);
        return;
      }
      if (await this.writeKeychain(service, data)) {
        // Keychain wins; drop any stale plaintext copy so it can't shadow the new account.
        await removeFile(this.credentialsFile);
        return;
      }
      // Keychain unavailable (locked/denied): Claude Code falls back to the file too.
    }
    if (empty) {
      await removeFile(this.credentialsFile);
    } else {
      await writeFileAtomic(this.credentialsFile, JSON.stringify(data));
    }
  }

  // --- adapter API ---

  async readLive(): Promise<AuthBundle | null> {
    const store = await this.readStore();
    const oauth = store?.data?.claudeAiOauth;
    if (!oauth || !(oauth.refreshToken || oauth.accessToken)) return null;

    const account: Record<string, any> = {};
    for (const k of CLAUDE_ACCOUNT_KEYS) {
      if (store!.data[k] !== undefined) account[k] = store!.data[k];
    }
    const bundle: AuthBundle = { credentials: JSON.stringify(account) };
    const oauthAccount = readJson(this.globalConfigFile)?.oauthAccount;
    if (oauthAccount) bundle.oauthAccount = JSON.stringify(oauthAccount);
    return bundle;
  }

  async writeLive(bundle: AuthBundle): Promise<void> {
    const saved = parseJson(bundle.credentials);
    if (!saved?.claudeAiOauth) throw new Error('Saved Claude login is missing its tokens.');

    const store = await this.readStore();
    const next = { ...(store?.data ?? {}) };
    for (const k of CLAUDE_ACCOUNT_KEYS) delete next[k];
    Object.assign(next, saved);
    await this.writeStore(next, store?.service);

    const oauthAccount = parseJson(bundle.oauthAccount);
    await updateJsonFile(this.globalConfigFile, (cfg) => {
      if (oauthAccount) cfg.oauthAccount = oauthAccount;
      else delete cfg.oauthAccount;
      // Usage numbers belong to the previous account.
      delete cfg.cachedUsageUtilization;
    });
  }

  async clearLive(): Promise<void> {
    const store = await this.readStore();
    if (store) {
      const next = { ...store.data };
      for (const k of CLAUDE_ACCOUNT_KEYS) delete next[k];
      await this.writeStore(next, store.service);
    }
    if (fs.existsSync(this.globalConfigFile)) {
      await updateJsonFile(this.globalConfigFile, (cfg) => {
        delete cfg.oauthAccount;
        delete cfg.cachedUsageUtilization;
      });
    }
  }

  identify(bundle: AuthBundle): AccountIdentity | null {
    const acct = parseJson(bundle.oauthAccount);
    const email = acct?.emailAddress;
    if (!email) return null;
    const sub = parseJson(bundle.credentials)?.claudeAiOauth?.subscriptionType;
    return {
      email,
      name: acct.displayName || acct.fullName || undefined,
      plan: sub ? `Claude ${String(sub).charAt(0).toUpperCase()}${String(sub).slice(1)}` : undefined
    };
  }

  fingerprint(bundle: AuthBundle): string {
    const o = parseJson(bundle.credentials)?.claudeAiOauth ?? {};
    return shortHash(`${o.refreshToken ?? ''}|${o.accessToken ?? ''}|${bundle.oauthAccount ?? ''}`);
  }

  /** Path for quota telemetry (cachedUsageUtilization lives here). */
  get configPath(): string {
    return this.globalConfigFile;
  }
}

// ─────────────────────────────── Codex ───────────────────────────────
//
// Login: <CODEX_HOME or ~/.codex>/auth.json on every platform.

class CodexAdapter implements AuthAdapter {
  readonly provider = 'openai' as const;
  readonly label = 'Codex';

  private get authFile(): string {
    return path.join(process.env.CODEX_HOME || path.join(home(), '.codex'), 'auth.json');
  }

  async readLive(): Promise<AuthBundle | null> {
    const text = readText(this.authFile);
    const data = parseJson(text);
    if (!data?.tokens || !(data.tokens.refresh_token || data.tokens.access_token)) return null;
    // Strip fields an older Kafgir build injected.
    for (const k of ['active_profile_id', 'last_swapped', 'api_key', 'openai_api_key']) delete data[k];
    return { 'auth.json': JSON.stringify(data, null, 2) };
  }

  async writeLive(bundle: AuthBundle): Promise<void> {
    if (!bundle['auth.json']) throw new Error('Saved Codex login is empty.');
    await writeFileAtomic(this.authFile, bundle['auth.json']);
  }

  async clearLive(): Promise<void> {
    await removeFile(this.authFile);
  }

  identify(bundle: AuthBundle): AccountIdentity | null {
    const data = parseJson(bundle['auth.json']);
    const claims = decodeJwt(data?.tokens?.id_token);
    if (!claims?.email) return null;
    const plan = claims['https://api.openai.com/auth']?.chatgpt_plan_type;
    return {
      email: claims.email,
      name: claims.name || undefined,
      plan: plan ? `ChatGPT ${String(plan).charAt(0).toUpperCase()}${String(plan).slice(1)}` : undefined
    };
  }

  fingerprint(bundle: AuthBundle): string {
    const t = parseJson(bundle['auth.json'])?.tokens ?? {};
    return shortHash(`${t.refresh_token ?? ''}|${t.access_token ?? ''}`);
  }
}

// ─────────────────────────────── AntiGravity / Gemini ───────────────────────────────
//
// AntiGravity's `agy` keeps its login in TWO places and syncs them:
//   - OS keychain item service "gemini", account "antigravity" (go-keyring format)
//   - ~/.gemini/jetski-standalone-oauth-token (read by the VS Code extension)
// Both must be swapped together or `agy` restores the other one.
// ~/.gemini/oauth_creds.json is Gemini CLI's login; swapped along when present.

const AGY_KEYRING = { service: 'gemini', account: 'antigravity' };
const KEYRING_PART = 'keyring-gemini-antigravity';
const JETSKI_PART = 'jetski-standalone-oauth-token';
const GEMINI_CLI_PART = 'oauth_creds.json';
const GEMINI_FILE_PARTS = [JETSKI_PART, GEMINI_CLI_PART];
const GEMINI_ACCOUNTS_PART = 'google_accounts.json';

/** go-keyring on macOS stores "go-keyring-base64:<b64>" (or "go-keyring-encoded:<hex>"). */
function decodeGoKeyring(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  if (raw.startsWith('go-keyring-base64:')) return Buffer.from(raw.slice(18), 'base64').toString('utf8');
  if (raw.startsWith('go-keyring-encoded:')) return Buffer.from(raw.slice(19), 'hex').toString('utf8');
  return raw;
}

/** Token object for any part, whichever shape it uses. */
function geminiToken(part: string, text: string | undefined): any | null {
  const d = parseJson(part === KEYRING_PART ? decodeGoKeyring(text) : text);
  if (!d) return null;
  const t = part === GEMINI_CLI_PART ? d : d.token ?? d;
  return t && (t.refresh_token || t.access_token) ? d : null;
}

function geminiEmail(part: string, text: string | undefined): AccountIdentity | null {
  const d = geminiToken(part, text);
  if (!d) return null;
  if (typeof d.id_token_email === 'string' && d.id_token_email) return { email: d.id_token_email };
  const claims = decodeJwt(d.id_token);
  return claims?.email ? { email: claims.email, name: claims.name || undefined } : null;
}

class GeminiAdapter implements AuthAdapter {
  readonly provider = 'gemini' as const;
  readonly label = 'AntiGravity';

  private get dir(): string {
    return path.join(home(), '.gemini');
  }

  async readLive(): Promise<AuthBundle | null> {
    const bundle: AuthBundle = {};
    const kr = await keyringGet(AGY_KEYRING.service, AGY_KEYRING.account);
    if (kr && geminiToken(KEYRING_PART, kr)) bundle[KEYRING_PART] = kr;

    for (const part of GEMINI_FILE_PARTS) {
      let text = readText(path.join(this.dir, part));
      if (!text || !geminiToken(part, text)) continue;
      if (part === GEMINI_CLI_PART) {
        const d = parseJson(text)!;
        for (const k of ['active_profile_id', 'swapped_at', 'account_email', 'api_key']) delete d[k];
        text = JSON.stringify(d, null, 2);
      }
      bundle[part] = text;
    }
    if (!bundle[KEYRING_PART] && !bundle[JETSKI_PART] && !bundle[GEMINI_CLI_PART]) return null;

    const accounts = readText(path.join(this.dir, GEMINI_ACCOUNTS_PART));
    if (accounts) bundle[GEMINI_ACCOUNTS_PART] = accounts;
    return bundle;
  }

  async writeLive(bundle: AuthBundle): Promise<void> {
    if (!bundle[KEYRING_PART] && !bundle[JETSKI_PART] && !bundle[GEMINI_CLI_PART]) {
      throw new Error('Saved AntiGravity login is empty.');
    }
    // Keychain first: it's what `agy` trusts.
    if (bundle[KEYRING_PART]) {
      const ok = await keyringSet(AGY_KEYRING.service, AGY_KEYRING.account, bundle[KEYRING_PART]);
      if (!ok) throw new Error("couldn't write the AntiGravity login to the system keychain");
    } else {
      await keyringDelete(AGY_KEYRING.service, AGY_KEYRING.account);
    }
    for (const part of GEMINI_FILE_PARTS) {
      const target = path.join(this.dir, part);
      if (bundle[part]) await writeFileAtomic(target, bundle[part]);
      else await removeFile(target); // don't leave the previous account's token behind
    }
    const email = this.identify(bundle)?.email;
    if (email) {
      await updateJsonFile(path.join(this.dir, GEMINI_ACCOUNTS_PART), (acc) => {
        const old: string[] = Array.isArray(acc.old) ? acc.old : [];
        if (acc.active && acc.active !== email && !old.includes(acc.active)) old.push(acc.active);
        acc.active = email;
        acc.old = old.filter((e) => e !== email);
      });
    }
  }

  async clearLive(): Promise<void> {
    await keyringDelete(AGY_KEYRING.service, AGY_KEYRING.account);
    for (const part of GEMINI_FILE_PARTS) await removeFile(path.join(this.dir, part));
  }

  identify(bundle: AuthBundle): AccountIdentity | null {
    // AntiGravity's own login wins over Gemini CLI's file.
    for (const part of [KEYRING_PART, JETSKI_PART, GEMINI_CLI_PART]) {
      const who = geminiEmail(part, bundle[part]);
      if (who) return who;
    }
    return null;
  }

  fingerprint(bundle: AuthBundle): string {
    const parts = [KEYRING_PART, ...GEMINI_FILE_PARTS].map((p) => {
      const d = geminiToken(p, bundle[p]);
      const t = p === GEMINI_CLI_PART ? d : d?.token ?? d;
      return `${t?.refresh_token ?? ''}|${t?.access_token ?? ''}`;
    });
    return shortHash(parts.join('#'));
  }

  async prepareForChange(): Promise<void> {
    await stopStaleAgyHubs();
  }
}

export const claudeAdapter = new ClaudeAdapter();

export const adapters: Record<AIProvider, AuthAdapter> = {
  claude: claudeAdapter,
  openai: new CodexAdapter(),
  gemini: new GeminiAdapter()
};

export const PROVIDERS: AIProvider[] = ['openai', 'gemini', 'claude'];
