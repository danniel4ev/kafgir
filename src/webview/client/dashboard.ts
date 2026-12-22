import type { AIProvider, TelemetryState, WebviewMessage } from '../../types';
import { duration, forecast } from '../../shared/forecast';
import { BubbleField, toneHue } from './bubbles';
import { CompanionEngine } from './companionEngine';
import { esc, setHtml, setText, timeAgo } from './dom';
import { boot, onPreviewMessage, vscode } from './host';
import { SoundSynth } from './synth';
import { closeModals as closeOverlays } from './modal';
import { initPlan, openPlan, renderPlan } from './planView';
import { initRecap, openRecap, renderRecap } from './recapView';
import { openUsage, renderUsage } from './usageView';

let state = boot.state as TelemetryState;
const synth = new SoundSynth(state.soundEnabled !== false);
let companionEngine: CompanionEngine | undefined;

function toneLabel(rem) {
  return rem >= 50 ? 'Plenty left' : rem >= 20 ? 'Running low' : rem > 0 ? 'Almost out' : 'Limit reached';
}

/** Without news from the extension for this long, stop claiming the agent is working. */
const ACTIVITY_TTL_MS = 30000;

let activityAt = Date.now(); // when state.activity arrived

/** The one place that decides whether an agent is working. */
function providerActivity(provider) {
  const a = state.activity?.[provider];
  const age = Date.now() - activityAt;
  return { busy: Boolean(a?.busy), quietMs: (a?.quietMs || 0) + age, ttlMs: ACTIVITY_TTL_MS - age };
}

function applyActivity() {
  ['openai', 'gemini', 'claude'].forEach((p) => {
    const { busy, quietMs, ttlMs } = providerActivity(p);
    fireCanvases[p]?.setActivity(busy, quietMs, ttlMs);
    document.getElementById('reactor-' + p)?.setAttribute('data-busy', String(busy));
    document.getElementById('switch-tab-' + p)?.setAttribute('data-busy', String(busy));
    companionEngine?.setBusy(p, busy);
  });
}

const fireCanvases: Partial<Record<AIProvider, BubbleField>> = {};

function initCanvases() {
  ['openai', 'gemini', 'claude'].forEach((p) => {
    fireCanvases[p] = new BubbleField('canvas-fire-' + p);
  });
  initReactorTabs();
  initProviderSwitcher();
}

// Selected window per provider + active sidebar provider tab, remembered across reloads.
const savedView = (vscode.getState && vscode.getState()) || {};
const reactorTab = Object.assign({ openai: 'session', gemini: 'session', claude: 'session' }, savedView.reactorTab || {});
let activeProviderTab = ['openai', 'gemini', 'claude'].includes(savedView.activeProviderTab) ? savedView.activeProviderTab : 'openai';
function saveView() {
  try { vscode.setState && vscode.setState({ ...((vscode.getState && vscode.getState()) || {}), reactorTab, activeProviderTab }); } catch {}
}

function selectProviderTab(provider, focus) {
  if (!['openai', 'gemini', 'claude'].includes(provider)) return;
  activeProviderTab = provider;
  saveView();
  applyProviderTab();
  if (focus) document.getElementById('switch-tab-' + provider)?.focus();
}

function applyProviderTab() {
  ['openai', 'gemini', 'claude'].forEach((p) => {
    const isCurrent = p === activeProviderTab;
    const btn = document.getElementById('switch-tab-' + p);
    const col = document.getElementById('col-' + p);
    if (btn) btn.setAttribute('aria-selected', String(isCurrent));
    if (col) col.classList.toggle('is-active-tab', isCurrent);
  });
}

function initProviderSwitcher() {
  const order = ['openai', 'gemini', 'claude'];
  order.forEach((p) => {
    const btn = document.getElementById('switch-tab-' + p);
    if (!btn) return;
    btn.addEventListener('click', () => {
      synth.playVenomClick();
      selectProviderTab(p, false);
    });
    btn.addEventListener('keydown', (e) => {
      const i = order.indexOf(p);
      let next = null;
      if (e.key === 'ArrowRight') next = order[(i + 1) % order.length];
      else if (e.key === 'ArrowLeft') next = order[(i + order.length - 1) % order.length];
      else if (e.key === 'Home') next = order[0];
      else if (e.key === 'End') next = order[order.length - 1];
      if (next) {
        e.preventDefault();
        synth.playVenomClick();
        selectProviderTab(next, true);
      }
    });
  });
  applyProviderTab();
}

