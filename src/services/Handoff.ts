import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as readline from 'readline';
import { TOOL_NAME } from '../shared/forecast';
import { AIProvider } from '../types';
import { run } from './auth/fsUtil';
import { folderName, hasSqlite, listFiles, protoField, querySqlite, readAgyIndex, recentDayDirs, safeMtime, safeParse, safeReaddir } from './SkillTracker';

/**
 * Notes that let another tool pick up a task: what was asked, where it stopped, and what changed.
 * Put together on this computer from the tool's own session log and git; no model is involved.
 */

const RECENT_MS = 24 * 3_600_000;
const MAX_SESSIONS = 20;
const CODEX_DAYS = 60;
/** Enough of a log's start to find its folder, and of its end to find the latest request. */
const PEEK_BYTES = 512 * 1024;
const LAST_PROMPTS = 5;
const MAX_FILES = 40;

export interface RecentSession {
  provider: AIProvider;
  file: string;
  title: string;
  cwd?: string;
  at: number;
  /** The latest request, to tell sessions in one project apart. */
  asked?: string;
}

interface Notes {
  prompts: string[];
  lastReply?: string;
  files: Set<string>;
}

// ───────────────────────── finding sessions ─────────────────────────

/** Sessions used in the last day, newest first. */
export async function recentSessions(now = Date.now()): Promise<RecentSession[]> {
  const fresh = (f: { mtime: number }) => now - f.mtime < RECENT_MS;
  const isLog = (f: string) => f.endsWith('.jsonl');

  const projects = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'projects');
  const claude = safeReaddir(projects)
    .flatMap((d) => listFiles(path.join(projects, d), (f) => isLog(f) && !f.startsWith('agent-')))
    .filter(fresh)
    .map((f) => ({ ...f, provider: 'claude' as const }));

  const codexRoot = path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'sessions');
  const codex = recentDayDirs(codexRoot, CODEX_DAYS)
    .flatMap((d) => listFiles(d, isLog))
    .filter(fresh)
    .map((f) => ({ ...f, provider: 'openai' as const }));

  const found: RecentSession[] = [];
  for (const { file, mtime, provider } of [...claude, ...codex]) {
    const about = await peek(file, provider);
    if (about) found.push({ provider, file, at: mtime, ...about, title: folderName(about.cwd) ?? `${TOOL_NAME[provider]} session` });
  }

  for (const dir of ['antigravity-ide', 'antigravity'].map((d) => path.join(os.homedir(), '.gemini', d))) {
    const chats = listFiles(path.join(dir, 'conversations'), (f) => f.endsWith('.db'))
      .map((f) => ({ ...f, mtime: Math.max(f.mtime, safeMtime(`${f.file}-wal`)) }))
      .filter(fresh);
    if (!chats.length || !(await hasSqlite())) continue;
    const index = await readAgyIndex(path.join(dir, 'conversation_summaries.db'));
    for (const { file, mtime } of chats) {
      const about = index.get(path.basename(file, '.db'));
      found.push({ provider: 'gemini', file, at: mtime, cwd: about?.cwd, title: about?.title || folderName(about?.cwd) || 'AntiGravity chat' });
    }
  }
  return found.sort((a, b) => b.at - a.at).slice(0, MAX_SESSIONS);
}

/** Undefined for a log with nothing to hand off: a subagent's, or one without a request yet. */
async function peek(file: string, provider: 'claude' | 'openai'): Promise<{ cwd?: string; asked?: string } | undefined> {
  const fh = await fs.promises.open(file, 'r').catch(() => undefined);
  if (!fh) return undefined;
  try {
    const { size } = await fh.stat();
    const read = async (from: number) => {
      const buf = Buffer.alloc(Math.min(PEEK_BYTES, size));
      const { bytesRead } = await fh.read(buf, 0, buf.length, from);
      return buf.toString('utf8', 0, bytesRead).split('\n').map(safeParse).filter(Boolean);
    };
    const head = await read(0);
    if (head.some((e) => e.payload?.source?.subagent)) return undefined;
    const cwd = head.map((e) => (e.type === 'session_meta' ? e.payload?.cwd : e.cwd)).find((c) => typeof c === 'string');
    const notes: Notes = { prompts: [], files: new Set() };
    for (const e of size > PEEK_BYTES ? await read(size - PEEK_BYTES) : head) (provider === 'claude' ? claudeNote : codexNote)(e, notes);
    const asked = notes.prompts.at(-1)?.replace(/\s+/g, ' ');
    return asked || size > PEEK_BYTES ? { cwd, asked } : undefined;
  } finally {
    await fh.close();
  }
}

