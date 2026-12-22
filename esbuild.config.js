const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const watch = process.argv.includes('--watch');

/** The extension itself, running in VS Code's extension host. */
const extension = {
  entryPoints: ['src/extension.ts'],
  bundle: true,
  outfile: 'dist/extension.js',
  external: ['vscode'],
  format: 'cjs',
  platform: 'node',
  target: 'node18',
  sourcemap: true,
  logLevel: 'info'
};

/** What runs inside the webviews: one script and stylesheet per page, plus the fonts. */
const client = 'src/webview/client';
const webviews = {
  entryPoints: [`${client}/dashboard.ts`, `${client}/dashboard.css`, `${client}/stage.ts`, `${client}/stage.css`],
  bundle: true,
  outdir: 'dist/webview',
  format: 'iife',
  platform: 'browser',
  target: 'es2022',
  loader: { '.woff2': 'file' },
  assetNames: 'fonts/[name]',
  minify: !watch,
  sourcemap: watch,
  logLevel: 'info'
};

/** The fonts' licence (OFL) has to travel with them. */
function copyFontLicenses() {
  const dir = path.join(webviews.outdir, 'fonts');
  fs.mkdirSync(dir, { recursive: true });
  for (const font of ['atkinson-hyperlegible-next', 'jetbrains-mono', 'outfit', 'vazirmatn']) {
    fs.copyFileSync(path.join('node_modules', '@fontsource-variable', font, 'LICENSE'), path.join(dir, `${font}-LICENSE.txt`));
  }
}

async function run() {
  copyFontLicenses();
  if (watch) {
    for (const options of [extension, webviews]) await (await esbuild.context(options)).watch();
    console.log('[esbuild] Watching for changes...');
  } else {
    await Promise.all([extension, webviews].map((options) => esbuild.build(options)));
    console.log('[esbuild] Build complete: dist/');
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