function selectReactorTab(provider, win, focus) {
  reactorTab[provider] = win;
  saveView();
  synth.playVenomClick();
  renderProviderColumn(provider);
  if (focus) document.getElementById('tab-' + win + '-' + provider)?.focus();
}

function initReactorTabs() {
  document.querySelectorAll<HTMLElement>('.reactor-tab').forEach((tab) => {
    tab.addEventListener('click', () => selectReactorTab(tab.dataset.provider, tab.dataset.window, false));
    tab.addEventListener('keydown', (e) => {
      const order = ['session', 'weekly'];
      const i = order.indexOf(tab.dataset.window);
      let next = null;
      if (e.key === 'ArrowRight') next = order[(i + 1) % 2];
      else if (e.key === 'ArrowLeft') next = order[(i + 1) % 2];
      else if (e.key === 'Home') next = order[0];
      else if (e.key === 'End') next = order[1];
      if (next) {
        e.preventDefault();
        selectReactorTab(tab.dataset.provider, next, true);
      }
    });
  });
}

function renderSkills(provider) {
  const list = document.getElementById('skills-list-' + provider);
  const statusEl = document.getElementById('skills-status-' + provider);
  if (!list) return;
  const rep = (state.skills || {})[provider];
  const sessions = rep ? rep.sessions : [];
  const working = Math.max(sessions.filter((s) => s.busy).length, (rep && rep.busySessions) || 0);

  if (statusEl) {
    const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
    const waiting = (rep?.turns ?? []).filter((t) => t.state === 'waiting');
    statusEl.dataset.live = String(working > 0);
    statusEl.dataset.waiting = String(waiting.length > 0);
    setHtml(statusEl, !rep
      ? 'Checking…'
      : waiting.length > 0
      ? '<span class="live-dot waiting" aria-hidden="true"></span>' + (waiting[0].waitingFor === 'permission prompt' ? 'Needs your approval' : 'Waiting for you')
      : working > 0
      ? '<span class="live-dot" aria-hidden="true"></span>' + plural(working, 'session') + ' working'
      : rep.openSessions > 0
      ? plural(rep.openSessions, 'session') + ' open'
      : 'No open sessions');
  }

  if (!rep) { setHtml(list, ''); return; }
  if (sessions.length === 0) {
    const detail = rep.note
      ? rep.note
      : rep.lastUsed
      ? 'Last used: ' + rep.lastUsed.name + ' · ' + timeAgo(rep.lastUsed.at)
      : 'Skills appear here the moment the agent loads one.';
    setHtml(list, '<li class="skills-empty">No skills active right now<small>' + esc(detail) + '</small></li>');
    return;
  }

  setHtml(list, sessions
    .map((s) => {
      const rows = s.skills
        .map((k) => {
          const origin = k.origin && k.origin !== 'user' ? '<span class="skill-origin">' + esc(k.origin) + '</span>' : '';
          const status = k.inUse
            ? '<span class="skill-status in-use">In use</span>'
            : '<span class="skill-status">Loaded ' + esc(timeAgo(k.loadedAt)) + '</span>';
          return '<li class="skill-row' + (k.inUse ? ' in-use' : '') + '">' +
            '<span class="skill-name" title="' + esc(k.name) + '"><span>' + esc(k.name) + '</span>' + origin + '</span>' +
            status + '</li>';
        })
        .join('');
      return '<li class="skill-session">' +
        '<div class="skill-session-head"><span class="skill-session-name" title="' + esc(s.label) + '">' + esc(s.label) + '</span>' +
        '<span class="skill-session-state' + (s.busy ? ' busy' : '') + '">' + (s.busy ? 'Working' : 'Idle') + '</span></div>' +
        '<ul class="skill-rows">' + rows + '</ul></li>';
    })
    .join(''));
}

// Keep "Loaded 3m ago" honest between updates.
setInterval(() => ['openai', 'gemini', 'claude'].forEach(renderSkills), 30000);

function renderApp() {
  const btnRestartHost = document.getElementById('btn-restart-host');
  if (btnRestartHost) {
    btnRestartHost.style.display = state.isDevelopment ? 'inline-flex' : 'none';
  }

  document.body.dataset.motion = state.fieryIntensity || 'adaptive';
  renderProviderColumn('openai');
  renderProviderColumn('gemini');
  renderProviderColumn('claude');
  applyProviderTab();

  const manageModal = document.getElementById('manage-modal');
  if (manageModal && manageModal.classList.contains('open')) {
    renderManageProfiles();
  }

  renderPlan();
  if (companionEngine) {
    companionEngine.update(state);
  }
  applyActivity();
}

