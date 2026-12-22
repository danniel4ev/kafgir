import { bootScripts, createNonce, cspMeta, PageAssets } from './page';

export interface DashboardPage {
  assets: PageAssets;
  version: string;
  /** Narrow layout with one provider at a time. */
  sidebar?: boolean;
  /** Running in a normal browser through preview-server.js. */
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
  <title>Kafgir (کفگیر) // AI Quota Command Center</title>
  <link rel="stylesheet" href="${page.assets.style}">
</head>
<body class="${page.sidebar ? 'is-sidebar' : ''}">

  <div class="app-container">
    
    <!-- Top HUD Header -->
    <header class="hud-header">
      <div class="brand-section">
        <div class="brand-icon">
          <svg viewBox="0 0 24 24">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div>
          <div class="brand-title">
            Kafgir
            <span class="brand-fa-badge">کفگیر</span>
            <span class="brand-tag">v${page.version}</span>
          </div>
          <div class="brand-subtitle">AI quota tracking &amp; 1-click account switching</div>
        </div>
      </div>

      <div class="hud-actions">
        <button id="btn-sound-toggle" class="btn-icon active" title="Toggle Synthesizer Audio SFX">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
          </svg>
        </button>

        <button id="btn-refresh-all" class="btn-venom btn-venom-sm" title="Refresh all provider telemetry">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="23 4 23 10 17 10"></polyline>
            <polyline points="1 20 1 14 7 14"></polyline>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
          </svg>
          Sync Quotas
        </button>

        <button id="btn-open-plan" class="btn-venom btn-venom-sm" title="Which account to use, and when limits reset">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
            <path d="M4 7h9M9 12h11M6 17h8"></path>
          </svg>
          Plan
        </button>

        <button id="btn-open-usage" class="btn-venom btn-venom-sm" title="Tokens used per day and project">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
            <path d="M5 20v-6M12 20V4M19 20v-9"></path>
          </svg>
          Usage
        </button>

        <button id="btn-open-manage-profiles" class="btn-venom btn-venom-sm" title="Manage saved accounts">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
          Manage Profiles
        </button>

        <button id="btn-restart-host" class="btn-venom btn-venom-sm btn-venom-fire" style="display: none;" title="Hot-reload Extension Host (~1s) [Development Mode Only]">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="23 4 23 10 17 10"></polyline>
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
          </svg>
          Hot-Reload Extensions
        </button>
      </div>
    </header>

    <!-- Provider Switcher Tabs (left sidebar & narrow viewports) -->
    <nav class="provider-switcher" role="tablist" aria-label="Switch AI Provider">
      <button type="button" class="provider-switch-btn" role="tab" id="switch-tab-openai" data-provider="openai" aria-selected="true" aria-controls="col-openai">
        <span class="provider-switch-name">Codex</span>
        <span class="provider-switch-meta">
          <span class="provider-switch-dot" aria-hidden="true"></span>
          <span class="provider-switch-pct" id="switch-pct-openai">—</span>
        </span>
      </button>
      <button type="button" class="provider-switch-btn" role="tab" id="switch-tab-gemini" data-provider="gemini" aria-selected="false" aria-controls="col-gemini">
        <span class="provider-switch-name">AntiGravity</span>
        <span class="provider-switch-meta">
          <span class="provider-switch-dot" aria-hidden="true"></span>
          <span class="provider-switch-pct" id="switch-pct-gemini">—</span>
        </span>
      </button>
      <button type="button" class="provider-switch-btn" role="tab" id="switch-tab-claude" data-provider="claude" aria-selected="false" aria-controls="col-claude">
        <span class="provider-switch-name">Claude</span>
        <span class="provider-switch-meta">
          <span class="provider-switch-dot" aria-hidden="true"></span>
          <span class="provider-switch-pct" id="switch-pct-claude">—</span>
        </span>
      </button>
    </nav>

    <!-- 3-Column Provider Matrix -->
    <main class="provider-grid">

      <!-- Column 1: GPT Codex / OpenAI -->
      <div class="provider-column" id="col-openai">
        <div class="companion-perch" id="perch-openai" aria-hidden="true"></div>
        <div class="col-header">
          <div class="col-title-wrap">
            <div class="provider-avatar avatar-openai">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"></path>
                <path d="M2 12h20"></path>
              </svg>
            </div>
            <div>
              <div class="col-title">GPT Codex / OpenAI</div>
              <div class="col-subtitle">OpenAI Codex</div>
            </div>
          </div>
          <div class="status-badge" id="badge-openai">
            <div class="status-beacon" id="beacon-openai"></div>
            <span id="badge-text-openai">—</span>
          </div>
        </div>

