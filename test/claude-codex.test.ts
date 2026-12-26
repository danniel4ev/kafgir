import { cleanup, file, jwt, kc, put, reset } from './sandbox';
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import { after, afterEach, beforeEach, test } from 'node:test';
import { AccountManager } from '../src/services/AccountManager';
import { QuotaTracker } from '../src/services/QuotaTracker';
import { adapters } from '../src/services/auth/adapters';

const SERVICE = 'Claude Code-credentials';
const user = process.env.USER || os.userInfo().username;
/** Where Claude Code keeps its login: the keychain on macOS, a file elsewhere. */
const claudeFile = file('.claude', '.credentials.json');
const claudeStore = process.platform === 'darwin'
  ? { set: (v: string) => kc.set(SERVICE, user, v), get: () => kc.get(SERVICE, user)! }
  : { set: (v: string) => put(claudeFile, v), get: () => fs.readFileSync(claudeFile, 'utf8') };
const realFetch = globalThis.fetch;
beforeEach(reset);
afterEach(() => void (globalThis.fetch = realFetch));
after(cleanup);

// Shapes below match Claude Code 2.1.355 and Codex 0.177.4.
function signInClaude(email: string): void {
  const shared = { mcpOAuth: { s: { accessToken: 'mcp' } }, keychainOverflow: { slot: 'a', key: 'k' } };
  const claudeAiOauth = { accessToken: `at-${email}`, refreshToken: `rt-${email}`, expiresAt: Date.now() + 3_600_000, subscriptionType: 'pro' };
  claudeStore.set(JSON.stringify({ ...shared, claudeAiOauth }));
  put(file('.claude.json'), JSON.stringify({ keep: 1, oauthAccount: { emailAddress: email } }));
}
function signInCodex(email: string): void {
  const id_token = jwt({ email, 'https://api.openai.com/auth': { chatgpt_plan_type: 'plus' } });
  put(file('.codex/auth.json'), JSON.stringify({ auth_mode: 'chatgpt', OPENAI_API_KEY: null, tokens: { id_token, access_token: `at-${email}`, refresh_token: `rt-${email}`, account_id: 'acc' } }));
}
const stubFetch = (body: object) => {
  globalThis.fetch = (async () => new Response(JSON.stringify(body))) as typeof fetch;
};

for (const [provider, signIn] of [['claude', signInClaude], ['openai', signInCodex]] as const) {
  test(`${provider}: add an account, then switch back and forth`, async () => {
    const manager = new AccountManager();
    signIn('a@x.com');
    await manager.syncAll();
    assert.equal((await (manager as any).startLoginUnlocked(provider, {})).success, true);
    assert.equal(await adapters[provider].readLive(), null);
    signIn('b@x.com');
    assert.equal((await (manager as any).tryCompleteLogin(provider)).profile.email, 'b@x.com');
    for (const email of ['a@x.com', 'b@x.com']) {
      const res = await manager.switchAccount(manager.getProfiles().find((p) => p.provider === provider && p.email === email)!.id, { restart: false });
      assert.equal(res.success, true, res.message);
      assert.equal(adapters[provider].identify((await adapters[provider].readLive())!)?.email, email);
    }
    manager.dispose();
  });
}

test('claude: switching keeps MCP logins, the keychain overflow pointer and other settings', async () => {
  signInClaude('a@x.com');
  const a = (await adapters.claude.readLive())!;
  signInClaude('b@x.com');
  await adapters.claude.writeLive(a);
  const store = JSON.parse(claudeStore.get());
  assert.equal(store.claudeAiOauth.refreshToken, 'rt-a@x.com');
  assert.equal(store.mcpOAuth.s.accessToken, 'mcp');
  assert.deepEqual(store.keychainOverflow, { slot: 'a', key: 'k' });
  assert.equal(JSON.parse(fs.readFileSync(file('.claude.json'), 'utf8')).keep, 1);
});

test('claude: sign-out and switching work when mcpOAuth exceeds security -i 4 KB line limit', async () => {
  const largeMcp = { mcpOAuth: { big: { accessToken: 'm'.repeat(5500) } } };
  const writeClaude = (email: string) => {
    const claudeAiOauth = { accessToken: `at-${email}`, refreshToken: `rt-${email}`, expiresAt: Date.now() + 3_600_000, subscriptionType: 'pro' };
    claudeStore.set(JSON.stringify({ ...largeMcp, claudeAiOauth }));
    put(file('.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: email } }));
  };
  const manager = new AccountManager();
  writeClaude('a@x.com');
  await manager.syncAll();

  const start = await (manager as any).startLoginUnlocked('claude', {});
  assert.equal(start.success, true, start.message);
  assert.equal(await adapters.claude.readLive(), null);
  assert.equal(JSON.parse(claudeStore.get()).mcpOAuth.big.accessToken.length, 5500);

  writeClaude('b@x.com');
  assert.equal((await (manager as any).tryCompleteLogin('claude')).profile.email, 'b@x.com');
  const aId = manager.getProfiles().find((p) => p.provider === 'claude' && p.email === 'a@x.com')!.id;
  const sw = await manager.switchAccount(aId, { restart: false });
  assert.equal(sw.success, true, sw.message);
  assert.equal(adapters.claude.identify((await adapters.claude.readLive())!)?.email, 'a@x.com');
  assert.equal(JSON.parse(claudeStore.get()).mcpOAuth.big.accessToken.length, 5500);
  manager.dispose();
});

test('claude: live usage', async () => {
  signInClaude('a@x.com');
  const manager = new AccountManager();
  await manager.syncAll();
  const resets_at = '2099-01-01T00:00:00+00:00';
  stubFetch({ five_hour: { utilization: 19, resets_at }, seven_day: { utilization: 18, resets_at }, limits: [] });
  await new QuotaTracker(manager).refreshProvider('claude');
  const q = manager.getActiveProfile('claude')!.quota;
  assert.deepEqual([q.source, q.sessionLimit.usedPercent, q.weeklyLimit.usedPercent], ['live', 19, 18]);
  manager.dispose();
});

test('codex: live usage', async () => {
  signInCodex('a@x.com');
  const manager = new AccountManager();
  await manager.syncAll();
  const reset_at = 4_000_000_000;
  stubFetch({ email: 'a@x.com', plan_type: 'plus', rate_limit: { limit_reached: false, primary_window: { used_percent: 12, reset_at }, secondary_window: { used_percent: 34, reset_at } } });
  await new QuotaTracker(manager).refreshProvider('openai');
  const q = manager.getActiveProfile('openai')!.quota;
  assert.deepEqual([q.source, q.sessionLimit.usedPercent, q.weeklyLimit.usedPercent, q.planName], ['live', 12, 34, 'ChatGPT Plus']);
  manager.dispose();
});