function renderProviderColumn(provider) {
  const active = state.profiles.find((p) => p.provider === provider && p.isActive);
  const allProfiles = state.profiles.filter((p) => p.provider === provider);
  const $ = (id) => document.getElementById(id + '-' + provider);

  const reactor = $('reactor');
  const live = Boolean(active && active.quota && active.quota.source === 'live');
  const metricFor = (win) => {
    if (!live) return null;
    const m = win === 'session' ? active.quota.sessionLimit : active.quota.weeklyLimit;
    return m && m.available !== false ? m : null;
  };
  const win = reactorTab[provider] || 'session';

  // Tabs: each shows its own remaining %, tinted by its own level.
  ['session', 'weekly'].forEach((w) => {
    const tab = document.getElementById('tab-' + w + '-' + provider);
    const pct = document.getElementById('tabpct-' + w + '-' + provider);
    const m = metricFor(w);
    if (tab) {
      const selected = w === win;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    if (pct) {
      setText(pct, m ? m.remainingPercent + '%' : '—');
      pct.style.setProperty('--tab-tone', m ? 'hsl(' + toneHue(m.remainingPercent) + ' 80% 66%)' : 'var(--text-muted)');
    }
  });
  $('panel')?.setAttribute('aria-labelledby', 'tab-' + win + '-' + provider);

  const m = metricFor(win);
  const pctEl = $('readout-pct');
  const stateEl = $('readout-state');
  const usedEl = $('readout-used');
  const barEl = $('readout-bar');
  const resetEl = $('readout-reset');
  const freshEl = $('readout-fresh');
  const windowName = win === 'session' ? '5-hour' : 'weekly';

  if (m) {
    const rem = m.remainingPercent;
    reactor?.style.setProperty('--tone-h', toneHue(rem).toFixed(1));
    reactor?.setAttribute('data-state', 'known');
    if (pctEl) setHtml(pctEl, rem + '<small>%</small>');
    setText(stateEl, toneLabel(rem));
    setText(usedEl, m.usedPercent + '% of ' + windowName + ' limit used');
    if (barEl) barEl.style.setProperty('--fill', String(Math.max(0, Math.min(100, rem)) / 100));
    setText(resetEl, m.resetLabel || 'Live');
  } else {
    reactor?.style.setProperty('--tone-h', '215');
    reactor?.setAttribute('data-state', 'unknown');
    setHtml(pctEl, '—');
    setText(stateEl, active ? 'No usage data' : 'Not signed in');
    setText(usedEl, active ? 'This window is not reported yet' : '');
    if (barEl) barEl.style.setProperty('--fill', '0');
    setText(resetEl, 'Not available');
  }
  if (freshEl) {
    const q = active && active.quota;
    setText(freshEl, live && q.updatedAt ? (q.stale ? 'Last known · ' : 'Updated ') + timeAgo(q.updatedAt) : '');
    freshEl.classList.toggle('stale', Boolean(live && q.stale));
    freshEl.title = live && q.stale ? 'Could not refresh; showing the most recent reading' : '';
  }
  const forecastEl = $('readout-forecast');
  if (forecastEl) {
    const ahead = m ? forecast(active.quota, win) : undefined;
    const left = ahead ? ahead.emptyAt - Date.now() : 0;
    forecastEl.hidden = left <= 0;
    forecastEl.dataset.short = String(Boolean(ahead?.beforeReset));
    if (left > 0) {
      setText(forecastEl, ahead.beforeReset ? 'At this pace, empty in ' + duration(left) : 'At this pace, lasts until it resets');
    }
  }
  if (fireCanvases[provider]) {
    fireCanvases[provider].setIntensity(state.fieryIntensity);
    fireCanvases[provider].setQuota(m ? m.remainingPercent : null);
  }
  const switchPct = document.getElementById('switch-pct-' + provider);
  setText(switchPct, m ? m.remainingPercent + '%' : '—');

  const planBadgeEl = $('plan-badge');
  const extraInfoEl = $('extra-info');
  const emailEl = $('email');
  const tierEl = $('tier');
  const badgeTextEl = $('badge-text');
  const beaconEl = $('beacon');
  const sourceEl = $('source');

  if (active && active.quota) {
    setText(planBadgeEl, active.quota.planName || active.tier || '—');
    // Freshness already shows inside the quota card; keep this strip for extra detail.
    const extra = active.quota.extraUsageInfo || '';
    setText(extraInfoEl, live && /^Updated /.test(extra) ? active.email : extra);
    if (emailEl) { setText(emailEl, active.email); emailEl.title = active.email; }
    setText(tierEl, active.quota.planName || active.tier || '—');
    setText(sourceEl, live ? (active.quota.stale ? 'Last known' : 'Live') : 'Not available');
    setText(badgeTextEl, 'SIGNED IN');
    if (beaconEl) beaconEl.className = 'status-beacon';
  } else {
    setText(planBadgeEl, 'NO ACCOUNT');
    setText(extraInfoEl, 'Not signed in');
    setText(emailEl, '—');
    setText(tierEl, '—');
    setText(sourceEl, '—');
    setText(badgeTextEl, 'SIGNED OUT');
    if (beaconEl) beaconEl.className = 'status-beacon warning';
  }

  if (provider === 'claude') {
    const callout = document.getElementById('live-usage-callout');
    if (callout) callout.hidden = !active || Boolean(state.claudeLiveUsage);
    const btn = document.getElementById('btn-enable-claude-live');
    if (btn && !btn.dataset.bound) {
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => {
        synth.playVenomClick();
        vscode.postMessage({ type: 'enableClaudeLiveUsage' });
      });
    }
  }

  renderSkills(provider);

  const listContainer = document.getElementById(`list-${provider}`);
  if (!listContainer) return;
  // Rebuild the account list only when something it prints changed.
  const signature = JSON.stringify([
    state.pendingLogin?.provider === provider,
    allProfiles.map((p) => [
      p.id, p.name, p.email, p.tier, p.isActive, p.hasLogin, p.quota?.source, p.quota?.planName,
      [p.quota?.sessionLimit, p.quota?.weeklyLimit].map((l) => l && [l.remainingPercent, l.available]),
      p.quota?.updatedAt ? timeAgo(p.quota.updatedAt) : ''
    ])
  ]);
  if (listContainer.dataset.signature === signature) return;
  listContainer.dataset.signature = signature;
  listContainer.innerHTML = '';

  if (state.pendingLogin && state.pendingLogin.provider === provider) {
    const strip = document.createElement('div');
    strip.className = 'credential-strip warn';
    strip.style.cssText = 'display: flex; align-items: center; justify-content: space-between; gap: 8px;';
    strip.innerHTML = `<span>⏳ Waiting for you to sign in to ${esc((AUTH_CONFIG[provider] || {}).name || provider)}…</span>
      <button class="btn-action-ghost" data-action="cancel-login">Cancel</button>`;
    strip.querySelector('[data-action="cancel-login"]').addEventListener('click', () => {
      vscode.postMessage({ type: 'cancelLogin', payload: { provider } });
    });
    listContainer.appendChild(strip);
  }

  if (allProfiles.length === 0) {
    listContainer.innerHTML = `
      <div class="empty-card-prompt">
        <div style="font-size: 24px;">🔗</div>
        <div style="font-size: 13px; color: var(--text-secondary); font-weight: 600;">No ${esc((AUTH_CONFIG[provider] || {}).name || provider)} account saved</div>
        <button class="btn-venom btn-venom-sm" data-action="open-manage">Manage / Add Profile</button>
      </div>
    `;
    listContainer.querySelector('[data-action="open-manage"]')?.addEventListener('click', () => {
      openManageModal(provider);
    });
    return;
  }

  allProfiles.forEach((prof) => {
    // The signed-in account is signed in by definition, even before its login is saved.
    const hasCreds = Boolean(prof.hasLogin || prof.isActive);
    const liveUsage = prof.quota && prof.quota.source === 'live';
    const metricText = (m) => (liveUsage && m && m.available !== false ? `${m.remainingPercent}%` : '—');
    const metricColor = (m) => {
      if (!liveUsage || !m || m.available === false) return 'var(--text-muted)';
      const v = m.remainingPercent;
      return v < 25 ? '#ff1744' : v < 60 ? '#ffb703' : '#00ff88';
    };

    const usageTitle = liveUsage && prof.quota.updatedAt ? 'Checked ' + timeAgo(prof.quota.updatedAt) : 'No usage reading yet';

    const card = document.createElement('div');
    card.className = 'profile-card' + (prof.isActive ? ' active-profile' : '');

    card.innerHTML = `
      <div class="profile-card-top">
        <div class="profile-identity">
          <div class="profile-identicon">${esc(prof.name.slice(0, 2).toUpperCase())}</div>
          <div class="profile-names">
            <div class="profile-title">
              <span title="${esc(prof.name)}">${esc(prof.name)}</span>
              ${prof.isActive ? '<span class="profile-active-tag">Active</span>' : ''}
            </div>
            <div class="profile-email" title="${esc(prof.email)}">${esc(prof.email)}</div>
            ${!hasCreds ? '<div class="profile-warn">⚠️ Not signed in</div>' : ''}
          </div>
        </div>
        <div>
          ${
            prof.isActive
              ? ''
              : `<button class="btn-venom btn-venom-sm" data-switch-id="${esc(prof.id)}">${hasCreds ? 'Switch' : 'Sign In'}</button>`
          }
        </div>
      </div>
      <div class="profile-card-bottom">
        <div class="profile-tier-badge">${esc(prof.quota.planName || prof.tier)}</div>
        <div title="${esc(usageTitle)}" style="font-family: var(--font-mono); font-size: 11px; color: var(--text-secondary); display: flex; gap: 8px;">
          <span>5h: <strong style="color: ${metricColor(prof.quota.sessionLimit)}">${metricText(prof.quota.sessionLimit)}</strong></span>
          <span>Wk: <strong style="color: ${metricColor(prof.quota.weeklyLimit)}">${metricText(prof.quota.weeklyLimit)}</strong></span>
        </div>
      </div>
    `;

    const switchBtn = card.querySelector<HTMLElement>('[data-switch-id]');
    if (switchBtn) {
      switchBtn.onclick = (e) => {
        e.stopPropagation();
        synth.playVenomClick();

        if (!hasCreds) {
          vscode.postMessage({ type: 'signIn', payload: { profileId: prof.id } });
          return;
        }

        delete listContainer.dataset.signature; // the next update resets this button
        switchBtn.innerHTML = '<span class="status-beacon" style="display:inline-block; margin-right:4px;"></span>Activating...';
        switchBtn.style.opacity = '0.7';
        switchBtn.style.pointerEvents = 'none';
        vscode.postMessage({ type: 'switchAccount', payload: { profileId: prof.id } });
      };
    }

    listContainer.appendChild(card);
  });
}

