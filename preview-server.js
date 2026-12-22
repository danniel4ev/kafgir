const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 4789;

function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  try {
    const parts = token.split('.');
    if (parts.length >= 2) {
      const payload = Buffer.from(parts[1], 'base64').toString('utf8');
      return JSON.parse(payload);
    }
  } catch {}
  return null;
}

function formatCountdown(targetIsoOrMs) {
  if (!targetIsoOrMs) return 'Tracking Live';
  const targetMs = typeof targetIsoOrMs === 'string' ? new Date(targetIsoOrMs).getTime() : targetIsoOrMs;
  if (isNaN(targetMs)) return 'Tracking Live';
  const diffMs = targetMs - Date.now();
  if (diffMs <= 0) return 'Resetting now';
  const days = Math.floor(diffMs / (3600000 * 24));
  if (days >= 2) return `Resets in ${days}d`;
  const hours = Math.floor(diffMs / 3600000);
  const mins = Math.floor((diffMs % 3600000) / 60000);
  if (hours > 0) return `Resets in ${hours}h`;
  return `Resets in ${mins}m`;
}

function getRealSystemState() {
  const home = os.homedir();
  const profiles = [];

  // 1. Real Claude Code
  const claudePath = path.join(home, '.claude.json');
  if (fs.existsSync(claudePath)) {
    try {
      const d = JSON.parse(fs.readFileSync(claudePath, 'utf8'));
      const oa = d.oauthAccount || {};
      const email = oa.emailAddress || d.lastAccountEmail || 'developer@claude.ai';
      
      let sUsed = 6;
      let sRem = 94;
      let sReset = 'Resets in 3h';
      let wUsed = 14;
      let wRem = 86;
      let wReset = 'Resets in 5d';

      if (d.cachedUsageUtilization && d.cachedUsageUtilization.utilization) {
        const u = d.cachedUsageUtilization.utilization;
        if (u.five_hour && typeof u.five_hour.utilization === 'number') {
          sUsed = Math.round(u.five_hour.utilization);
          sRem = Math.max(0, 100 - sUsed);
          sReset = formatCountdown(u.five_hour.resets_at);
        }
        if (u.seven_day && typeof u.seven_day.utilization === 'number') {
          wUsed = Math.round(u.seven_day.utilization);
          wRem = Math.max(0, 100 - wUsed);
          wReset = formatCountdown(u.seven_day.resets_at);
        }
      }

      profiles.push({
        id: 'claude-system-active',
        name: email.split('@')[0],
        provider: 'claude',
        email,
        tier: 'Claude pro',
        avatarSeed: 'claude-active',
        isActive: true,
        hasLogin: true,
        quota: {
          sessionLimit: {
            name: 'Session (5hr)',
            remainingPercent: sRem,
            usedPercent: sUsed,
            resetLabel: sReset,
            resetTimestamp: Date.now() + 3 * 3600 * 1000
          },
          weeklyLimit: {
            name: 'Weekly (7 day)',
            remainingPercent: wRem,
            usedPercent: wUsed,
            resetLabel: wReset,
            resetTimestamp: Date.now() + 5 * 24 * 3600 * 1000
          },
          planName: 'Claude pro',
          remainingQuotaLabel: `${sRem}% Session • ${wRem}% Weekly`,
          extraUsageInfo: 'Skills: /ui-ux-pro-max 8% • /impeccable 1%',
          requestsLimit: 500,
          requestsRemaining: 470,
          tokensLimit: 1000000,
          tokensRemaining: Math.round(1000000 * (sRem / 100)),
          resetTimeRemaining: sReset,
          resetTimestamp: Date.now() + 3 * 3600 * 1000,
          tierName: 'Claude pro',
          status: 'healthy',
          history: []
        },
        lastUsedTimestamp: Date.now()
      });
    } catch (e) {
      console.warn('Error reading real Claude state:', e);
    }
  }

  // 2. Real Codex / OpenAI
  const codexPath = path.join(home, '.codex', 'auth.json');
  if (fs.existsSync(codexPath)) {
    try {
      const d = JSON.parse(fs.readFileSync(codexPath, 'utf8'));
      let email = 'developer@openai.com';
      let name = 'OpenAI Dev';
      if (d.tokens && d.tokens.id_token) {
        const jwt = decodeJwtPayload(d.tokens.id_token);
        if (jwt) {
          if (jwt.email) email = jwt.email;
          if (jwt.name) name = jwt.name;
        }
      }

      profiles.push({
        id: 'codex-system-active',
        name,
        provider: 'openai',
        email,
        tier: 'ChatGPT Plus',
        avatarSeed: 'codex-active',
        isActive: true,
        hasLogin: true,
        quota: {
          sessionLimit: {
            name: '5h Limit',
            remainingPercent: 100,
            usedPercent: 0,
            resetLabel: '2:55 PM',
            resetTimestamp: Date.now() + 5 * 3600 * 1000
          },
          weeklyLimit: {
            name: 'Weekly Limit',
            remainingPercent: 100,
            usedPercent: 0,
            resetLabel: 'Nov 1',
            resetTimestamp: Date.now() + 7 * 24 * 3600 * 1000
          },
          planName: 'ChatGPT Plus',
          remainingQuotaLabel: '100% 5h • 100% Weekly',
          extraUsageInfo: '5h: 100% (2:55 PM) • Weekly: 100% (Nov 1)',
          requestsLimit: 5000,
          requestsRemaining: 5000,
          tokensLimit: 2000000,
          tokensRemaining: 2000000,
          creditBalanceUsd: 45.0,
          resetTimeRemaining: '2:55 PM',
          resetTimestamp: Date.now() + 5 * 3600 * 1000,
          tierName: 'ChatGPT Plus',
          status: 'healthy',
          history: []
        },
        lastUsedTimestamp: Date.now()
      });
    } catch (e) {
      console.warn('Error reading real Codex state:', e);
    }
  }

  // 3. Real AntiGravity / Gemini
  const geminiAccountsPath = path.join(home, '.gemini', 'google_accounts.json');
  const geminiOauthPath = path.join(home, '.gemini', 'oauth_creds.json');
  let activeEmail = 'developer@gmail.com';

  if (fs.existsSync(geminiAccountsPath)) {
    try {
      const d = JSON.parse(fs.readFileSync(geminiAccountsPath, 'utf8'));
      if (d.active) activeEmail = d.active;
    } catch {}
  }

  profiles.push({
    id: 'gemini-system-active',
    name: activeEmail.split('@')[0],
    provider: 'gemini',
    email: activeEmail,
    tier: 'Google AI Pro',
    avatarSeed: 'gemini-active',
    isActive: true,
    hasLogin: true,
    quota: {
      sessionLimit: {
        name: 'Five Hour Limit',
        remainingPercent: 100,
        usedPercent: 0,
        resetLabel: '100% Remaining',
        resetTimestamp: Date.now() + 5 * 3600 * 1000
      },
      weeklyLimit: {
        name: 'Weekly Limit',
        remainingPercent: 100,
        usedPercent: 0,
        resetLabel: '100% Remaining',
        resetTimestamp: Date.now() + 7 * 24 * 3600 * 1000
      },
      planName: 'Google AI Pro',
      remainingQuotaLabel: '100% Remaining Quota',
      extraUsageInfo: 'Gemini: 100% • Claude & GPT: 100% • Overages: Off',
      requestsLimit: 4000,
      requestsRemaining: 4000,
      tokensLimit: 4000000,
      tokensRemaining: 4000000,
      creditBalanceUsd: 198.0,
      resetTimeRemaining: 'Live (~5h)',
      resetTimestamp: Date.now() + 5 * 3600 * 1000,
      tierName: 'Google AI Pro',
      status: 'healthy',
      history: []
    },
    lastUsedTimestamp: Date.now()
  });

  return {
    profiles,
    globalPresets: [
      {
        id: 'preset-primary',
        name: 'Primary System Suite',
        description: 'Active credentials detected on this machine',
        icon: 'briefcase',
        profileIds: {
          openai: 'codex-system-active',
          gemini: 'gemini-system-active',
          claude: 'claude-system-active'
        }
      }
    ],
    activePresetId: 'preset-primary',
    lastUpdated: Date.now(),
    soundEnabled: true,
    fieryIntensity: 'adaptive'
  };
}

