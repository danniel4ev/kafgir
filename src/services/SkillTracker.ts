import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { AccountManager } from './AccountManager';
import { LiveSession, LiveSkill, SkillReport } from '../types';
import { run } from './auth/fsUtil';
import { claudeAdapter } from './auth/adapters';

/** How often open sessions are checked. Only changed files are re-read. */
const POLL_MS = 3000;
/** Codex and AntiGravity have no session registry: a session counts as open while its log keeps changing. */
const OPEN_FOR_MS = 30 * 60_000;
/** …and as working while it changed this recently. */
const BUSY_FOR_MS = 90_000;
/** History this old is still read so the empty state can say what was used last. */
const LOOKBACK_MS = 24 * 3_600_000;

/** One skill load seen in a session log. */
interface Load {
  name: string;
  at: number;
  origin: LiveSkill['origin'];
}

/** What we know about one session log, built up incrementally as the file grows. */
interface LogState {
  offset: number;
  rest: string;
  loads: Map<string, Load>;
  lastPromptAt: number;
  /** Codex: a turn has started and not finished yet. */
  turnOpen: boolean;
  label?: string;
}

const newLog = (): LogState => ({ offset: 0, rest: '', loads: new Map(), lastPromptAt: 0, turnOpen: false });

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
  private agy = new Map<string, { mtime: number; loads: Map<string, Load> }>();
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
    const sessions: LiveSession[] = [];
    const seen = new Set<string>();

    for (const f of safeReaddir(registry).filter((f) => f.endsWith('.json'))) {
      const info = readJsonFile(path.join(registry, f));
      if (!info?.sessionId || !isAlive(info.pid)) continue;
      const transcript = findClaudeTranscript(configDir, info.sessionId, info.cwd);
      if (!transcript) continue;
      seen.add(transcript);
      const log = await this.readLog(transcript, parseClaudeLine);
      if (!log) continue;
      const busy = info.status === 'busy';
      sessions.push(
        toSession(info.sessionId, folderName(info.cwd) || info.name || 'Claude session', busy, log, info.updatedAt || 0)
      );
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
    const files = recentDayDirs(root, 2)
      .flatMap((d) => listFiles(d, (f) => f.endsWith('.jsonl')))
      .filter((f) => now - f.mtime < LOOKBACK_MS);
    const names = this.codexThreadNames(home);
    const sessions: LiveSession[] = [];
    const seen = new Set<string>();
    let lastUsed: SkillReport['lastUsed'];

    for (const { file, mtime } of files) {
      seen.add(file);
      const log = await this.readLog(file, parseCodexLine);
      if (!log) continue;
      for (const l of log.loads.values()) if (!lastUsed || l.at > lastUsed.at) lastUsed = { name: l.name, at: l.at };
      if (now - mtime > OPEN_FOR_MS) continue;
      const id = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl$/i.exec(file)?.[1] ?? path.basename(file);
      const busy = log.turnOpen && now - mtime < 10 * 60_000;
      sessions.push(toSession(id, names.get(id) || log.label || 'Codex session', busy, log, mtime));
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
    if (!(await hasSqlite())) return finish([], undefined, 'Install sqlite3 to see AntiGravity skills');

    const sessions: LiveSession[] = [];
    const seen = new Set<string>();
    let lastUsed: SkillReport['lastUsed'];
    for (const { file, mtime } of files) {
      seen.add(file);
      let entry = this.agy.get(file);
      if (!entry || entry.mtime !== mtime) {
        entry = { mtime, loads: await agySkillLoads(file, mtime) };
        this.agy.set(file, entry);
      }
      for (const l of entry.loads.values()) if (!lastUsed || l.at > lastUsed.at) lastUsed = { name: l.name, at: l.at };
      if (now - mtime > OPEN_FOR_MS) continue;
      const busy = now - mtime < BUSY_FOR_MS;
      const log: LogState = { ...newLog(), loads: entry.loads };
      const id = path.basename(file, '.db');
      sessions.push(toSession(id, `Chat ${id.slice(0, 4)}`, busy, log, mtime));
    }
    for (const k of this.agy.keys()) if (!seen.has(k)) this.agy.delete(k);
    return finish(sessions, lastUsed);
  }

  // ───────────────────────── incremental log reading ─────────────────────────

  /** Reads only what was appended since last time and feeds complete lines to `parse`. */
  private async readLog(file: string, parse: (line: string, s: LogState) => void): Promise<LogState | undefined> {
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
  if (!line.includes('"type":"user"') && !line.includes('"name":"Skill"')) return;
  const e = safeParse(line);
  if (!e || e.isSidechain) return;
  const at = Date.parse(e.timestamp) || 0;
  const content = e.message?.content;

  if (e.type === 'assistant' && Array.isArray(content)) {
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
  if (!e.isMeta && !isToolResult && text.trim()) s.lastPromptAt = at;
}

// ───────────────────────── Codex log parsing ─────────────────────────

const SKILL_PATH = /([^\s"'`\\(]*\/([A-Za-z0-9_.:-]+)\/SKILL\.md)/g;
/** Commands that print a file. Listing or searching for SKILL.md files is not a use. */
const READ_CMD = /(?:^|[\s"'`(])(cat|sed|head|tail|nl|less|more|bat|awk|Get-Content|gc|type)\s[^\n;|&]*$/;
const SEGMENT_BREAK = /\\n|\n|&&|\|\||;|\|/;

function parseCodexLine(line: string, s: LogState): void {
  const isTurn = line.includes('"task_started"') || line.includes('"task_complete"') || line.includes('"turn_aborted"');
  const isMeta = !s.label && line.includes('"session_meta"');
  if (!isTurn && !isMeta && !line.includes('SKILL.md')) return;
  const e = safeParse(line);
  const p = e?.payload;
  if (!p) return;
  const at = Date.parse(e.timestamp) || 0;

  if (e.type === 'session_meta') {
    s.label = folderName(p.cwd);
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
async function hasSqlite(): Promise<boolean> {
  sqliteAvailable ??= (await run('sqlite3', ['-version'], undefined, 4000)).code === 0;
  return sqliteAvailable;
}

/** Step type AntiGravity uses for a finished `view_file` call. */
const AGY_VIEW_FILE_STEP = 8;

async function agySkillLoads(file: string, mtime: number): Promise<Map<string, Load>> {
  const out = new Map<string, Load>();
  const sql =
    `select hex(substr(step_payload, 1, 1024)) from steps ` +
    `where step_type = ${AGY_VIEW_FILE_STEP} and instr(substr(step_payload, 1, 1024), 'SKILL.md') > 0;`;
  const base = `file:${file.replace(/\?/g, '%3f').replace(/#/g, '%23')}`;
  // Read-only sees writes still in the WAL; immutable is the fallback when the file can't be opened that way.
  let r = await run('sqlite3', [`${base}?mode=ro`, sql], undefined, 8000);
  if (r.code !== 0) r = await run('sqlite3', [`${base}?immutable=1`, sql], undefined, 8000);
  if (r.code !== 0) return out;
  const s: LogState = { ...newLog(), loads: out };
  for (const hex of r.stdout.split('\n')) {
    if (!hex.trim()) continue;
    const buf = Buffer.from(hex.trim(), 'hex');
    const m = /"AbsolutePath":"([^"]*\/([^/"]+)\/SKILL\.md)"/.exec(buf.toString('latin1'));
    if (m) addLoad(s, m[2], agyStepTime(buf) ?? mtime, originOf(m[1]));
  }
  return out;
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

function finish(sessions: LiveSession[], lastUsed: SkillReport['lastUsed'], note?: string): SkillReport {
  sessions.sort((a, b) => Number(b.busy) - Number(a.busy) || b.lastActivity - a.lastActivity);
  return { sessions: sessions.filter((s) => s.skills.length > 0), openSessions: sessions.length, lastUsed, note };
}

function originOf(p: string): LiveSkill['origin'] {
  if (/\/builtin\//.test(p)) return 'builtin';
  if (/\/plugins?\//.test(p)) return 'plugin';
  if (!p.startsWith('/') && !/^[A-Za-z]:/.test(p) && !p.startsWith('~')) return 'project';
  return 'user';
}

/** Claude Code stores transcripts under projects/<cwd with separators replaced by "-">. */
function findClaudeTranscript(configDir: string, sessionId: string, cwd?: string): string | undefined {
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
function recentDayDirs(root: string, count: number): string[] {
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

function listFiles(dir: string, match: (f: string) => boolean): { file: string; mtime: number }[] {
  return safeReaddir(dir)
    .filter(match)
    .map((f) => ({ file: path.join(dir, f), mtime: safeMtime(path.join(dir, f)) }))
    .filter((f) => f.mtime > 0);
}

function folderName(p: unknown): string | undefined {
  return typeof p === 'string' && p ? path.basename(p) : undefined;
}

function safeReaddir(d: string): string[] {
  try {
    return fs.readdirSync(d);
  } catch {
    return [];
  }
}

function safeMtime(f: string): number {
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

function safeParse(s: string | undefined): any {
  if (!s) return undefined;
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
}