function showToast(message, icon = '🔥') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast-msg';
  toast.innerHTML = `<span>${esc(icon)}</span> <span>${esc(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(15px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// MANAGE PROFILES LOGIC & STATE
const AUTH_CONFIG = {
  gemini: { color: '#4285f4', icon: 'AGY', name: 'AntiGravity' },
  openai: { color: '#cbd5e1', icon: 'GPT', name: 'Codex' },
  claude: { color: '#d97757', icon: 'CLD', name: 'Claude Code' }
};

let currentManageTab = 'all';
let isCreatingProfile = false;

function openManageModal(tab = 'all', highlightProfileId = null) {
  synth.playVenomClick();
  currentManageTab = tab;
  updateCreateProfileUI(false);

  const modal = document.getElementById('manage-modal');
  if (modal) {
    modal.classList.add('open');
    renderManageProfiles(highlightProfileId);
  }
}

function closeManageModal() {
  const modal = document.getElementById('manage-modal');
  if (modal) modal.classList.remove('open');
  updateCreateProfileUI(false);
}

function renderManageProfiles(highlightProfileId = null) {
  const allCount = state.profiles.length;
  const geminiCount = state.profiles.filter(p => p.provider === 'gemini').length;
  const openaiCount = state.profiles.filter(p => p.provider === 'openai').length;
  const claudeCount = state.profiles.filter(p => p.provider === 'claude').length;

  const countAllEl = document.getElementById('count-all');
  const countGeminiEl = document.getElementById('count-gemini');
  const countOpenaiEl = document.getElementById('count-openai');
  const countClaudeEl = document.getElementById('count-claude');

  if (countAllEl) countAllEl.textContent = String(allCount);
  if (countGeminiEl) countGeminiEl.textContent = String(geminiCount);
  if (countOpenaiEl) countOpenaiEl.textContent = String(openaiCount);
  if (countClaudeEl) countClaudeEl.textContent = String(claudeCount);

  document.querySelectorAll('#manage-tab-list .manage-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === currentManageTab);
  });

  const container = document.getElementById('manage-profiles-list');
  if (!container) return;
  const signature = JSON.stringify([
    currentManageTab,
    state.profiles.map((p) => [p.id, p.name, p.email, p.tier, p.isActive, p.hasLogin, p.loginSavedAt, p.quota?.planName])
  ]);
  if (!highlightProfileId && container.dataset.signature === signature) return;
  container.dataset.signature = signature;
  container.innerHTML = '';

  const filtered = currentManageTab === 'all'
    ? state.profiles
    : state.profiles.filter(p => p.provider === currentManageTab);

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-card-prompt" style="padding: 32px 16px;">
        <div style="font-size: 28px;">📂</div>
        <div style="font-size: 13px; color: var(--text-secondary); font-weight: 600;">
          No profiles found for ${currentManageTab.toUpperCase()}
        </div>
        <div style="font-size: 11px; color: var(--text-muted); font-family: var(--font-mono);">
          Click "+ New Profile" above or scan system accounts to import.
        </div>
      </div>
    `;
    return;
  }

  filtered.forEach((prof) => {
    const provInfo = AUTH_CONFIG[prof.provider] || {
      color: '#00f0ff',
      icon: prof.provider.slice(0, 3).toUpperCase(),
      name: prof.provider.toUpperCase(),
      url: 'https://aistudio.google.com/app/apikey',
      btnText: 'Open Provider Page'
    };

    const hasCreds = Boolean(prof.hasLogin || prof.isActive);
    const savedAt = prof.loginSavedAt ? new Date(prof.loginSavedAt).toLocaleString() : '';

    const card = document.createElement('div');
    card.className = 'manage-profile-card' + (prof.isActive ? ' is-active' : '');
    card.id = `manage-card-${esc(prof.id)}`;

    card.innerHTML = `
      <div class="manage-profile-top">
        <div class="manage-profile-identity">
          <div class="manage-profile-icon" style="background: ${provInfo.color}18; color: ${provInfo.color}; border-color: ${provInfo.color}40;">
            ${esc(provInfo.icon)}
          </div>
          <div>
            <div class="manage-profile-title">
              ${esc(prof.name)}
              ${prof.isActive ? '<span class="profile-active-tag">Active</span>' : ''}
              <span class="manage-provider-tag" style="color: ${provInfo.color}; border-color: ${provInfo.color}40;">
                ${esc(provInfo.name)}
              </span>
            </div>
            <div class="manage-profile-email">
              ${esc(prof.email)} • <span style="color: var(--text-muted);">${esc(prof.quota.planName || prof.tier || '')}</span>
            </div>
          </div>
        </div>

        <div class="manage-auth-badge ${hasCreds ? 'authenticated' : 'unauthenticated'}">
          ${prof.isActive ? '⚡ Signed in now' : hasCreds ? '🔒 Login saved' : '⚠️ Not signed in'}
        </div>
      </div>

      ${hasCreds ? `
        <div class="credential-strip ok">
          <span>✅ Ready for 1-click switching.${savedAt ? ` Login saved ${esc(savedAt)}.` : ''}</span>
        </div>
      ` : `
        <div class="credential-strip warn">
          <span>⚠️ No saved login. Sign in once and Kafgir keeps it for switching.</span>
        </div>
      `}

      <div class="manage-profile-actions">
        <button class="btn-action-ghost" data-action="sign-in" title="Sign in to this account again and save the new login">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 2l-2 2m-1.5 1.5L16 7l-2-2-1.5 1.5M11 9l-4 4-1 4 4-1 4-4M3 21l3-3"></path></svg>
          <span>${hasCreds ? 'Sign In Again' : 'Sign In'}</span>
        </button>
        <button class="btn-action-danger" data-action="delete" ${prof.isActive ? 'disabled title="Switch to another account before removing this one"' : 'title="Remove this account and its saved login"'}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          <span>Remove</span>
        </button>
      </div>
    `;

    card.querySelector('[data-action="sign-in"]')?.addEventListener('click', () => {
      synth.playVenomClick();
      vscode.postMessage({ type: 'signIn', payload: { profileId: prof.id } });
    });

    card.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
      if (prof.isActive) return;
      synth.playBurnIgnite();
      vscode.postMessage({ type: 'deleteProfile', payload: { profileId: prof.id } });
    });

    container.appendChild(card);

    if (highlightProfileId === prof.id) {
      setTimeout(() => {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.style.borderColor = '#00f0ff';
        card.style.boxShadow = '0 0 20px rgba(0, 240, 255, 0.4)';
      }, 100);
    }
  });
}

