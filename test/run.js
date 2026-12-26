// Bundles the tests (with a stub `vscode` module) and runs them with node's test runner.
const esbuild = require('esbuild');
const path = require('path');
const { spawnSync } = require('child_process');

const everywhere = ['companions', 'activity', 'security', 'features', 'planner', 'growth', 'handoff', 'statusLine', 'presets', 'claude-codex'];
// Signs in and out through the real Windows Credential Manager, which every test process shares, so it runs alone.
const alone = ['windows'];
// These fake the macOS keychain tool, so they only run there.
const macOnly = ['antigravity', 'inactive'];
if (process.platform !== 'darwin') console.log(`Skipping on ${process.platform}: ${macOnly.join(', ')}`);
const together = process.platform === 'darwin' ? [...macOnly, ...everywhere] : everywhere;
const outdir = path.join(__dirname, '..', 'out', 'test');
esbuild.buildSync({
  entryPoints: [...together, ...alone].map((n) => path.join(__dirname, `${n}.test.ts`)),
  bundle: true,
  outdir,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  sourcemap: 'inline',
  alias: { vscode: path.join(__dirname, 'stubs', 'vscode.ts') }
});
const run = (names) =>
  spawnSync(process.execPath, ['--test', ...names.map((n) => path.join(outdir, `${n}.test.js`))], { stdio: 'inherit' }).status ?? 1;
const results = [run(together), run(alone)]; // both always run, so one failure doesn't hide another
process.exit(results.find((code) => code !== 0) ?? 0);
