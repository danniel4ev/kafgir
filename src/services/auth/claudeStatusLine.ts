import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { ensureDir, readJson, readText, removeFile, updateJsonFile, writeFileAtomic } from './fsUtil';

/**
 * Claude Code hands its status-line command a JSON payload that includes the account's
 * rate limits (`rate_limits.five_hour` / `seven_day`, each `used_percentage` + `resets_at`),
 * taken from its own API responses. That's the same data its Usage panel shows, without
 * calling the heavily rate-limited /api/oauth/usage endpoint.
 *
 * With the user's consent we point `statusLine` at a tiny script that saves that payload.
 * An existing status line is kept: the script runs it with the same input and prints its output.
 */

const kafgirDir = () => path.join(os.homedir(), '.kafgir');
export const statusFile = () => path.join(kafgirDir(), 'claude-status.json');
const scriptFile = () => path.join(kafgirDir(), 'claude-statusline.sh');
const originalFile = () => path.join(kafgirDir(), 'claude-statusline-original.json');

function claudeSettingsFile(): string {
  const dir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  return path.join(dir, 'settings.json');
}

/** Forward slashes so the path works in Git Bash on Windows too. */
const shPath = (p: string) => p.replace(/\\/g, '/');
const shQuote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

function scriptBody(original?: string): string {
  const dir = shQuote(shPath(kafgirDir()));
  const lines = [
    '#!/bin/sh',
    '# Kafgir: saves the usage limits Claude Code passes to its status line.',
    '# Remove with the "Kafgir: Disable Live Claude Usage" command.',
    `dir=${dir}`,
    'tmp="$dir/claude-status.$$.tmp"',
    'cat > "$tmp" || { rm -f "$tmp"; exit 0; }',
    'cp "$tmp" "$tmp.out" && mv -f "$tmp.out" "$dir/claude-status.json"'
  ];
  if (original) {
    // Your own status line, unchanged, fed the same input.
    lines.push(`sh -c ${shQuote(original)} < "$tmp"`);
  }
  lines.push('rm -f "$tmp"', '');
  return lines.join('\n');
}

function isOurs(statusLine: any): boolean {
  return typeof statusLine?.command === 'string' && statusLine.command.includes('claude-statusline.sh') &&
    statusLine.command.includes('.kafgir');
}

export function isInstalled(): boolean {
  return isOurs(readJson(claudeSettingsFile())?.statusLine) && fs.existsSync(scriptFile());
}

export async function install(): Promise<void> {
  ensureDir(kafgirDir());
  const settingsPath = claudeSettingsFile();
  const current = readJson(settingsPath)?.statusLine;
  let original: string | undefined;
  if (current && !isOurs(current)) {
    await writeFileAtomic(originalFile(), JSON.stringify(current, null, 2));
    if (current.type === 'command' && typeof current.command === 'string') original = current.command;
  } else {
    const saved = readJson(originalFile());
    if (saved?.type === 'command' && typeof saved.command === 'string') original = saved.command;
  }
  await writeFileAtomic(scriptFile(), scriptBody(original));
  try {
    fs.chmodSync(scriptFile(), 0o700);
  } catch {
    /* Windows */
  }
  await updateJsonFile(settingsPath, (cfg) => {
    cfg.statusLine = {
      ...(current && !isOurs(current) && typeof current.padding === 'number' ? { padding: current.padding } : {}),
      type: 'command',
      command: `sh ${shQuote(shPath(scriptFile()))}`
    };
  });
}

export async function uninstall(): Promise<void> {
  const settingsPath = claudeSettingsFile();
  if (fs.existsSync(settingsPath) && isOurs(readJson(settingsPath)?.statusLine)) {
    const original = readJson(originalFile());
    await updateJsonFile(settingsPath, (cfg) => {
      if (original) cfg.statusLine = original;
      else delete cfg.statusLine;
    });
  }
  await removeFile(scriptFile());
  await removeFile(originalFile());
  await removeFile(statusFile());
}

export interface StatusLineLimits {
  fiveHour?: { usedPercent: number; resetsAt?: number };
  sevenDay?: { usedPercent: number; resetsAt?: number };
  /** When Claude Code last wrote them. */
  observedAt: number;
}

/** The limits from Claude Code's most recent status-line update, if any. */
export function readLimits(): StatusLineLimits | undefined {
  let mtime: number;
  try {
    mtime = fs.statSync(statusFile()).mtimeMs;
  } catch {
    return undefined;
  }
  let payload: any;
  try {
    payload = JSON.parse(readText(statusFile()) ?? '');
  } catch {
    return undefined;
  }
  const rl = payload?.rate_limits;
  if (!rl) return undefined;
  const win = (w: any) =>
    w && typeof w.used_percentage === 'number'
      ? { usedPercent: w.used_percentage, resetsAt: toMs(w.resets_at) }
      : undefined;
  const fiveHour = win(rl.five_hour);
  const sevenDay = win(rl.seven_day);
  return fiveHour || sevenDay ? { fiveHour, sevenDay, observedAt: mtime } : undefined;
}

/** resets_at arrives as epoch seconds; accept ms or ISO strings too. */
function toMs(v: unknown): number | undefined {
  if (typeof v === 'number') return v < 1e12 ? v * 1000 : v;
  if (typeof v === 'string') {
    const n = Number(v);
    if (Number.isFinite(n)) return toMs(n);
    const t = Date.parse(v);
    return Number.isNaN(t) ? undefined : t;
  }
  return undefined;
}