// EVENT LISTENERS & SETUP
document.getElementById('btn-refresh-all')?.addEventListener('click', () => {
  synth.playVenomClick();
  vscode.postMessage({ type: 'refreshQuotas' });
  showToast('Refreshing all telemetry & quotas...', '⚡');
});

document.getElementById('btn-scan-system')?.addEventListener('click', () => {
  synth.playVenomClick();
  vscode.postMessage({ type: 'scanAccounts' });
  showToast('Scanning local system CLI configs for accounts...', '🔍');
});

document.getElementById('btn-sound-toggle')?.addEventListener('click', function() {
  synth.enabled = !synth.enabled;
  this.classList.toggle('active', synth.enabled);
  vscode.postMessage({ type: 'toggleSound', payload: { enabled: synth.enabled } });
  showToast(synth.enabled ? 'Audio Synthesizer: ON' : 'Audio Synthesizer: MUTED', '🔊');
});

document.getElementById('btn-restart-host')?.addEventListener('click', () => {
  synth.playVenomClick();
  vscode.postMessage({ type: 'restartExtensionHost' });
  showToast('Restarting Extension Host (~1s)...', '⚡');
});

document.getElementById('btn-open-usage')?.addEventListener('click', () => {
  synth.playVenomClick();
  openUsage();
});
document.getElementById('btn-open-plan')?.addEventListener('click', () => {
  synth.playVenomClick();
  openPlan();
});
initPlan(() => state);
initRecap(() => state);
document.querySelectorAll('[data-close-modal]').forEach((btn) => btn.addEventListener('click', () => closeModals()));
document.querySelectorAll('.modal-overlay').forEach((overlay) => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModals();
  });
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModals();
});
function closeModals() {
  closeOverlays();
  closeManageModal();
}

