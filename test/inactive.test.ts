import { agyLogin, cleanup, file, jwt, kc, put, reset } from './sandbox';
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { after, afterEach, beforeEach, test } from 'node:test';
import { AccountManager } from '../src/services/AccountManager';
import { QuotaTracker } from '../src/services/QuotaTracker';
import { StatusBarManager } from '../src/services/StatusBarManager';
import { AccountProfile } from '../src/types';

const HOUR = 3_600_000;
const realFetch = globalThis.fetch;
let manager: AccountManager;
beforeEach(() => {
  reset();
  manager = new AccountManager();
});
afterEach(() => {
  manager.dispose();
  globalThis.fetch = realFetch;
});
after(cleanup);

const get = (email: string) => manager.getProfiles().find((p) => p.email === email)!;
const left = (p: AccountProfile) =>
  [p.quota.sessionLimit, p.quota.weeklyLimit].map((m) => (m.available === false ? null : m.remainingPercent));
const setQuota = (email: string, quota: object) => manager.updateProfile(get(email).id, { quota: quota as any });
const metric = (usedPercent: number, resetTimestamp?: number) => ({
  name: 'x', usedPercent, remainingPercent: 100 - usedPercent, resetLabel: 'Resets in 1h', resetTimestamp, available: true
});

async function codexAccounts(expiresInMs: number): Promise<void> {
  for (const email of ['idle@x.com', 'active@x.com']) {
    const access_token = jwt({ exp: (Date.now() + expiresInMs) / 1000, for: email });
    put(file('.codex/auth.json'), JSON.stringify({ tokens: { id_token: jwt({ email }), access_token, refresh_token: email } }));
    await manager.syncAll();
  }
}

test('agy: an inactive account is read by a sandboxed agy on a copy of its login', async () => {
  // Stands in for agy: serves the account found in *its* home and reports what it can reach.
  put(
    file('.gemini/bin/agy'),
    `#!${process.execPath}
const fs = require('fs'), http = require('http'), cp = require('child_process');
const g = process.env.HOME + '/.gemini/';
const unified = fs.existsSync(g + 'antigravity-unified-session');
const email = JSON.parse(fs.readFileSync(g + 'jetski-standalone-oauth-token' + (unified ? '-unified' : ''))).id_token_email;
const keychain = cp.spawnSync('/usr/bin/security', ['help']).error ? 'blocked' : 'REACHABLE';
http.createServer((q, r) => {
  if (q.headers['x-codeium-csrf-token'] !== process.env.ANTIGRAVITY_SERVER_CSRF_TOKEN) return r.writeHead(403).end();
  r.end(JSON.stringify(q.url.endsWith('GetUserStatus')
    ? { userStatus: { email, userTier: { description: 'keychain ' + keychain } } }
    : { response: { groups: [{ displayName: 'Gemini Models', buckets: [{ window: '5h', remainingFraction: 0.7 }, { window: 'weekly', remainingFraction: 0.9 }] }] } }));
}).listen(Number(process.argv.find((a) => a.startsWith('--hub-port=')).slice(11)), '127.0.0.1');
`
  );
  fs.chmodSync(file('.gemini/bin/agy'), 0o755);
  kc.set('gemini', 'antigravity', agyLogin('legacy@x.com'));
  await manager.syncAll();
  for (const email of ['unified@x.com', 'active@x.com']) {
    kc.set('gemini', 'antigravity-unified', agyLogin(email, true));
    put(file('.gemini/antigravity-unified-session'), '');
    await manager.syncAll();
  }

  // A temp folder of its own: an installed Kafgir puts login copies in the shared one too.
  const realTmp = process.env.TMPDIR;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kafgir-probes-'));
  process.env.TMPDIR = tmp;
  try {
    await new QuotaTracker(manager).refreshInactive(0);
    assert.deepEqual(fs.readdirSync(tmp), [], 'login copies deleted');
  } finally {
    if (realTmp === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = realTmp;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  for (const email of ['legacy@x.com', 'unified@x.com']) {
    assert.deepEqual(left(get(email)), [70, 90]);
    assert.equal(get(email).quota.planName, 'keychain blocked');
  }
  assert.equal(get('active@x.com').quota.source, 'none', 'the active account is not probed');
  assert.equal(kc.get('gemini', 'antigravity-unified'), agyLogin('active@x.com', true));
});

test('codex: an inactive account is read with its own saved token, and not again too soon', async () => {
  await codexAccounts(HOUR);
  const asked: string[] = [];
  globalThis.fetch = (async (_url: string, init: any) => {
    asked.push(JSON.parse(Buffer.from(init.headers.Authorization.split('.')[1], 'base64url').toString()).for);
    return new Response(JSON.stringify({ rate_limit: { primary_window: { used_percent: 20, limit_window_seconds: 18000 }, secondary_window: { used_percent: 40, limit_window_seconds: 604800 } } }));
  }) as typeof fetch;
  const tracker = new QuotaTracker(manager);
  await tracker.refreshInactive(HOUR);
  await tracker.refreshInactive(HOUR);
  assert.deepEqual(asked, ['idle@x.com']);
  assert.deepEqual(left(get('idle@x.com')), [80, 60]);
});

test('expired saved token: no request, keeps the last reading and applies resets', async () => {
  await codexAccounts(-HOUR);
  globalThis.fetch = (async () => assert.fail('must not be called')) as typeof fetch;
  setQuota('idle@x.com', {
    source: 'live', liveAt: Date.now() - 48 * HOUR,
    sessionLimit: metric(93, Date.now() - 46 * HOUR), weeklyLimit: metric(51, Date.now() + 24 * HOUR)
  });
  await new QuotaTracker(manager).refreshInactive(0);
  assert.deepEqual(left(get('idle@x.com')), [100, 49]);
});

test('claude: an inactive account is read while its saved token is valid', async () => {
  for (const email of ['idle@x.com', 'active@x.com']) {
    kc.set('Claude Code-credentials', process.env.USER || os.userInfo().username, JSON.stringify({ claudeAiOauth: { accessToken: email, refreshToken: 'r', expiresAt: Date.now() + HOUR } }));
    put(file('.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: email } }));
    await manager.syncAll();
  }
  globalThis.fetch = (async (_u: string, init: any) => {
    assert.equal(init.headers.Authorization, 'Bearer idle@x.com');
    return new Response(JSON.stringify({ five_hour: { utilization: 5 }, seven_day: { utilization: 25 } }));
  }) as typeof fetch;
  await new QuotaTracker(manager).refreshInactive(0);
  assert.deepEqual(left(get('idle@x.com')), [95, 75]);
});

test("codex: a plan's only, week-long window is shown as weekly", async () => {
  await codexAccounts(HOUR);
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ rate_limit: { primary_window: { used_percent: 45, limit_window_seconds: 604800 }, secondary_window: null } }))) as typeof fetch;
  const tracker = new QuotaTracker(manager);
  await tracker.refreshProvider('openai');
  assert.deepEqual(left(get('active@x.com')), [null, 55]);
});

test('status bar: shows the 5-hour window, with both in the tooltip', async () => {
  await codexAccounts(HOUR);
  const bar = new StatusBarManager(manager) as any;
  setQuota('active@x.com', { source: 'live', sessionLimit: metric(20), weeklyLimit: metric(67) });
  assert.match(bar.item.text, /C:80%$/);
  assert.match(bar.item.tooltip.value, /5h `80%`.*Weekly `33%`/);
  setQuota('active@x.com', { sessionLimit: { ...metric(0), available: false } });
  assert.match(bar.item.text, /C:—$/);
});
