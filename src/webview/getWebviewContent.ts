import { bootScripts, createNonce, cspMeta, PageAssets } from './page';
import { PROVIDER_LABEL, PROVIDERS, TOOL_NAME } from '../shared/providers';
import { AIProvider } from '../types';
import { SKIMMER } from './logo';

export interface DashboardPage {
  assets: PageAssets;
  version: string;
  /** Narrow layout with one provider at a time. */
  sidebar?: boolean;
  /** Running in a normal browser through scripts/preview.js. */
  standalone?: boolean;
}

export function getWebviewContent(stateJson: string, page: DashboardPage): string {
  const nonce = createNonce();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  ${cspMeta(nonce, page.assets)}
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kafgir</title>
  <link rel="stylesheet" href="${page.assets.style}">
</head>
<body class="${page.sidebar ? 'is-sidebar' : ''}">

  <div class="app-container">
    <header class="hud-header">
      <div class="brand-section">
        <div class="brand-icon">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SKIMMER}"/></svg>
        </div>
        <div>
          <div class="brand-title">
            Kafgir
            <span class="brand-fa-badge" lang="fa">کفگیر</span>
            <span class="brand-tag">v${page.version}</span>
          </div>
          <div class="brand-subtitle">What’s left of your AI limits</div>
        </div>
      </div>

      <div class="hud-actions">
        <button id="btn-sound-toggle" class="btn-icon active" title="Sounds" aria-label="Sounds">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
          </svg>
        </button>

        <button id="btn-refresh-all" class="btn btn-primary btn-sm" title="Read every tool’s usage again">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="23 4 23 10 17 10"></polyline>
            <polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
          </svg>
          Sync Quotas
        </button>

        <button id="btn-open-plan" class="btn btn-sm" title="Which account to use, and when limits reset">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
            <path d="M4 7h9M9 12h11M6 17h8"></path>
          </svg>
          Plan
        </button>

        <button id="btn-open-usage" class="btn btn-sm" title="Tokens used per day and project">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
            <path d="M5 20v-6M12 20V4M19 20v-9"></path>
          </svg>
          Usage
        </button>

        <button id="btn-open-manage-profiles" class="btn btn-sm" title="Manage saved accounts">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          Accounts
        </button>

        <button id="btn-restart-host" class="btn btn-sm" style="display: none;" title="Only shown while developing Kafgir">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="23 4 23 10 17 10"></polyline>
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
          </svg>
          Restart Extensions
        </button>
      </div>
    </header>

    <!-- One tool at a time, in the sidebar and narrow windows -->
    <nav class="provider-switcher" role="tablist" aria-label="Tool">${PROVIDERS.map(switchTab).join('')}
    </nav>

    <main class="provider-grid">${PROVIDERS.map(providerColumn).join('')}
    </main>

  </div>

  <div class="modal-overlay" id="manage-modal">
    <div class="modal-card manage-modal-card">
      <div class="modal-header">
        <div class="modal-heading">
          <div class="modal-icon-badge" id="modal-header-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </div>
          <div>
            <div class="modal-title" id="manage-modal-title">Accounts</div>
            <div class="modal-subtitle" id="manage-modal-subtitle">Saved logins you can switch between</div>
          </div>
        </div>
        <button class="modal-close-btn" id="btn-close-manage-modal" aria-label="Close accounts">&times;</button>
      </div>

      <div class="manage-nav-bar">
        <div class="manage-tabs" id="manage-tab-list">
          <button class="manage-tab active" data-tab="all">All <span id="count-all">0</span></button>
          <button class="manage-tab" data-tab="gemini">AntiGravity <span id="count-gemini">0</span></button>
          <button class="manage-tab" data-tab="openai">Codex <span id="count-openai">0</span></button>
          <button class="manage-tab" data-tab="claude">Claude <span id="count-claude">0</span></button>
        </div>
        <div class="manage-actions">
          <button type="button" class="btn-secondary-scan" id="btn-scan-system" title="Save the accounts your tools are signed in to">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            Find Accounts
          </button>
          <button type="button" class="btn btn-sm" id="btn-presets" title="Switch every tool at once">Presets</button>
          <button class="btn btn-sm" id="btn-toggle-create-profile">
          <span id="btn-toggle-create-icon">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </span>
          <span id="btn-toggle-create-text">Add Account</span>
        </button>
        </div>
      </div>

      <div class="manage-content-area" id="manage-content-area">
        <div id="manage-profiles-list" class="manage-profiles-list"></div>

        <div id="manage-create-form" class="manage-create-form" style="display: none;">
          <p class="setup-note">Kafgir saves the login you have now, signs the tool out and restarts extensions. Sign in there with the other account, and it is saved here.</p>

          <form id="form-register-profile" class="profile-input-form">
            <div class="form-fields-stacked">
              <div class="form-group">
                <label class="form-label" for="input-manage-provider">
                  Tool
                </label>
                <div class="select-wrapper">
                  <select class="form-select custom-select" id="input-manage-provider" required>
                    <option value="claude">Claude Code</option>
                    <option value="openai">Codex</option>
                    <option value="gemini">AntiGravity</option>
                  </select>
                  <svg class="select-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="input-manage-name">
                  Nickname
                  <span class="optional-label">(optional)</span>
                </label>
                <input type="text" class="form-input custom-input" id="input-manage-name" placeholder="Work" maxlength="40" autocomplete="off" spellcheck="false">
              </div>
            </div>

            <div class="form-actions-bar">
              <button type="button" class="btn-ghost-cancel" id="btn-cancel-create-profile">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm btn-submit-action" id="btn-submit-profile">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"></path>
                  <polyline points="10 17 15 12 10 7"></polyline>
                  <line x1="15" y1="12" x2="3" y2="12"></line>
                </svg>
                Sign In &amp; Add
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>

  <div class="modal-overlay" id="usage-modal">
    <div class="modal-card manage-modal-card usage-modal-card" role="dialog" aria-modal="true" aria-labelledby="usage-title">
      <div class="modal-header">
        <div>
          <div class="modal-title" id="usage-title">Usage</div>
          <div class="modal-subtitle">Last 14 days on this computer, all accounts</div>
        </div>
        <button class="modal-close-btn" data-close-modal aria-label="Close usage">&times;</button>
      </div>
      <div class="usage-body" id="usage-body" aria-live="polite"></div>
      <button type="button" class="btn-action-ghost" id="btn-open-recap">Make a recap card of your week</button>
    </div>
  </div>

  <div class="modal-overlay" id="plan-modal">
    <div class="modal-card manage-modal-card usage-modal-card" role="dialog" aria-modal="true" aria-labelledby="plan-title">
      <div class="modal-header">
        <div>
          <div class="modal-title" id="plan-title">Plan</div>
          <div class="modal-subtitle">Which account to use, and when there’s more room</div>
        </div>
        <button class="modal-close-btn" data-close-modal aria-label="Close plan">&times;</button>
      </div>
      <div class="usage-body" id="plan-body"></div>
      <div class="plan-foot">
        <button type="button" class="btn-action-ghost" id="btn-handoff">Hand off a task…</button>
        <span>Writes up a session so another tool can continue it.</span>
      </div>
    </div>
  </div>

  <div class="modal-overlay" id="recap-modal">
    <div class="modal-card manage-modal-card usage-modal-card recap-modal-card" role="dialog" aria-modal="true" aria-labelledby="recap-title">
      <div class="modal-header">
        <div>
          <div class="modal-title" id="recap-title">Your week with AI</div>
          <div class="modal-subtitle">An image to keep or share. Nothing is uploaded.</div>
        </div>
        <button class="modal-close-btn" data-close-modal aria-label="Close recap">&times;</button>
      </div>
      <div class="usage-body">
        <p class="usage-note" id="recap-note">Reading your session logs…</p>
        <canvas id="recap-canvas" width="1080" height="1350" role="img" hidden></canvas>
      </div>
      <div class="plan-foot" id="recap-actions" hidden>
        <button type="button" class="btn btn-primary btn-sm" id="btn-save-recap">Save Image</button>
        <label><input type="checkbox" id="recap-hide-project"> Hide the project name</label>
      </div>
    </div>
  </div>

  <div class="toast-container" id="toast-container"></div>

  ${bootScripts(nonce, page.assets, stateJson, page.standalone)}