        ${providerBody('openai')}
        <h3 class="section-label">Accounts</h3>
        <div class="profile-list" id="list-openai"></div>
      </div>

      <!-- Column 2: AntiGravity (AGY) / Gemini -->
      <div class="provider-column" id="col-gemini">
        <div class="companion-perch" id="perch-gemini" aria-hidden="true"></div>
        <div class="col-header">
          <div class="col-title-wrap">
            <div class="provider-avatar avatar-gemini">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
            </div>
            <div>
              <div class="col-title">AntiGravity / Gemini</div>
              <div class="col-subtitle">Google AntiGravity</div>
            </div>
          </div>
          <div class="status-badge" id="badge-gemini">
            <div class="status-beacon" id="beacon-gemini"></div>
            <span id="badge-text-gemini">—</span>
          </div>
        </div>

        ${providerBody('gemini')}
        <h3 class="section-label">Accounts</h3>
        <div class="profile-list" id="list-gemini"></div>
      </div>

      <!-- Column 3: Claude Code / Anthropic -->
      <div class="provider-column" id="col-claude">
        <div class="companion-perch" id="perch-claude" aria-hidden="true"></div>
        <div class="col-header">
          <div class="col-title-wrap">
            <div class="provider-avatar avatar-claude">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                <line x1="8" y1="21" x2="16" y2="21"></line>
                <line x1="12" y1="17" x2="12" y2="21"></line>
              </svg>
            </div>
            <div>
              <div class="col-title">Claude Code / Anthropic</div>
              <div class="col-subtitle">Anthropic Claude Code</div>
            </div>
          </div>
          <div class="status-badge" id="badge-claude">
            <div class="status-beacon" id="beacon-claude"></div>
            <span id="badge-text-claude">—</span>
          </div>
        </div>

        ${providerBody('claude')}
        <h3 class="section-label">Accounts</h3>
        <div class="profile-list" id="list-claude"></div>
      </div>

    </main>

  </div>

  <!-- Manage Profiles Modal -->
  <div class="modal-overlay" id="manage-modal">
    <div class="modal-card manage-modal-card">
      <div class="modal-header">
        <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
          <div class="modal-icon-badge" id="modal-header-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </div>
          <div style="min-width: 0;">
            <div class="modal-title" id="manage-modal-title">Manage Account Profiles</div>
            <div class="modal-subtitle" id="manage-modal-subtitle">Saved logins for 1-click switching</div>
          </div>
        </div>
        <button class="modal-close-btn" id="btn-close-manage-modal" aria-label="Close modal">&times;</button>
      </div>

      <!-- Navigation Tabs & Actions -->
      <div class="manage-nav-bar">
        <div class="manage-tabs" id="manage-tab-list">
          <button class="manage-tab active" data-tab="all">All (<span id="count-all">0</span>)</button>
          <button class="manage-tab" data-tab="gemini">AntiGravity (<span id="count-gemini">0</span>)</button>
          <button class="manage-tab" data-tab="openai">Codex (<span id="count-openai">0</span>)</button>
          <button class="manage-tab" data-tab="claude">Claude (<span id="count-claude">0</span>)</button>
        </div>
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <button type="button" class="btn-secondary-scan" id="btn-scan-system" title="Scan local CLI configs for signed-in accounts">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            Scan Accounts
          </button>
          <button class="btn-venom btn-venom-sm" id="btn-toggle-create-profile" style="gap: 6px;">
          <span id="btn-toggle-create-icon" style="display: inline-flex; align-items: center;">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </span>
          <span id="btn-toggle-create-text">New Profile</span>
        </button>
        </div>
      </div>

      <!-- Content Area -->
      <div class="manage-content-area" id="manage-content-area">
        <!-- Profile list view -->
        <div id="manage-profiles-list" class="manage-profiles-list"></div>

        <!-- Create Profile Form (toggleable) -->
        <div id="manage-create-form" class="manage-create-form" style="display: none;">
          <!-- 3-Step Guided Process Indicator -->
          <div class="setup-guide-box">
            <div class="setup-guide-steps-row">
              <div class="guide-step-chip">
                <span class="step-badge">1</span>
                <span>Choose Tool</span>
              </div>
              <span class="guide-sep">→</span>
              <div class="guide-step-chip">
                <span class="step-badge">2</span>
                <span>Sign In</span>
              </div>
              <span class="guide-sep">→</span>
              <div class="guide-step-chip active">
                <span class="step-badge">3</span>
                <span>Auto-Saved</span>
              </div>
            </div>
            <div class="setup-guide-note">
              Kafgir prepares the tool &amp; reloads extensions. Sign in once in the tool and it's saved automatically.
            </div>
          </div>

