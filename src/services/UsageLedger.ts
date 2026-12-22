import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { localDate } from '../shared/progress';
import { TokenCount, UsageReport } from '../types';
import { LogState, newLog, parseCodexLine } from './SkillTracker';

const DAY_MS = 86_400_000;
export const USAGE_DAYS = 14;
const WEEK_DAYS = 7;

type Tool = 'openai' | 'claude';
interface Entry extends TokenCount {
  tool: Tool;
  at: number;
  project: string;
}
interface FileState {
  offset: number;
  project?: string;
  /** Codex: running total at the last count, to skip repeats. */
  total?: number;
  /** Codex: this log has a record per response, which is exact; running totals are ignored then. */
  exact?: boolean;
  /** Codex: skill reads, and the turn they belong to. */
  skills?: LogState;
  turn?: string;
}
type SkillUses = Map<string, { name: string; at: number }>;

/**
 * Tokens per day and project, from what Claude Code and Codex log for every response. Files are
 * read when the usage view is opened, then only what was appended. AntiGravity isn't included: it
 * keeps no token counts in a documented form.
 */
export class UsageLedger {
  private files = new Map<string, FileState>();
  private entries = new Map<string, Entry>();
  private skills: SkillUses = new Map();
  private running?: Promise<UsageReport>;

  public report(): Promise<UsageReport> {
    this.running ??= this.build().finally(() => (this.running = undefined));
    return this.running;
  }

  private async build(): Promise<UsageReport> {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (USAGE_DAYS - 1));
    const since = start.getTime();

    const claude = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'projects');
    const codex = path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'sessions');
    for (const f of await logsSince(claude, since)) await this.read(f, claudeLine, claudeSkill);
    for (const f of await logsSince(codex, since)) await this.read(f, codexLine, codexSkill);
    for (const [id, e] of this.entries) if (e.at < since - DAY_MS) this.entries.delete(id);
    const week = new Date(start.getFullYear(), start.getMonth(), start.getDate() + USAGE_DAYS - WEEK_DAYS).getTime();
    for (const [id, s] of this.skills) if (s.at < week) this.skills.delete(id);
    const recent = [...this.entries.values()].filter((e) => e.at >= since);
    return {
      days: byDay(recent, start),
      projects: byProject(recent),
      week: { projects: byProject(recent.filter((e) => e.at >= week)), skills: countSkills(this.skills) }
    };
  }

  private async read(file: string, parse: typeof claudeLine, noteSkill: typeof claudeSkill): Promise<void> {
    let state = this.files.get(file);
    const size = (await fs.promises.stat(file).catch(() => undefined))?.size ?? 0;
    if (!state || size < state.offset) this.files.set(file, (state = { offset: 0 }));
    if (size === state.offset) return;
    let rest: Buffer = Buffer.alloc(0);
    try {
      for await (const chunk of fs.createReadStream(file, { start: state.offset, end: size - 1, highWaterMark: 1 << 20 })) {
        const buf: Buffer = rest.length ? Buffer.concat([rest, chunk as Buffer]) : (chunk as Buffer);
        const end = buf.lastIndexOf(10) + 1;
        rest = buf.subarray(end);
        if (!end) continue;
        for (const line of buf.toString('utf8', 0, end).split('\n')) {
          if (line) noteSkill(line, state, this.skills);
          const hit = line && parse(line, state, file);
          if (!hit) continue;
          if (hit.exact && !state.exact) {
            // Until now there were only running totals, replayed from the thread this one was started by.
            state.exact = true;
            for (const id of this.entries.keys()) if (id.startsWith(`codex:${file}:`)) this.entries.delete(id);
          }
          // A response is logged once per content block, and again in resumed sessions: keep the fullest.
          const old = this.entries.get(hit.id);
          if (!old) this.entries.set(hit.id, hit.entry);
          else if (hit.entry.written > old.written) old.written = hit.entry.written;
        }
        state.offset += end;
      }
    } catch {
      /* the tool removed it meanwhile */
    }
  }
}

interface Hit {
  id: string;
  entry: Entry;
  exact?: boolean;
}

function claudeLine(line: string, _s: FileState, _file: string): Hit | undefined {
  if (!line.includes('"usage"') || !line.includes('"type":"assistant"')) return undefined;
  const e = parse(line);
  const m = e?.message;
  if (e?.type !== 'assistant' || !m?.id || !m.usage) return undefined;
  const u = m.usage;
  const read = num(u.input_tokens) + num(u.cache_creation_input_tokens) + num(u.cache_read_input_tokens);
  const entry: Entry = { tool: 'claude', at: Date.parse(e.timestamp), project: e.cwd ?? '', written: num(u.output_tokens), read };
  return entry.written + read > 0 ? { id: `claude:${m.id}`, entry } : undefined;
}

