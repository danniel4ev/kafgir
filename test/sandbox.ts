import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

/**
 * Throwaway HOME plus fake `security` and `ps` commands first on PATH, so tests can never
 * touch real logins, the real keychain, or real processes. Import before anything else.
 */
export const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'kafgir-test-'));
const bin = path.join(HOME, 'bin');
const keychain = path.join(HOME, 'keychain');
fs.mkdirSync(bin);
fs.mkdirSync(keychain);

const script = (name: string, body: string) =>
  fs.writeFileSync(path.join(bin, name), `#!${process.execPath}\n${body}`, { mode: 0o755 });

script(
  'security',
  `const fs = require('fs'), path = require('path');
const dir = ${JSON.stringify(keychain)};
const file = (s, a) => path.join(dir, encodeURIComponent(s) + '__' + encodeURIComponent(a));
const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1]; };
if (args[0] === '-i') {
  const input = fs.readFileSync(0, 'utf8');
  if (Buffer.byteLength(input) > 4095) {
    process.stderr.write('security: line too long\\n');
    process.exit(1);
  }
  const m = input.match(/-a "([^"]*)" -s "([^"]*)" -X ([0-9a-f]*)/);
  fs.writeFileSync(file(m[2], m[1]), Buffer.from(m[3], 'hex'));
  process.exit(0);
}
if (args[0] === 'add-generic-password') {
  fs.writeFileSync(file(opt('-s'), opt('-a')), Buffer.from(opt('-X') || '', 'hex'));
  process.exit(0);
}
const hit = fs.readdirSync(dir).find((f) => opt('-a')
  ? path.join(dir, f) === file(opt('-s'), opt('-a'))
  : f.startsWith(encodeURIComponent(opt('-s')) + '__'));
if (!hit) process.exit(44);
if (args[0] === 'find-generic-password') process.stdout.write(fs.readFileSync(path.join(dir, hit), 'utf8') + '\\n');
if (args[0] === 'delete-generic-password') fs.unlinkSync(path.join(dir, hit));
`
);
script('ps', `try { process.stdout.write(require('fs').readFileSync(${JSON.stringify(path.join(HOME, 'ps.txt'))}, 'utf8')); } catch {}`);

process.env.HOME = HOME;
process.env.USERPROFILE = HOME; // what os.homedir() reads on Windows
process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;
delete process.env.CLAUDE_CONFIG_DIR;
delete process.env.CODEX_HOME;
if (os.homedir() !== HOME) throw new Error('sandbox HOME not in effect');

const kcFile = (s: string, a: string) => path.join(keychain, `${encodeURIComponent(s)}__${encodeURIComponent(a)}`);
export const kc = {
  set: (s: string, a: string, v: string) => fs.writeFileSync(kcFile(s, a), v),
  get: (s: string, a: string) => (fs.existsSync(kcFile(s, a)) ? fs.readFileSync(kcFile(s, a), 'utf8') : null)
};
export const file = (...p: string[]) => path.join(HOME, ...p);
export const put = (p: string, text: string) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text);
};
export const setProcesses = (lines: string[]) => fs.writeFileSync(path.join(HOME, 'ps.txt'), lines.join('\n'));

export function reset(): void {
  for (const f of ['.gemini', '.kafgir', '.codex', '.claude', '.claude.json', 'keychain', 'ps.txt']) {
    fs.rmSync(path.join(HOME, f), { recursive: true, force: true });
  }
  fs.mkdirSync(keychain);
}
export const cleanup = () => fs.rmSync(HOME, { recursive: true, force: true });

/** An AntiGravity keychain value for `email`, in go-keyring format. */
export function agyLogin(email: string, unified = false, extra: object = {}): string {
  const token = { access_token: `at-${email}`, token_type: 'Bearer', refresh_token: `rt-${email}`, expiry: '2030-01-01T00:00:00Z' };
  const json = JSON.stringify({ token, auth_method: 'consumer', ...(unified ? { unified } : {}), id_token_email: email, ...extra });
  return `go-keyring-base64:${Buffer.from(json).toString('base64')}`;
}
export const jwt = (claims: object) => `x.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.x`;
