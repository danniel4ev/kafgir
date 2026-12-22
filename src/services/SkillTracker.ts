import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { AccountManager } from './AccountManager';
import { AgentTurn, LiveSession, LiveSkill, SkillReport } from '../types';
import { run } from './auth/fsUtil';
import { claudeAdapter } from './auth/adapters';

/** How often open sessions are checked. Only changed files are re-read. */
const POLL_MS = 1000;
/** Codex and AntiGravity have no session registry: a session counts as open while its log keeps changing. */
const OPEN_FOR_MS = 30 * 60_000;
/** …and, when its log can't tell whether a turn is open, as working while it changed this recently. */
const BUSY_FOR_MS = 20_000;
/** An open turn that has written nothing for this long was abandoned (tool killed, crash, waiting on you). */
const TURN_QUIET_MS = 5 * 60_000;
/** Resumed Codex threads keep appending to the file from the day they started, so older days are checked too. */
const CODEX_DAYS = 60;
const CODEX_OLD_SCAN_MS = 15_000;
/** History this old is still read so the empty state can say what was used last. */
const LOOKBACK_MS = 24 * 3_600_000;

/** One skill load seen in a session log. */
interface Load {
  name: string;
  at: number;
  origin: LiveSkill['origin'];
}

/** What we know about one session log, built up incrementally as the file grows. */
export interface LogState {
  offset: number;
  rest: string;
  loads: Map<string, Load>;
  lastPromptAt: number;
  /** A turn has started and not finished yet. */
  turnOpen: boolean;
  label?: string;
  cwd?: string;
  /** Codex: started by another thread, which reports for it. */
  isSubagent?: boolean;
}

/** A session plus what its turn is up to, before it's split into what the views need. */
type Tracked = LiveSession & { turn: AgentTurn['state']; waitingFor?: string; cwd?: string; quiet?: boolean };

export const newLog = (): LogState => ({ offset: 0, rest: '', loads: new Map(), lastPromptAt: 0, turnOpen: false });

/**
 * Skills the agents are using right now, read live from what the tools already write:
 *   Claude Code → its running-session registry (<config>/sessions/<pid>.json, with busy/idle)
 *                 and each session's transcript ("Base directory for this skill" / Skill tool calls)
 *   Codex       → open session logs in ~/.codex/sessions (SKILL.md reads, task_started/task_complete)
 *   AntiGravity → recently written conversation databases (view_file on a SKILL.md)
 * A skill is "in use" when it was loaded during the session's current turn while the agent is working.
 * Nothing is installed into the tools.
 */
export class SkillTracker {
  private timer?: NodeJS.Timeout;
  private running?: Promise<void>;
  private logs = new Map<string, LogState & { size: number; mtime: number }>();
  private agy = new Map<string, { mtime: number; loads: Map<string, Load>; turnOpen?: boolean }>();
  private agyIndex?: { mtime: string; chats: Map<string, AgyChat> };
  private codexOlder: { at: number; files: string[] } = { at: 0, files: [] };
  private codexNames?: { mtime: number; names: Map<string, string> };

  constructor(private accountManager: AccountManager) {}

  public start(): void {
    this.stop();
    void this.refresh();
    this.timer = setInterval(() => void this.refresh(), POLL_MS);
  }

  public stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  public refresh(): Promise<void> {
    this.running ??= this.scan()
      .catch((err) => console.error('[Kafgir] Skill scan failed:', err))
      .finally(() => (this.running = undefined));
    return this.running;
  }

  private async scan(): Promise<void> {
    const [claude, openai, gemini] = await Promise.all([this.scanClaude(), this.scanCodex(), this.scanAntigravity()]);
    this.accountManager.setSkillReports({ claude, openai, gemini });
  }

  // ───────────────────────── Claude Code ─────────────────────────

