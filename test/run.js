// Bundles the tests (with a stub `vscode` module) and runs them with node's test runner.
const esbuild = require('esbuild');
const path = require('path');
const { spawnSync } = require('child_process');

if (process.platform !== 'darwin') {
  console.error('These tests fake the macOS keychain tool, so they only run on macOS.');
  process.exit(1);
}
const files = ['antigravity', 'claude-codex', 'inactive', 'companions', 'activity'].map((n) => path.join(__dirname, `${n}.test.ts`));
const outdir = path.join(__dirname, '..', 'out', 'test');
esbuild.buildSync({
  entryPoints: files,
  bundle: true,
  outdir,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  sourcemap: 'inline',
  alias: { vscode: path.join(__dirname, 'stubs', 'vscode.ts') }
});
const built = files.map((f) => path.join(outdir, path.basename(f).replace(/\.ts$/, '.js')));
process.exit(spawnSync(process.execPath, ['--test', ...built], { stdio: 'inherit' }).status ?? 1);
