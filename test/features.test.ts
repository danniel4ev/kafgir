import { cleanup, file, put, reset } from './sandbox';
import { after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as path from 'path';
import { duration, forecast, withSample } from '../src/shared/forecast';
import { Claims } from '../src/services/Claims';
import { bestAlternative, describeLow, QuotaAlerts } from '../src/services/QuotaAlerts';
import { describeTurn, TurnEvent, TurnWatcher } from '../src/services/TurnNotifier';
import { UsageLedger } from '../src/services/UsageLedger';
import { keyringDelete, keyringGet, keyringSet } from '../src/services/auth/keyring';
import { AccountProfile, AgentTurn, ProviderQuota, QuotaHistoryItem } from '../src/types';
import * as vscodeStub from './stubs/vscode';
import { run } from '../src/services/auth/fsUtil';

after(cleanup);
beforeEach(reset);

const MIN = 60_000;
const NOW = Date.now();
const metric = (used: number, resetsIn = 180 * MIN) => ({
  name: '', usedPercent: used, remainingPercent: 100 - used, resetLabel: '', available: true, resetTimestamp: NOW + resetsIn
});
const quota = (session: number, history: QuotaHistoryItem[] = [], weekly = 10): ProviderQuota =>
  ({ source: 'live', updatedAt: NOW, sessionLimit: metric(session), weeklyLimit: metric(weekly, 5 * 24 * 60 * MIN), history }) as any;

// --- forecast ---

test('forecast: projects the recent pace, and says whether the reset comes first', () => {
  const steady = [60, 40, 20].map((m, i) => ({ at: NOW - m * MIN, session: 20 + i * 10 })); // 30 points in an hour
  const f = forecast(quota(50, steady), 'session')!;
  assert.equal(Math.round((f.emptyAt - NOW) / MIN), 100);
  assert.equal(f.beforeReset, true);
  const slow = [{ at: NOW - 60 * MIN, session: 40 }];
  assert.equal(forecast(quota(50, slow), 'session')!.beforeReset, false);
});

test('forecast: ignores usage from before a reset', () => {
  const h = [{ at: NOW - 50 * MIN, session: 90 }, { at: NOW - 30 * MIN, session: 0 }];
  assert.equal(Math.round((forecast(quota(30, h), 'session')!.emptyAt - NOW) / MIN), 70);
});

test('forecast: stays quiet without enough evidence', () => {
  assert.equal(forecast(quota(50), 'session'), undefined);
  assert.equal(forecast(quota(50, [{ at: NOW - 5 * MIN, session: 20 }]), 'session'), undefined, 'too short');
  assert.equal(forecast(quota(50, [{ at: NOW - 60 * MIN, session: 49 }]), 'session'), undefined, 'one rounded point');
  assert.equal(forecast({ ...quota(50, [{ at: NOW - 60 * MIN, session: 20 }]), stale: true }, 'session'), undefined, 'stale');
});

test('history: keeps changes, skips repeats, drops old and unusable entries', () => {
  let h = withSample([{ timestamp: 1 } as any, { at: NOW - 25 * 60 * MIN, session: 1 }], quota(20));
  assert.deepEqual(h.map((x) => x.session), [20]);
  h = withSample(h, { ...quota(20), updatedAt: NOW + MIN });
  assert.equal(h.length, 1, 'unchanged');
  h = withSample(h, { ...quota(21), updatedAt: NOW + 2 * MIN });
  assert.equal(h.length, 2);
  assert.equal(withSample(h, { ...quota(99), updatedAt: NOW }).length, 2, 'older reading');
});

test('durations read naturally', () => {
  assert.deepEqual([20_000, 48 * MIN, 130 * MIN, 24 * 60 * MIN, 72 * 60 * MIN].map(duration), ['1 min', '48 min', '2h 10m', '24h', '3 days']);
});

// --- low-quota alert ---

const account = (id: string, used: number, over: Partial<AccountProfile> = {}): AccountProfile =>
  ({ id, name: id, provider: 'claude', email: `${id}@x.y`, isActive: false, hasLogin: true, quota: quota(used), ...over }) as any;

test('alert: offers the account with the most left, and only one that helps', () => {
  const low = account('home', 90, { isActive: true });
  const pick = (...others: AccountProfile[]) => bestAlternative([low, ...others], low, 15)?.id;
  assert.equal(pick(account('a', 50), account('b', 20)), 'b');
  assert.equal(pick(account('a', 80)), undefined, 'barely better');
  assert.equal(pick(account('a', 0, { hasLogin: false })), undefined, 'would need a sign-in');
  assert.equal(pick(account('a', 0, { provider: 'openai' })), undefined, 'another tool');
  assert.equal(pick(account('a', 0, { quota: quota(0, [], 95) })), undefined, 'weekly limit nearly gone');
});

test('alert: text names the limit, the reset and the pace', () => {
  const p = account('home', 88, { quota: quota(88, [{ at: NOW - 60 * MIN, session: 64 }]) });
  assert.equal(
    describeLow({ profile: p, window: 'session', metric: p.quota.sessionLimit }, NOW),
    'Claude has 12% of its 5-hour limit left, resets in 3h. At this pace it runs out in about 30 min.'
  );
});

test('alert: once per dip across windows, only where someone is looking, and again after recovery', async () => {
  const said: string[] = [];
  const switched: string[] = [];
  const original = vscodeStub.window.showWarningMessage;
  (vscodeStub.window as any).showWarningMessage = async (text: string, button: string) => (said.push(text), button);
  try {
    const make = () => new QuotaAlerts(new Claims(file('claims')), async (id) => void switched.push(id));
    const [one, two] = [make(), make()];
    const state = (used: number) => ({ profiles: [account('home', used, { isActive: true }), account('work', 14)] }) as any;
    (vscodeStub.window as any).state = { focused: false };
    one.check(state(90));
    assert.equal(said.length, 0);
    (vscodeStub.window as any).state = { focused: true };
    for (const w of [one, two, one]) w.check(state(90));
    assert.equal(said.length, 1);
    one.check(state(80)); // hovering around the level doesn't re-arm
    one.check(state(90));
    assert.equal(said.length, 1);
    one.check(state(5));
    one.check(state(90));
    assert.equal(said.length, 2);
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(switched, ['work', 'work']);
  } finally {
    (vscodeStub.window as any).showWarningMessage = original;
  }
});

test('claims: one window wins, for as long as asked', () => {
  const [a, b] = [new Claims(file('claims')), new Claims(file('claims'))];
  assert.deepEqual([a.takeFor('x', 1000, 5000), b.takeFor('x', 1000, 5999), b.takeFor('x', 1000, 6001), b.takeFor('x', 1000, 8000)], [true, false, false, true]);
});

// --- agent finished / waiting ---

test('turns: announces finished and waiting, ignores blips and abandoned turns', async () => {
  const events: TurnEvent[] = [];
  const w = new TurnWatcher((e) => events.push(e), 10);
  const see = (state: AgentTurn['state'], now: number, waitingFor?: string) =>
    w.observe({ claude: { sessions: [], openSessions: 1, turns: [{ id: 's', label: 'Kafgir', state, waitingFor }] } }, now);
  const settle = () => new Promise((r) => setTimeout(r, 25));

  see('idle', 0);
  await settle();
  assert.equal(events.length, 0, 'was already idle');
  see('working', 1000);
  see('idle', 2000);
  see('working', 2001);
  await settle();
  assert.equal(events.length, 0, 'a blip');
  see('waiting', 61_000, 'permission prompt');
  await settle();
  assert.deepEqual(describeTurn(events[0]), { title: 'Claude needs your approval', body: 'Kafgir' });
  see('working', 70_000);
  see('idle', 181_000);
  await settle();
  assert.deepEqual(describeTurn(events[1]), { title: 'Claude is done', body: 'Kafgir · took 3 min' });
  see('working', 200_000);
  see('stalled', 600_000);
  see('idle', 900_000);
  await settle();
  assert.equal(events.length, 2, 'abandoned');
  w.dispose();
});

// --- usage ---

const line = (o: object) => JSON.stringify(o) + '\n';
const today = () => new Date().toISOString();

test('usage: counts each Claude response once, across blocks and resumed sessions', async () => {
  const say = (id: string, out: number) =>
    line({ type: 'assistant', timestamp: today(), cwd: '/code/app', message: { id, usage: { input_tokens: 1, cache_read_input_tokens: 99, output_tokens: out } } });
  const log = file('.claude', 'projects', '-code-app', 'a.jsonl');
  put(log, say('m1', 5) + say('m1', 50) + say('m2', 10));
  put(file('.claude', 'projects', '-code-app', 'resumed.jsonl'), say('m1', 50));
  const ledger = new UsageLedger();
  let r = await ledger.report();
  assert.equal(r.days.length, 14);
  assert.deepEqual(r.days.at(-1)!.claude, { written: 60, read: 200 });
  assert.equal(r.projects[0].name, 'app');
  const half = say('m3', 7);
  fs.appendFileSync(log, half.slice(0, 40)); // caught mid-write
  assert.equal((await ledger.report()).days.at(-1)!.claude.written, 60);
  fs.appendFileSync(log, half.slice(40));
  r = await ledger.report();
  assert.equal(r.days.at(-1)!.claude.written, 67);
});

test('usage: counts Codex responses, not repeated or inherited totals', async () => {
  const count = (total: number, last: number) =>
    line({ timestamp: today(), type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { total_tokens: total }, last_token_usage: { input_tokens: last - 10, output_tokens: 10, total_tokens: last } } } });
  const meta = line({ type: 'session_meta', payload: { cwd: '/code/api' } });
  put(file('.codex', 'sessions', '2026', '01', '01', 'a.jsonl'), meta + count(100, 100) + count(100, 100) + count(250, 150));
  put(file('.codex', 'sessions', '2026', '01', '01', 'fork.jsonl'), meta + count(250, 150) + count(300, 50));
  const r = await new UsageLedger().report();
  assert.deepEqual(r.days.at(-1)!.openai, { written: 30, read: 270 });
  assert.equal(r.projects[0].name, 'api');
});