  private async scanClaude(): Promise<SkillReport> {
    const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
    const registry = path.join(configDir, 'sessions');
    const sessions: Tracked[] = [];
    const seen = new Set<string>();

    for (const f of safeReaddir(registry).filter((f) => f.endsWith('.json'))) {
      const info = readJsonFile(path.join(registry, f));
      if (!info?.sessionId || !isAlive(info.pid)) continue;
      const transcript = findClaudeTranscript(configDir, info.sessionId, info.cwd);
      if (transcript) seen.add(transcript);
      // A session that has only just started has no transcript yet, but can already be working.
      const read = transcript ? await this.readLog(transcript, parseClaudeLine) : undefined;
      const log = read ?? { ...newLog(), mtime: 0 };
      const wroteAt = Math.max(log.mtime, info.statusUpdatedAt || 0);
      const busy =
        typeof info.status === 'string'
          ? info.status === 'busy'
          : log.turnOpen && Date.now() - wroteAt < TURN_QUIET_MS; // older versions don't record a status
      const label = folderName(info.cwd) || info.name || 'Claude session';
      const waiting = info.status === 'waiting';
      sessions.push({
        ...toSession(info.sessionId, label, busy, log, wroteAt || info.updatedAt || 0),
        turn: busy ? 'working' : waiting ? 'waiting' : 'idle',
        waitingFor: waiting && typeof info.waitingFor === 'string' ? info.waitingFor : undefined,
        cwd: typeof info.cwd === 'string' ? info.cwd : undefined
      });
    }
    this.forgetLogs('claude:', seen);

    const usage = readJsonFile(claudeAdapter.configPath)?.skillUsage;
    let lastUsed: SkillReport['lastUsed'];
    for (const [name, v] of Object.entries<any>(usage ?? {})) {
      if (typeof v?.lastUsedAt === 'number' && (!lastUsed || v.lastUsedAt > lastUsed.at)) lastUsed = { name, at: v.lastUsedAt };
    }
    return finish(sessions, lastUsed);
  }

  // ───────────────────────── Codex ─────────────────────────

  private async scanCodex(): Promise<SkillReport> {
    const home = process.env.CODEX_HOME || path.join(os.homedir(), '.codex');
    const root = path.join(home, 'sessions');
    if (!fs.existsSync(root)) return finish([], undefined, 'No Codex sessions on this machine');

    const now = Date.now();
    const isLog = (f: string) => f.endsWith('.jsonl');
    const days = recentDayDirs(root, CODEX_DAYS);
    if (now - this.codexOlder.at >= CODEX_OLD_SCAN_MS) {
      const older = days.slice(2).flatMap((d) => listFiles(d, isLog));
      this.codexOlder = { at: now, files: older.filter((f) => now - f.mtime < LOOKBACK_MS).map((f) => f.file) };
    }
    const files = [
      ...days.slice(0, 2).flatMap((d) => listFiles(d, isLog)),
      ...this.codexOlder.files.map((file) => ({ file, mtime: safeMtime(file) }))
    ].filter((f) => now - f.mtime < LOOKBACK_MS);
    const names = this.codexThreadNames(home);
    const sessions: Tracked[] = [];
    const seen = new Set<string>();
    let lastUsed: SkillReport['lastUsed'];

    for (const { file, mtime } of files) {
      seen.add(file);
      const log = await this.readLog(file, parseCodexLine);
      if (!log) continue;
      for (const l of log.loads.values()) if (!lastUsed || l.at > lastUsed.at) lastUsed = { name: l.name, at: l.at };
      if (now - mtime > OPEN_FOR_MS) continue;
      const id = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl$/i.exec(file)?.[1] ?? path.basename(file);
      const busy = log.turnOpen && now - mtime < TURN_QUIET_MS;
      sessions.push({
        ...toSession(id, names.get(id) || log.label || 'Codex session', busy, log, mtime),
        turn: busy ? 'working' : log.turnOpen ? 'stalled' : 'idle',
        cwd: log.cwd,
        quiet: log.isSubagent
      });
    }
    this.forgetLogs('codex:', seen);
    return finish(sessions, lastUsed);
  }