document.getElementById('btn-open-manage-profiles')?.addEventListener('click', () => {
  openManageModal('all');
});

document.getElementById('btn-close-manage-modal')?.addEventListener('click', () => {
  closeManageModal();
});

document.querySelectorAll('#manage-tab-list .manage-tab').forEach((tabBtn) => {
  tabBtn.addEventListener('click', () => {
    synth.playVenomClick();
    currentManageTab = tabBtn.getAttribute('data-tab') || 'all';
    renderManageProfiles();
  });
});

function updateCreateProfileUI(creating) {
  isCreatingProfile = creating;
  const listEl = document.getElementById('manage-profiles-list');
  const formEl = document.getElementById('manage-create-form');
  const toggleBtnText = document.getElementById('btn-toggle-create-text');
  const toggleBtnIcon = document.getElementById('btn-toggle-create-icon');
  const navTabsEl = document.getElementById('manage-tab-list');
  const modalTitleEl = document.getElementById('manage-modal-title');
  const modalSubtitleEl = document.getElementById('manage-modal-subtitle');
  const modalIconEl = document.getElementById('modal-header-icon');

  if (listEl) listEl.style.display = isCreatingProfile ? 'none' : 'flex';
  if (formEl) formEl.style.display = isCreatingProfile ? 'flex' : 'none';

  if (toggleBtnText) {
    toggleBtnText.textContent = isCreatingProfile ? 'Back to Profiles' : 'New Profile';
  }

  if (toggleBtnIcon) {
    toggleBtnIcon.innerHTML = isCreatingProfile
      ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>'
      : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>';
  }

  if (modalTitleEl) {
    modalTitleEl.textContent = isCreatingProfile ? 'Add an Account' : 'Manage Account Profiles';
  }

  if (modalSubtitleEl) {
    modalSubtitleEl.textContent = isCreatingProfile
      ? 'Automated 1-click credential handoff'
      : 'Saved logins for 1-click switching';
  }

  if (modalIconEl) {
    modalIconEl.innerHTML = isCreatingProfile
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="23" y1="11" x2="17" y2="11"></line></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';
  }

  if (navTabsEl) {
    navTabsEl.style.display = isCreatingProfile ? 'none' : 'flex';
  }

  if (isCreatingProfile) {
    if (currentManageTab !== 'all') {
      const select = document.querySelector<HTMLSelectElement>('#input-manage-provider');
      if (select) select.value = currentManageTab;
    }
    setTimeout(() => {
      document.querySelector<HTMLSelectElement>('#input-manage-provider')?.focus();
    }, 80);
  }
}

