
import { run } from './fsUtil';

/**
 * Minimal OS credential store access, matching how Go's zalando/go-keyring
 * (used by AntiGravity's `agy`) and Claude Code store secrets:
 *   macOS   → Keychain generic password (service, account)
 *   Windows → Credential Manager generic credential "<service>:<account>"
 *   Linux   → Secret Service via `secret-tool` (attributes service, username)
 * Secrets always travel over stdin, never on the command line.
 */

// ---------- macOS ----------

async function macGet(service: string, account?: string): Promise<string | null> {
  const args = ['find-generic-password', '-s', service];
  if (account) args.push('-a', account);
  args.push('-w');
  const r = await run('security', args);
  return r.code === 0 ? r.stdout.replace(/\n$/, '') : null;
}

/** `security -i` reads at most this many bytes per line; larger values fall back to direct invocation. */
const MAC_MAX_LINE = 4095;

async function macSet(service: string, account: string, value: string): Promise<boolean> {
  const hex = Buffer.from(value, 'utf8').toString('hex');
  const q = (s: string) => s.replace(/"/g, '');
  const line = `add-generic-password -U -a "${q(account)}" -s "${q(service)}" -X ${hex}\n`;
  // Prefer `security -i` so normal secrets travel over stdin. Larger payloads (e.g. Claude Code
  // with many mcpOAuth entries) exceed its 4 KB line buffer, so invoke `security` directly.
  const r =
    Buffer.byteLength(line) <= MAC_MAX_LINE
      ? await run('security', ['-i'], line)
      : await run('security', ['add-generic-password', '-U', '-a', account, '-s', service, '-X', hex]);
  if (r.code !== 0 || /error/i.test(r.stderr)) return false;
  return (await macGet(service, account)) === value;
}

async function macDelete(service: string, account?: string): Promise<void> {
  for (let i = 0; i < 5; i++) {
    const args = ['delete-generic-password', '-s', service];
    if (account) args.push('-a', account);
    if ((await run('security', args)).code !== 0) break;
  }
}

// ---------- Windows ----------

const WIN_CRED_SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class KafgirCred {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public struct CREDENTIAL {
    public int Flags; public int Type; public string TargetName; public string Comment;
    public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
    public int CredentialBlobSize; public IntPtr CredentialBlob; public int Persist;
    public int AttributeCount; public IntPtr Attributes; public string TargetAlias; public string UserName;
  }
  [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
  static extern bool CredReadW(string target, int type, int flags, out IntPtr cred);
  [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
  static extern bool CredWriteW(ref CREDENTIAL cred, int flags);
  [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
  static extern bool CredDeleteW(string target, int type, int flags);
  [DllImport("advapi32.dll")] static extern void CredFree(IntPtr p);
  public static string Read(string t) {
    IntPtr p; if (!CredReadW(t, 1, 0, out p)) return null;
    try {
      var c = (CREDENTIAL)Marshal.PtrToStructure(p, typeof(CREDENTIAL));
      var b = new byte[c.CredentialBlobSize];
      if (b.Length > 0) Marshal.Copy(c.CredentialBlob, b, 0, b.Length);
      return Convert.ToBase64String(b);
    } finally { CredFree(p); }
  }
  public static bool Write(string t, string user, string b64) {
    var b = Convert.FromBase64String(b64);
    var c = new CREDENTIAL(); c.Type = 1; c.TargetName = t; c.UserName = user; c.Persist = 2;
    c.CredentialBlobSize = b.Length; c.CredentialBlob = Marshal.AllocHGlobal(Math.Max(1, b.Length));
    try { Marshal.Copy(b, 0, c.CredentialBlob, b.Length); return CredWriteW(ref c, 0); }
    finally { Marshal.FreeHGlobal(c.CredentialBlob); }
  }
  public static bool Delete(string t) { return CredDeleteW(t, 1, 0); }
}
"@
$req = [Console]::In.ReadToEnd() | ConvertFrom-Json
switch ($req.op) {
  'get'    { $r = [KafgirCred]::Read($req.target); if ($r -eq $null) { exit 3 }; [Console]::Out.Write($r) }
  'set'    { if (-not [KafgirCred]::Write($req.target, $req.user, $req.value)) { exit 4 } }
  'delete' { [void][KafgirCred]::Delete($req.target) }
}
`;

async function winCall(req: Record<string, string>): Promise<{ code: number; stdout: string }> {
  // The script is passed encoded (no secrets in it); the request with any secret goes over stdin.
  const encoded = Buffer.from(WIN_CRED_SCRIPT, 'utf16le').toString('base64');
  const r = await run(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
    JSON.stringify(req),
    20000
  );
  return { code: r.code, stdout: r.stdout.trim() };
}

const winTarget = (service: string, account: string) => `${service}:${account}`;

async function winGet(service: string, account: string): Promise<string | null> {
  const r = await winCall({ op: 'get', target: winTarget(service, account) });
  if (r.code !== 0 || !r.stdout) return null;
  return Buffer.from(r.stdout, 'base64').toString('utf8');
}

async function winSet(service: string, account: string, value: string): Promise<boolean> {
  const r = await winCall({
    op: 'set',
    target: winTarget(service, account),
    user: account,
    value: Buffer.from(value, 'utf8').toString('base64')
  });
  return r.code === 0 && (await winGet(service, account)) === value;
}

async function winDelete(service: string, account: string): Promise<void> {
  await winCall({ op: 'delete', target: winTarget(service, account) });
}

// ---------- Linux ----------

async function linuxGet(service: string, account: string): Promise<string | null> {
  const r = await run('secret-tool', ['lookup', 'service', service, 'username', account]);
  return r.code === 0 && r.stdout ? r.stdout.replace(/\n$/, '') : null;
}

async function linuxSet(service: string, account: string, value: string): Promise<boolean> {
  const r = await run(
    'secret-tool',
    ['store', `--label=Password for '${account}' on '${service}'`, 'service', service, 'username', account],
    value
  );
  return r.code === 0;
}

async function linuxDelete(service: string, account: string): Promise<void> {
  await run('secret-tool', ['clear', 'service', service, 'username', account]);
}

// ---------- public API ----------

export async function keyringGet(service: string, account: string): Promise<string | null> {
  switch (process.platform) {
    case 'darwin':
      return macGet(service, account);
    case 'win32':
      return winGet(service, account);
    default:
      return linuxGet(service, account);
  }
}

export async function keyringSet(service: string, account: string, value: string): Promise<boolean> {
  switch (process.platform) {
    case 'darwin':
      return macSet(service, account, value);
    case 'win32':
      return winSet(service, account, value);
    default:
      return linuxSet(service, account, value);
  }
}

export async function keyringDelete(service: string, account: string): Promise<void> {
  switch (process.platform) {
    case 'darwin':
      return macDelete(service, account);
    case 'win32':
      return winDelete(service, account);
    default:
      return linuxDelete(service, account);
  }
}

/** macOS only: Claude Code looks its item up by service name alone. */
export const macKeychain = { get: macGet, set: macSet, delete: macDelete };