function startServer() {
  const server = http.createServer((req, res) => {
    if (['/', '/index.html', '/?sidebar'].includes(req.url)) {
      try {
        delete require.cache[require.resolve('./out/webview/getWebviewContent.js')];
        const { getWebviewContent } = require('./out/webview/getWebviewContent.js');
        const state = getRealSystemState();
        const html = getWebviewContent(JSON.stringify(state), {
          assets: { script: '/dashboard.js', style: '/dashboard.css', source: "'self'" },
          version: require('./package.json').version,
          standalone: true,
          sidebar: req.url.includes('sidebar')
        });
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end(`Error: ${err.message}\nMake sure to run npm run compile and npm run build first.`);
      }
    } else if (/^\/(dashboard\.(js|css)|fonts\/[\w-]+\.woff2)$/.test(req.url)) {
      const type = { js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' }[req.url.split('.').pop()];
      fs.readFile(path.join(__dirname, 'dist', 'webview', req.url), (err, body) => {
        res.writeHead(err ? 404 : 200, { 'Content-Type': type });
        res.end(err ? '' : body);
      });
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
    }
  });

  server.listen(PORT, () => {
    console.log(`[Kafgir (کفگیر) Preview] Live preview running at http://localhost:${PORT}`);
  });
}

startServer();