test('usage: a Codex subagent log replaying its parent is not counted twice', async () => {
  const count = (total: number, last: number) =>
    line({ timestamp: today(), type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { total_tokens: total }, last_token_usage: { input_tokens: 0, output_tokens: last, total_tokens: last } } } });
  const record = (id: string, out: number) =>
    line({ timestamp: today(), type: 'token_usage_record', payload: { response_id: id, usage: { input_tokens: 0, output_tokens: out } } });
  const dir = ['.codex', 'sessions', '2026', '01', '01'];
  put(file(...dir, 'parent.jsonl'), record('r1', 100) + count(100, 100) + record('r2', 50) + count(150, 50));
  put(file(...dir, 'child.jsonl'), count(100, 100) + count(150, 50) + record('r3', 7) + count(157, 7));
  assert.equal((await new UsageLedger().report()).days.at(-1)!.openai.written, 157);
});

// --- logins on Linux ---

test('keyring: saves, reads and removes a login through secret-tool', { skip: process.platform === 'win32' }, async () => {
  const store = file('.kafgir', 'fake-secrets');
  fs.mkdirSync(store, { recursive: true });
  const bin = path.join(process.env.PATH!.split(path.delimiter)[0], 'secret-tool');
  fs.writeFileSync(bin, `#!${process.execPath}
const fs = require('fs'), a = process.argv.slice(2), at = (k) => a[a.indexOf(k) + 1];
const f = ${JSON.stringify(store)} + '/' + encodeURIComponent(at('service') + '|' + at('username'));
if (a[0] === 'store') fs.writeFileSync(f, fs.readFileSync(0));
else if (a[0] === 'clear') fs.rmSync(f, { force: true });
else if (fs.existsSync(f)) process.stdout.write(fs.readFileSync(f)); else process.exit(1);`, { mode: 0o755 });
  const real = Object.getOwnPropertyDescriptor(process, 'platform')!;
  Object.defineProperty(process, 'platform', { value: 'linux' });
  try {
    const secret = `{"token":"a'b\\"c $HOME"}`;
    assert.equal(await keyringGet('svc', 'me'), null);
    assert.equal(await keyringSet('svc', 'me', secret), true);
    assert.equal(await keyringGet('svc', 'me'), secret);
    assert.equal(await keyringGet('svc', 'someone else'), null);
    await keyringDelete('svc', 'me');
    assert.equal(await keyringGet('svc', 'me'), null);
  } finally {
    Object.defineProperty(process, 'platform', real);
  }
});

test('run: a program that never reads its input is not an error', async () => {
  const res = await run(process.execPath, ['-e', 'process.exit(3)'], 'x'.repeat(5_000_000));
  assert.equal(res.code, 3);
});
