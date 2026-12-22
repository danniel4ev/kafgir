import * as os from 'os';
import * as path from 'path';
import { readJson, run } from './fsUtil';

interface Proc {
  pid: number;
  ppid: number;
  command: string;
}

export interface AgyHub {
  pid: number;
  ppid: number;
  port: number;
  csrfToken: string;
  /** Started by this window's extension host. */
  ours: boolean;
  /** Its editor is gone (left behind by an earlier restart). */
  orphan: boolean;
}

async function listProcesses(nameHint: string): Promise<Proc[]> {
  if (process.platform === 'win32') {
    const ps = `Get-CimInstance Win32_Process -Filter "Name like '${nameHint}%'" | ` +
      `Select-Object ProcessId,ParentProcessId,CommandLine | ConvertTo-Json -Compress`;
    const r = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], undefined, 20000);
    if (r.code !== 0 || !r.stdout.trim()) return [];
    try {
      const data = JSON.parse(r.stdout);
      return (Array.isArray(data) ? data : [data]).map((p: any) => ({
        pid: p.ProcessId,
        ppid: p.ParentProcessId,
        command: p.CommandLine ?? ''
      }));
    } catch {
      return [];
    }
  }
  const r = await run('ps', ['-axo', 'pid=,ppid=,command=']);
  if (r.code !== 0) return [];
  return r.stdout
    .split('\n')
    .map((line) => line.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => ({ pid: Number(m[1]), ppid: Number(m[2]), command: m[3] }));
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err: any) {
    return err?.code === 'EPERM';
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Since agy 1.5.2 the API token is no longer on the command line. Each hub publishes it (readable
 * by this user only) in ~/.gemini/<app data dir>/daemon/hub_<port>.json. Files of dead hubs stay
 * behind and ports get reused, so the pid must match.
 */
function publishedToken(pid: number, port: number, command: string): string {
  const appDir = command.match(/--app_data_dir[= ]([\w.-]+)/)?.[1] ?? 'antigravity';
  const info = readJson(path.join(os.homedir(), '.gemini', appDir, 'daemon', `hub_${port}.json`));
  return info?.pid === pid && typeof info.csrfToken === 'string' ? info.csrfToken : '';
}

/** Running AntiGravity `agy --hub` background processes, with their local API port and token. */
export async function findAgyHubs(): Promise<AgyHub[]> {
  const procs = await listProcesses('agy');
  return procs
    .filter((p) => /[\\/]\.gemini[\\/]bin[\\/]agy(\.exe)?\b/i.test(p.command) && /\s--hub\b/.test(p.command))
    .map((p) => {
      const port = Number(p.command.match(/--hub-port[= ](\d+)/)?.[1] ?? 0);
      return {
        pid: p.pid,
        ppid: p.ppid,
        port,
        csrfToken: p.command.match(/--csrf_token[= ](\S+)/)?.[1] ?? publishedToken(p.pid, port, p.command),
        ours: p.ppid === process.pid,
        orphan: p.ppid <= 1 || !isAlive(p.ppid)
      };
    });
}

/**
 * AntiGravity's `agy --hub` keeps the signed-in account in memory and saves it to the
 * keychain when it starts, refreshes, or shuts down. Hubs also survive extension restarts
 * as orphans. Any of them can silently undo an account switch, so before changing the
 * login we stop the orphans and this window's hub (it restarts with the extensions anyway),
 * and wait until they have really exited. Hubs of other open windows are left alone.
 */
export async function stopStaleAgyHubs(): Promise<number> {
  const targets = (await findAgyHubs()).filter((h) => h.orphan || h.ours);
  for (const hub of targets) {
    try {
      process.kill(hub.pid); // SIGTERM on Unix, TerminateProcess on Windows
    } catch {}
  }
  // Wait for a clean exit (it may save its token on the way out), then force it.
  const deadline = Date.now() + 5000;
  while (targets.some((h) => isAlive(h.pid)) && Date.now() < deadline) await sleep(150);
  for (const hub of targets.filter((h) => isAlive(h.pid))) {
    try {
      process.kill(hub.pid, 'SIGKILL');
    } catch {}
  }
  if (targets.length > 0) await sleep(300);
  return targets.length;
}