</body>
</html>`;
}

const ICON = {
  clock:
    '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  calendar:
    '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  reset:
    '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
  spark:
    '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>'
};

/** What each tool is called on its tab and card, with its icon. */
const TOOL: Record<AIProvider, { maker: string; icon: string }> = {
  openai: { maker: 'OpenAI', icon: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>' },
  gemini: { maker: 'Google', icon: '<path d="M12 17V4M6 10l6-6 6 6M5 21h14"/>' },
  claude: { maker: 'Anthropic', icon: '<path d="m5 7 5 5-5 5M13 18h7"/>' }
};

const switchTab = (p: AIProvider, i: number): string => `
      <button type="button" class="provider-switch-btn" role="tab" id="switch-tab-${p}" data-provider="${p}" aria-selected="${i === 0}" aria-controls="col-${p}">
        <span class="provider-switch-name">${TOOL_NAME[p]}</span>
        <span class="provider-switch-meta">
          <span class="provider-switch-dot" aria-hidden="true"></span>
          <span class="provider-switch-pct" id="switch-pct-${p}">—</span>
        </span>
      </button>`;

const providerColumn = (p: AIProvider): string => `
      <div class="provider-column" id="col-${p}">
        <div class="companion-perch" id="perch-${p}" aria-hidden="true"></div>
        <div class="col-header">
          <div class="col-title-wrap">
            <div class="provider-avatar avatar-${p}">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TOOL[p].icon}</svg>
            </div>
            <div>
              <div class="col-title">${PROVIDER_LABEL[p]}</div>
              <div class="col-subtitle">${TOOL[p].maker}</div>
            </div>
          </div>
          <div class="status-badge" id="badge-${p}">
            <div class="status-beacon" id="beacon-${p}"></div>
            <span id="badge-text-${p}">—</span>
          </div>
        </div>