document.getElementById('btn-toggle-create-profile')?.addEventListener('click', () => {
  synth.playVenomClick();
  updateCreateProfileUI(!isCreatingProfile);
});

document.getElementById('btn-cancel-create-profile')?.addEventListener('click', () => {
  synth.playVenomClick();
  updateCreateProfileUI(false);
});

document.getElementById('form-register-profile')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const prov = document.querySelector<HTMLSelectElement>('#input-manage-provider').value;
  const name = document.querySelector<HTMLInputElement>('#input-manage-name').value.trim();

  synth.playSwitchChime();
  vscode.postMessage({ type: 'addAccount', payload: { provider: prov, name } });

  document.querySelector<HTMLFormElement>('#form-register-profile').reset();
  updateCreateProfileUI(false);

  showToast('Follow the prompt to sign in…', '🔑');
});

window.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg) return;

  if (msg.type === 'telemetryUpdate') {
    state = msg.payload;
    activityAt = Date.now();
    renderApp();
  } else if (msg.type === 'activityUpdate') {
    state.activity = msg.payload;
    activityAt = Date.now();
    applyActivity();
  } else if (msg.type === 'usageReport') {
    renderUsage(msg.payload);
    renderRecap(msg.payload);
  } else if (msg.type === 'openPlan') {
    openPlan();
  } else if (msg.type === 'openRecap') {
    openRecap();
  } else if (msg.type === 'switchSuccess') {
    synth.playSwitchChime();
    companionEngine?.handleEvent({ kind: 'celebrate' });
    showToast(msg.payload.message, '✨');
  } else if (msg.type === 'companionEvent') {
    companionEngine?.handleEvent(msg.payload);
    if (msg.payload?.kind === 'levelUp') {
      synth.playSwitchChime();
      showToast(msg.payload.text, '🎉');
    }
  } else if (msg.type === 'openManageProfiles') {
    openManageModal(msg.payload?.provider || 'all', msg.payload?.profileId);
  } else if (msg.type === 'scanSuccess') {
    synth.playSwitchChime();
    showToast(msg.payload.message, '🔍');
  } else if (msg.type === 'switchError') {
    showToast(msg.payload.message, '⚠️');
    renderApp();
  } else if (msg.type === 'notification') {
    showToast(msg.payload.message, msg.payload.icon || 'ℹ️');
  }
});