// ───────────────────────── reading one ─────────────────────────

async function readNotes(s: RecentSession): Promise<Notes> {
  const notes: Notes = { prompts: [], files: new Set() };
  if (s.provider === 'gemini') {
    await agyNotes(s.file, notes);
    return notes;
  }
  const take = s.provider === 'claude' ? claudeNote : codexNote;
  for await (const line of readline.createInterface({ input: fs.createReadStream(s.file), crlfDelay: Infinity })) {
    const e = safeParse(line);
    if (e) take(e, notes);
  }
  return notes;
}

function ask(notes: Notes, text: string): void {
  // The same prompt can be logged twice, e.g. when a turn is retried.
  if (text.trim() && notes.prompts.at(-1) !== text.trim()) notes.prompts.push(text.trim());
}

const textOf = (content: unknown): string =>
  typeof content === 'string'
    ? content
    : Array.isArray(content)
    ? content.filter((c) => /^text$/i.test(c?.type) && typeof c.text === 'string').map((c) => c.text).join('\n')
    : '';

function claudeNote(e: any, notes: Notes): void {
  if (e.isSidechain || e.isMeta || e.isCompactSummary) return;
  const content = e.message?.content;
  if (e.type === 'user') {
    const text = textOf(content).replace(/<(system-reminder|ide_\w+)>[\s\S]*?<\/\1>/g, '');
    if (!/^\s*(<(local-)?command-|<bash-|<task-notification|\[Request interrupted)/.test(text)) ask(notes, text);
  } else if (e.type === 'assistant' && Array.isArray(content)) {
    const text = textOf(content).trim();
    if (text) notes.lastReply = text;
    for (const c of content) {
      const file = c?.type === 'tool_use' && /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(c.name) && (c.input?.file_path ?? c.input?.notebook_path);
      if (typeof file === 'string') notes.files.add(file);
    }
  }
}

function codexNote(e: any, notes: Notes): void {
  const p = e.payload;
  if (e.type === 'event_msg') {
    const item = p?.type === 'item_completed' ? p.item : undefined;
    if (item?.type === 'UserMessage') ask(notes, textOf(item.content));
    else if (item?.type === 'AgentMessage') notes.lastReply = textOf(item.content).trim() || notes.lastReply;
    else if (item?.type === 'FileChange') Object.keys(item.changes ?? {}).forEach((f) => notes.files.add(f));
    // Older versions.
    else if (p?.type === 'user_message' && typeof p.message === 'string') ask(notes, p.message);
    else if (p?.type === 'agent_message' && typeof p.message === 'string') notes.lastReply = p.message.trim() || notes.lastReply;
  } else if (e.type === 'response_item' && p?.type === 'custom_tool_call' && typeof p.input === 'string') {
    for (const m of p.input.matchAll(/\*\*\* (?:Add|Update|Delete) File: ([^\n\\"`]+)/g)) notes.files.add(m[1].trim());
  }
}

/** Step types and fields as AntiGravity 1.x writes them: a prompt's text is 19.2, a reply's 20.1. */
async function agyNotes(file: string, notes: Notes): Promise<void> {
  const rows = await querySqlite(
    file,
    `select step_type, hex(step_payload) from steps where step_type = 14 order by idx; ` +
      `select step_type, hex(step_payload) from (select * from steps where step_type = 15 order by idx desc limit 40) order by idx;`
  );
  for (const row of (rows ?? '').split('\n')) {
    const [type, hex] = row.trim().split('|');
    if (!hex) continue;
    const body = protoField(Buffer.from(hex, 'hex'), type === '14' ? 19 : 20);
    const text = body && protoField(body, type === '14' ? 2 : 1)?.toString('utf8').trim();
    if (!text) continue;
    if (type === '14') ask(notes, text);
    else notes.lastReply = text;
  }
}

// ───────────────────────── writing it up ─────────────────────────

const SECRETS: [RegExp, string][] = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(-----END [A-Z ]*PRIVATE KEY-----|$)/g, '[private key removed]'],
  [/\b(sk|pk|rk)[-_][A-Za-z0-9_-]{16,}/g, '[key removed]'],
  [/\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|glpat-[\w-]{16,}|npm_[A-Za-z0-9]{20,}|xox[abeprs]-[\w-]{10,})/g, '[token removed]'],
  [/\b(AKIA|ASIA)[A-Z0-9]{16}\b/g, '[key removed]'],
  [/\bAIza[\w-]{30,}/g, '[key removed]'],
  [/\beyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]*/g, '[token removed]'],
  [/\b([\w-]*(?:password|passwd|secret|api[_-]?key|access[_-]?token)["']?\s*[:=]\s*["']?)[^\s"',;]{6,}/gi, '$1[removed]'],
  [/(\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:)[^\s@/]+@/gi, '$1[removed]@']
];
/** Takes out things that look like credentials. A safety net, not a guarantee. */
export const redact = (text: string): string => SECRETS.reduce((t, [find, put]) => t.replace(find, put), text);

const clip = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max).trimEnd()}… (shortened)` : text);
const quote = (text: string): string => text.split('\n').map((l) => `> ${l}`.trimEnd()).join('\n');

async function gitState(cwd: string): Promise<string | undefined> {
  // Only looks: no lock files, and no fsmonitor hook started on the side.
  const git = (...args: string[]) => run('git', ['-C', cwd, '--no-optional-locks', '-c', 'core.fsmonitor=false', ...args], undefined, 8000);
  const [status, stat] = await Promise.all([git('status', '--short', '--branch'), git('diff', '--no-ext-diff', '--stat', 'HEAD')]);
  if (status.code !== 0) return undefined;
  return [clip(status.stdout.trimEnd(), 4000), stat.code === 0 ? clip(stat.stdout.trimEnd(), 4000) : ''].filter(Boolean).join('\n\n');
}

export async function writeHandoff(s: RecentSession, now = new Date()): Promise<string | undefined> {
  const notes = await readNotes(s);
  if (!notes.prompts.length && !notes.lastReply) return undefined;
  const git = s.cwd && fs.existsSync(s.cwd) ? await gitState(s.cwd) : undefined;
  const [first, ...rest] = notes.prompts;
  const recent = rest.slice(-LAST_PROMPTS);
  const skipped = rest.length - recent.length;
  const files = [...notes.files].map((f) => (s.cwd && path.isAbsolute(f) ? path.relative(s.cwd, f).replace(/^(\.\.[\\/].*)$/, () => f) : f));

  const parts = [
    `# Handoff: ${folderName(s.cwd) ?? s.title}`,
    `You're taking over a task from ${TOOL_NAME[s.provider]}, which had to stop. These notes were put together from its session log on ${now.toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' })}. ` +
      'Check the files as they are now before changing anything, then continue from "Where it stopped". Later requests override earlier ones.',
    s.cwd ? `Project folder: \`${s.cwd}\`` : '',
    first ? `## What was asked first\n\n${quote(clip(first, 3000))}` : '',
    recent.length
      ? `## Latest requests, oldest first\n\n${skipped ? `(${skipped} earlier ${skipped === 1 ? 'request' : 'requests'} left out)\n\n` : ''}${recent
          .map((p, i) => `**${i + 1}.**\n${quote(clip(p, 1500))}`)
          .join('\n\n')}`
      : '',
    notes.lastReply ? `## Where it stopped\n\nIts last message:\n\n${quote(clip(notes.lastReply, 5000))}` : '',
    files.length
      ? `## Files it edited\n\n${files.slice(0, MAX_FILES).map((f) => `- \`${f}\``).join('\n')}${files.length > MAX_FILES ? `\n- and ${files.length - MAX_FILES} more` : ''}`
      : '',
    git ? `## Uncommitted work\n\n\`\`\`text\n${git}\n\`\`\`` : ''
  ];
  return redact(parts.filter(Boolean).join('\n\n')) + '\n';
}

/** Saves the notes where only this user can read them. */
export function saveHandoff(dir: string, text: string, s: RecentSession, now = new Date()): string {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const name = (folderName(s.cwd) ?? s.title).replace(/[^\p{L}\p{N}._-]+/gu, '-').slice(0, 40) || 'task';
  const stamp = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 19).replace(/[T:]/g, '-');
  const file = path.join(dir, `${stamp}-${name}.md`);
  fs.writeFileSync(file, text, { mode: 0o600 });
  return file;
}
