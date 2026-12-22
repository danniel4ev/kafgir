import { cleanup, file, put, reset } from './sandbox';
import { after, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { pathToFileURL } from 'url';
import { isInside, openProject } from '../src/services/agentPanels';
import { recentSessions, redact, saveHandoff, writeHandoff } from '../src/services/Handoff';
import { UsageLedger } from '../src/services/UsageLedger';
import * as vscodeStub from './stubs/vscode';

after(cleanup);
beforeEach(reset);
const lines = (...e: object[]) => e.map((x) => JSON.stringify(x)).join('\n') + '\n';
const cwd = path.join(file(), 'shop');
const now = new Date().toISOString();
const user = (text: string, extra = {}) => ({ type: 'user', cwd, message: { content: [{ type: 'text', text }] }, ...extra });
const says = (...content: object[]) => ({ type: 'assistant', cwd, message: { content } });
/** Shaped like a real one, but made up. */
const KEY = `sk-ant-${'a1b2c3d4'.repeat(5)}`;
const claudeLog = file('.claude', 'projects', '-shop', 'aaaa.jsonl');
const codexLog = (name: string) => file('.codex', 'sessions', '2026', '01', '02', `${name}.jsonl`);

test('handoff: Claude session becomes requests, last message and files, without noise or secrets', async () => {
  put(claudeLog, lines(
    user('Build the cart'),
    user('Base directory for this skill: /x', { isMeta: true }),
    user('<command-name>/clear</command-name>'),
    says({ type: 'tool_use', name: 'Edit', input: { file_path: path.join(cwd, 'src', 'cart.ts') } }),
    user('subagent talk', { isSidechain: true }),
    user(`Use key ${KEY}`),
    says({ type: 'text', text: 'Totals work. Tax is next.' })
  ));
  const [s] = await recentSessions();
  assert.deepEqual([s.title, s.provider, s.cwd], ['shop', 'claude', cwd]);
  const text = (await writeHandoff(s))!;
  for (const want of ['# Handoff: shop', '> Build the cart', 'Tax is next.', path.join('src', 'cart.ts'), '[key removed]']) assert.ok(text.includes(want), want);
  for (const not of ['Base directory', 'command-name', 'subagent talk', KEY]) assert.ok(!text.includes(not), not);

  const saved = saveHandoff(file('.kafgir', 'handoffs'), text, s);
  assert.equal(fs.readFileSync(saved, 'utf8'), text);
  if (process.platform !== 'win32') assert.equal(fs.statSync(saved).mode & 0o777, 0o600);
});

test('handoff: Codex sessions, skipping subagents and empty ones', async () => {
  const event = (item: object) => ({ type: 'event_msg', payload: { type: 'item_completed', item } });
  const meta = (extra = {}) => ({ type: 'session_meta', payload: { cwd, ...extra } });
  put(codexLog('main'), lines(
    meta(),
    { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: '# AGENTS.md instructions' }] } },
    event({ type: 'UserMessage', content: [{ type: 'text', text: 'Fix login' }] }),
    event({ type: 'FileChange', changes: { [path.join(cwd, 'login.ts')]: {} } }),
    event({ type: 'AgentMessage', content: [{ type: 'Text', text: 'Half done' }] })
  ));
  put(codexLog('sub'), lines(meta({ source: { subagent: {} } }), event({ type: 'UserMessage', content: [{ type: 'text', text: 'x' }] })));
  put(codexLog('empty'), lines(meta()));
  const found = await recentSessions();
  assert.deepEqual(found.map((s) => s.asked), ['Fix login']);
  const text = (await writeHandoff(found[0]))!;
  for (const want of ['> Fix login', '> Half done', '`login.ts`']) assert.ok(text.includes(want), want);
  assert.ok(!text.includes('AGENTS.md'));
});