  /** Thread titles Codex shows in its sidebar. */
  private codexThreadNames(home: string): Map<string, string> {
    const file = path.join(home, 'session_index.jsonl');
    const mtime = safeMtime(file);
    if (this.codexNames?.mtime === mtime) return this.codexNames.names;
    const names = new Map<string, string>();
    for (const line of (readTextFile(file) ?? '').split('\n')) {
      const e = safeParse(line);
      if (e?.id && e.thread_name) names.set(e.id, e.thread_name);
    }
    this.codexNames = { mtime, names };
    return names;
  }

  // ───────────────────────── AntiGravity ─────────────────────────

  private async scanAntigravity(): Promise<SkillReport> {
    const dirs = ['antigravity-ide', 'antigravity'].map((d) => path.join(os.homedir(), '.gemini', d, 'conversations'));
    const now = Date.now();
    const files = dirs
      .flatMap((d) => listFiles(d, (f) => f.endsWith('.db')))
      .map((f) => ({ file: f.file, mtime: Math.max(f.mtime, safeMtime(`${f.file}-wal`)) }))
      .filter((f) => now - f.mtime < LOOKBACK_MS);
    if (files.length === 0) return finish([], undefined);
    const busyOnlyCount = files.filter((f) => now - f.mtime < BUSY_FOR_MS).length;
    if (!(await hasSqlite())) {
      const openCount = files.filter((f) => now - f.mtime <= OPEN_FOR_MS).length;
      return { sessions: [], openSessions: openCount, busySessions: busyOnlyCount, activeAt: Math.max(...files.map((f) => f.mtime)), note: 'Install sqlite3 to see AntiGravity skills' };
    }

    const about = await this.agyChats(dirs.map((d) => path.join(path.dirname(d), 'conversation_summaries.db')));
    const sessions: Tracked[] = [];
    const seen = new Set<string>();
    let lastUsed: SkillReport['lastUsed'];
    for (const { file, mtime } of files) {
      seen.add(file);
      let entry = this.agy.get(file);
      if (!entry || entry.mtime !== mtime) {
        entry = { mtime, ...(await readAgyConversation(file, mtime)) };
        this.agy.set(file, entry);
      }
      for (const l of entry.loads.values()) if (!lastUsed || l.at > lastUsed.at) lastUsed = { name: l.name, at: l.at };
      if (now - mtime > OPEN_FOR_MS) continue;
      const busy =
        entry.turnOpen === undefined ? now - mtime < BUSY_FOR_MS : entry.turnOpen && now - mtime < TURN_QUIET_MS;
      const log: LogState = { ...newLog(), loads: entry.loads };
      const id = path.basename(file, '.db');
      sessions.push({
        ...toSession(id, about.get(id)?.title || `Chat ${id.slice(0, 4)}`, busy, log, mtime),
        // Without a readable step there's only "it went quiet", which isn't the same as done.
        turn: busy ? 'working' : entry.turnOpen === false ? 'idle' : 'stalled',
        cwd: about.get(id)?.cwd
      });
    }
    for (const k of this.agy.keys()) if (!seen.has(k)) this.agy.delete(k);
    return finish(sessions, lastUsed);
  }

  /** Chat titles and folders, from the index AntiGravity keeps next to its conversations. */
  private async agyChats(files: string[]): Promise<Map<string, AgyChat>> {
    const mtime = files.map((f) => Math.max(safeMtime(f), safeMtime(`${f}-wal`))).join();
    if (this.agyIndex?.mtime !== mtime) {
      const chats = await Promise.all(files.filter((f) => safeMtime(f)).map(readAgyIndex));
      this.agyIndex = { mtime, chats: new Map(chats.flatMap((c) => [...c])) };
    }
    return this.agyIndex.chats;
  }

  // ───────────────────────── incremental log reading ─────────────────────────

