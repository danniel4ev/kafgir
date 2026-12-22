import { COMPANION_SCRIPT, COMPANION_STYLES } from './companions';

export function getWebviewContent(stateJson: string, isStandalone: boolean = false, isSidebar: boolean = false): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kafgir (کفگیر) // AI Quota Command Center</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700;800&family=Outfit:wght@400;500;600;700;800;900&family=Inter:wght@300;400;500;600;700&family=Vazirmatn:wght@500;700;800&display=swap" rel="stylesheet">
  <style>
    /* CSS Reset & Core Tokens */
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    :root {
      --bg-deep: #06080d;
      --bg-surface: #0a0d14;
      --bg-card: rgba(14, 19, 29, 0.85);
      --bg-card-hover: rgba(20, 27, 42, 0.95);
      --border-subtle: rgba(255, 255, 255, 0.08);
      --border-glow-cyan: rgba(0, 240, 255, 0.4);
      --border-glow-venom: rgba(0, 255, 136, 0.5);

      --text-primary: #f8fafc;
      --text-secondary: #94a3b8;
      --text-muted: #64748b;

      --font-mono: 'JetBrains Mono', monospace;
      --font-display: 'Outfit', sans-serif;
      --font-body: 'Inter', -apple-system, sans-serif;
      --font-fa: 'Vazirmatn', sans-serif;

      --color-openai: #cbd5e1;
      --color-gemini: #4285f4;
      --color-claude: #d97757;

      --venom-green: #00ff88;
      --venom-purple: #9d4edd;
      --venom-dark: #05070a;
    }

    body {
      background-color: var(--bg-deep);
      background-image: 
        radial-gradient(circle at 15% 15%, rgba(0, 240, 255, 0.05) 0%, transparent 40%),
        radial-gradient(circle at 85% 20%, rgba(157, 78, 221, 0.06) 0%, transparent 45%),
        radial-gradient(circle at 50% 80%, rgba(251, 133, 0, 0.05) 0%, transparent 50%),
        linear-gradient(rgba(255, 255, 255, 0.015) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.015) 1px, transparent 1px);
      background-size: 100% 100%, 100% 100%, 100% 100%, 32px 32px, 32px 32px;
      color: var(--text-primary);
      font-family: var(--font-body);
      min-height: 100vh;
      overflow-x: hidden;
      padding: 24px;
      line-height: 1.5;
    }

    .app-container {
      max-width: 1440px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    /* Header & HUD Bar */
    .hud-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      background: rgba(10, 14, 22, 0.88);
      backdrop-filter: blur(16px);
      border: 1px solid var(--border-subtle);
      border-radius: 16px;
      padding: 18px 24px;
      box-shadow: 0 12px 40px -10px rgba(0, 0, 0, 0.7);
      position: relative;
      overflow: hidden;
    }

    .hud-header::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      background: linear-gradient(90deg, transparent, #00f0ff, #00ff88, #ffb703, #9d4edd, transparent);
      animation: scanGlow 8s ease infinite alternate;
    }

    @keyframes scanGlow {
      0% { opacity: 0.4; }
      100% { opacity: 1; }
    }

    .brand-section {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .brand-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: linear-gradient(135deg, #0f172a, #000000);
      border: 1px solid rgba(0, 255, 136, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      box-shadow: 0 0 20px rgba(0, 255, 136, 0.25);
    }

    .brand-icon svg {
      width: 26px;
      height: 26px;
      fill: none;
      stroke: var(--venom-green);
      stroke-width: 2;
      filter: drop-shadow(0 0 8px rgba(0, 255, 136, 0.8));
    }

    .brand-title {
      font-family: var(--font-display);
      font-size: 24px;
      font-weight: 800;
      letter-spacing: -0.5px;
      color: #ffffff;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .brand-fa-badge {
      font-family: var(--font-fa);
      font-size: 14px;
      font-weight: 700;
      padding: 2px 10px;
      border-radius: 20px;
      background: linear-gradient(135deg, rgba(0, 255, 136, 0.15), rgba(0, 240, 255, 0.15));
      color: var(--venom-green);
      border: 1px solid rgba(0, 255, 136, 0.4);
      box-shadow: 0 0 10px rgba(0, 255, 136, 0.2);
    }

    .brand-tag {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      padding: 3px 8px;
      border-radius: 20px;
      background: rgba(0, 240, 255, 0.12);
      color: #00f0ff;
      border: 1px solid rgba(0, 240, 255, 0.3);
    }

    .brand-subtitle {
      font-size: 13px;
      color: var(--text-secondary);
      font-family: var(--font-mono);
    }

    /* Actions */
    .hud-actions {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    /* Preset Bar */
    .preset-bar {
      display: flex;
      align-items: center;
      gap: 12px;
      background: rgba(14, 19, 29, 0.6);
      padding: 12px 20px;
      border-radius: 14px;
      border: 1px solid var(--border-subtle);
      flex-wrap: wrap;
    }

    .preset-label {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: var(--text-muted);
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .preset-pill-group {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .preset-pill {
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 600;
      padding: 6px 14px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.04);
      color: var(--text-secondary);
      border: 1px solid var(--border-subtle);
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
      transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .preset-pill:hover {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text-primary);
      border-color: rgba(255, 255, 255, 0.2);
    }

    .preset-pill.active {
      background: linear-gradient(135deg, rgba(0, 255, 136, 0.15), rgba(0, 240, 255, 0.15));
      color: #00ff88;
      border-color: rgba(0, 255, 136, 0.5);
      box-shadow: 0 0 16px rgba(0, 255, 136, 0.2);
    }

    /* THE VENOM SYMBIOTE BUTTONS */
    .btn-venom {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 10px 20px;
      font-family: var(--font-display);
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: #ffffff;
      background: var(--venom-dark);
      border: none;
      border-radius: 12px;
      cursor: pointer;
      overflow: hidden;
      transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.6), inset 0 1px 1px rgba(255, 255, 255, 0.15);
      z-index: 1;
    }

    .btn-venom::before {
      content: '';
      position: absolute;
      top: -2px;
      left: -2px;
      right: -2px;
      bottom: -2px;
      background: linear-gradient(45deg, #00ff88, #00f0ff, #9d4edd, #ff007f, #00ff88);
      background-size: 400% 400%;
      border-radius: 14px;
      z-index: -2;
      animation: venomSheen 6s ease infinite;
      opacity: 0.7;
      transition: opacity 0.3s ease;
    }

    @keyframes venomSheen {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }

    .btn-venom::after {
      content: '';
      position: absolute;
      top: 1px;
      left: 1px;
      right: 1px;
      bottom: 1px;
      background: radial-gradient(circle at 50% 0%, #151d2a 0%, #06090e 80%);
      border-radius: 11px;
      z-index: -1;
      transition: all 0.3s ease;
    }

    .btn-venom:hover {
      transform: translateY(-2px) scale(1.02);
      box-shadow: 0 8px 25px rgba(0, 255, 136, 0.35), inset 0 1px 2px rgba(255, 255, 255, 0.3);
    }

    .btn-venom:hover::before {
      opacity: 1;
      filter: blur(2px);
    }

    .btn-venom:active {
      transform: translateY(1px) scale(0.98);
      box-shadow: 0 2px 10px rgba(0, 255, 136, 0.2);
    }

    .btn-venom-sm {
      padding: 6px 14px;
      font-size: 11px;
      border-radius: 8px;
    }

    .btn-venom-sm::before {
      border-radius: 10px;
    }

    .btn-venom-sm::after {
      border-radius: 7px;
    }

    .btn-venom-fire::before {
      background: linear-gradient(45deg, #ff1744, #ff5500, #ffb703, #ff1744);
      background-size: 300% 300%;
    }

    .btn-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border-subtle);
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-icon:hover {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text-primary);
      border-color: rgba(255, 255, 255, 0.2);
    }

    .btn-icon.active {
      color: var(--venom-green);
      border-color: var(--venom-green);
      background: rgba(0, 255, 136, 0.1);
    }

    /* 3-COLUMN PROVIDER MATRIX (wide dashboard) & SEGMENTED SWITCHER (sidebar / narrow) */
    .provider-switcher {
      display: none;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
      padding: 5px;
      border-radius: 14px;
      background: rgba(10, 14, 22, 0.85);
      border: 1px solid var(--border-subtle);
    }

    .provider-switch-btn {
      appearance: none;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 8px 8px;
      border-radius: 10px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--text-secondary);
      font-family: var(--font-display);
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.01em;
      cursor: pointer;
      min-width: 0;
      transition: background 160ms ease, color 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
    }

    .provider-switch-btn:hover {
      color: var(--text-primary);
      background: rgba(255, 255, 255, 0.04);
    }

    .provider-switch-btn[aria-selected="true"] {
      color: var(--text-primary);
      background: rgba(255, 255, 255, 0.07);
      border-color: rgba(255, 255, 255, 0.14);
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
    }

    .provider-switch-btn[data-provider="openai"][aria-selected="true"] {
      border-color: rgba(203, 213, 225, 0.4);
      box-shadow: 0 0 14px rgba(203, 213, 225, 0.12);
    }

    .provider-switch-btn[data-provider="gemini"][aria-selected="true"] {
      border-color: rgba(66, 133, 244, 0.48);
      box-shadow: 0 0 14px rgba(66, 133, 244, 0.16);
    }

    .provider-switch-btn[data-provider="claude"][aria-selected="true"] {
      border-color: rgba(217, 119, 87, 0.5);
      box-shadow: 0 0 14px rgba(217, 119, 87, 0.16);
    }

    .provider-switch-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .provider-switch-pct {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 700;
      opacity: 0.78;
      font-variant-numeric: tabular-nums;
    }

    .provider-switch-btn[aria-selected="true"] .provider-switch-pct {
      opacity: 1;
    }

    .provider-switch-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      flex-shrink: 0;
      display: none;
      background: #00f0ff;
      box-shadow: 0 0 8px #00f0ff;
      animation: switchBusyPulse 1s ease-in-out infinite alternate;
    }

    .provider-switch-btn[data-busy="true"] .provider-switch-dot {
      display: inline-block;
    }

    @keyframes switchBusyPulse {
      from { transform: scale(0.8); opacity: 0.65; }
      to { transform: scale(1.25); opacity: 1; }
    }

    .btn-secondary-scan {
      appearance: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 10px;
      border-radius: 8px;
      background: transparent;
      border: 1px dashed rgba(255, 255, 255, 0.16);
      color: var(--text-secondary);
      font-family: var(--font-mono);
      font-size: 10.5px;
      font-weight: 600;
      cursor: pointer;
      transition: color 150ms ease, border-color 150ms ease, background 150ms ease;
    }

    .btn-secondary-scan:hover {
      color: var(--text-primary);
      border-color: rgba(0, 255, 136, 0.45);
      background: rgba(0, 255, 136, 0.06);
    }

    .provider-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 24px;
    }

    body.is-sidebar {
      padding: 12px;
    }

    body.is-sidebar .app-container {
      width: 100%;
      max-width: 100%;
      min-width: 0;
      gap: 14px;
    }

    body.is-sidebar .hud-header {
      padding: 12px;
      gap: 10px;
      min-width: 0;
    }

    body.is-sidebar .brand-section {
      min-width: 0;
      gap: 10px;
    }

    body.is-sidebar .brand-subtitle {
      font-size: 11px;
      line-height: 1.3;
    }

    body.is-sidebar .hud-actions {
      width: 100%;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    body.is-sidebar .hud-actions .btn-venom {
      flex: 1 1 auto;
      justify-content: center;
      min-width: 0;
      padding: 7px 10px;
      font-size: 10.5px;
    }

    body.is-sidebar .provider-switcher {
      display: grid;
      width: 100%;
      gap: 4px;
      padding: 4px;
    }

    body.is-sidebar .provider-switch-btn {
      flex-direction: column;
      gap: 2px;
      padding: 6px 4px;
      font-size: 10.5px;
      line-height: 1.15;
    }

    body.is-sidebar .provider-switch-meta {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    body.is-sidebar .provider-grid {
      grid-template-columns: minmax(0, 1fr);
      width: 100%;
      min-width: 0;
    }

    body.is-sidebar .provider-column {
      display: none;
      width: 100%;
      min-width: 0;
      margin-top: 16px;
      padding: 14px;
      gap: 14px;
    }

    body.is-sidebar .provider-column.is-active-tab {
      display: flex;
    }

    body.is-sidebar .col-header {
      flex-wrap: wrap;
      gap: 8px;
    }

    body.is-sidebar .reactor-tabs {
      flex-wrap: nowrap;
      gap: 4px;
    }

    body.is-sidebar .reactor-tab {
      padding: 6px 8px;
      font-size: 10.5px;
      min-width: 0;
    }

    body.is-sidebar .mini-telemetry-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    body.is-sidebar .live-usage-callout {
      flex-direction: column;
      align-items: stretch;
      gap: 8px;
    }

    body.is-sidebar .live-usage-callout .btn-venom {
      justify-content: center;
    }

    body.is-sidebar .skills-head {
      flex-wrap: wrap;
      gap: 4px;
    }

    .provider-switch-meta {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    @media (max-width: 1080px) {
      .provider-switcher {
        display: grid;
      }
      .provider-grid {
        grid-template-columns: 1fr;
      }
      .provider-column {
        display: none;
      }
      .provider-column.is-active-tab {
        display: flex;
      }
    }

    .provider-column {
      background: var(--bg-card);
      backdrop-filter: blur(20px);
      border: 1px solid var(--border-subtle);
      border-radius: 20px;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 20px;
      position: relative;
      overflow: hidden;
      transition: transform 0.3s ease, border-color 0.3s ease;
    }

    .provider-column:hover {
      border-color: rgba(255, 255, 255, 0.18);
    }

    .col-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      padding-bottom: 16px;
    }

    .col-title-wrap {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .provider-avatar {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
    }

    .avatar-openai {
      background: linear-gradient(135deg, rgba(226, 232, 240, 0.12), rgba(148, 163, 184, 0.28));
      border: 1px solid rgba(203, 213, 225, 0.5);
      color: #e2e8f0;
    }

    .avatar-gemini {
      background: linear-gradient(135deg, rgba(66, 133, 244, 0.26), rgba(255, 138, 31, 0.22));
      border: 1px solid rgba(66, 133, 244, 0.55);
      color: #8ab4ff;
    }

    .avatar-claude {
      background: linear-gradient(135deg, rgba(217, 119, 87, 0.24), rgba(245, 165, 36, 0.26));
      border: 1px solid rgba(217, 119, 87, 0.55);
      color: #f2a77f;
    }

    .col-title {
      font-family: var(--font-display);
      font-size: 18px;
      font-weight: 700;
      color: var(--text-primary);
    }

    .col-subtitle {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--text-muted);
    }

    .status-badge {
      display: flex;
      align-items: center;
      gap: 6px;
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 20px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-subtle);
    }

    .status-beacon {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #00ff88;
      box-shadow: 0 0 8px #00ff88;
      animation: beaconPulse 2s infinite;
    }

    .status-beacon.warning {
      background: #ffb703;
      box-shadow: 0 0 8px #ffb703;
    }

    .status-beacon.critical {
      background: #ff1744;
      box-shadow: 0 0 8px #ff1744;
    }

    @keyframes beaconPulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.3); opacity: 0.6; }
    }



    /* QUOTA REACTOR: one card per provider, bubbles behind, 5-hour / weekly tabs on top.
       --brand-* tint the frame (provider identity); --tone-h tints the bubbles and numbers
       (how much quota is left in the selected window: green → yellow → red). */
    @property --tone-h { syntax: '<number>'; inherits: true; initial-value: 142; }
    @property --frame-angle { syntax: '<angle>'; inherits: false; initial-value: 0deg; }

    #col-openai { --brand-a: #e2e8f0; --brand-b: #94a3b8; --brand-c: #f8fafc; --brand-d: #64748b; --brand-ink: #e2e8f0; }
    #col-gemini { --brand-a: #4285f4; --brand-b: #ff8a1f; --brand-c: #fbbc04; --brand-d: #34a853; --brand-ink: #8ab4ff; }
    #col-claude { --brand-a: #d97757; --brand-b: #f5a524; --brand-c: #fcd581; --brand-d: #c2410c; --brand-ink: #f2a77f; }

    .provider-column {
      border-color: color-mix(in srgb, var(--brand-a) 18%, transparent);
    }
    .provider-column:hover {
      border-color: color-mix(in srgb, var(--brand-a) 34%, transparent);
    }

    .quota-reactor {
      --tone: hsl(var(--tone-h) 78% 58%);
      --tone-soft: hsl(var(--tone-h) 80% 58% / 0.16);
      position: relative;
      isolation: isolate;
      display: flex;
      flex-direction: column;
      gap: 14px;
      padding: 12px 14px 14px;
      border-radius: 18px;
      border: 1.5px solid transparent;
      background:
        linear-gradient(180deg, rgba(8, 11, 18, 0.96), rgba(5, 7, 11, 0.98)) padding-box,
        conic-gradient(from var(--frame-angle), var(--brand-a), var(--brand-b), var(--brand-c), var(--brand-d), var(--brand-a)) border-box;
      box-shadow:
        0 14px 32px -18px color-mix(in srgb, var(--brand-a) 60%, transparent),
        0 2px 8px rgba(0, 0, 0, 0.45);
      overflow: hidden;
      container-type: inline-size;
      transition: --tone-h 700ms cubic-bezier(0.16, 1, 0.3, 1);
      animation: frameTurn 18s linear infinite;
    }

    @keyframes frameTurn { to { --frame-angle: 360deg; } }

    .reactor-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: -1;
      display: block;
      pointer-events: none;
    }

    .reactor-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px;
      padding: 3px;
      border-radius: 12px;
      background: rgba(0, 0, 0, 0.42);
      border: 1px solid color-mix(in srgb, var(--brand-a) 20%, rgba(255, 255, 255, 0.06));
    }

    .reactor-tab {
      appearance: none;
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      min-height: 34px;
      padding: 6px 10px;
      border: 1px solid transparent;
      border-radius: 9px;
      background: transparent;
      color: var(--text-secondary);
      font-family: var(--font-display);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 180ms ease, color 180ms ease, border-color 180ms ease;
    }
    .reactor-tab:hover { color: var(--text-primary); background: rgba(255, 255, 255, 0.04); }
    .reactor-tab[aria-selected="true"] {
      color: var(--text-primary);
      background: color-mix(in srgb, var(--brand-a) 13%, rgba(255, 255, 255, 0.04));
      border-color: color-mix(in srgb, var(--brand-a) 45%, transparent);
    }
    .reactor-tab:focus-visible { outline: 2px solid var(--brand-ink); outline-offset: 2px; }
    .reactor-tab .i { width: 15px; height: 15px; flex-shrink: 0; }
    .tab-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tab-pct {
      margin-left: auto;
      font-family: var(--font-mono);
      font-size: 11.5px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: var(--tab-tone, var(--text-muted));
    }

    .reactor-readout { display: flex; flex-direction: column; gap: 10px; }

    .readout-main { display: flex; align-items: flex-end; gap: 12px; min-width: 0; }
    .readout-pct {
      font-family: var(--font-display);
      font-size: 46px;
      font-weight: 800;
      line-height: 0.9;
      letter-spacing: -0.03em;
      font-variant-numeric: tabular-nums;
      color: hsl(var(--tone-h) 85% 64%);
      text-shadow: 0 2px 22px hsl(var(--tone-h) 90% 55% / 0.35);
    }
    .readout-pct small { font-size: 0.48em; font-weight: 700; margin-left: 2px; opacity: 0.8; }
    .quota-reactor[data-state="unknown"] .readout-pct { color: var(--text-muted); text-shadow: none; }

    .readout-caption { display: flex; flex-direction: column; gap: 2px; padding-bottom: 3px; min-width: 0; }
    .readout-state {
      font-family: var(--font-display);
      font-size: 13px;
      font-weight: 700;
      color: hsl(var(--tone-h) 70% 74%);
    }
    .quota-reactor[data-state="unknown"] .readout-state { color: var(--text-secondary); }
    .readout-used {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--text-secondary);
      font-variant-numeric: tabular-nums;
    }

    .readout-bar {
      height: 6px;
      border-radius: 99px;
      background: rgba(255, 255, 255, 0.08);
      overflow: hidden;
    }
    .readout-bar > span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, hsl(var(--tone-h) 85% 48%), hsl(var(--tone-h) 90% 64%));
      transform-origin: left center;
      transform: scaleX(var(--fill, 0));
      transition: transform 600ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .readout-foot {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 4px 10px;
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--text-secondary);
      min-width: 0;
    }
    .readout-reset { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
    .readout-reset .i { width: 13px; height: 13px; flex-shrink: 0; }
    .readout-fresh { white-space: nowrap; color: var(--text-muted); }
    .readout-fresh.stale { color: #fbbf24; }

    .i { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }

    .section-label {
      display: flex;
      align-items: center;
      gap: 6px;
      font-family: var(--font-display);
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }
    .section-label .i { width: 14px; height: 14px; color: var(--brand-ink); }

    /* SKILLS USED */
    .skills-block { display: flex; flex-direction: column; gap: 8px; }
    .skills-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .skills-status {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: var(--font-mono);
      font-size: 10.5px;
      color: var(--text-muted);
      white-space: nowrap;
    }
    .skills-status[data-live="true"] { color: #6ee7a8; }
    .live-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #34d399;
      box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.6);
      animation: livePulse 1.6s ease-out infinite;
    }
    @keyframes livePulse {
      0% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.55); }
      100% { box-shadow: 0 0 0 7px rgba(52, 211, 153, 0); }
    }
    .skills-list, .skill-rows { list-style: none; display: flex; flex-direction: column; }
    .skills-list { gap: 8px; }
    .skill-session {
      border-radius: 10px;
      border: 1px solid color-mix(in srgb, var(--brand-a) 14%, rgba(255, 255, 255, 0.05));
      background: rgba(255, 255, 255, 0.015);
      overflow: hidden;
    }
    .skill-session-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 10px;
      font-size: 11px;
      color: var(--text-secondary);
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    }
    .skill-session-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
    .skill-session-state { font-family: var(--font-mono); font-size: 10px; color: var(--text-muted); }
    .skill-session-state.busy { color: #6ee7a8; }
    .skill-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 7px 10px;
      font-size: 12px;
      transition: background-color 300ms ease;
    }
    .skill-row + .skill-row { border-top: 1px solid rgba(255, 255, 255, 0.035); }
    .skill-row.in-use { background: color-mix(in srgb, var(--brand-a) 12%, transparent); }
    .skill-name {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      font-family: var(--font-mono);
      font-weight: 600;
      color: var(--text-primary);
    }
    .skill-name > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .skill-origin {
      flex-shrink: 0;
      font-family: var(--font-body);
      font-size: 9.5px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 1px 5px;
      border-radius: 4px;
      color: var(--text-secondary);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .skill-status { flex-shrink: 0; font-family: var(--font-mono); font-size: 10.5px; color: var(--text-muted); white-space: nowrap; }
    .skill-status.in-use {
      font-weight: 700;
      color: var(--brand-ink);
      padding: 2px 7px;
      border-radius: 99px;
      border: 1px solid color-mix(in srgb, var(--brand-a) 50%, transparent);
    }
    .skills-empty {
      padding: 10px 12px;
      border-radius: 8px;
      border: 1px dashed rgba(255, 255, 255, 0.1);
      font-size: 12px;
      color: var(--text-secondary);
    }
    .skills-empty small { display: block; margin-top: 2px; color: var(--text-muted); font-size: 11px; }

    .mini-stat-email, .mini-stat-tier { font-size: 10px; }

    .live-usage-callout {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid color-mix(in srgb, var(--brand-a) 40%, transparent);
      background: color-mix(in srgb, var(--brand-a) 9%, transparent);
      font-size: 12px;
      line-height: 1.4;
      color: var(--text-secondary);
    }
    .live-usage-callout[hidden] { display: none; }
    .live-usage-callout .btn-venom-sm { flex-shrink: 0; white-space: nowrap; }
    @container (max-width: 300px) { .live-usage-callout { flex-direction: column; align-items: stretch; } }

    /* Narrow sidebars: drop tab icons before labels get cut. */
    @container (max-width: 300px) {
      .reactor-tab { padding: 6px 8px; gap: 4px; }
      .reactor-tab .i { display: none; }
      .readout-pct { font-size: 40px; }
    }

    @media (prefers-reduced-motion: reduce) {
      .quota-reactor { animation: none; transition: none; }
      .live-dot { animation: none; }
      .readout-bar > span { transition: none; }
    }

    .quota-plan-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 12px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.06);
      font-family: var(--font-mono);
      font-size: 11px;
      position: relative;
      z-index: 2;
    }

    .plan-chip {
      background: linear-gradient(135deg, rgba(0, 255, 136, 0.15), rgba(0, 240, 255, 0.15));
      border: 1px solid rgba(0, 255, 136, 0.4);
      color: var(--venom-green);
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }

    .plan-detail-text {
      color: var(--text-secondary);
      font-size: 10.5px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      text-align: right;
    }



    .mini-telemetry-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
      gap: 8px;
    }

    /* Grid/flex children must be allowed to shrink, or long emails push the layout sideways. */
    .provider-grid > *, .mini-telemetry-grid > *,
    .profile-identity, .profile-names, .col-title-wrap, .col-title-wrap > div,
    .manage-profile-identity, .manage-profile-identity > div, .manage-create-form, .manage-modal-card { min-width: 0; }
    .mini-stat-val, .profile-email, .profile-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .profile-warn {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 600;
      color: #ffb703;
      margin-top: 2px;
    }

    /* GLOBAL EXTENSION / MOBILE VIEW OPTIMIZATIONS (< 560px) */
    @media (max-width: 560px) {
      body {
        padding: 8px 10px;
        overflow-x: hidden;
      }
      .app-container {
        gap: 12px;
        width: 100%;
        max-width: 100%;
      }
      .hud-header {
        padding: 12px 14px;
        gap: 10px;
      }
      .brand-section {
        gap: 10px;
        min-width: 0;
      }
      .brand-icon {
        width: 36px;
        height: 36px;
        flex-shrink: 0;
      }
      .brand-title {
        font-size: 17px;
        flex-wrap: wrap;
        gap: 6px;
      }
      .brand-tag {
        display: none;
      }
      .brand-subtitle {
        font-size: 11px;
        line-height: 1.3;
      }
      .hud-actions {
        display: grid;
        grid-template-columns: 38px 1fr 1fr;
        gap: 8px;
        width: 100%;
      }
      #btn-open-manage-profiles {
        grid-column: 1 / -1;
      }
      .preset-bar {
        padding: 8px 12px;
        gap: 8px;
      }
      .provider-grid {
        gap: 12px;
      }
      .provider-column {
        padding: 14px 12px;
        gap: 12px;
        border-radius: 14px;
      }
      .col-header {
        flex-wrap: wrap;
        gap: 8px;
        padding-bottom: 10px;
      }
      .col-title {
        font-size: 15px;
      }
      .profile-card {
        padding: 10px 12px;
      }
      .profile-card-top {
        gap: 8px;
        flex-wrap: wrap;
      }
      .quota-plan-strip {
        flex-wrap: wrap;
        gap: 6px;
        padding: 6px 10px;
      }
      .quota-plan-strip span:last-child {
        font-size: 10px;
      }

      /* Manage modal mobile overrides */
      .modal-overlay {
        padding: 8px;
      }
      .manage-modal-card {
        width: 100% !important;
        max-width: 100% !important;
        max-height: 94vh;
        padding: 16px 12px !important;
        gap: 12px;
        border-radius: 16px;
      }
      .modal-header {
        padding-bottom: 10px;
      }
      .modal-title {
        font-size: 16px;
      }
      .modal-subtitle {
        font-size: 11px;
      }
      .modal-icon-badge {
        width: 32px;
        height: 32px;
      }
      .manage-nav-bar {
        gap: 8px;
        padding-bottom: 8px;
      }
      .manage-tabs {
        gap: 4px;
        width: 100%;
      }
      .manage-tab {
        padding: 5px 8px;
        font-size: 10.5px;
        flex: 1 1 calc(50% - 4px);
        justify-content: center;
      }
      #btn-toggle-create-profile {
        width: 100%;
        margin-top: 4px;
        justify-content: center;
        height: 36px;
      }
      .manage-content-area {
        max-height: calc(94vh - 165px);
        padding-right: 2px;
      }
      .manage-profile-card {
        padding: 12px;
        gap: 10px;
      }
      .manage-profile-icon {
        width: 32px;
        height: 32px;
        font-size: 12px;
      }
      .manage-profile-title {
        font-size: 13.5px;
      }
      .manage-profile-email {
        font-size: 11px;
      }
    }

    .profile-card .btn-venom-sm { white-space: nowrap; }

    @media (max-width: 360px) {
      .hud-actions {
        grid-template-columns: 36px 1fr;
      }
      #btn-refresh-all {
        grid-column: 1 / -1;
      }
      #btn-open-manage-profiles {
        grid-column: 1 / -1;
      }
    }

    .mini-stat-box {
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.04);
      border-radius: 8px;
      padding: 8px 10px;
    }

    .mini-stat-lbl {
      font-family: var(--font-mono);
      font-size: 9px;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: var(--text-muted);
    }

    .mini-stat-val {
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 700;
      color: var(--text-primary);
      margin-top: 2px;
    }

    /* ACCOUNT PROFILE CARDS (SWITCHER) */
    .profile-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .profile-card {
      background: rgba(10, 14, 22, 0.6);
      border: 1px solid var(--border-subtle);
      border-radius: 14px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      transition: all 0.25s ease;
      position: relative;
    }

    .profile-card:hover {
      background: rgba(16, 23, 36, 0.85);
      border-color: rgba(255, 255, 255, 0.16);
    }

    .profile-card.active-profile {
      background: linear-gradient(135deg, rgba(16, 23, 36, 0.95), rgba(10, 14, 22, 0.95));
      border-color: var(--venom-green);
      box-shadow: 0 0 20px -5px rgba(0, 255, 136, 0.25);
    }

    .profile-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .profile-identity {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .profile-identicon {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: var(--font-mono);
      font-weight: 700;
      font-size: 12px;
      color: var(--text-primary);
    }

    .profile-card.active-profile .profile-identicon {
      border-color: var(--venom-green);
      color: var(--venom-green);
    }

    .profile-names {
      display: flex;
      flex-direction: column;
    }

    .profile-title {
      font-family: var(--font-display);
      font-size: 14px;
      font-weight: 700;
      color: var(--text-primary);
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .profile-email {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--text-muted);
    }

    .profile-active-tag {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      padding: 2px 8px;
      border-radius: 6px;
      background: rgba(0, 255, 136, 0.15);
      color: var(--venom-green);
      border: 1px solid rgba(0, 255, 136, 0.4);
    }

    .profile-card-bottom {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-top: 1px solid rgba(255, 255, 255, 0.04);
      padding-top: 10px;
    }

    .profile-tier-badge {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--text-secondary);
    }

    .empty-card-prompt {
      background: rgba(255, 255, 255, 0.02);
      border: 1px dashed var(--border-subtle);
      border-radius: 12px;
      padding: 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }

    /* MANAGE PROFILES MODAL & COMPONENTS */
    .manage-modal-card {
      max-width: 540px;
      width: 95%;
      max-height: 94vh;
      display: flex;
      flex-direction: column;
      gap: 12px;
      overflow: hidden;
      padding: 18px 16px;
    }

    .modal-icon-badge {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: rgba(0, 240, 255, 0.12);
      border: 1px solid rgba(0, 240, 255, 0.3);
      color: #00f0ff;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .modal-subtitle {
      font-size: 12px;
      color: var(--text-secondary);
      font-family: var(--font-mono);
      margin-top: 2px;
    }

    .manage-nav-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: 12px;
      flex-wrap: wrap;
    }

    .manage-tabs {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .manage-tab {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid var(--border-subtle);
      color: var(--text-secondary);
      padding: 6px 14px;
      border-radius: 8px;
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .manage-tab:hover {
      background: rgba(255, 255, 255, 0.07);
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.2);
    }

    .manage-tab.active {
      background: rgba(0, 240, 255, 0.15);
      border-color: rgba(0, 240, 255, 0.5);
      color: #00f0ff;
      box-shadow: 0 0 12px rgba(0, 240, 255, 0.2);
    }

    .manage-content-area {
      overflow-y: auto;
      overflow-x: hidden;
      max-height: calc(88vh - 140px);
      padding-right: 4px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      width: 100%;
    }

    .manage-content-area::-webkit-scrollbar {
      width: 5px;
    }
    .manage-content-area::-webkit-scrollbar-track {
      background: rgba(0, 0, 0, 0.2);
      border-radius: 3px;
    }
    .manage-content-area::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.15);
      border-radius: 3px;
    }
    .manage-content-area::-webkit-scrollbar-thumb:hover {
      background: rgba(0, 240, 255, 0.4);
    }

    .manage-profiles-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      width: 100%;
    }

    .manage-profile-card {
      background: rgba(14, 19, 29, 0.7);
      border: 1px solid var(--border-subtle);
      border-radius: 12px;
      padding: 14px 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
      width: 100%;
      box-sizing: border-box;
      transition: border-color 0.2s ease, background 0.2s ease;
    }

    .manage-profile-card:hover {
      border-color: rgba(255, 255, 255, 0.18);
      background: rgba(18, 24, 38, 0.85);
    }

    .manage-profile-card.is-active {
      border-color: rgba(0, 255, 136, 0.4);
      box-shadow: 0 0 16px rgba(0, 255, 136, 0.08);
    }

    .manage-profile-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      flex-wrap: wrap;
    }

    .manage-profile-identity {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .manage-profile-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-family: var(--font-display);
      font-size: 14px;
      border: 1px solid rgba(255, 255, 255, 0.1);
      flex-shrink: 0;
    }

    .manage-profile-title {
      font-family: var(--font-display);
      font-weight: 700;
      font-size: 15px;
      color: #ffffff;
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .manage-provider-tag {
      font-family: var(--font-mono);
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      padding: 1px 7px;
      border-radius: 12px;
      border: 1px solid;
      background: rgba(255, 255, 255, 0.03);
    }

    .manage-profile-email {
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--text-secondary);
      margin-top: 2px;
    }

    .manage-auth-badge {
      font-family: var(--font-mono);
      font-size: 10.5px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 20px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      letter-spacing: 0.3px;
    }

    .manage-auth-badge.authenticated {
      background: rgba(0, 255, 136, 0.12);
      border: 1px solid rgba(0, 255, 136, 0.4);
      color: #00ff88;
    }

    .manage-auth-badge.unauthenticated {
      background: rgba(255, 183, 3, 0.12);
      border: 1px solid rgba(255, 183, 3, 0.4);
      color: #ffb703;
    }

    .credential-strip {
      font-family: var(--font-mono);
      font-size: 10.5px;
      padding: 6px 10px;
      border-radius: 8px;
      display: flex;
      align-items: flex-start;
      gap: 6px;
      line-height: 1.4;
      overflow-wrap: anywhere;
      word-break: break-word;
      min-width: 0;
    }

    .credential-strip span {
      overflow-wrap: anywhere;
      word-break: break-word;
      min-width: 0;
    }

    .credential-strip.warn {
      background: rgba(255, 183, 3, 0.06);
      border: 1px dashed rgba(255, 183, 3, 0.3);
      color: #ffc107;
    }

    .credential-strip.ok {
      background: rgba(0, 255, 136, 0.05);
      border: 1px solid rgba(0, 255, 136, 0.2);
      color: #a7f3d0;
    }

    .manage-profile-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      padding-top: 6px;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
      width: 100%;
    }

    .btn-action-danger:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .btn-action-ghost {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border-subtle);
      color: var(--text-primary);
      padding: 6px 12px;
      border-radius: 8px;
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 500;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s ease;
      min-height: 32px;
    }

    .btn-action-ghost:hover {
      background: rgba(255, 255, 255, 0.1);
      border-color: rgba(255, 255, 255, 0.25);
      color: #ffffff;
    }

    .btn-action-danger {
      background: rgba(255, 23, 68, 0.08);
      border: 1px solid rgba(255, 23, 68, 0.25);
      color: #ff5252;
      padding: 6px 12px;
      border-radius: 8px;
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 500;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s ease;
      min-height: 32px;
    }

    .btn-action-danger:hover {
      background: rgba(255, 23, 68, 0.2);
      border-color: rgba(255, 23, 68, 0.5);
      color: #ffffff;
    }

    .auth-helper-box {
      background: linear-gradient(135deg, rgba(0, 240, 255, 0.04), rgba(157, 78, 221, 0.04));
      border: 1px solid rgba(0, 240, 255, 0.25);
      border-radius: 12px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .auth-helper-header {
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }

    .auth-helper-icon {
      font-size: 20px;
      line-height: 1;
    }

    .auth-helper-title {
      font-family: var(--font-display);
      font-size: 13px;
      font-weight: 700;
      color: #ffffff;
    }

    .auth-helper-subtitle {
      font-size: 11.5px;
      color: var(--text-secondary);
      font-family: var(--font-mono);
      line-height: 1.4;
      margin-top: 2px;
    }

    .auth-helper-action-row {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .btn-auth-external {
      background: linear-gradient(135deg, rgba(0, 240, 255, 0.18), rgba(0, 255, 136, 0.18));
      border: 1px solid rgba(0, 240, 255, 0.5);
      color: #00f0ff;
    }

    .btn-auth-external:hover {
      background: linear-gradient(135deg, rgba(0, 240, 255, 0.3), rgba(0, 255, 136, 0.3));
      border-color: #00f0ff;
      color: #ffffff;
      box-shadow: 0 0 15px rgba(0, 240, 255, 0.3);
    }

    /* CREATE PROFILE FORM & ADD ACCOUNT SECTION */
    .manage-create-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
      width: 100%;
      background: rgba(14, 19, 29, 0.75);
      border: 1px solid var(--border-subtle);
      border-radius: 14px;
      padding: 14px 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
      animation: fadeInForm 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @keyframes fadeInForm {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* 3-Step Guided Process Indicator */
    .setup-guide-box {
      background: linear-gradient(135deg, rgba(0, 240, 255, 0.06), rgba(0, 255, 136, 0.04));
      border: 1px solid rgba(0, 240, 255, 0.22);
      border-radius: 10px;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .setup-guide-steps-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
    }

    .guide-step-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-family: var(--font-mono);
      font-size: 10.5px;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .guide-step-chip.active {
      color: var(--venom-green);
    }

    .guide-sep {
      color: var(--text-muted);
      font-size: 9px;
      opacity: 0.6;
    }

    .setup-guide-note {
      font-size: 10px;
      line-height: 1.35;
      color: var(--text-secondary);
      font-family: var(--font-body);
      border-top: 1px solid rgba(255, 255, 255, 0.05);
      padding-top: 5px;
    }

    .step-badge {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: rgba(0, 240, 255, 0.15);
      border: 1px solid rgba(0, 240, 255, 0.4);
      color: #00f0ff;
      font-family: var(--font-mono);
      font-size: 9.5px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .profile-input-form {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .form-fields-stacked {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .required-dot {
      color: #00ff88;
      font-weight: 700;
      margin-left: 3px;
    }

    .optional-label {
      color: var(--text-muted);
      font-size: 10px;
      text-transform: none;
      font-weight: 400;
      letter-spacing: 0;
      margin-left: 4px;
    }

    .select-wrapper {
      position: relative;
      display: flex;
      align-items: center;
      width: 100%;
    }

    .custom-select {
      width: 100%;
      appearance: none;
      -webkit-appearance: none;
      padding-right: 36px;
      cursor: pointer;
    }

    .select-chevron {
      position: absolute;
      right: 12px;
      pointer-events: none;
      color: var(--text-secondary);
      transition: transform 0.2s ease;
    }

    .select-wrapper:focus-within .select-chevron {
      color: var(--venom-green);
      transform: translateY(1px);
    }

    .form-field-hint {
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .form-actions-bar {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-top: 4px;
      padding-top: 10px;
      border-top: 1px solid rgba(255, 255, 255, 0.05);
    }

    .btn-ghost-cancel {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid var(--border-subtle);
      color: var(--text-secondary);
      padding: 8px 14px;
      border-radius: 8px;
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 38px;
    }

    .btn-ghost-cancel:hover {
      background: rgba(255, 255, 255, 0.08);
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.2);
    }

    .btn-submit-action {
      height: 38px;
      padding: 8px 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      width: 100%;
    }

    .inline-key-editor {
      background: rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(0, 240, 255, 0.2);
      border-radius: 8px;
      padding: 10px 12px;
      margin-top: 8px;
    }

    /* MODAL */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.85);
      backdrop-filter: blur(8px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.3s ease;
    }

    .modal-overlay.open {
      opacity: 1;
      pointer-events: auto;
    }

    .modal-card {
      background: #0c1018;
      border: 1px solid rgba(0, 240, 255, 0.3);
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.9), 0 0 30px rgba(0, 240, 255, 0.15);
      border-radius: 20px;
      width: 90%;
      max-width: 520px;
      padding: 28px;
      display: flex;
      flex-direction: column;
      gap: 20px;
      transform: scale(0.95);
      transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .modal-overlay.open .modal-card {
      transform: scale(1);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: 14px;
    }

    .modal-title {
      font-family: var(--font-display);
      font-size: 20px;
      font-weight: 800;
      color: #ffffff;
    }

    .modal-close-btn {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      color: var(--text-secondary);
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 18px;
      line-height: 1;
      transition: all 0.2s ease;
      flex-shrink: 0;
    }

    .modal-close-btn:hover {
      background: rgba(255, 255, 255, 0.12);
      color: #ffffff;
      border-color: rgba(255, 255, 255, 0.25);
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-label {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .form-input, .form-select {
      background: #06080d;
      border: 1px solid var(--border-subtle);
      border-radius: 10px;
      padding: 10px 14px;
      color: var(--text-primary);
      font-family: var(--font-mono);
      font-size: 13px;
      outline: none;
      transition: border-color 0.2s ease;
    }

    .form-input:focus, .form-select:focus {
      border-color: var(--venom-green);
      box-shadow: 0 0 10px rgba(0, 255, 136, 0.2);
    }

    /* TOAST */
    .toast-container {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      pointer-events: none;
    }

    .toast-msg {
      background: rgba(10, 14, 22, 0.95);
      backdrop-filter: blur(12px);
      border: 1px solid var(--venom-green);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8), 0 0 15px rgba(0, 255, 136, 0.25);
      border-radius: 10px;
      padding: 12px 18px;
      font-family: var(--font-mono);
      font-size: 12px;
      color: #ffffff;
      display: flex;
      align-items: center;
      gap: 10px;
      animation: toastIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      pointer-events: auto;
    }

    @keyframes toastIn {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
${COMPANION_STYLES}
  </style>
</head>
<body class="${isSidebar ? 'is-sidebar' : ''}">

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
            <span class="brand-tag">Production v1.0</span>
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

  <div class="toast-container" id="toast-container"></div>

  <script>
    let state = ${stateJson};

    function esc(value) {
      return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }
    const isStandalone = ${isStandalone};

    const vscode = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : {
      postMessage: (msg) => {
        console.log('[Kafgir Mock IPC Send]:', msg);
        handleMockMessage(msg);
      }
    };

    // SOUND SYNTHESIZER
    class SoundSynth {
      constructor() {
        this.ctx = null;
        this.enabled = state.soundEnabled !== false;
      }

      init() {
        if (!this.ctx && typeof AudioContext !== 'undefined') {
          this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
      }

      playVenomClick() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(35, now + 0.12);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(600, now);
        filter.frequency.exponentialRampToValueAtTime(80, now + 0.12);

        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.15);
      }

      playSwitchChime() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;

        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, idx) => {
          const startTime = this.ctx.currentTime + idx * 0.045;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, startTime);

          gain.gain.setValueAtTime(0.2, startTime);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);

          osc.connect(gain);
          gain.connect(this.ctx.destination);

          osc.start(startTime);
          osc.stop(startTime + 0.4);
        });
      }

      playBurnIgnite() {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(80, now);
        osc.frequency.exponentialRampToValueAtTime(260, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.25);

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.3);
      }

      playCompanionChirp(pitchOffset = 1) {
        if (!this.enabled) return;
        this.init();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const base = 440 * Math.max(0.7, Math.min(1.8, pitchOffset || 1));
        [base, base * 1.25].forEach((freq, idx) => {
          const t = now + idx * 0.045;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.06);
          gain.gain.setValueAtTime(0.08, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + 0.095);
        });
      }
    }

    const synth = new SoundSynth();

    // BUBBLE FIELD: rising bubbles behind each quota card. Their hue follows how much of the
    // selected window is left; a busier window (more used) gets more, faster bubbles.
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    /** Remaining % → hue: 0 = red, ~45 = amber, 142 = green. */
    function toneHue(rem) {
      const r = Math.max(0, Math.min(100, rem));
      return r <= 50 ? (r / 50) * 45 : 45 + ((r - 50) / 50) * 97;
    }

    function toneLabel(rem) {
      return rem >= 50 ? 'Plenty left' : rem >= 20 ? 'Running low' : rem > 0 ? 'Almost out' : 'Limit reached';
    }

    /** Without news from the extension for this long, stop claiming the agent is working. */
    const ACTIVITY_TTL_MS = 30000;
    const lerp = (a, b, t) => a + (b - a) * t;
    const clamp01 = (v) => Math.max(0, Math.min(1, v));

    /**
     * Calm: bubbles drift up and fade. Working: they are drawn into an intake at the top centre,
     * speeding up, stretching and shrinking as they go in. "flow" (0…1) blends between the two, so
     * starting and stopping are eased; it surges when the agent produces output and ebbs in between.
     */
    class BubbleField {
      constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.hue = 142;
        this.targetHue = 142;
        this.energy = 0.3; // 0 calm … 1 frantic
        this.busy = false;
        this.lastOutputAt = 0;
        this.expiresAt = Infinity;
        this.flow = 0;
        this.gulp = 0; // intake glow, fed by each bubble it swallows
        this.known = true;
        this.visible = true;
        this.bubbles = [];
        this.frame = 0;
        this.lastTick = 0;

        const host = this.canvas.parentElement;
        new ResizeObserver(() => this.resize()).observe(host);
        new IntersectionObserver((entries) => {
          this.visible = entries[entries.length - 1].isIntersecting;
          this.kick();
        }).observe(host);
        document.addEventListener('visibilitychange', () => this.kick());
        reduceMotion.addEventListener?.('change', () => this.kick());
        this.resize();
      }

      resize() {
        const w = this.canvas.parentElement.clientWidth;
        const h = this.canvas.parentElement.clientHeight;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        // Setting a canvas's size wipes it, so only do it when the size really changed.
        if (!w || !h || (w === this.w && h === this.h && dpr === this.dpr)) return;
        for (const b of this.bubbles) {
          b.x *= w / this.w;
          b.y *= h / this.h;
        }
        this.w = w;
        this.h = h;
        this.dpr = dpr;
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        while (this.bubbles.length < this.targetCount()) this.bubbles.push(this.spawn(true));
        this.draw();
        this.kick();
      }

      targetCount() {
        return Math.round(18 + this.energy * 30 + this.flow * 14);
      }

      spawn(anywhere) {
        const r = 1.5 + Math.random() * Math.random() * 9;
        return {
          x: Math.random() * this.w,
          y: anywhere ? Math.random() * this.h : this.h + r + Math.random() * 40,
          vx: 0,
          vy: 0,
          r,
          speed: 11 + Math.random() * 30, // px/s
          wobble: Math.random() * Math.PI * 2,
          drift: 0.4 + Math.random() * 0.9,
          hueJitter: (Math.random() - 0.5) * 16
        };
      }

      /** rem: remaining % of the selected window, or null when unknown. */
      setQuota(rem) {
        this.known = rem !== null && rem !== undefined;
        const r = this.known ? rem : 100;
        this.targetHue = this.known ? toneHue(r) : 215;
        this.energy = this.known ? 0.15 + (1 - r / 100) * 0.85 : 0.1;
        this.kick();
      }

      setActivity(busy, quietMs, ttlMs) {
        this.busy = busy;
        this.lastOutputAt = Date.now() - quietMs;
        this.expiresAt = Date.now() + ttlMs;
        this.kick();
      }

      /** How hard to pull: strong right after output, gentle while the agent thinks or waits on a tool. */
      targetFlow() {
        const now = Date.now();
        if (!this.busy || now > this.expiresAt) return 0;
        const quiet = Math.max(0, now - this.lastOutputAt) / 1000;
        return 0.15 + 0.2 * Math.exp(-quiet / 60) + 0.65 * Math.exp(-quiet / 10);
      }

      kick() {
        if (!this.ctx) return;
        if (!this.visible || document.hidden || reduceMotion.matches) {
          cancelAnimationFrame(this.frame);
          this.frame = 0;
          this.lastTick = 0;
          this.hue = this.targetHue;
          this.flow = 0;
          this.gulp = 0;
          this.draw();
          return;
        }
        if (!this.frame) this.frame = requestAnimationFrame((now) => this.tick(now));
      }

      tick(now) {
        this.frame = 0;
        const dt = this.lastTick ? Math.min(0.05, (now - this.lastTick) / 1000) : 1 / 60;
        this.lastTick = now;
        const target = this.targetFlow();
        this.flow += (target - this.flow) * (1 - Math.exp(-dt / (target > this.flow ? 0.35 : 0.8)));
        this.hue += (this.targetHue - this.hue) * (1 - Math.exp(-dt * 4));
        this.gulp *= Math.exp(-dt * 3.5);
        if (this.w) {
          this.move(dt);
          this.draw();
        }
        this.kick();
      }

      move(dt) {
        const { w, h, flow } = this;
        const pace = 0.6 + this.energy * 1.6;
        const follow = 1 - Math.exp(-dt * 5);
        const count = this.targetCount();
        let spare = count - this.bubbles.length; // below zero: let some leave without a replacement
        const next = [];
        for (const b of this.bubbles) {
          b.wobble += 1.8 * b.drift * dt;
          const up = b.speed * pace * (0.6 + b.r / 10);
          const dx = w / 2 - b.x;
          const dy = -4 - b.y;
          const dist = Math.hypot(dx, dy) || 1;
          const near = 1 - clamp01(dist / Math.hypot(w / 2, h));
          // Rise first, then funnel in: the sideways pull grows with closeness.
          const pull = (55 + b.speed + 330 * near * near) * flow;
          const aim = 0.25 + 0.75 * near;
          b.vx += (lerp(Math.sin(b.wobble) * 15 * b.drift, (dx / dist) * pull * aim * 1.6, flow) - b.vx) * follow;
          b.vy += (-up - pull * Math.max(0.35, -dy / dist) - b.vy) * follow;
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          const swallowed = flow > 0.05 && dist < 14;
          if (swallowed) this.gulp = Math.min(1, this.gulp + 0.05 + b.r * 0.025);
          if (!swallowed && b.y > -b.r * 2) next.push(b);
          else if (spare < 0) spare++;
          else next.push(this.spawn(false));
        }
        if (spare > 0) next.push(this.spawn(false));
        this.bubbles = next;
      }

      draw() {
        const { ctx, w, h, flow } = this;
        if (!w || !h) return;
        ctx.clearRect(0, 0, w, h);
        const sat = this.known ? 85 : 25;
        const tone = (light, alpha, jitter = 0) =>
          'hsla(' + (this.hue + jitter).toFixed(1) + ',' + sat + '%,' + light + '%,' + alpha.toFixed(3) + ')';

        const pool = ctx.createLinearGradient(0, h, 0, h * 0.25);
        pool.addColorStop(0, tone(50, 0.22));
        pool.addColorStop(1, tone(50, 0));
        ctx.fillStyle = pool;
        ctx.fillRect(0, 0, w, h);

        if (flow > 0.01) {
          const reach = Math.min(w * 0.5, h * 0.75) * (0.8 + this.gulp * 0.2);
          const glow = ctx.createRadialGradient(w / 2, 0, 0, w / 2, 0, reach);
          const strength = flow * (0.22 + this.gulp * 0.28);
          glow.addColorStop(0, tone(66, strength));
          glow.addColorStop(0.4, tone(58, strength * 0.35));
          glow.addColorStop(1, tone(50, 0));
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, w, h);
        }

        ctx.lineWidth = 1;
        for (const b of this.bubbles) {
          const dist = Math.hypot(w / 2 - b.x, b.y + 4);
          const shrink = lerp(1, clamp01(dist / (h * 0.4)) * 0.8 + 0.2, Math.min(1, flow * 1.5));
          const r = b.r * shrink;
          const alpha = lerp(clamp01(b.y / h) ** 0.8, 0.9, flow);
          if (alpha <= 0.02) continue;
          const speed = Math.hypot(b.vx, b.vy);
          const k = clamp01((speed - 45) / 260) * Math.min(1, flow * 2); // 0 = round, 1 = long drop

          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(k > 0 ? Math.atan2(b.vy, b.vx) : 0);
          this.dropPath(r * (1 - k * 0.25), r * (1 + k * 3.2), k);
          ctx.fillStyle = tone(62, lerp(0.1, 0.2, flow) * alpha, b.hueJitter);
          ctx.fill();
          ctx.strokeStyle = tone(74, 0.55 * alpha, b.hueJitter);
          ctx.stroke();
          ctx.restore();
          if (r > 3) {
            ctx.beginPath();
            ctx.arc(b.x - r * 0.35, b.y - r * 0.35, r * 0.22, 0, Math.PI * 2);
            ctx.fillStyle = 'hsla(0,0%,100%,' + (0.5 * alpha * (1 - k)).toFixed(3) + ')';
            ctx.fill();
          }
        }
      }

      /** Heading along +x: a circle at k = 0 that draws out into a teardrop with a tail as k → 1. */
      dropPath(r, tail, k) {
        const { ctx } = this;
        const c = 0.5523;
        const pinch = r * c * (1 - k);
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
        ctx.bezierCurveTo(-tail * c, r, -tail, pinch, -tail, 0);
        ctx.bezierCurveTo(-tail, -pinch, -tail * c, -r, 0, -r);
        ctx.closePath();
      }
    }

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

    /** Writes HTML only when it differs, so unchanged parts keep their DOM, animations, focus and hover. */
    function setHtml(el, html) {
      if (!el || el.renderedHtml === html) return;
      el.renderedHtml = html;
      el.innerHTML = html;
    }

    function setText(el, text) {
      if (el && el.textContent !== text) el.textContent = text;
    }

    let fireCanvases = {};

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
      document.querySelectorAll('.reactor-tab').forEach((tab) => {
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

    function timeAgo(ms) {
      if (!ms) return '';
      const mins = Math.round((Date.now() - ms) / 60000);
      if (mins < 2) return 'just now';
      if (mins < 60) return mins + 'm ago';
      const hours = Math.round(mins / 60);
      if (hours < 48) return hours + 'h ago';
      return Math.round(hours / 24) + 'd ago';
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
        statusEl.dataset.live = String(working > 0);
        setHtml(statusEl, !rep
          ? 'Checking…'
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

      renderProviderColumn('openai');
      renderProviderColumn('gemini');
      renderProviderColumn('claude');
      applyProviderTab();

      const manageModal = document.getElementById('manage-modal');
      if (manageModal && manageModal.classList.contains('open')) {
        renderManageProfiles();
      }

      if (companionEngine) {
        companionEngine.update(state);
      }
      applyActivity();
    }

    function renderGlobalPresets() {
      const container = document.getElementById('preset-pill-container');
      if (!container) return;
      container.innerHTML = '';

      if (!state.globalPresets || state.globalPresets.length === 0) {
        container.innerHTML = '<span style="font-size: 11px; color: var(--text-muted);">No presets saved yet</span>';
        return;
      }

      state.globalPresets.forEach((preset) => {
        const isActive = state.activePresetId === preset.id;
        const pill = document.createElement('button');
        pill.className = 'preset-pill' + (isActive ? ' active' : '');
        pill.innerHTML = \`
          <span>\${preset.icon === 'briefcase' ? '💼' : '⚡'}</span>
          <span>\${preset.name}</span>
        \`;
        pill.onclick = () => {
          synth.playSwitchChime();
          vscode.postMessage({ type: 'switchPreset', payload: { presetId: preset.id } });
        };
        container.appendChild(pill);
      });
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
      if (fireCanvases[provider]) {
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

      const listContainer = document.getElementById(\`list-\${provider}\`);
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
        strip.innerHTML = \`<span>⏳ Waiting for you to sign in to \${esc((AUTH_CONFIG[provider] || {}).name || provider)}…</span>
          <button class="btn-action-ghost" data-action="cancel-login">Cancel</button>\`;
        strip.querySelector('[data-action="cancel-login"]').addEventListener('click', () => {
          vscode.postMessage({ type: 'cancelLogin', payload: { provider } });
        });
        listContainer.appendChild(strip);
      }

      if (allProfiles.length === 0) {
        listContainer.innerHTML = \`
          <div class="empty-card-prompt">
            <div style="font-size: 24px;">🔗</div>
            <div style="font-size: 13px; color: var(--text-secondary); font-weight: 600;">No \${esc((AUTH_CONFIG[provider] || {}).name || provider)} account saved</div>
            <button class="btn-venom btn-venom-sm" data-action="open-manage">Manage / Add Profile</button>
          </div>
        \`;
        listContainer.querySelector('[data-action="open-manage"]')?.addEventListener('click', () => {
          openManageModal(provider);
        });
        return;
      }

      allProfiles.forEach((prof) => {
        // The signed-in account is signed in by definition, even before its login is saved.
        const hasCreds = Boolean(prof.hasLogin || prof.isActive);
        const liveUsage = prof.quota && prof.quota.source === 'live';
        const metricText = (m) => (liveUsage && m && m.available !== false ? \`\${m.remainingPercent}%\` : '—');
        const metricColor = (m) => {
          if (!liveUsage || !m || m.available === false) return 'var(--text-muted)';
          const v = m.remainingPercent;
          return v < 25 ? '#ff1744' : v < 60 ? '#ffb703' : '#00ff88';
        };

        const usageTitle = liveUsage && prof.quota.updatedAt ? 'Checked ' + timeAgo(prof.quota.updatedAt) : 'No usage reading yet';

        const card = document.createElement('div');
        card.className = 'profile-card' + (prof.isActive ? ' active-profile' : '');

        card.innerHTML = \`
          <div class="profile-card-top">
            <div class="profile-identity">
              <div class="profile-identicon">\${esc(prof.name.slice(0, 2).toUpperCase())}</div>
              <div class="profile-names">
                <div class="profile-title">
                  \${esc(prof.name)}
                  \${prof.isActive ? '<span class="profile-active-tag">Active</span>' : ''}
                </div>
                <div class="profile-email" title="\${esc(prof.email)}">\${esc(prof.email)}</div>
                \${!hasCreds ? '<div class="profile-warn">⚠️ Not signed in</div>' : ''}
              </div>
            </div>
            <div>
              \${
                prof.isActive
                  ? ''
                  : \`<button class="btn-venom btn-venom-sm" data-switch-id="\${esc(prof.id)}">\${hasCreds ? 'Switch' : 'Sign In'}</button>\`
              }
            </div>
          </div>
          <div class="profile-card-bottom">
            <div class="profile-tier-badge">\${esc(prof.quota.planName || prof.tier)}</div>
            <div title="\${esc(usageTitle)}" style="font-family: var(--font-mono); font-size: 11px; color: var(--text-secondary); display: flex; gap: 8px;">
              <span>5h: <strong style="color: \${metricColor(prof.quota.sessionLimit)}">\${metricText(prof.quota.sessionLimit)}</strong></span>
              <span>Wk: <strong style="color: \${metricColor(prof.quota.weeklyLimit)}">\${metricText(prof.quota.weeklyLimit)}</strong></span>
            </div>
          </div>
        \`;

        const switchBtn = card.querySelector('[data-switch-id]');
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
      toast.innerHTML = \`<span>\${icon}</span> <span>\${message}</span>\`;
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

      if (countAllEl) countAllEl.textContent = allCount;
      if (countGeminiEl) countGeminiEl.textContent = geminiCount;
      if (countOpenaiEl) countOpenaiEl.textContent = openaiCount;
      if (countClaudeEl) countClaudeEl.textContent = claudeCount;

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
        container.innerHTML = \`
          <div class="empty-card-prompt" style="padding: 32px 16px;">
            <div style="font-size: 28px;">📂</div>
            <div style="font-size: 13px; color: var(--text-secondary); font-weight: 600;">
              No profiles found for \${currentManageTab.toUpperCase()}
            </div>
            <div style="font-size: 11px; color: var(--text-muted); font-family: var(--font-mono);">
              Click "+ New Profile" above or scan system accounts to import.
            </div>
          </div>
        \`;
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
        card.id = \`manage-card-\${esc(prof.id)}\`;

        card.innerHTML = \`
          <div class="manage-profile-top">
            <div class="manage-profile-identity">
              <div class="manage-profile-icon" style="background: \${provInfo.color}18; color: \${provInfo.color}; border-color: \${provInfo.color}40;">
                \${esc(provInfo.icon)}
              </div>
              <div>
                <div class="manage-profile-title">
                  \${esc(prof.name)}
                  \${prof.isActive ? '<span class="profile-active-tag">Active</span>' : ''}
                  <span class="manage-provider-tag" style="color: \${provInfo.color}; border-color: \${provInfo.color}40;">
                    \${esc(provInfo.name)}
                  </span>
                </div>
                <div class="manage-profile-email">
                  \${esc(prof.email)} • <span style="color: var(--text-muted);">\${esc(prof.quota.planName || prof.tier || '')}</span>
                </div>
              </div>
            </div>

            <div class="manage-auth-badge \${hasCreds ? 'authenticated' : 'unauthenticated'}">
              \${prof.isActive ? '⚡ Signed in now' : hasCreds ? '🔒 Login saved' : '⚠️ Not signed in'}
            </div>
          </div>

          \${hasCreds ? \`
            <div class="credential-strip ok">
              <span>✅ Ready for 1-click switching.\${savedAt ? \` Login saved \${esc(savedAt)}.\` : ''}</span>
            </div>
          \` : \`
            <div class="credential-strip warn">
              <span>⚠️ No saved login. Sign in once and Kafgir keeps it for switching.</span>
            </div>
          \`}

          <div class="manage-profile-actions">
            <button class="btn-action-ghost" data-action="sign-in" title="Sign in to this account again and save the new login">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 2l-2 2m-1.5 1.5L16 7l-2-2-1.5 1.5M11 9l-4 4-1 4 4-1 4-4M3 21l3-3"></path></svg>
              <span>\${hasCreds ? 'Sign In Again' : 'Sign In'}</span>
            </button>
            <button class="btn-action-danger" data-action="delete" \${prof.isActive ? 'disabled title="Switch to another account before removing this one"' : 'title="Remove this account and its saved login"'}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
              <span>Remove</span>
            </button>
          </div>
        \`;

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
          const select = document.getElementById('input-manage-provider');
          if (select) select.value = currentManageTab;
        }
        setTimeout(() => {
          document.getElementById('input-manage-provider')?.focus();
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
      const prov = document.getElementById('input-manage-provider').value;
      const name = document.getElementById('input-manage-name').value.trim();

      synth.playSwitchChime();
      vscode.postMessage({ type: 'addAccount', payload: { provider: prov, name } });

      document.getElementById('form-register-profile').reset();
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
      } else if (msg.type === 'switchSuccess') {
        synth.playSwitchChime();
        companionEngine?.handleEvent({ kind: 'celebrate' });
        showToast(msg.payload.message, '✨');
      } else if (msg.type === 'companionEvent') {
        companionEngine?.handleEvent(msg.payload);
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

    function handleMockMessage(msg) {
      if (msg.type === 'switchAccount') {
        const id = msg.payload.profileId;
        const target = state.profiles.find((p) => p.id === id);
        if (target) {
          state.profiles.forEach((p) => {
            if (p.provider === target.provider) p.isActive = p.id === target.id;
          });
          synth.playSwitchChime();
          showToast(\`Kafgir: Switched \${target.provider.toUpperCase()} to [\${target.name}]\`, '✨');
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
          showToast(\`Kafgir: Preset Activated: \${preset.name}\`, '🚀');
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
      } else if (msg.type === 'cycleCompanion') {
        showToast('Open Kafgir Stage in the bottom panel to cycle companions.', '✦');
      } else if (msg.type === 'pickCompanion') {
        showToast('In VS Code: opens the 13-companion picker & display mode menu.', '👾');
      }
    }

${COMPANION_SCRIPT}

    window.addEventListener('DOMContentLoaded', () => {
      initCanvases();
      companionEngine = new CompanionEngine();
      renderApp();
      vscode.postMessage({ type: 'ready' });
    });
  </script>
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
