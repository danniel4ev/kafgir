import { cleanup, file, put, reset } from './sandbox';
import { after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { award, currentStreak, levelOf, milestone, NEW_GROWTH, OUTFITS, wornOutfit, xpForLevel } from '../src/shared/progress';
import { Claims } from '../src/services/Claims';
import { CompanionProgress } from '../src/services/CompanionProgress';
import { decodePng } from '../src/providers/saveRecap';
import { COMPANION_IDS } from '../src/webview/companions';
import { OUTFIT_ART, spriteRuns } from '../src/webview/outfits';

after(cleanup);
beforeEach(reset);
const on = (day: number) => new Date(2026, 2, day, 12);
const done = (id: string, tookMs = 0) => ({ kind: 'done', provider: 'claude', id, label: '', tookMs }) as any;

test('levels: thresholds line up', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(xpForLevel), [0, 50, 150, 300, 500]);
  assert.deepEqual(levelOf(49), { level: 1, into: 49, needed: 50 });
  assert.deepEqual(levelOf(50), { level: 2, into: 0, needed: 100 });
});

test('streak: grows daily across a month end, survives today, and breaks after a missed day', () => {
  let g = award(NEW_GROWTH, 0, new Date(2026, 1, 28, 23));
  g = award(g, 0, new Date(2026, 2, 1, 1));
  g = award(g, 0, new Date(2026, 2, 1, 2));
  assert.deepEqual([g.streak, g.turns], [2, 3]);
  assert.equal(currentStreak(g, on(2)), 2);
  assert.equal(currentStreak(g, on(3)), 0);
  g = award(g, 0, on(3));
  assert.deepEqual([g.streak, g.bestStreak], [1, 2]);
});

test('xp: long turns earn more, up to a point', () => {
  const g = award(NEW_GROWTH, 0, on(1));
  const gain = (min: number) => award(g, min * 60_000, on(1)).xp - g.xp;
  assert.deepEqual([gain(0), gain(5), gain(500)], [10, 15, 30]);
});

test('outfits: the latest is worn unless one was picked, and locked ones never are', () => {
  assert.equal(wornOutfit(NEW_GROWTH), undefined);
  const g = { ...NEW_GROWTH, xp: 150 };
  assert.equal(wornOutfit(g), 'cap');
  assert.equal(wornOutfit({ ...g, outfit: 'beanie' }), 'beanie');
  assert.equal(wornOutfit({ ...g, outfit: 'crown' }), 'cap');
  assert.equal(wornOutfit({ ...g, outfit: 'none' }), undefined);
  assert.equal(milestone({ ...g, xp: 149 }, g), 'Level 3! New: Cap');
  assert.equal(milestone(g, { ...g, xp: 160 }), undefined);
});

test('outfits: every hat sits on the middle of every head', () => {
  assert.deepEqual(OUTFITS.map((o) => o.id).sort(), Object.keys(OUTFIT_ART).sort());
  for (const id of COMPANION_IDS) {
    for (const pose of ['idle0', 'walk1', 'sleep', 'happy'] as const) {
      const hat = spriteRuns(id, pose, 'crown').slice(spriteRuns(id, pose).length);
      const left = Math.min(...hat.map((r) => r.x));
      const middle = (left + Math.max(...hat.map((r) => r.x + r.width))) / 2;
      assert.ok(Math.abs(middle - 6) <= 1.5, `${id} ${pose}: ${middle}`);
    }
  }
});

test('progress: one window counts a turn, all of them see it, and damage does no harm', async () => {
  const make = () => new CompanionProgress(file('.kafgir', 'companions.json'), new Claims(file('.kafgir', 'claims')));
  const [a, b] = [make(), make()];
  await Promise.all([a.finished(done('s')), b.finished(done('s'))]);
  assert.deepEqual([a.get().turns, b.get().turns], [1, 1]);
  await b.finished({ ...done('s2'), kind: 'waiting' });
  await b.wear('none');
  assert.deepEqual([a.get().turns, a.get().outfit], [1, 'none']);
  put(file('.kafgir', 'companions.json'), '{"xp":"lots","turns":-4,"outfit":"cape"}');
  assert.deepEqual(make().get(), NEW_GROWTH);
});

test('recap: only a real PNG is written', () => {
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(8)]).toString('base64');
  assert.equal(decodePng(`data:image/png;base64,${png}`)?.length, 16);
  for (const bad of [undefined, 'x', `data:text/html;base64,${png}`, 'data:image/png;base64,PHNjcmlwdD4=']) assert.equal(decodePng(bad), undefined);
});
