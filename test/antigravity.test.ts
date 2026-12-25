import { agyLogin, cleanup, file, kc, put, reset, setProcesses } from './sandbox';
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import * as http from 'http';
import { ChildProcess, spawn } from 'child_process';
import { AddressInfo } from 'net';
import { after, afterEach, beforeEach, test } from 'node:test';
import { AccountManager } from '../src/services/AccountManager';
import { QuotaTracker } from '../src/services/QuotaTracker';
import { adapters } from '../src/services/auth/adapters';
import { CredentialVault } from '../src/services/auth/CredentialVault';
import { findAgyHubs } from '../src/services/auth/processes';

const agy = adapters.gemini;
const LEGACY = 'antigravity';
const UNIFIED = 'antigravity-unified';
const flag = file('.gemini', 'antigravity-unified-session');
const signInLegacy = (email: string) => kc.set('gemini', LEGACY, agyLogin(email));
const signInUnified = (email: string) => {
  kc.set('gemini', UNIFIED, agyLogin(email, true));
  put(flag, '');
};
const liveEmail = async () => {
  const live = await agy.readLive();
  return live && agy.identify(live)?.email;
};

const cleanups: (() => void)[] = [];
beforeEach(reset);
afterEach(() => cleanups.splice(0).forEach((fn) => fn()));
after(cleanup);