          <form id="form-register-profile" class="profile-input-form">
            <div class="form-fields-stacked">
              <div class="form-group">
                <label class="form-label" for="input-manage-provider">
                  Target AI Tool
                  <span class="required-dot">*</span>
                </label>
                <div class="select-wrapper">
                  <select class="form-select custom-select" id="input-manage-provider" required>
                    <option value="claude">Claude Code (Anthropic)</option>
                    <option value="openai">Codex (OpenAI)</option>
                    <option value="gemini">AntiGravity (Google / Gemini)</option>
                  </select>
                  <svg class="select-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="input-manage-name">
                  Profile Nickname
                  <span class="optional-label">(Optional)</span>
                </label>
                <input type="text" class="form-input custom-input" id="input-manage-name" placeholder="e.g. Work, Personal, Team Pro" maxlength="40" autocomplete="off" spellcheck="false">
                <span class="form-field-hint">Label shown in switcher &amp; quota status cards</span>
              </div>
            </div>

            <div class="form-actions-bar">
              <button type="button" class="btn-ghost-cancel" id="btn-cancel-create-profile">Cancel</button>
              <button type="submit" class="btn-venom btn-venom-sm btn-submit-action" id="btn-submit-profile">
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

  <!-- Usage Modal -->
  <div class="modal-overlay" id="usage-modal">
    <div class="modal-card manage-modal-card usage-modal-card" role="dialog" aria-modal="true" aria-labelledby="usage-title">
      <div class="modal-header">
        <div style="min-width: 0;">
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
        <div style="min-width: 0;">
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
        <div style="min-width: 0;">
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
        <button type="button" class="btn-venom btn-venom-sm" id="btn-save-recap">Save Image</button>
        <label><input type="checkbox" id="recap-hide-project"> Hide the project name</label>
      </div>
    </div>
  </div>

  <div class="toast-container" id="toast-container"></div>

  ${bootScripts(nonce, page.assets, stateJson, page.standalone)}
</body>
</html>`;
}

const PROVIDER_LABEL: Record<string, string> = { openai: 'Codex', gemini: 'AntiGravity', claude: 'Claude Code' };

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

/**
 * One provider's quota card (bubbles + 5-hour/weekly tabs), plan strip, account facts
 * and skills list. Element ids are suffixed with the provider and filled in by the script.
 */
function providerBody(p: string): string {
  const name = PROVIDER_LABEL[p] ?? p;
  const tab = (w: 'session' | 'weekly', label: string, icon: string, selected: boolean) => `
            <button class="reactor-tab" role="tab" type="button" id="tab-${w}-${p}" data-provider="${p}" data-window="${w}"
              aria-selected="${selected}" aria-controls="panel-${p}" tabindex="${selected ? 0 : -1}">
              ${icon}<span class="tab-name">${label}</span><span class="tab-pct" id="tabpct-${w}-${p}">—</span>
            </button>`;
  return `
        <section class="quota-reactor" id="reactor-${p}" aria-label="${name} usage limits">
          <canvas class="reactor-canvas" id="canvas-fire-${p}" aria-hidden="true"></canvas>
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
          <button type="button" class="btn-venom btn-venom-sm" id="btn-enable-claude-live">Enable live usage</button>
        </div>` : ''}
        <div class="quota-plan-strip">
          <span class="plan-chip" id="plan-badge-${p}">—</span>
          <span class="plan-detail-text" id="extra-info-${p}"></span>
        </div>

        <div class="mini-telemetry-grid">
          <div class="mini-stat-box">
            <div class="mini-stat-lbl">Account</div>
            <div class="mini-stat-val mini-stat-email" id="email-${p}">—</div>
          </div>
          <div class="mini-stat-box">
            <div class="mini-stat-lbl">Usage Data</div>
            <div class="mini-stat-val" id="source-${p}">—</div>
          </div>
          <div class="mini-stat-box">
            <div class="mini-stat-lbl">Tier</div>
            <div class="mini-stat-val mini-stat-tier" id="tier-${p}">—</div>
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
