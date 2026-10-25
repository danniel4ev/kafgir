export function getWebviewContent(stateJson: string, isStandalone: boolean = false): string {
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

      --color-openai: #10a37f;
      --color-gemini: #4285f4;
      --color-claude: #d97706;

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

    /* 3-COLUMN PROVIDER MATRIX */
    .provider-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 24px;
    }

    @media (max-width: 1080px) {
      .provider-grid {
        grid-template-columns: 1fr;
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
      background: linear-gradient(135deg, rgba(16, 163, 127, 0.2), rgba(16, 163, 127, 0.4));
      border: 1px solid rgba(16, 163, 127, 0.5);
      color: #10a37f;
    }

    .avatar-gemini {
      background: linear-gradient(135deg, rgba(66, 133, 244, 0.2), rgba(155, 81, 224, 0.3));
      border: 1px solid rgba(66, 133, 244, 0.5);
      color: #4285f4;
    }

    .avatar-claude {
      background: linear-gradient(135deg, rgba(217, 119, 6, 0.2), rgba(245, 158, 11, 0.3));
      border: 1px solid rgba(217, 119, 6, 0.5);
      color: #f59e0b;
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

    /* FIERY QUOTA REACTOR GAUGE */
    .fiery-reactor-card {
      background: rgba(6, 9, 14, 0.85);
      border: 1px solid var(--border-subtle);
      border-radius: 16px;
      padding: 18px;
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .reactor-top {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      position: relative;
      z-index: 2;
    }

    .reactor-heading {
      font-family: var(--font-mono);
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .reactor-reset {
      font-family: var(--font-mono);
      font-size: 11px;
      color: var(--text-muted);
    }

    /* DUAL-TIER USAGE HUD */
    .usage-dual-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      position: relative;
      z-index: 2;
    }

    .usage-meter-box {
      background: rgba(15, 23, 42, 0.7);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 12px;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      position: relative;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
    }

    .usage-meter-box::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      background: linear-gradient(90deg, transparent, var(--venom-green), transparent);
      opacity: 0.8;
    }

    .usage-meter-box.weekly::before {
      background: linear-gradient(90deg, transparent, #00f0ff, transparent);
    }

    .meter-label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .meter-type-title {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.8px;
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .meter-val-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 6px;
    }

    .meter-huge-pct {
      font-family: var(--font-display);
      font-size: 32px;
      font-weight: 900;
      line-height: 1;
      letter-spacing: -0.5px;
      color: #00f0ff;
      text-shadow: 0 0 16px rgba(0, 240, 255, 0.6);
    }

    .meter-huge-pct.calm {
      color: #00ff88;
      text-shadow: 0 0 16px rgba(0, 255, 136, 0.6);
    }

    .meter-huge-pct.warm {
      color: #ffb703;
      text-shadow: 0 0 16px rgba(255, 183, 3, 0.6);
    }

    .meter-huge-pct.critical {
      color: #ff1744;
      text-shadow: 0 0 16px rgba(255, 23, 68, 0.8);
    }

    .meter-used-tag {
      font-family: var(--font-mono);
      font-size: 10px;
      color: var(--text-muted);
      font-weight: 600;
    }

    .meter-bar-track {
      width: 100%;
      height: 6px;
      background: rgba(255, 255, 255, 0.08);
      border-radius: 99px;
      overflow: hidden;
      position: relative;
    }

    .meter-bar-fill {
      height: 100%;
      border-radius: 99px;
      background: linear-gradient(90deg, #00ff88, #00f0ff);
      box-shadow: 0 0 8px rgba(0, 240, 255, 0.7);
      transition: width 0.6s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .meter-bar-fill.warm {
      background: linear-gradient(90deg, #ffb703, #fb8500);
      box-shadow: 0 0 8px rgba(251, 133, 0, 0.7);
    }

    .meter-bar-fill.critical {
      background: linear-gradient(90deg, #ff1744, #d90429);
      box-shadow: 0 0 8px rgba(255, 23, 68, 0.8);
    }

    .meter-reset-badge {
      font-family: var(--font-mono);
      font-size: 10px;
      color: #94a3b8;
      display: flex;
      align-items: center;
      gap: 5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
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

    .fire-canvas-container {
      width: 100%;
      height: 85px;
      border-radius: 12px;
      position: relative;
      overflow: hidden;
      background: #040508;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    .fire-canvas {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: block;
    }

    .mini-telemetry-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
      gap: 8px;
    }

    /* Grid/flex children must be allowed to shrink, or long emails push the layout sideways. */
    .provider-grid > *, .usage-dual-grid > *, .mini-telemetry-grid > *,
    .profile-identity, .profile-names, .col-title-wrap, .col-title-wrap > div,
    .manage-profile-identity, .manage-profile-identity > div, .manage-create-form, .manage-modal-card { min-width: 0; }
    .mini-stat-val, .profile-email, .profile-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .meter-huge-pct.unknown {
      color: var(--text-muted);
      text-shadow: none;
    }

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
      .fiery-reactor-card {
        padding: 10px;
      }
      .usage-meter-box {
        padding: 8px 10px;
        gap: 6px;
      }
      .meter-huge-pct {
        font-size: 22px;
      }
      .meter-reset-badge {
        font-size: 9.5px;
      }
      .profile-card {
        padding: 10px 12px;
      }
      .profile-card-top {
        gap: 8px;
        flex-wrap: wrap;
      }
      .meter-label-row {
        flex-wrap: wrap;
        gap: 2px 6px;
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

    .meter-type-title, .profile-card .btn-venom-sm { white-space: nowrap; }

    @media (max-width: 360px) {
      .usage-dual-grid {
        grid-template-columns: 1fr;
      }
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
  </style>
</head>
<body>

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

        <button id="btn-scan-system" class="btn-venom btn-venom-sm" title="Scan local CLI configs for accounts">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          Scan Accounts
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

    <!-- Global Preset Switcher Bar -->
    <section class="preset-bar">
      <div class="preset-label">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
        </svg>
        All-in-One Global Presets:
      </div>
      <div class="preset-pill-group" id="preset-pill-container">
        <!-- Rendered dynamically -->
      </div>
    </section>

    <!-- 3-Column Provider Matrix -->
    <main class="provider-grid">

      <!-- Column 1: GPT Codex / OpenAI -->
      <div class="provider-column" id="col-openai">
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

        <div class="fiery-reactor-card">
          <!-- Dual Usage Gauges: Hourly & Weekly -->
          <div class="usage-dual-grid">
            <!-- Hourly / 5h Session Meter -->
            <div class="usage-meter-box hourly">
              <div class="meter-label-row">
                <span class="meter-type-title">⚡ 5-Hour</span>
                <span class="meter-used-tag" id="hourly-used-openai">0% used</span>
              </div>
              <div class="meter-val-row">
                <div class="meter-huge-pct calm" id="hourly-pct-openai">—</div>
                <div style="font-size: 10px; color: var(--text-muted); font-family: var(--font-mono);">REM</div>
              </div>
              <div class="meter-bar-track">
                <div class="meter-bar-fill" id="hourly-bar-openai" style="width: 100%;"></div>
              </div>
              <div class="meter-reset-badge">
                <span>⏳</span>
                <span id="hourly-reset-openai">—</span>
              </div>
            </div>

            <!-- Weekly 7-Day Meter -->
            <div class="usage-meter-box weekly">
              <div class="meter-label-row">
                <span class="meter-type-title">📅 Weekly</span>
                <span class="meter-used-tag" id="weekly-used-openai">0% used</span>
              </div>
              <div class="meter-val-row">
                <div class="meter-huge-pct calm" id="weekly-pct-openai">—</div>
                <div style="font-size: 10px; color: var(--text-muted); font-family: var(--font-mono);">REM</div>
              </div>
              <div class="meter-bar-track">
                <div class="meter-bar-fill" id="weekly-bar-openai" style="width: 100%;"></div>
              </div>
              <div class="meter-reset-badge">
                <span>📅</span>
                <span id="weekly-reset-openai">—</span>
              </div>
            </div>
          </div>

          <!-- Remaining Quota & Plan Strip -->
          <div class="quota-plan-strip">
            <span class="plan-chip" id="plan-badge-openai">—</span>
            <span class="plan-detail-text" id="extra-info-openai"></span>
          </div>

          <!-- Fiery Plasma Combustion Visualizer -->
          <div class="fire-canvas-container">
            <canvas class="fire-canvas" id="canvas-fire-openai"></canvas>
          </div>

          <div class="mini-telemetry-grid">
            <div class="mini-stat-box">
              <div class="mini-stat-lbl">Account</div>
              <div class="mini-stat-val" id="email-openai" style="font-size: 10px; overflow: hidden; text-overflow: ellipsis;">—</div>
            </div>
            <div class="mini-stat-box">
              <div class="mini-stat-lbl">Usage Data</div>
              <div class="mini-stat-val" id="source-openai">—</div>
            </div>
            <div class="mini-stat-box">
              <div class="mini-stat-lbl">Tier</div>
              <div class="mini-stat-val" style="font-size: 10px;" id="tier-openai">—</div>
            </div>
          </div>
        </div>

        <div style="font-family: var(--font-mono); font-size: 11px; text-transform: uppercase; color: var(--text-muted); letter-spacing: 1px;">
          Accounts & Switcher:
        </div>
        <div class="profile-list" id="list-openai"></div>
      </div>

      <!-- Column 2: AntiGravity (AGY) / Gemini -->
      <div class="provider-column" id="col-gemini">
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

        <div class="fiery-reactor-card">
          <!-- Dual Usage Gauges: Hourly & Weekly -->
          <div class="usage-dual-grid">
            <!-- Hourly / 5-Hour Meter -->
            <div class="usage-meter-box hourly">
              <div class="meter-label-row">
                <span class="meter-type-title">⚡ 5-Hour</span>
                <span class="meter-used-tag" id="hourly-used-gemini">0% used</span>
              </div>
              <div class="meter-val-row">
                <div class="meter-huge-pct calm" id="hourly-pct-gemini">—</div>
                <div style="font-size: 10px; color: var(--text-muted); font-family: var(--font-mono);">REM</div>
              </div>
              <div class="meter-bar-track">
                <div class="meter-bar-fill" id="hourly-bar-gemini" style="width: 100%;"></div>
              </div>
              <div class="meter-reset-badge">
                <span>⏳</span>
                <span id="hourly-reset-gemini">—</span>
              </div>
            </div>

            <!-- Weekly Meter -->
            <div class="usage-meter-box weekly">
              <div class="meter-label-row">
                <span class="meter-type-title">📅 Weekly</span>
                <span class="meter-used-tag" id="weekly-used-gemini">0% used</span>
              </div>
              <div class="meter-val-row">
                <div class="meter-huge-pct calm" id="weekly-pct-gemini">—</div>
                <div style="font-size: 10px; color: var(--text-muted); font-family: var(--font-mono);">REM</div>
              </div>
              <div class="meter-bar-track">
                <div class="meter-bar-fill" id="weekly-bar-gemini" style="width: 100%;"></div>
              </div>
              <div class="meter-reset-badge">
                <span>📅</span>
                <span id="weekly-reset-gemini">—</span>
              </div>
            </div>
          </div>

          <!-- Remaining Quota & Plan Strip -->
          <div class="quota-plan-strip">
            <span class="plan-chip" id="plan-badge-gemini">—</span>
            <span class="plan-detail-text" id="extra-info-gemini"></span>
          </div>

          <!-- Fiery Plasma Combustion Visualizer -->
          <div class="fire-canvas-container">
            <canvas class="fire-canvas" id="canvas-fire-gemini"></canvas>
          </div>

          <div class="mini-telemetry-grid">
            <div class="mini-stat-box">
              <div class="mini-stat-lbl">Account</div>
              <div class="mini-stat-val" id="email-gemini" style="font-size: 10px; overflow: hidden; text-overflow: ellipsis;">—</div>
            </div>
            <div class="mini-stat-box">
              <div class="mini-stat-lbl">Usage Data</div>
              <div class="mini-stat-val" id="source-gemini">—</div>
            </div>
            <div class="mini-stat-box">
              <div class="mini-stat-lbl">Tier</div>
              <div class="mini-stat-val" style="font-size: 10px;" id="tier-gemini">—</div>
            </div>
          </div>
        </div>

        <div style="font-family: var(--font-mono); font-size: 11px; text-transform: uppercase; color: var(--text-muted); letter-spacing: 1px;">
          Accounts & Switcher:
        </div>
        <div class="profile-list" id="list-gemini"></div>
      </div>

      <!-- Column 3: Claude Code / Anthropic -->
      <div class="provider-column" id="col-claude">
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

        <div class="fiery-reactor-card">
          <!-- Dual Usage Gauges: Hourly & Weekly -->
          <div class="usage-dual-grid">
            <!-- Hourly / Session (5hr) Meter -->
            <div class="usage-meter-box hourly">
              <div class="meter-label-row">
                <span class="meter-type-title">⚡ 5-Hour</span>
                <span class="meter-used-tag" id="hourly-used-claude">6% used</span>
              </div>
              <div class="meter-val-row">
                <div class="meter-huge-pct calm" id="hourly-pct-claude">—</div>
                <div style="font-size: 10px; color: var(--text-muted); font-family: var(--font-mono);">REM</div>
              </div>
              <div class="meter-bar-track">
                <div class="meter-bar-fill" id="hourly-bar-claude" style="width: 94%;"></div>
              </div>
              <div class="meter-reset-badge">
                <span>⏳</span>
                <span id="hourly-reset-claude">—</span>
              </div>
            </div>

            <!-- Weekly (7 day) Meter -->
            <div class="usage-meter-box weekly">
              <div class="meter-label-row">
                <span class="meter-type-title">📅 Weekly</span>
                <span class="meter-used-tag" id="weekly-used-claude">14% used</span>
              </div>
              <div class="meter-val-row">
                <div class="meter-huge-pct calm" id="weekly-pct-claude">—</div>
                <div style="font-size: 10px; color: var(--text-muted); font-family: var(--font-mono);">REM</div>
              </div>
              <div class="meter-bar-track">
                <div class="meter-bar-fill" id="weekly-bar-claude" style="width: 86%;"></div>
              </div>
              <div class="meter-reset-badge">
                <span>📅</span>
                <span id="weekly-reset-claude">—</span>
              </div>
            </div>
          </div>

          <!-- Remaining Quota & Plan Strip -->
          <div class="quota-plan-strip">
            <span class="plan-chip" id="plan-badge-claude">—</span>
            <span class="plan-detail-text" id="extra-info-claude"></span>
          </div>

          <!-- Fiery Plasma Combustion Visualizer -->
          <div class="fire-canvas-container">
            <canvas class="fire-canvas" id="canvas-fire-claude"></canvas>
          </div>

          <div class="mini-telemetry-grid">
            <div class="mini-stat-box">
              <div class="mini-stat-lbl">Account</div>
              <div class="mini-stat-val" id="email-claude" style="font-size: 10px; overflow: hidden; text-overflow: ellipsis;">—</div>
            </div>
            <div class="mini-stat-box">
              <div class="mini-stat-lbl">Usage Data</div>
              <div class="mini-stat-val" id="source-claude">—</div>
            </div>
            <div class="mini-stat-box">
              <div class="mini-stat-lbl">Tier</div>
              <div class="mini-stat-val" style="font-size: 10px;" id="tier-claude">—</div>
            </div>
          </div>
        </div>

        <div style="font-family: var(--font-mono); font-size: 11px; text-transform: uppercase; color: var(--text-muted); letter-spacing: 1px;">
          Accounts & Switcher:
        </div>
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
    }

    const synth = new SoundSynth();

    // FIERY PLASMA & JSON TOKEN PARTICLE CANVAS
    class FieryCanvas {
      constructor(canvasId, provider) {
        this.canvas = document.getElementById(canvasId);
        this.provider = provider;
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.jsonTokens = [];
        this.quotaPct = 100;
        this.resize();
        window.addEventListener('resize', () => this.resize());
        this.initParticles();
        this.animate();
      }

      resize() {
        if (!this.canvas) return;
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
      }

      setQuota(pct) {
        this.quotaPct = Math.max(0, Math.min(100, pct));
      }

      initParticles() {
        const count = 45;
        this.particles = [];
        for (let i = 0; i < count; i++) {
          this.particles.push(this.createParticle());
        }

        const glyphs = ['{}', '[]', '0x7F', '"tpm":92%', '"rpm":OK', 'STREAM', '45k', 'REFILL', '0x1A'];
        this.jsonTokens = [];
        for (let i = 0; i < 5; i++) {
          this.jsonTokens.push({
            text: glyphs[Math.floor(Math.random() * glyphs.length)],
            x: Math.random() * (this.canvas?.width || 300),
            y: (this.canvas?.height || 80) + Math.random() * 40,
            vy: 0.4 + Math.random() * 0.7,
            alpha: 0.1 + Math.random() * 0.5,
            size: 9 + Math.floor(Math.random() * 3)
          });
        }
      }

      createParticle() {
        const w = this.canvas ? this.canvas.width : 300;
        const h = this.canvas ? this.canvas.height : 85;
        return {
          x: Math.random() * w,
          y: h + Math.random() * 10,
          vx: (Math.random() - 0.5) * 1.5,
          vy: -(1.5 + Math.random() * 2.8),
          radius: 3 + Math.random() * 7,
          life: 0.3 + Math.random() * 0.7,
          maxLife: 1.0
        };
      }

      animate() {
        if (!this.ctx || !this.canvas) return;
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;

        ctx.clearRect(0, 0, w, h);

        let colorCore = 'rgba(255, 255, 255, ';
        let colorMid = 'rgba(255, 183, 3, ';
        let colorOuter = 'rgba(251, 133, 0, ';

        if (this.quotaPct > 70) {
          colorMid = 'rgba(0, 240, 255, ';
          colorOuter = 'rgba(0, 119, 182, ';
        } else if (this.quotaPct < 30) {
          colorMid = 'rgba(255, 85, 0, ';
          colorOuter = 'rgba(217, 4, 41, ';
        }

        const bgGrad = ctx.createLinearGradient(0, h, 0, 0);
        bgGrad.addColorStop(0, colorOuter + '0.25)');
        bgGrad.addColorStop(0.6, colorMid + '0.08)');
        bgGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillStyle = colorMid + '0.6)';
        this.jsonTokens.forEach((tk) => {
          tk.y -= tk.vy;
          if (tk.y < -10) {
            tk.y = h + 10;
            tk.x = Math.random() * w;
          }
          ctx.fillText(tk.text, tk.x, tk.y);
        });

        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < this.particles.length; i++) {
          const p = this.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.015;

          if (p.life <= 0 || p.y < -10) {
            this.particles[i] = this.createParticle();
            continue;
          }

          const currentRadius = p.radius * (p.life / p.maxLife);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, currentRadius);
          grad.addColorStop(0, colorCore + (p.life * 0.9) + ')');
          grad.addColorStop(0.4, colorMid + (p.life * 0.7) + ')');
          grad.addColorStop(1, colorOuter + '0)');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, currentRadius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';

        requestAnimationFrame(() => this.animate());
      }
    }

    let fireCanvases = {};

    function initCanvases() {
      fireCanvases['openai'] = new FieryCanvas('canvas-fire-openai', 'openai');
      fireCanvases['gemini'] = new FieryCanvas('canvas-fire-gemini', 'gemini');
      fireCanvases['claude'] = new FieryCanvas('canvas-fire-claude', 'claude');
    }

    function renderApp() {
      const btnRestartHost = document.getElementById('btn-restart-host');
      if (btnRestartHost) {
        btnRestartHost.style.display = state.isDevelopment ? 'inline-flex' : 'none';
      }

      renderGlobalPresets();
      renderProviderColumn('openai');
      renderProviderColumn('gemini');
      renderProviderColumn('claude');

      const manageModal = document.getElementById('manage-modal');
      if (manageModal && manageModal.classList.contains('open')) {
        renderManageProfiles();
      }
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

      const hourlyPctEl = document.getElementById(\`hourly-pct-\${provider}\`);
      const hourlyUsedEl = document.getElementById(\`hourly-used-\${provider}\`);
      const hourlyBarEl = document.getElementById(\`hourly-bar-\${provider}\`);
      const hourlyResetEl = document.getElementById(\`hourly-reset-\${provider}\`);

      const weeklyPctEl = document.getElementById(\`weekly-pct-\${provider}\`);
      const weeklyUsedEl = document.getElementById(\`weekly-used-\${provider}\`);
      const weeklyBarEl = document.getElementById(\`weekly-bar-\${provider}\`);
      const weeklyResetEl = document.getElementById(\`weekly-reset-\${provider}\`);

      const planBadgeEl = document.getElementById(\`plan-badge-\${provider}\`);
      const extraInfoEl = document.getElementById(\`extra-info-\${provider}\`);
      const emailEl = document.getElementById(\`email-\${provider}\`);
      const tierEl = document.getElementById(\`tier-\${provider}\`);

      const badgeTextEl = document.getElementById(\`badge-text-\${provider}\`);
      const beaconEl = document.getElementById(\`beacon-\${provider}\`);
      const sourceEl = document.getElementById(\`source-\${provider}\`);

      const paintMeter = (pctEl, usedEl, barEl, resetEl, metric) => {
        const known = metric && metric.available !== false;
        if (!known) {
          if (pctEl) { pctEl.textContent = '—'; pctEl.className = 'meter-huge-pct unknown'; }
          if (usedEl) usedEl.textContent = 'no data';
          if (barEl) { barEl.style.width = '0%'; barEl.className = 'meter-bar-fill'; }
          if (resetEl) resetEl.textContent = 'Not available';
          return null;
        }
        const rem = metric.remainingPercent;
        if (pctEl) {
          pctEl.textContent = \`\${rem}%\`;
          pctEl.className = 'meter-huge-pct ' + (rem >= 60 ? 'calm' : rem >= 25 ? 'warm' : 'critical');
        }
        if (usedEl) usedEl.textContent = \`\${metric.usedPercent}% used\`;
        if (barEl) {
          barEl.style.width = \`\${Math.min(100, Math.max(0, rem))}%\`;
          barEl.className = 'meter-bar-fill ' + (rem >= 60 ? '' : rem >= 25 ? 'warm' : 'critical');
        }
        if (resetEl) resetEl.textContent = metric.resetLabel || 'Live';
        return rem;
      };

      if (active && active.quota) {
        const live = active.quota.source === 'live';
        const sRem = paintMeter(hourlyPctEl, hourlyUsedEl, hourlyBarEl, hourlyResetEl, live ? active.quota.sessionLimit : null);
        const wRem = paintMeter(weeklyPctEl, weeklyUsedEl, weeklyBarEl, weeklyResetEl, live ? active.quota.weeklyLimit : null);

        if (planBadgeEl) planBadgeEl.textContent = active.quota.planName || active.tier || '—';
        if (extraInfoEl) extraInfoEl.textContent = active.quota.extraUsageInfo || '';
        if (emailEl) { emailEl.textContent = active.email; emailEl.title = active.email; }
        if (tierEl) tierEl.textContent = active.quota.planName || active.tier || '—';
        if (sourceEl) sourceEl.textContent = live ? 'Live' : 'Not available';
        if (badgeTextEl) badgeTextEl.textContent = 'SIGNED IN';
        if (beaconEl) beaconEl.className = 'status-beacon';

        if (fireCanvases[provider]) {
          const known = [sRem, wRem].filter((v) => v !== null);
          fireCanvases[provider].setQuota(known.length ? Math.min(...known) : 100);
        }
      } else {
        paintMeter(hourlyPctEl, hourlyUsedEl, hourlyBarEl, hourlyResetEl, null);
        paintMeter(weeklyPctEl, weeklyUsedEl, weeklyBarEl, weeklyResetEl, null);
        if (planBadgeEl) planBadgeEl.textContent = 'NO ACCOUNT';
        if (extraInfoEl) extraInfoEl.textContent = 'Not signed in';
        if (emailEl) emailEl.textContent = '—';
        if (tierEl) tierEl.textContent = '—';
        if (sourceEl) sourceEl.textContent = '—';
        if (badgeTextEl) badgeTextEl.textContent = 'SIGNED OUT';
        if (beaconEl) beaconEl.className = 'status-beacon warning';
        if (fireCanvases[provider]) {
          fireCanvases[provider].setQuota(0);
        }
      }

      const listContainer = document.getElementById(\`list-\${provider}\`);
      if (!listContainer) return;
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
            <div style="font-family: var(--font-mono); font-size: 11px; color: var(--text-secondary); display: flex; gap: 8px;">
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
      openai: { color: '#10a37f', icon: 'GPT', name: 'Codex' },
      claude: { color: '#d97706', icon: 'CLD', name: 'Claude Code' }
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
        renderApp();
      } else if (msg.type === 'switchSuccess') {
        synth.playSwitchChime();
        showToast(msg.payload.message, '✨');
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
      }
    }

    window.addEventListener('DOMContentLoaded', () => {
      initCanvases();
      renderApp();
      vscode.postMessage({ type: 'ready' });
    });
  </script>
</body>
</html>`;
}