${providerBody(p)}
        <h3 class="section-label">Accounts</h3>
        <div class="profile-list" id="list-${p}"></div>
      </div>`;

/**
 * One provider's quota card (bubbles + 5-hour/weekly tabs), plan strip, account facts
 * and skills list. Element ids are suffixed with the provider and filled in by the script.
 */
function providerBody(p: AIProvider): string {
  const name = PROVIDER_LABEL[p];
  const tab = (w: 'session' | 'weekly', label: string, icon: string, selected: boolean) => `
            <button class="reactor-tab" role="tab" type="button" id="tab-${w}-${p}" data-provider="${p}" data-window="${w}"
              aria-selected="${selected}" aria-controls="panel-${p}" tabindex="${selected ? 0 : -1}">
              ${icon}<span class="tab-name">${label}</span><span class="tab-pct" id="tabpct-${w}-${p}">—</span>
            </button>`;
  return `
        <section class="quota-reactor" id="reactor-${p}" aria-label="${name} usage limits">
          <canvas class="reactor-canvas" id="bubbles-${p}" aria-hidden="true"></canvas>
          <div class="reactor-tabs" role="tablist" aria-label="Usage window">${tab('session', '5-Hour', ICON.clock, true)}${tab('weekly', 'Weekly', ICON.calendar, false)}
          </div>
          <div class="reactor-readout" role="tabpanel" id="panel-${p}" aria-labelledby="tab-session-${p}">
            <div class="readout-main">
              <span class="readout-pct" id="readout-pct-${p}">—</span>
              <span class="readout-caption">
                <span class="readout-state" id="readout-state-${p}">No data</span>
                <span class="readout-used" id="readout-used-${p}"></span>
              </span>
            </div>
            <div class="readout-bar" aria-hidden="true"><span id="readout-bar-${p}"></span></div>
            <div class="readout-foot">
              <span class="readout-reset">${ICON.reset}<span id="readout-reset-${p}">—</span></span>
              <span class="readout-fresh" id="readout-fresh-${p}"></span>
            </div>
            <div class="readout-forecast" id="readout-forecast-${p}" hidden></div>
          </div>
        </section>
${p === 'claude' ? `
        <div class="live-usage-callout" id="live-usage-callout" hidden>
          <span>Claude's usage API is rate-limited, so these numbers can lag. Read them live from Claude Code instead.</span>
          <button type="button" class="btn btn-sm" id="btn-enable-claude-live">Enable live usage</button>
        </div>` : ''}
        <div class="quota-plan-strip">
          <span class="plan-chip" id="plan-badge-${p}">—</span>
          <span class="plan-detail-text" id="extra-info-${p}"></span>
        </div>

        <div class="facts-grid">
          <div class="mini-stat-box">
            <div class="mini-stat-lbl">Account</div>
            <div class="mini-stat-val mini-stat-email" id="email-${p}">—</div>
          </div>
          <div class="mini-stat-box">
            <div class="mini-stat-lbl">Usage Data</div>
            <div class="mini-stat-val" id="source-${p}">—</div>
          </div>
        </div>

        <section class="skills-block" aria-labelledby="skills-title-${p}">
          <div class="skills-head">
            <h3 class="section-label" id="skills-title-${p}">${ICON.spark}Skills in use</h3>
            <span class="skills-status" id="skills-status-${p}" role="status"></span>
          </div>
          <ul class="skills-list" id="skills-list-${p}" aria-live="polite"></ul>
        </section>`;
}
