import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPixelSpriteSvg,
  COMPANION_IDS,
  COMPANION_PROVIDER_FAMILIAR,
  COMPANION_ROSTER,
  formatStatusBarText,
  getStatusBarFrames,
  getTickIntervalMs,
  isCompanionId,
  nextCompanionId,
  pickCharacterForContext
} from '../src/webview/companions';
import {
  computeCompanionMood,
  FROZEN_IDLE_MS,
  isLateNightHour,
  SLEEPY_IDLE_MS,
  TYPING_BURST_WINDOW_MS
} from '../src/services/CompanionController';
import { getStageContent } from '../src/webview/getStageContent';

describe('Kafgir Companions roster & sprites', () => {
  it('ships all 13 unique characters across animals, retro homages, and AI familiars', () => {
    assert.equal(COMPANION_IDS.length, 13);
    assert.equal(new Set(COMPANION_IDS).size, 13);

    const groups = { animal: 0, retro: 0, familiar: 0 };
    for (const id of COMPANION_IDS) {
      const meta = COMPANION_ROSTER[id];
      assert.ok(meta, `missing roster entry for ${id}`);
      assert.ok(isCompanionId(id));
      groups[meta.group]++;
      assert.ok(meta.name.length > 0);
      assert.ok(meta.quips.length >= 3);
      assert.ok(meta.ascii.active.length >= 2);
      assert.ok(meta.ascii.sleepy.length >= 1);
      assert.ok(meta.ascii.typing.length >= 1);
      assert.ok(meta.ascii.celebrate.length >= 1);
      assert.ok(meta.ascii.warning.length >= 1);
      assert.ok(meta.ascii.critical.length >= 1);
      for (const frame of ['idle0', 'idle1', 'walk0', 'walk1', 'sleep', 'happy'] as const) {
        assert.equal(meta.frames[frame].length, 12, `${id}.${frame} must have 12 rows`);
        for (const row of meta.frames[frame]) {
          assert.equal(row.length, 12, `${id}.${frame} rows must be 12 chars wide`);
        }
      }
    }
    assert.deepEqual(groups, { animal: 5, retro: 5, familiar: 3 });
    assert.equal(COMPANION_PROVIDER_FAMILIAR.openai, 'codex-bot');
    assert.equal(COMPANION_PROVIDER_FAMILIAR.gemini, 'agy-bird');
    assert.equal(COMPANION_PROVIDER_FAMILIAR.claude, 'claude-crab');
  });

  it('cycles through all characters and wraps around cleanly', () => {
    assert.equal(nextCompanionId('cat'), 'fox');
    assert.equal(nextCompanionId(COMPANION_IDS[COMPANION_IDS.length - 1]), COMPANION_IDS[0]);
    assert.equal(isCompanionId('mario'), false);
  });

  it('renders crisp inline SVG sprites with distinct animation frames', () => {
    for (const id of COMPANION_IDS) {
      const idle0 = buildPixelSpriteSvg(id, 'idle0', 28);
      const idle1 = buildPixelSpriteSvg(id, 'idle1', 28);
      const sleep = buildPixelSpriteSvg(id, 'sleep', 28);
      assert.match(idle0, /^<svg[^>]*shape-rendering="crispEdges"/);
      assert.match(idle0, /<rect /);
      assert.notEqual(idle0, idle1, `${id} idle frames should animate`);
      assert.notEqual(idle0, sleep, `${id} sleep frame should differ from idle`);
    }
  });

  it('respects explicit character choice and auto rotation with busy AI familiars', () => {
    assert.equal(pickCharacterForContext('duck', 0, ['claude']), 'duck');
    assert.equal(pickCharacterForContext('auto', 0, ['claude']), 'claude-crab');
    assert.equal(pickCharacterForContext('auto', 1, ['claude']), COMPANION_IDS[1]);
  });

  it('formats status bar ASCII frames for every mood and late-night coffee cue', () => {
    const day = formatStatusBarText({ activeCharacter: 'cat', mood: 'active', isLateNight: false }, 0);
    const night = formatStatusBarText({ activeCharacter: 'cat', mood: 'active', isLateNight: true }, 0);
    assert.equal(day, COMPANION_ROSTER.cat.ascii.active[0]);
    assert.equal(night, `${COMPANION_ROSTER.cat.ascii.active[0]} ☕`);
    assert.equal(getStatusBarFrames('cat', 'frozen').length, 1);
    assert.match(formatStatusBarText({ activeCharacter: 'cat', mood: 'sleepy', isLateNight: false }, 0), /z/);
  });

  it('computes calm/typing/sleepy/frozen/celebrate moods and tick intervals accurately', () => {
    const base = {
      now: 1_000_000,
      lastActivityAt: 1_000_000,
      recentEditCount: 0,
      typingReactive: true,
      busyProviders: [] as ('openai' | 'gemini' | 'claude')[],
      quotaAlert: 'healthy' as const,
      celebrateUntil: 0
    };

    assert.equal(computeCompanionMood({ ...base, celebrateUntil: base.now + 1000 }), 'celebrate');
    assert.equal(computeCompanionMood({ ...base, recentEditCount: 4 }), 'typing');
    assert.equal(computeCompanionMood({ ...base, recentEditCount: 4, typingReactive: false }), 'active');
    assert.equal(computeCompanionMood({ ...base, lastActivityAt: base.now - TYPING_BURST_WINDOW_MS - 1, recentEditCount: 5 }), 'active');
    assert.equal(computeCompanionMood({ ...base, lastActivityAt: base.now - SLEEPY_IDLE_MS }), 'sleepy');
    assert.equal(computeCompanionMood({ ...base, lastActivityAt: base.now - FROZEN_IDLE_MS }), 'frozen');
    // Busy AI agent keeps companions awake even when user stopped typing
    assert.equal(computeCompanionMood({ ...base, lastActivityAt: base.now - FROZEN_IDLE_MS, busyProviders: ['claude'] }), 'active');
    assert.equal(computeCompanionMood({ ...base, quotaAlert: 'warning' }), 'warning');
    assert.equal(computeCompanionMood({ ...base, quotaAlert: 'critical' }), 'critical');

    assert.ok(getTickIntervalMs('normal', 'typing') < getTickIntervalMs('normal', 'active'));
    assert.ok(getTickIntervalMs('lively', 'active') < getTickIntervalMs('calm', 'active'));
  });

  it('detects late-night hours properly', () => {
    assert.equal(isLateNightHour(23), true);
    assert.equal(isLateNightHour(0), true);
    assert.equal(isLateNightHour(4), true);
    assert.equal(isLateNightHour(5), false);
    assert.equal(isLateNightHour(14), false);
    assert.equal(isLateNightHour(22), false);
  });

  it('generates the full-width Kafgir Stage bottom panel webview HTML', () => {
    const html = getStageContent(JSON.stringify({ soundEnabled: true }));
    assert.match(html, /id="stage-root"/);
    assert.match(html, /id="actors-layer"/);
    assert.match(html, /id="prop-coffee"/);
    assert.match(html, /id="prop-laptop"/);
    assert.match(html, /id="prop-server"/);
    assert.match(html, /"claude-crab"/);
    assert.match(html, /"codex-bot"/);
    assert.match(html, /"agy-bird"/);
  });
});