/** The standalone preview has no extension behind it, so play its part. */
function handleMockMessage(msg: WebviewMessage) {
  if (msg.type === 'switchAccount') {
    const id = msg.payload.profileId;
    const target = state.profiles.find((p) => p.id === id);
    if (target) {
      state.profiles.forEach((p) => {
        if (p.provider === target.provider) p.isActive = p.id === target.id;
      });
      synth.playSwitchChime();
      showToast(`Kafgir: Switched ${target.provider.toUpperCase()} to [${target.name}]`, '✨');
      renderApp();
    }
  } else if (msg.type === 'switchPreset') {
    const preset = state.globalPresets.find((pr) => pr.id === msg.payload.presetId);
    if (preset) {
      state.activePresetId = preset.id;
      const { openai, gemini, claude } = preset.profileIds;
      state.profiles.forEach((p) => {
        if (p.id === openai || p.id === gemini || p.id === claude) p.isActive = true;
        else if (
          (openai && p.provider === 'openai') ||
          (gemini && p.provider === 'gemini') ||
          (claude && p.provider === 'claude')
        ) p.isActive = false;
      });
      synth.playSwitchChime();
      showToast(`Kafgir: Preset Activated: ${preset.name}`, '🚀');
      renderApp();
    }
  } else if (msg.type === 'addAccount' || msg.type === 'signIn') {
    showToast('Preview: the real extension signs the tool out and waits for you to sign in.', '🔑');
  } else if (msg.type === 'deleteProfile') {
    state.profiles = state.profiles.filter(p => p.id !== msg.payload.profileId);
    synth.playVenomClick();
    showToast('Profile deleted', '🗑️');
    renderApp();
  } else if (msg.type === 'scanAccounts') {
    showToast('Kafgir: Discovered active system accounts!', '🔍');
  } else if (msg.type === 'restartExtensionHost') {
    showToast('Extension Host reloaded successfully!', '⚡');
  } else if (['loadUsage', 'handoff', 'saveRecap'].includes(msg.type)) {
    showToast('This works inside VS Code, not in the preview.', 'ℹ️');
  } else if (msg.type === 'cycleCompanion') {
    showToast('Open Kafgir Stage in the bottom panel to cycle companions.', '✦');
  } else if (msg.type === 'pickCompanion') {
    showToast('In VS Code: opens the 13-companion picker & display mode menu.', '👾');
  }
}

// The script is deferred, so the page is ready here.
{
  if (boot.standalone) onPreviewMessage(handleMockMessage);
  initCanvases();
  companionEngine = new CompanionEngine(synth);
  renderApp();
  vscode.postMessage({ type: 'ready' });
}
