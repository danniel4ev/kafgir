import { cleanup } from './sandbox';
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { bestMoment, isTired, LASTS_CAP_MS, rankAccounts, timeline } from '../src/shared/planner';
import { AccountProfile } from '../src/types';

after(cleanup);
const MIN = 60_000;
const HOUR = 60 * MIN;
const NOW = Date.now();
const limit = (left: number, resetsIn?: number) => ({
  name: '', resetLabel: '', remainingPercent: left, usedPercent: 100 - left, resetTimestamp: resetsIn === undefined ? undefined : NOW + resetsIn
});
type Opts = { active?: boolean; login?: boolean; provider?: string; plan?: string; history?: object[] };
const acc = (id: string, s: ReturnType<typeof limit>, w = limit(80, 72 * HOUR), o: Opts = {}): AccountProfile =>
  ({
    id, name: id, provider: o.provider ?? 'claude', isActive: !!o.active, hasLogin: o.login ?? true,
    quota: { source: 'live', updatedAt: NOW, planName: o.plan ?? 'Pro', sessionLimit: s, weeklyLimit: w, history: o.history ?? [] }
  }) as any;
const order = (...p: AccountProfile[]) => rankAccounts(p, NOW).map((a) => a.profile.id);

test('picker: more left wins, and an imminent reset beats a bigger share', () => {
  assert.deepEqual(order(acc('a', limit(30)), acc('b', limit(60))), ['b', 'a']);
  assert.deepEqual(order(acc('later', limit(50, 4 * HOUR)), acc('soon', limit(20, 20 * MIN))), ['soon', 'later']);
});

test('picker: stays on the current account when another is no better', () => {
  assert.deepEqual(order(acc('a', limit(90, HOUR)), acc('b', limit(70, HOUR), undefined, { active: true })), ['b', 'a']);
});

test('picker: a used-up weekly limit rules an account out, and accounts it cannot judge are left out', () => {
  const ranked = rankAccounts([acc('spent', limit(100), limit(0, 24 * HOUR)), acc('ok', limit(10)), acc('no-login', limit(100), undefined, { login: false })], NOW);
  assert.deepEqual(ranked.map((a) => [a.profile.id, a.lastsMs > 0]), [['ok', true], ['spent', false]]);
  assert.deepEqual(rankAccounts([{ ...acc('x', limit(50)), quota: { source: 'none' } } as any], NOW), []);
});

test('picker: uses the pace seen on this tool, but not one from another plan', () => {
  const history = [{ at: NOW - HOUR, session: 0, weekly: 20 }]; // 50 points in an hour
  const current = acc('now', limit(50, 4 * HOUR), undefined, { active: true, history });
  const get = (id: string, ...p: AccountProfile[]) => rankAccounts(p, NOW).find((a) => a.profile.id === id)!;
  const same = get('b', current, acc('b', limit(100, 4.5 * HOUR)));
  assert.deepEqual([Math.round(same.lastsMs / MIN), same.measured], [120, true]);
  const other = get('b', current, acc('b', limit(80, 4.5 * HOUR), undefined, { plan: 'Max' }));
  assert.deepEqual([Math.round(other.lastsMs / MIN), other.measured], [240, false]);
});

test('picker: never promises more than its cap', () => {
  assert.equal(rankAccounts([acc('a', limit(100, HOUR))], NOW)[0].lastsMs, LASTS_CAP_MS);
});

test('timeline: refills at each reset, held back by the tighter limit', () => {
  const p = acc('a', limit(10, HOUR), limit(60, 3 * HOUR));
  assert.deepEqual(timeline(p, NOW, NOW + 6 * HOUR).map((s) => [(s.from - NOW) / HOUR, (s.to - NOW) / HOUR, s.left]), [[0, 1, 10], [1, 3, 60], [3, 6, 100]]);
  assert.deepEqual(timeline(acc('b', limit(10, -MIN), limit(100)), NOW, NOW + HOUR).map((s) => s.left), [100], 'reset since the last reading');
});

test('best moment: earliest time the most is available', () => {
  const a = acc('a', limit(10, HOUR), limit(100));
  const b = acc('b', limit(0, 2 * HOUR), limit(100), { provider: 'openai' });
  assert.deepEqual(bestMoment([a, b], NOW, NOW + 6 * HOUR), { at: NOW + 2 * HOUR, total: 200 });
  assert.equal(bestMoment([a, b], NOW, NOW + 6 * HOUR, 'claude')!.at, NOW + HOUR);
  assert.equal(bestMoment([], NOW, NOW + HOUR), undefined);
});

test('tired: only when the signed-in account is nearly out', () => {
  assert.equal(isTired([acc('a', limit(10), undefined, { active: true })], 'claude'), true);
  assert.equal(isTired([acc('a', limit(10)), acc('b', limit(90), undefined, { active: true })], 'claude'), false);
  assert.equal(isTired([], 'claude'), false);
});