  /** Reads only what was appended since last time and feeds complete lines to `parse`. */
  private async readLog(file: string, parse: (line: string, s: LogState) => void): Promise<(LogState & { mtime: number }) | undefined> {
    const key = `${parse === parseClaudeLine ? 'claude' : 'codex'}:${file}`;
    let st: fs.Stats;
    try {
      st = await fs.promises.stat(file);
    } catch {
      return undefined;
    }
    let log = this.logs.get(key);
    if (log && log.size === st.size && log.mtime === st.mtimeMs) return log;
    if (!log || st.size < log.offset) {
      log = { ...newLog(), size: 0, mtime: 0 };
      this.logs.set(key, log);
    }
    const fh = await fs.promises.open(file, 'r');
    try {
      const len = st.size - log.offset;
      if (len > 0) {
        const buf = Buffer.alloc(len);
        await fh.read(buf, 0, len, log.offset);
        const text = log.rest + buf.toString('utf8');
        const lines = text.split('\n');
        log.rest = lines.pop() ?? '';
        for (const line of lines) if (line) parse(line, log);
        log.offset = st.size;
      }
    } finally {
      await fh.close();
    }
    log.size = st.size;
    log.mtime = st.mtimeMs;
    return log;
  }

  private forgetLogs(prefix: string, keep: Set<string>): void {
    for (const k of this.logs.keys()) if (k.startsWith(prefix) && !keep.has(k.slice(prefix.length))) this.logs.delete(k);
  }
}

// ───────────────────────── Claude transcript parsing ─────────────────────────

const SKILL_BASE = /Base directory for this skill:\s*(\S+)/;

function parseClaudeLine(line: string, s: LogState): void {
  // Cheap prefilter: transcripts are large and most lines are irrelevant.
  const endsTurn = line.includes('"stop_reason":"end_turn"');
  if (!endsTurn && !line.includes('"type":"user"') && !line.includes('"name":"Skill"')) return;
  const e = safeParse(line);
  if (!e || e.isSidechain) return;
  const at = Date.parse(e.timestamp) || 0;
  const content = e.message?.content;

  if (e.type === 'assistant' && Array.isArray(content)) {
    if (e.message.stop_reason === 'end_turn') s.turnOpen = false;
    for (const c of content) {
      if (c?.type === 'tool_use' && c.name === 'Skill' && typeof c.input?.skill === 'string') {
        addLoad(s, c.input.skill.split(':').pop(), at, c.input.skill.includes(':') ? 'plugin' : 'user');
      }
    }
    return;
  }
  if (e.type !== 'user') return;
  const text =
    typeof content === 'string'
      ? content
      : Array.isArray(content)
      ? content.filter((c: any) => c?.type === 'text').map((c: any) => c.text).join('\n')
      : '';
  const base = SKILL_BASE.exec(text);
  if (base) {
    addLoad(s, path.basename(base[1]), at, originOf(base[1]));
    return;
  }
  const isToolResult = Array.isArray(content) && content.some((c: any) => c?.type === 'tool_result');
  if (text.startsWith('[Request interrupted by user')) {
    s.turnOpen = false;
    return;
  }
  if (isToolResult) s.turnOpen = true;
  else if (!e.isMeta && text.trim()) {
    s.lastPromptAt = at;
    // Local slash commands are logged as prompts but don't start a turn.
    if (!/^<(local-)?command-/.test(text)) s.turnOpen = true;
  }
}

// ───────────────────────── Codex log parsing ─────────────────────────

