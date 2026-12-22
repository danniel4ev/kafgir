import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { spawn } from 'child_process';

// Errors Windows raises when another process (antivirus, the CLI itself) briefly holds a file.
const TRANSIENT_CODES = new Set(['EPERM', 'EBUSY', 'EACCES', 'EMFILE', 'ENOTEMPTY']);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function withRetry<T>(fn: () => T, attempts = 6): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return fn();
    } catch (err: any) {
      lastErr = err;
      if (!TRANSIENT_CODES.has(err?.code)) throw err;
      await sleep(50 * (i + 1));
    }
  }
  throw lastErr;
}

export function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
}

export function readText(filePath: string): string | null {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

export function parseJson<T = any>(text: string | null | undefined): T | null {
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export function readJson<T = any>(filePath: string): T | null {
  return parseJson<T>(readText(filePath));
}

/**
 * Writes via temp file + rename so a crash never leaves a half-written login file.
 * Falls back to a direct write if rename keeps failing (Windows file locks).
 */
export async function writeFileAtomic(filePath: string, content: string): Promise<void> {
  ensureDir(path.dirname(filePath));
  const tmp = `${filePath}.kafgir-${process.pid}-${Date.now()}.tmp`;
  fs.writeFileSync(tmp, content, { encoding: 'utf8', mode: 0o600 });
  try {
    await withRetry(() => fs.renameSync(tmp, filePath));
  } catch {
    try {
      fs.unlinkSync(tmp);
    } catch {}
    await withRetry(() => fs.writeFileSync(filePath, content, { encoding: 'utf8', mode: 0o600 }));
  }
}

export async function removeFile(filePath: string): Promise<void> {
  await withRetry(() => {
    try {
      fs.unlinkSync(filePath);
    } catch (err: any) {
      if (err?.code !== 'ENOENT') throw err;
    }
  });
}

export async function removeDir(dir: string): Promise<void> {
  await withRetry(() => fs.rmSync(dir, { recursive: true, force: true }));
}

/** Reads a JSON file, applies `mutate`, writes it back atomically. Keeps unknown keys intact. */
export async function updateJsonFile(filePath: string, mutate: (obj: any) => void): Promise<void> {
  const obj = readJson(filePath) ?? {};
  mutate(obj);
  await writeFileAtomic(filePath, JSON.stringify(obj, null, 2));
}

export function decodeJwt(token?: string): Record<string, any> | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  try {
    return JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export function shortHash(value: string, len = 12): string {
  return crypto.createHash('sha256').update(value).digest('hex').slice(0, len);
}

export interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

/** Runs a command without a shell. `input` goes to stdin so secrets never appear in the process list. */
export function run(cmd: string, args: string[], input?: string, timeoutMs = 10000): Promise<RunResult> {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let settled = false;
    const done = (r: RunResult) => {
      if (!settled) {
        settled = true;
        resolve(r);
      }
    };
    let child;
    try {
      child = spawn(cmd, args, { windowsHide: true });
    } catch (err: any) {
      return done({ code: -1, stdout: '', stderr: String(err?.message ?? err) });
    }
    const timer = setTimeout(() => {
      child.kill();
      done({ code: -1, stdout, stderr: stderr || 'timed out' });
    }, timeoutMs);
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    child.on('error', (err) => {
      clearTimeout(timer);
      done({ code: -1, stdout, stderr: String(err.message) });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      done({ code: code ?? -1, stdout, stderr });
    });
    // A program that exits before reading its input breaks the pipe; its exit code tells the story.
    child.stdin.on('error', () => undefined);
    child.stdin.end(input ?? '');
  });
}