/** A fake hub: a real child process (so pids are alive) and an HTTP API that checks the token. */
async function startHub(email: string, opts: { token?: 'file' | 'args'; filePid?: number } = {}): Promise<ChildProcess> {
  const server = http.createServer((req, res) => {
    if (req.headers['x-codeium-csrf-token'] !== 'secret') return void res.writeHead(403).end();
    const body = req.url!.endsWith('/GetUserStatus')
      ? { userStatus: { email, planStatus: { planInfo: { planName: 'Pro' } } } }
      : {
          response: {
            groups: [
              {
                displayName: 'Gemini Models',
                buckets: [
                  { window: 'weekly', remainingFraction: 0.75, resetTime: '2099-01-01T00:00:00Z' },
                  { window: '5h', remainingFraction: 0.4, resetTime: '2099-01-01T00:00:00Z' }
                ]
              }
            ]
          }
        };
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const port = (server.address() as AddressInfo).port;
  const child = spawn('/bin/sleep', ['60']);
  cleanups.push(() => (server.close(), child.kill()));
  const viaArgs = opts.token === 'args';
  setProcesses([
    `${child.pid} ${process.pid} /Users/x/.gemini/bin/agy --hub --hub-port=${port} --app_data_dir=antigravity${viaArgs ? ' --csrf_token=secret' : ''} --add-dir=/x`
  ]);
  if (!viaArgs) {
    put(
      file('.gemini/antigravity/daemon', `hub_${port}.json`),
      JSON.stringify({ pid: opts.filePid ?? child.pid, httpPort: port, csrfToken: 'secret' })
    );
  }
  return child;
}

test('reads the legacy login when there is no unified session', async () => {
  signInLegacy('old@x.com');
  kc.set('gemini', UNIFIED, agyLogin('new@x.com', true));
  assert.equal(await liveEmail(), 'old@x.com');
});

test('reads the unified login when the session flag exists, ignoring the legacy one', async () => {
  signInLegacy('old@x.com');
  signInUnified('new@x.com');
  assert.equal(await liveEmail(), 'new@x.com');
});

test('flag without a unified login means signed out', async () => {
  signInLegacy('old@x.com');
  put(flag, '');
  assert.equal(await agy.readLive(), null);
});

test('reads the unified file when no keychain item exists', async () => {
  put(file('.gemini/jetski-standalone-oauth-token-unified'), JSON.stringify({ token: { refresh_token: 'r' }, id_token_email: 'f@x.com' }));
  put(flag, '');
  assert.equal(await liveEmail(), 'f@x.com');
});

test('switching between legacy and unified logins through the vault moves the flag too', async () => {
  const vault = new CredentialVault(file('.kafgir/vault'));
  const save = async (id: string) => {
    const live = (await agy.readLive())!;
    await vault.save('gemini', id, live, { email: 'x', fingerprint: agy.fingerprint(live) });
  };
  signInLegacy('old@x.com');
  await save('old');
  signInUnified('new@x.com');
  await save('new');

  await agy.writeLive(vault.load('gemini', 'old')!);
  assert.equal(fs.existsSync(flag), false);
  assert.equal(await liveEmail(), 'old@x.com');

  await agy.writeLive(vault.load('gemini', 'new')!);
  assert.equal(fs.existsSync(flag), true);
  assert.equal(await liveEmail(), 'new@x.com');
});

test('signing out clears only the slot in use', async () => {
  signInLegacy('old@x.com');
  signInUnified('new@x.com');
  await agy.clearLive();
  assert.equal(await agy.readLive(), null);
  assert.equal(kc.get('gemini', UNIFIED), null);
  assert.equal(kc.get('gemini', LEGACY), agyLogin('old@x.com'));
});

test('fingerprint changes when a sign-in is completed with the same tokens', async () => {
  const part = 'keyring-gemini-antigravity-unified';
  const a = { [part]: agyLogin('a@x.com', true, { auth_method: undefined }) };
  assert.notEqual(agy.fingerprint(a), agy.fingerprint({ [part]: agyLogin('a@x.com', true) }));
});

test('writes a login longer than security -i 4 KB line limit without truncation', async () => {
  signInLegacy('old@x.com');
  const big = agyLogin('b@x.com', false, { pad: 'x'.repeat(3000) });
  await agy.writeLive({ 'keyring-gemini-antigravity': big });
  assert.equal(await liveEmail(), 'b@x.com');
  assert.equal(kc.get('gemini', LEGACY), big);
});

test('finds the hub token in the discovery file, or on the command line of older versions', async () => {
  await startHub('a@x.com');
  assert.equal((await findAgyHubs())[0].csrfToken, 'secret');
  await startHub('a@x.com', { token: 'args' });
  assert.equal((await findAgyHubs())[0].csrfToken, 'secret');
});

test("ignores a discovery file left by another process on the same port", async () => {
  await startHub('a@x.com', { filePid: 1 });
  assert.equal((await findAgyHubs())[0].csrfToken, '');
});

test('usage: shows live quota for the signed-in account', async () => {
  signInUnified('new@x.com');
  await startHub('new@x.com');
  const manager = new AccountManager();
  cleanups.push(() => manager.dispose());
  await manager.syncAll();
  await new QuotaTracker(manager).refreshProvider('gemini');
  const q = manager.getActiveProfile('gemini')!.quota;
  assert.equal(q.source, 'live');
  assert.equal(q.sessionLimit.remainingPercent, 40);
  assert.equal(q.weeklyLimit.remainingPercent, 75);
});

test('usage: never shows numbers from a different account', async () => {
  signInUnified('new@x.com');
  await startHub('someone@x.com');
  const manager = new AccountManager();
  cleanups.push(() => manager.dispose());
  await manager.syncAll();
  await new QuotaTracker(manager).refreshProvider('gemini');
  assert.equal(manager.getActiveProfile('gemini')!.quota.source, 'none');
});

test('add account: a unified sign-in is saved, then both accounts can be switched', async () => {
  signInLegacy('old@x.com');
  const hub = await startHub('old@x.com');
  const manager = new AccountManager();
  cleanups.push(() => manager.dispose());
  const internals = manager as any;
  await manager.syncAll();

  assert.equal((await internals.startLoginUnlocked('gemini', { nickname: 'Work' })).success, true);
  assert.notEqual(hub.signalCode ?? hub.exitCode, null, "this window's hub was stopped");
  assert.equal(await internals.tryCompleteLogin('gemini'), 'waiting');

  setProcesses([]);
  signInUnified('new@x.com');
  const done = await internals.tryCompleteLogin('gemini');
  assert.equal(done.isNew, true);
  assert.equal(done.profile.name, 'Work');
  assert.equal(manager.getActiveProfile('gemini')!.email, 'new@x.com');

  for (const email of ['old@x.com', 'new@x.com']) {
    const target = manager.getProfiles().find((p) => p.email === email)!;
    const res = await manager.switchAccount(target.id, { restart: false });
    assert.equal(res.success, true, res.message);
    assert.equal(await liveEmail(), email);
  }
});

test('add account: cancelling restores the previous login', async () => {
  signInUnified('new@x.com');
  const manager = new AccountManager();
  cleanups.push(() => manager.dispose());
  await manager.syncAll();
  await (manager as any).startLoginUnlocked('gemini', {});
  assert.equal(await agy.readLive(), null);
  await manager.cancelLogin('gemini');
  assert.equal(await liveEmail(), 'new@x.com');
});
