import { agyLogin, cleanup, file, put, reset } from './sandbox';
import { after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as path from 'path';
import { spawn, spawnSync } from 'child_process';
import { newLog, parseCodexLine, SkillTracker } from '../src/services/SkillTracker';
import { adapters } from '../src/services/auth/adapters';
import * as claudeStatusLine from '../src/services/auth/claudeStatusLine';
import { keyringDelete, keyringGet, keyringSet } from '../src/services/auth/keyring';
import { findAgyHubs } from '../src/services/auth/processes';

const isWindows = process.platform === 'win32';

beforeEach(reset);
after(cleanup);

// --- paths written with backslashes (checked on every system) ---

test('codex: a skill read through a Windows path counts', () => {
  const load = (name: string, args: object) => {
    const log = newLog();
    const payload = { type: 'function_call', name, arguments: JSON.stringify(args) };
    parseCodexLine(JSON.stringify({ type: 'response_item', timestamp: new Date().toISOString(), payload }), log);
    return [...log.loads.keys()];
  };
  // "\new" and "\notes" must not be taken for line breaks.
  assert.deepEqual(load('shell', { cmd: 'Get-Content C:\\Users\\new\\.codex\\skills\\notes\\SKILL.md' }), ['notes']);
  assert.deepEqual(load('shell', { cmd: "Get-Content -Raw 'C:\\Users\\me\\skills\\pdf\\SKILL.md'" }), ['pdf']);
  assert.deepEqual(load('shell', { command: ['powershell', 'type C:\\s\\new\\SKILL.md'] }), ['new']);
  assert.deepEqual(load('shell', { cmd: 'cat /s/tdd/SKILL.md\ncat /s/pdf/SKILL.md' }), ['tdd', 'pdf']);
  assert.deepEqual(load('shell', { cmd: 'dir C:\\Users\\me\\skills\\pdf\\SKILL.md' }), []);
});

test('antigravity: a skill read through a Windows path counts', { skip: spawnSync('sqlite3', ['-version']).status !== 0 }, async () => {
  const db = file('.gemini', 'antigravity', 'conversations', 'c.db');
  put(db, '');
  const step = (i: number, p: string) =>
    `insert into steps values (${i}, 8, 3, x'${Buffer.from(JSON.stringify({ AbsolutePath: p })).toString('hex')}');`;
  const sql = 'create table steps (idx, step_type, status, step_payload);' +
    step(1, 'C:\\Users\\me\\.gemini\\skills\\pdf\\SKILL.md') + step(2, '/Users/me/.gemini/skills/tdd/SKILL.md');
  assert.equal(spawnSync('sqlite3', [db, sql]).status, 0);
  let got: any;
  await new SkillTracker({ setSkillReports: (r: any) => (got = r) } as any).refresh();
  assert.deepEqual(got.gemini.sessions[0].skills.map((s: any) => [s.name, s.origin]).sort(), [['pdf', 'user'], ['tdd', 'user']]);
});

// --- Claude's status line ---

test('claude status line: the script saves the limits and still runs yours', { skip: spawnSync('sh', ['-c', 'exit 0']).status !== 0 }, async () => {
  put(file('.claude', 'settings.json'), JSON.stringify({ statusLine: { type: 'command', command: 'echo mine' } }));
  await claudeStatusLine.install();
  const { command } = JSON.parse(fs.readFileSync(file('.claude', 'settings.json'), 'utf8')).statusLine;
  const input = JSON.stringify({ rate_limits: { five_hour: { used_percentage: 12, resets_at: 4_000_000_000 } } });
  const r = spawnSync('sh', ['-c', command], { input, encoding: 'utf8' });
  assert.equal(r.stdout.trim(), 'mine', r.stderr);
  assert.equal(claudeStatusLine.readLimits()?.fiveHour?.usedPercent, 12);
});

// --- Windows itself ---

test('credential manager: saves, reads and removes a login', { skip: !isWindows }, async () => {
  const service = `kafgir-test-${process.pid}`;
  const secret = `{"token":"a'b\\"c $HOME é کفگیر","pad":"${'x'.repeat(2000)}"}`;
  try {
    assert.equal(await keyringGet(service, 'me'), null);
    assert.equal(await keyringSet(service, 'me', secret), true);
    assert.equal(await keyringGet(service, 'me'), secret);
    assert.equal(await keyringGet(service, 'someone else'), null);
    // Windows allows 2560 bytes: a longer login is refused and the saved one stays.
    assert.equal(await keyringSet(service, 'me', 'y'.repeat(3000)), false);
    assert.equal(await keyringGet(service, 'me'), secret);
  } finally {
    await keyringDelete(service, 'me');
  }
  assert.equal(await keyringGet(service, 'me'), null);
});

test('antigravity: its background process is found', { skip: !isWindows }, async () => {
  const exe = file('.gemini', 'bin', 'agy.exe');
  fs.mkdirSync(path.dirname(exe), { recursive: true });
  fs.copyFileSync(process.execPath, exe);
  const child = spawn(exe, ['-e', 'setTimeout(() => {}, 60000)', '--', '--hub', '--hub-port=4567', '--app_data_dir=antigravity']);
  try {
    put(file('.gemini', 'antigravity', 'daemon', 'hub_4567.json'), JSON.stringify({ pid: child.pid, csrfToken: 'secret' }));
    const hub = (await findAgyHubs()).find((h) => h.pid === child.pid);
    assert.deepEqual([hub?.port, hub?.csrfToken, hub?.ours, hub?.orphan], [4567, 'secret', true, false]);
  } finally {
    const gone = new Promise((r) => child.once('exit', r));
    child.kill();
    await gone;
  }
});

// Uses AntiGravity's own entry in the Credential Manager, so never on a computer someone signs in on.
const mayTouchLogin = isWindows && Boolean(process.env.CI || process.env.KAFGIR_TEST_LOGINS);
test('antigravity: switching logins through the credential manager', { skip: !mayTouchLogin }, async () => {
  const agy = adapters.gemini;
  // Unlike on macOS, go-keyring saves the plain text here.
  const login = (email: string) => Buffer.from(agyLogin(email).slice('go-keyring-base64:'.length), 'base64').toString();
  const live = async () => agy.identify((await agy.readLive()) ?? {})?.email;
  try {
    await keyringSet('gemini', 'antigravity', login('a@x.com'));
    const a = (await agy.readLive())!;
    await agy.clearLive();
    assert.equal(await agy.readLive(), null);
    await keyringSet('gemini', 'antigravity', login('b@x.com'));
    assert.equal(await live(), 'b@x.com');
    await agy.writeLive(a);
    assert.equal(await live(), 'a@x.com');
    assert.equal(await keyringGet('gemini', 'antigravity'), login('a@x.com'));
  } finally {
    await keyringDelete('gemini', 'antigravity');
  }
});