const SKILL_PATH = /([^\s"'`\\(]*\/([A-Za-z0-9_.:-]+)\/SKILL\.md)/g;
/** Commands that print a file. Listing or searching for SKILL.md files is not a use. */
const READ_CMD = /(?:^|[\s"'`(])(cat|sed|head|tail|nl|less|more|bat|awk|Get-Content|gc|type)\s[^\n;|&]*$/;
const SEGMENT_BREAK = /\\n|\n|&&|\|\||;|\|/;

export function parseCodexLine(line: string, s: LogState): void {
  const isTurn = line.includes('"task_started"') || line.includes('"task_complete"') || line.includes('"turn_aborted"');
  const isMeta = !s.label && line.includes('"session_meta"');
  if (!isTurn && !isMeta && !line.includes('SKILL.md')) return;
  const e = safeParse(line);
  const p = e?.payload;
  if (!p) return;
  const at = Date.parse(e.timestamp) || 0;

  if (e.type === 'session_meta') {
    s.label = folderName(p.cwd);
    s.cwd = typeof p.cwd === 'string' ? p.cwd : undefined;
    s.isSubagent = Boolean(p.source?.subagent);
    return;
  }
  if (e.type === 'event_msg') {
    if (p.type === 'task_started') {
      s.turnOpen = true;
      s.lastPromptAt = at;
    } else if (p.type === 'task_complete' || p.type === 'turn_aborted') {
      s.turnOpen = false;
    }
    return;
  }
  if (e.type !== 'response_item') return;
  const input = codexToolInput(p);
  if (!input) return;
  const readsAnyPath = /read|view|open/i.test(String(p.name ?? ''));
  for (const seg of input.split(SEGMENT_BREAK)) {
    for (const m of seg.matchAll(SKILL_PATH)) {
      if (readsAnyPath || READ_CMD.test(seg.slice(0, m.index))) addLoad(s, m[2], at, originOf(m[1]));
    }
  }
}

function codexToolInput(p: any): string | undefined {
  if (p.type === 'function_call') return typeof p.arguments === 'string' ? p.arguments : JSON.stringify(p.arguments ?? '');
  if (p.type === 'custom_tool_call') return typeof p.input === 'string' ? p.input : undefined;
  if (p.type === 'local_shell_call') return [].concat(p.action?.command ?? []).join(' ');
  return undefined;
}

// ───────────────────────── AntiGravity parsing ─────────────────────────

let sqliteAvailable: boolean | undefined;
export async function hasSqlite(): Promise<boolean> {
  sqliteAvailable ??= (await run('sqlite3', ['-version'], undefined, 4000)).code === 0;
  return sqliteAvailable;
}

/** What a query prints, or undefined when the database can't be read. */
export async function querySqlite(file: string, sql: string): Promise<string | undefined> {
  const base = `file:${file.replace(/%/g, '%25').replace(/\?/g, '%3f').replace(/#/g, '%23')}`;
  // Read-only sees writes still in the WAL; immutable is the fallback when the file can't be opened that way.
  for (const mode of ['mode=ro', 'immutable=1']) {
    const r = await run('sqlite3', [`${base}?${mode}`, sql], undefined, 8000);
    if (r.code === 0) return r.stdout;
  }
  return undefined;
}

export interface AgyChat {
  title: string;
  cwd?: string;
}

export async function readAgyIndex(file: string): Promise<Map<string, AgyChat>> {
  const rows = await querySqlite(
    file,
    `select conversation_id, hex(title), hex(workspace_uris) from conversation_summaries order by last_modified_time desc limit 200;`
  );
  const out = new Map<string, AgyChat>();
  for (const row of (rows ?? '').split('\n')) {
    const [id, title, uris] = row.trim().split('|');
    if (!id) continue;
    const text = (hex: string | undefined) => Buffer.from(hex ?? '', 'hex').toString('utf8');
    let cwd: string | undefined;
    try {
      cwd = fileURLToPath(JSON.parse(text(uris))[0]);
    } catch {
      /* no folder open, or not one on this computer */
    }
    out.set(id, { title: text(title).trim(), cwd });
  }
  return out;
}

/** Step type AntiGravity uses for a finished `view_file` call. */
const AGY_VIEW_FILE_STEP = 8;
/** The agent's own message. It carries tool calls while the turn goes on, and none when it ends. */
const AGY_RESPONSE_STEP = 15;
const AGY_ERROR_STEP = 17;
const AGY_CANCELED = 6;

/** Skills loaded in a conversation, and whether its latest step leaves a turn open (undefined: can't tell). */
async function readAgyConversation(file: string, mtime: number): Promise<{ loads: Map<string, Load>; turnOpen?: boolean }> {
  const out = new Map<string, Load>();
  const sql =
    `select hex(substr(step_payload, 1, 1024)) from steps ` +
    `where step_type = ${AGY_VIEW_FILE_STEP} and instr(substr(step_payload, 1, 1024), 'SKILL.md') > 0; ` +
    `select 'last', step_type, status, hex(case when step_type = ${AGY_RESPONSE_STEP} then step_payload end) ` +
    `from steps order by idx desc limit 1;`;
  const rows = await querySqlite(file, sql);
  if (rows === undefined) return { loads: out };
  let turnOpen: boolean | undefined;
  const s: LogState = { ...newLog(), loads: out };
  for (const hex of rows.split('\n')) {
    if (!hex.trim()) continue;
    if (hex.startsWith('last|')) {
      const [, type, status, payload] = hex.trim().split('|');
      turnOpen = agyTurnOpen(Number(type), Number(status), Buffer.from(payload ?? '', 'hex'));
      continue;
    }
    const buf = Buffer.from(hex.trim(), 'hex');
    const m = /"AbsolutePath":"([^"]*\/([^/"]+)\/SKILL\.md)"/.exec(buf.toString('latin1'));
    if (m) addLoad(s, m[2], agyStepTime(buf) ?? mtime, originOf(m[1]));
  }
  return { loads: out, turnOpen };
}

function agyTurnOpen(type: number, status: number, payload: Buffer): boolean | undefined {
  if (type === AGY_ERROR_STEP || status === AGY_CANCELED) return false;
  if (type !== AGY_RESPONSE_STEP) return true; // a prompt or a tool result: the agent goes next
  const response = protoField(payload, 20);
  return response ? protoField(response, 7) !== undefined : undefined; // field 7: tool calls
}

/** First length-delimited field `want` of a protobuf message, or undefined. */
export function protoField(buf: Buffer, want: number): Buffer | undefined {
  let i = 0;
  const varint = (): number => {
    let v = 0;
    let mul = 1;
    while (i < buf.length) {
      const b = buf[i++];
      v += (b & 0x7f) * mul;
      mul *= 128;
      if (!(b & 0x80)) return v;
    }
    return NaN;
  };
  while (i < buf.length) {
    const key = varint();
    const wire = key % 8;
    if (wire === 0) varint();
    else if (wire === 1) i += 8;
    else if (wire === 5) i += 4;
    else if (wire === 2) {
      const len = varint();
      if (!(i + len <= buf.length)) return undefined;
      if (Math.floor(key / 8) === want) return buf.subarray(i, i + len);
      i += len;
    } else return undefined;
  }
  return undefined;
}

/** Reads the step's creation time (first timestamp field) from the protobuf header. */
function agyStepTime(buf: Buffer): number | undefined {
  const varint = (at: number): [number, number] => {
    let v = 0;
    let mul = 1;
    for (let i = at; i < Math.min(buf.length, at + 10); i++) {
      v += (buf[i] & 0x7f) * mul;
      mul *= 128;
      if (!(buf[i] & 0x80)) return [v, i + 1];
    }
    return [NaN, buf.length];
  };
  const body = buf.indexOf(0x2a); // field 5: the step
  if (body < 0 || body > 16) return undefined;
  let [, i] = varint(body + 1);
  if (buf[i] !== 0x0a) return undefined; // field 1: metadata
  [, i] = varint(i + 1);
  if (buf[i] !== 0x08) return undefined; // seconds
  const [secs] = varint(i + 1);
  const ms = secs * 1000;
  return ms > Date.UTC(2023, 0) && ms < Date.now() + 86_400_000 ? ms : undefined;
}

// ───────────────────────── helpers ─────────────────────────

function addLoad(s: LogState, name: string | undefined, at: number, origin: LiveSkill['origin']): void {
  if (!name) return;
  const cur = s.loads.get(name);
  if (!cur || at > cur.at) s.loads.set(name, { name, at, origin: cur?.origin ?? origin });
}

function toSession(id: string, label: string, busy: boolean, log: LogState, lastActivity: number): LiveSession {
  const skills: LiveSkill[] = [...log.loads.values()]
    .map((l) => ({
      name: l.name,
      loadedAt: l.at,
      origin: l.origin,
      // Loaded during the turn the agent is working on right now.
      inUse: busy && l.at >= log.lastPromptAt
    }))
    .sort((a, b) => Number(b.inUse) - Number(a.inUse) || b.loadedAt - a.loadedAt);
  return { id, label, busy, lastActivity, skills };
}

function finish(sessions: Tracked[], lastUsed: SkillReport['lastUsed'], note?: string): SkillReport {
  // Minute steps, so two sessions writing at once don't swap places on every poll.
  const minute = (s: LiveSession) => Math.floor(s.lastActivity / 60_000);
  sessions.sort((a, b) => Number(b.busy) - Number(a.busy) || minute(b) - minute(a) || a.id.localeCompare(b.id));
  const working = sessions.filter((s) => s.busy);
  return {
    sessions: sessions.filter((s) => s.skills.length > 0).map(({ turn, waitingFor, cwd, quiet, ...s }) => s),
    turns: sessions
      .filter((s) => !s.quiet)
      .map((s) => ({ id: s.id, label: s.label, state: s.turn, waitingFor: s.waitingFor, cwd: s.cwd }))
      .sort((a, b) => a.id.localeCompare(b.id)),
    openSessions: sessions.length,
    busySessions: working.length,
    activeAt: working.length ? Math.max(...working.map((s) => s.lastActivity)) : undefined,
    lastUsed,
    note
  };
}

function originOf(p: string): LiveSkill['origin'] {
  if (/\/builtin\//.test(p)) return 'builtin';
  if (/\/plugins?\//.test(p)) return 'plugin';
  if (!p.startsWith('/') && !/^[A-Za-z]:/.test(p) && !p.startsWith('~')) return 'project';
  return 'user';
}

/** Claude Code stores transcripts under projects/<cwd with separators replaced by "-">. */
export function findClaudeTranscript(configDir: string, sessionId: string, cwd?: string): string | undefined {
  const projects = path.join(configDir, 'projects');
  if (cwd) {
    const guess = path.join(projects, cwd.replace(/[^A-Za-z0-9]/g, '-'), `${sessionId}.jsonl`);
    if (fs.existsSync(guess)) return guess;
  }
  for (const d of safeReaddir(projects)) {
    const f = path.join(projects, d, `${sessionId}.jsonl`);
    if (fs.existsSync(f)) return f;
  }
  return undefined;
}

function isAlive(pid: unknown): boolean {
  if (typeof pid !== 'number' || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err: any) {
    return err?.code === 'EPERM';
  }
}

/** Newest `count` day folders (sessions/YYYY/MM/DD). */
export function recentDayDirs(root: string, count: number): string[] {
  const out: string[] = [];
  const desc = (d: string) => safeReaddir(d).sort().reverse();
  for (const y of desc(root))
    for (const m of desc(path.join(root, y)))
      for (const d of desc(path.join(root, y, m))) {
        out.push(path.join(root, y, m, d));
        if (out.length >= count) return out;
      }
  return out;
}

export function listFiles(dir: string, match: (f: string) => boolean): { file: string; mtime: number }[] {
  return safeReaddir(dir)
    .filter(match)
    .map((f) => ({ file: path.join(dir, f), mtime: safeMtime(path.join(dir, f)) }))
    .filter((f) => f.mtime > 0);
}

export function folderName(p: unknown): string | undefined {
  return typeof p === 'string' && p ? path.basename(p) : undefined;
}

export function safeReaddir(d: string): string[] {
  try {
    return fs.readdirSync(d);
  } catch {
    return [];
  }
}

export function safeMtime(f: string): number {
  try {
    return fs.statSync(f).mtimeMs;
  } catch {
    return 0;
  }
}

function readTextFile(f: string): string | undefined {
  try {
    return fs.readFileSync(f, 'utf8');
  } catch {
    return undefined;
  }
}

function readJsonFile(f: string): any {
  return safeParse(readTextFile(f));
}

export function safeParse(s: string | undefined): any {
  if (!s) return undefined;
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
}
