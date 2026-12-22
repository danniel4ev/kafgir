import * as fs from 'fs';
import * as net from 'net';
import * as os from 'os';
import * as path from 'path';
import * as crypto from 'crypto';
import { ChildProcess, spawn } from 'child_process';
import { agyHomeFiles, AuthBundle } from './adapters';
import { AgyQuotaGroup, AgyUser, currentUser, HubAddress, quotaSummary } from './agyHub';

/**
 * Reads the quota of a saved AntiGravity account that is not signed in, by running AntiGravity's
 * own `agy --hub` for a few seconds on a copy of that login in a throwaway home folder.
 *
 * The macOS sandbox keeps that copy away from the keychain and from writing to the real home
 * folder, so it can't disturb the account in use. Without it `agy` would read and write the shared
 * keychain item, so other platforms are not supported. The saved login itself is never changed:
 * Google's refresh tokens stay valid after use.
 */

const TMP_PREFIX = 'kafgir-agy-';
const running = new Map<ChildProcess, string>();

const agyBinary = () => path.join(os.homedir(), '.gemini', 'bin', 'agy');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const canProbeAgy = () =>
  process.platform === 'darwin' && fs.existsSync('/usr/bin/sandbox-exec') && fs.existsSync(agyBinary());

/** Stops running probes and deletes their login copies (extensions are shutting down). */
export function stopAgyProbes(): void {
  for (const [child, dir] of running) {
    child.kill('SIGKILL');
    fs.rmSync(dir, { recursive: true, force: true });
  }
  running.clear();
}

/** Login copies left by a crash. Probes take seconds, so anything this old is abandoned. */
function removeLeftovers(): void {
  for (const name of fs.readdirSync(os.tmpdir())) {
    if (!name.startsWith(TMP_PREFIX)) continue;
    const dir = path.join(os.tmpdir(), name);
    try {
      if (Date.now() - fs.statSync(dir).mtimeMs > 10 * 60_000) fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      /* another window removed it */
    }
  }
}

function sandboxProfile(): string {
  const home = JSON.stringify(os.homedir());
  const keychains = JSON.stringify(path.join(os.homedir(), 'Library', 'Keychains'));
  return `(version 1)(allow default)
(deny mach-lookup (global-name "com.apple.SecurityServer") (global-name "com.apple.securityd") (global-name "com.apple.securityd.xpc"))
(deny process-exec (literal "/usr/bin/security"))
(deny file-write* (subpath ${home}))
(deny file-read* (subpath ${keychains}))`;
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer().once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as net.AddressInfo;
      server.close(() => resolve(port));
    });
  });
}

export async function probeAgyAccount(
  bundle: AuthBundle
): Promise<{ user: AgyUser; groups: AgyQuotaGroup[] } | undefined> {
  const files = agyHomeFiles(bundle);
  if (!files || !canProbeAgy()) return undefined;
  removeLeftovers();

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), TMP_PREFIX)); // created readable by this user only
  let child: ChildProcess | undefined;
  try {
    fs.mkdirSync(path.join(dir, '.gemini'), { mode: 0o700 });
    for (const [name, text] of Object.entries(files)) {
      fs.writeFileSync(path.join(dir, '.gemini', name), text, { mode: 0o600 });
    }
    // The token goes in the environment and `agy` publishes it only inside the throwaway home,
    // so the rest of Kafgir never mistakes this hub for the real one.
    const hub: HubAddress = { port: await freePort(), csrfToken: crypto.randomUUID() };
    child = spawn(
      '/usr/bin/sandbox-exec',
      ['-p', sandboxProfile(), agyBinary(), '--hub', `--hub-port=${hub.port}`, '--app_data_dir=antigravity'],
      {
        cwd: dir,
        env: { ...process.env, HOME: dir, TMPDIR: dir, ANTIGRAVITY_SERVER_CSRF_TOKEN: hub.csrfToken },
        stdio: 'ignore'
      }
    );
    let gone = false;
    child.on('error', () => (gone = true)).on('exit', () => (gone = true));
    running.set(child, dir);

    // Starting up and refreshing the login takes a few seconds.
    let user: AgyUser | undefined;
    const deadline = Date.now() + 25_000;
    while (!gone && !user?.email && Date.now() < deadline) {
      await sleep(400);
      user = await currentUser(hub);
    }
    if (!user?.email) return undefined;
    const groups = await quotaSummary(hub);
    return groups?.length ? { user, groups } : undefined;
  } finally {
    if (child) {
      const exited = child.exitCode !== null || child.signalCode !== null || !child.pid;
      const done = exited ? undefined : new Promise((r) => child!.once('exit', r));
      child.kill('SIGKILL');
      await done;
      running.delete(child);
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