test('handoff: AntiGravity chats, with title and folder from its index', { skip: spawnSync('sqlite3', ['-version']).status !== 0 }, async () => {
  const field = (n: number, body: Buffer | string) => {
    const b = Buffer.from(body as string);
    const key = n * 8 + 2;
    return Buffer.concat([Buffer.from(key < 128 ? [key] : [(key & 127) | 128, key >> 7]), Buffer.from([b.length]), b]);
  };
  const dir = file('.gemini', 'antigravity');
  fs.mkdirSync(path.join(dir, 'conversations'), { recursive: true });
  const db = (f: string, sql: string) => assert.equal(spawnSync('sqlite3', [path.join(dir, f), sql]).status, 0);
  const step = (i: number, type: number, body: Buffer) => `insert into steps values (${i}, ${type}, 3, x'${body.toString('hex')}');`;
  db('conversations/abc.db', 'create table steps (idx, step_type, status, step_payload);' +
    step(0, 14, field(19, field(2, 'Add dark mode'))) + step(1, 15, field(20, field(1, 'Colors are in.'))));
  db('conversation_summaries.db', 'create table conversation_summaries (conversation_id, title, workspace_uris, last_modified_time);' +
    `insert into conversation_summaries values ('abc', 'Dark | mode', '["${pathToFileURL(cwd)}"]', '2026');`);
  const [s] = await recentSessions();
  assert.deepEqual([s.provider, s.title, s.cwd], ['gemini', 'Dark | mode', cwd]);
  const text = (await writeHandoff(s))!;
  assert.ok(text.includes('> Add dark mode') && text.includes('> Colors are in.'), text);
});

test('redact: credentials go, ordinary text stays', () => {
  const out = redact('postgres://me:hunter22@db/x DB_PASSWORD=correcthorse ghp_abcdefghijklmnopqrstuvwxyz AKIAABCDEFGHIJKLMNOP');
  for (const s of ['hunter22', 'correcthorse', 'ghp_', 'AKIA']) assert.ok(!out.includes(s), s);
  const plain = 'The password field needs a label. See https://a.b/c:d and task-list-component-wrapper.';
  assert.equal(redact(plain), plain);
});

test('recap: counts a skill once per load or Codex turn', async () => {
  const load = (uuid: string) => ({ type: 'user', uuid, timestamp: now, message: { content: [{ type: 'text', text: 'Base directory for this skill: /s/tdd\nhi' }] } });
  put(claudeLog, lines(load('1'), load('1'), load('2'), { ...load('3'), message: { content: 'Summary. Base directory for this skill: /s/old' } }));
  const read = { type: 'response_item', timestamp: now, payload: { type: 'function_call', name: 'exec', arguments: '{"cmd":"cat /s/pdf/SKILL.md"}' } };
  const turn = (id: string) => ({ type: 'event_msg', timestamp: now, payload: { type: 'task_started', turn_id: id } });
  put(codexLog('a'), lines(turn('t1'), read, read, turn('t2'), read));
  put(codexLog('fork'), lines(turn('t1'), read));
  assert.deepEqual((await new UsageLedger().report()).week.skills, [{ name: 'pdf', uses: 2 }, { name: 'tdd', uses: 2 }]);
});

test('open project: the folder comes from the session, never from the page', async () => {
  const ran: unknown[][] = [];
  const original = { ...vscodeStub.commands };
  Object.assign(vscodeStub.commands, { getCommands: async () => ['chatgpt.openSidebar'], executeCommand: async (...a: unknown[]) => void ran.push(a) });
  (vscodeStub as any).workspace.workspaceFolders = [{ uri: { fsPath: cwd } }];
  try {
    fs.mkdirSync(file('other'), { recursive: true });
    const turns = [{ id: 'here', cwd: path.join(cwd, 'sub') }, { id: 'there', cwd: file('other') }, { id: 'gone', cwd: file('nope') }];
    const state = { skills: { openai: { turns } } } as any;
    for (const id of ['here', 'there', 'gone', '/etc']) await openProject(state, 'openai', id);
    assert.deepEqual(ran, [['chatgpt.openSidebar'], ['vscode.openFolder', { fsPath: file('other') }, { forceNewWindow: true }]]);
  } finally {
    Object.assign(vscodeStub.commands, original);
    delete (vscodeStub as any).workspace.workspaceFolders;
  }
  assert.equal(isInside(cwd + '-two', cwd), false);
  assert.equal(isInside(path.join(cwd, '..hidden'), cwd), true);
});
