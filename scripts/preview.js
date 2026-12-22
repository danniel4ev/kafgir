// Shows the views in a normal browser, with made-up accounts. Nothing on your computer is read.
//   http://localhost:4789/          dashboard
//   http://localhost:4789/sidebar   sidebar layout
//   http://localhost:4789/stage     companions' Stage
const esbuild = require('esbuild');
const fs = require('fs');
const http = require('http');
const path = require('path');

const PORT = Number(process.env.PORT) || 4789;
const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist', 'webview');
const { version } = require('../package.json');

const MIN = 60_000;
const HOUR = 60 * MIN;

function limit(remaining, resetsInMs, resetLabel) {
  return { remainingPercent: remaining, usedPercent: 100 - remaining, resetLabel, resetTimestamp: Date.now() + resetsInMs, available: true };
}

function account(provider, name, planName, session, weekly, isActive = false) {
  const now = Date.now();
  const lowest = Math.min(session, weekly);
  return {
    id: `${provider}-${name.toLowerCase()}`,
    name,
    provider,
    email: `${name.toLowerCase()}@example.com`,
    tier: planName,
    isActive,
    hasLogin: true,
    quota: {
      planName,
      source: 'live',
      updatedAt: now,
      status: lowest < 25 ? 'critical' : lowest < 60 ? 'warning' : 'healthy',
      history: [{ at: now - HOUR, session: Math.max(0, 100 - session - 14), weekly: 100 - weekly }],
      sessionLimit: limit(session, 3 * HOUR, 'Resets in 3h 0m'),
      weeklyLimit: limit(weekly, 5 * 24 * HOUR, 'Resets in 5d')
    }
  };
}

const session = (id, label, skills) => ({
  openSessions: 1,
  busySessions: 1,
  sessions: [{ id, label, busy: true, lastActivity: Date.now(), skills }],
  turns: [{ id, label, state: 'working' }]
});

const demoState = () => ({
  profiles: [
    account('openai', 'Sara', 'ChatGPT Plus', 72, 88, true),
    account('openai', 'Studio', 'ChatGPT Team', 34, 61),
    account('gemini', 'Work', 'Google AI Pro', 12, 57, true),
    account('gemini', 'Home', 'Google AI Pro', 91, 96),
    account('claude', 'Main', 'Claude Max', 0, 41, true),
    account('claude', 'Side', 'Claude Pro', 64, 79)
  ],
  soundEnabled: true,
  fieryIntensity: 'adaptive',
  claudeLiveUsage: true,
  skills: {
    openai: session('demo', 'recipe-site', [{ name: 'code-review', loadedAt: Date.now() - 10 * MIN, inUse: true }]),
    gemini: { sessions: [], openSessions: 1, busySessions: 0 },
    claude: { sessions: [], openSessions: 0, busySessions: 0 }
  },
  activity: { openai: { busy: true, quietMs: 0 } },
  companions: {
    settings: { mode: 'all', character: 'auto', maxPets: 3, frequency: 'normal', typingReactive: true, speechBubbles: true },
    activeCharacter: 'cat',
    mood: 'active',
    isLateNight: false,
    sessionMinutes: 0,
    wellnessTick: 0,
    busyProviders: ['openai'],
    quotaAlert: 'healthy',
    statusText: 'Codex is working!'
  }
});

/** Bundles a TypeScript module and loads it, so the markup needs no build step of its own. */
function load(file) {
  const { outputFiles } = esbuild.buildSync({
    entryPoints: [path.join(root, 'src', 'webview', file)],
    bundle: true,
    platform: 'node',
    write: false
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', outputFiles[0].text)(module, module.exports, require);
  return module.exports;
}

const assets = (page) => ({ script: `/${page}.js`, style: `/${page}.css`, source: "'self'" });
const dashboard = (sidebar) =>
  load('getWebviewContent.ts').getWebviewContent(JSON.stringify(demoState()), {
    assets: assets('dashboard'),
    version,
    sidebar,
    standalone: true
  });

const PAGES = {
  '/': () => dashboard(false),
  '/sidebar': () => dashboard(true),
  '/stage': () => load('getStageContent.ts').getStageContent(JSON.stringify(demoState()), assets('stage'))
};
const TYPES = { js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };

if (!fs.existsSync(path.join(dist, 'dashboard.js'))) {
  console.error('Run "npm run build" first.');
  process.exit(1);
}

http
  .createServer((req, res) => {
    const send = (status, type, body) => res.writeHead(status, { 'Content-Type': type }).end(body);
    if (Object.hasOwn(PAGES, req.url)) {
      try {
        send(200, 'text/html; charset=utf-8', PAGES[req.url]());
      } catch (err) {
        send(500, 'text/plain', String(err));
      }
    } else if (/^\/((dashboard|stage)\.(js|css)|fonts\/[\w-]+\.woff2)$/.test(req.url)) {
      fs.readFile(path.join(dist, req.url), (err, body) =>
        err ? send(404, 'text/plain', 'Not found') : send(200, TYPES[req.url.split('.').pop()], body)
      );
    } else {
      send(404, 'text/plain', 'Not found');
    }
  })
  .listen(PORT, '127.0.0.1', () => console.log(`Preview: http://localhost:${PORT}`));
