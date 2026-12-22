import { cleanup, file, put, reset } from './sandbox';
import { after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'fs';
import { spawnSync } from 'child_process';
import { SkillTracker } from '../src/services/SkillTracker';
import { AccountManager } from '../src/services/AccountManager';
import { CompanionController } from '../src/services/CompanionController';
import { SkillReport, AppState } from '../src/types';

after(cleanup);
beforeEach(reset);

const line = (o: object) => JSON.stringify({ timestamp: new Date().toISOString(), ...o }) + '\n';
const ago = (f: string, ms: number) => fs.utimesSync(f, new Date(Date.now() - ms), new Date(Date.now() - ms));

/** One scan with everything the tracker reports. */
function tracker() {
  let got: Record<string, SkillReport> = {};
  const t = new SkillTracker({ setSkillReports: (r: any) => (got = r) } as any);
  return async () => {
    await t.refresh();
    return got;
  };
}

test('claude: status decides, even before a transcript exists', async () => {
  const reg = file('.claude', 'sessions', '1.json');
  const scan = tracker();
  put(reg, JSON.stringify({ pid: process.pid, sessionId: 's1', cwd: '/x', status: 'busy' }));
  assert.equal((await scan()).claude.busySessions, 1);
  for (const status of ['waiting', 'idle']) {
    put(reg, JSON.stringify({ pid: process.pid, sessionId: 's1', cwd: '/x', status }));
    assert.equal((await scan()).claude.busySessions, 0, status);
  }
});

test('claude: without a recorded status, the transcript tells whether a turn is open', async () => {
  put(file('.claude', 'sessions', '1.json'), JSON.stringify({ pid: process.pid, sessionId: 's1', cwd: '/x' }));
  const log = file('.claude', 'projects', '-x', 's1.jsonl');
  const scan = tracker();
  put(log, line({ type: 'user', message: { content: 'hi' } }));
  assert.equal((await scan()).claude.busySessions, 1);
  fs.appendFileSync(log, line({ type: 'assistant', message: { stop_reason: 'end_turn', content: [{ type: 'text', text: 'done' }] } }));
  assert.equal((await scan()).claude.busySessions, 0);
  fs.appendFileSync(log, line({ type: 'user', message: { content: 'again' } }));
  assert.equal((await scan()).claude.busySessions, 1);
  fs.appendFileSync(log, line({ type: 'user', message: { content: [{ type: 'text', text: '[Request interrupted by user]' }] } }));
  assert.equal((await scan()).claude.busySessions, 0);
});

test('codex: a thread resumed from an old day folder is seen, and stops with its turn', async () => {
  for (const d of ['20', '21']) put(file('.codex', 'sessions', '2026', '12', d, 'other.jsonl'), line({ type: 'session_meta', payload: { cwd: '/x' } }));
  const log = file('.codex', 'sessions', '2026', '12', '01', 'old.jsonl');
  const scan = tracker();
  put(log, line({ type: 'event_msg', payload: { type: 'task_started' } }));
  assert.equal((await scan()).openai.busySessions, 1);
  ago(log, 6 * 60_000); // killed mid-turn: nothing written since
  assert.equal((await scan()).openai.busySessions, 0);
  fs.appendFileSync(log, line({ type: 'event_msg', payload: { type: 'task_complete' } }));
  assert.equal((await scan()).openai.busySessions, 0);
});

test('antigravity: working until the agent answers without calling a tool', { skip: spawnSync('sqlite3', ['-version']).status !== 0 }, async () => {
  const db = file('.gemini', 'antigravity', 'conversations', 'c.db');
  put(db, '');
  const step = (idx: number, type: number, status: number, payload = '') => {
    const sql = `create table if not exists steps (idx integer primary key, step_type integer, status integer, step_payload blob);
      insert into steps values (${idx}, ${type}, ${status}, x'${payload}');`;
    assert.equal(spawnSync('sqlite3', [db, sql]).status, 0);
  };
  const scan = tracker();
  const busy = async () => (await scan()).gemini.busySessions;
  step(1, 14, 3);
  assert.equal(await busy(), 1, 'prompt sent');
  step(2, 15, 3, 'a201033a0141'); // field 20 { field 7: "A" }
  ago(db, 2 * 60_000);
  assert.equal(await busy(), 1, 'a two-minute tool call is still work');
  step(3, 15, 3, 'a201030a0141'); // field 20 { field 1: "A" }
  assert.equal(await busy(), 0, 'answered: stops at once');
  step(4, 132, 6);
  assert.equal(await busy(), 0, 'canceled');
});

const report = (busy: boolean, at: number): SkillReport => ({
  sessions: [{ id: 'a', label: 'a', busy, lastActivity: at, skills: [] }],
  openSessions: 1,
  busySessions: busy ? 1 : 0,
  activeAt: busy ? at : undefined
});

test('new output sends the light activity signal, not a full re-render', () => {
  const m = new AccountManager({ globalState: { get: () => undefined } } as any);
  let renders = 0;
  const seen: boolean[] = [];
  m.onDidUpdate(() => renders++);
  m.onDidActivity((a) => seen.push(a.claude!.busy));
  m.setSkillReports({ claude: report(true, 1000) });
  m.setSkillReports({ claude: report(true, 2000) });
  m.setSkillReports({ claude: report(true, 3000) });
  m.setSkillReports({ claude: report(true, 3000) });
  assert.equal(renders, 1);
  assert.deepEqual(seen, [true, true, true]);
  m.setSkillReports({ claude: report(false, 3000) });
  assert.equal(renders, 2);
  assert.equal(seen.at(-1), false);
  m.dispose();
});

test('companions publish the idle state as soon as the agent stops', async () => {
  const c = new CompanionController();
  const busy: string[] = [];
  c.onDidUpdate((s) => busy.push(s.busyProviders.join()));
  const state = (b: boolean) => ({ profiles: [], skills: { claude: report(b, 1) } }) as unknown as AppState;
  for (const b of [true, true, false]) {
    c.sync(state(b));
    await Promise.resolve();
  }
  assert.deepEqual(busy, ['claude', '']);
  c.dispose();
});