function codexLine(line: string, s: FileState, file: string): Hit | undefined {
  if (line.includes('"session_meta"') || line.includes('"turn_context"')) {
    const cwd = parse(line)?.payload?.cwd;
    if (typeof cwd === 'string') s.project = cwd;
    return undefined;
  }
  const count = (e: any, u: any): Entry => ({
    tool: 'openai',
    at: Date.parse(e.timestamp),
    project: s.project ?? '',
    written: num(u.output_tokens),
    read: num(u.input_tokens)
  });
  if (line.includes('"token_usage_record"')) {
    const e = parse(line);
    const p = e?.type === 'token_usage_record' ? e.payload : undefined;
    return p?.response_id && p.usage ? { id: `codex:${p.response_id}`, entry: count(e, p.usage), exact: true } : undefined;
  }
  // Older versions only log running totals.
  if (s.exact || !line.includes('"token_count"')) return undefined;
  const e = parse(line);
  const info = e?.payload?.type === 'token_count' ? e.payload.info : undefined;
  const total = num(info?.total_token_usage?.total_tokens);
  const last = info?.last_token_usage;
  if (!last || !total || total === s.total) return undefined; // repeated without new usage
  // A forked thread opens by restating what its parent had already used.
  const restated = s.total === undefined && total !== num(last.total_tokens);
  s.total = total;
  if (restated) return undefined;
  return { id: `codex:${file}:${total}`, entry: count(e, last) };
}

/** Claude Code logs a skill's instructions as a message each time one is loaded. */
function claudeSkill(line: string, _s: FileState, out: SkillUses): void {
  if (!line.includes('Base directory for this skill:')) return;
  const e = parse(line);
  const content = e?.type === 'user' ? e.message?.content : undefined;
  const text = typeof content === 'string' ? content : content?.find?.((c: any) => c?.type === 'text')?.text;
  const dir = /^Base directory for this skill:\s*(.+)/.exec(text ?? '')?.[1];
  if (dir && e.uuid) out.set(e.uuid, { name: dir.trim().split(/[\\/]/).pop()!, at: Date.parse(e.timestamp) });
}

/** Codex reads a skill's file, often in several pieces: once per turn is one use. */
function codexSkill(line: string, s: FileState, out: SkillUses): void {
  if (line.includes('"task_started"')) s.turn = parse(line)?.payload?.turn_id ?? s.turn;
  if (!line.includes('SKILL.md')) return;
  const log = (s.skills ??= newLog());
  log.loads.clear();
  parseCodexLine(line, log);
  for (const l of log.loads.values()) out.set(`${s.turn}:${l.name}`, { name: l.name, at: l.at });
}

function countSkills(uses: SkillUses): UsageReport['week']['skills'] {
  const count = new Map<string, number>();
  for (const { name } of uses.values()) count.set(name, (count.get(name) ?? 0) + 1);
  return [...count].map(([name, uses]) => ({ name, uses })).sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name));
}

const zero = (): Record<Tool, TokenCount> => ({ openai: { written: 0, read: 0 }, claude: { written: 0, read: 0 } });
function add(to: Record<Tool, TokenCount>, e: Entry): void {
  to[e.tool].written += e.written;
  to[e.tool].read += e.read;
}

function byDay(entries: Entry[], start: Date): UsageReport['days'] {
  const days = new Map<string, Record<Tool, TokenCount>>();
  for (let i = 0; i < USAGE_DAYS; i++) {
    days.set(localDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)), zero());
  }
  for (const e of entries) {
    const day = days.get(localDate(new Date(e.at)));
    if (day) add(day, e);
  }
  return [...days].map(([date, t]) => ({ date, ...t }));
}

function byProject(entries: Entry[]): UsageReport['projects'] {
  const projects = new Map<string, Record<Tool, TokenCount>>();
  for (const e of entries) {
    if (!projects.has(e.project)) projects.set(e.project, zero());
    add(projects.get(e.project)!, e);
  }
  return [...projects]
    .map(([dir, t]) => ({ name: path.basename(dir) || 'Unknown folder', ...t }))
    .sort((a, b) => b.openai.written + b.claude.written - a.openai.written - a.claude.written);
}

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

function parse(line: string): any {
  try {
    return JSON.parse(line);
  } catch {
    return undefined;
  }
}

async function logsSince(root: string, since: number): Promise<string[]> {
  const found = await fs.promises.readdir(root, { recursive: true }).catch(() => [] as string[]);
  const out: string[] = [];
  for (const f of found) {
    if (!f.endsWith('.jsonl')) continue;
    const p = path.join(root, f);
    const st = await fs.promises.stat(p).catch(() => undefined);
    if (st?.isFile() && st.mtimeMs >= since) out.push(p);
  }
  return out;
}
