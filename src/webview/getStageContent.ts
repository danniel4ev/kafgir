import { buildCompanionClientPayload } from './companions';

/**
 * Full-width bottom panel habitat ("Kafgir Stage") where colorful pixel-art
 * companions stroll end-to-end across the entire bottom of VS Code.
 */
export function getStageContent(initialStateJson: string): string {
  const safeState = initialStateJson.replace(/<\/script/gi, '<\\/script');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kafgir Stage</title>
  <style>
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    :root {
      --bg-sky-top: #05070c;
      --bg-sky-bot: #0c1220;
      --horizon-rgb: 0, 255, 136;
      --ground-surface: #0a0f1a;
      --ground-line: rgba(0, 255, 136, 0.35);
      --text-primary: #f8fafc;
      --text-secondary: #94a3b8;
      --font-mono: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace;
    }

    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: var(--bg-sky-top);
      color: var(--text-primary);
      font-family: var(--font-mono);
      user-select: none;
    }

    .stage-root {
      position: relative;
      width: 100%;
      height: 100%;
      min-height: 96px;
      overflow: hidden;
      background:
        radial-gradient(ellipse 70% 55% at 50% 92%, rgba(var(--horizon-rgb), 0.14) 0%, transparent 70%),
        radial-gradient(ellipse 40% 40% at 15% 20%, rgba(0, 240, 255, 0.06) 0%, transparent 70%),
        radial-gradient(ellipse 45% 45% at 85% 25%, rgba(157, 78, 221, 0.08) 0%, transparent 70%),
        linear-gradient(180deg, var(--bg-sky-top) 0%, var(--bg-sky-bot) 78%, #070b14 100%);
      cursor: crosshair;
      transition: background 600ms ease;
    }

    .stage-root.is-warning { --horizon-rgb: 245, 158, 11; }
    .stage-root.is-critical { --horizon-rgb: 239, 68, 68; }
    .stage-root.is-typing { --horizon-rgb: 0, 240, 255; }

    /* Twinkling pixel stars */
    .stars {
      position: absolute;
      inset: 0 0 28px 0;
      pointer-events: none;
      overflow: hidden;
    }

    .star {
      position: absolute;
      width: 2px;
      height: 2px;
      background: rgba(248, 250, 252, 0.72);
      border-radius: 0;
      animation: starTwinkle 3.4s steps(2, end) infinite;
    }

    .star.lg {
      width: 3px;
      height: 3px;
      background: rgba(148, 233, 255, 0.85);
      box-shadow: 0 0 4px rgba(0, 240, 255, 0.45);
    }

    @keyframes starTwinkle {
      0%, 100% { opacity: 0.25; }
      50% { opacity: 0.95; }
    }

    /* Pixel crescent moon (shown in late-night mode) */
    .moon {
      position: absolute;
      top: 22px;
      left: 68%;
      width: 28px;
      height: 28px;
      pointer-events: none;
      opacity: 0;
      transition: opacity 500ms ease;
      filter: drop-shadow(0 0 12px rgba(254, 243, 199, 0.45));
    }

    .stage-root.is-night .moon {
      opacity: 0.92;
    }

    /* Subtle distant skyline silhouette */
    .skyline {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 24px;
      height: 44px;
      pointer-events: none;
      opacity: 0.36;
      background-image:
        linear-gradient(180deg, transparent 20%, #0f172a 20%),
        linear-gradient(180deg, transparent 42%, #111a2c 42%),
        linear-gradient(180deg, transparent 10%, #0d1525 10%),
        linear-gradient(180deg, transparent 55%, #131c31 55%),
        linear-gradient(180deg, transparent 28%, #0e1628 28%),
        linear-gradient(180deg, transparent 48%, #10192b 48%),
        linear-gradient(180deg, transparent 18%, #0d1423 18%),
        linear-gradient(180deg, transparent 36%, #11192a 36%);
      background-size:
        48px 100%, 34px 100%, 42px 100%, 28px 100%,
        54px 100%, 38px 100%, 46px 100%, 32px 100%;
      background-position:
        2% 100%, 9% 100%, 19% 100%, 32% 100%,
        49% 100%, 66% 100%, 79% 100%, 91% 100%;
      background-repeat: no-repeat;
    }

    /* Ground floor strip stretching 100% end-to-end */
    .ground {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 24px;
      background:
        repeating-linear-gradient(
          90deg,
          rgba(var(--horizon-rgb), 0.14) 0 18px,
          transparent 18px 42px
        ),
        linear-gradient(180deg, #0d1422 0%, #05080f 100%);
      border-top: 2px solid rgba(var(--horizon-rgb), 0.42);
      box-shadow: 0 -6px 20px rgba(var(--horizon-rgb), 0.12);
      pointer-events: none;
    }

    .ground::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      top: 6px;
      height: 2px;
      background: repeating-linear-gradient(
        90deg,
        rgba(255, 255, 255, 0.06) 0 8px,
        transparent 8px 26px
      );
    }

    /* Ambient scene props anchored on the floor */
    .props-layer {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 22px;
      height: 44px;
      pointer-events: none;
    }

    .prop {
      position: absolute;
      bottom: 0;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.55));
      pointer-events: auto;
      cursor: pointer;
    }

    .prop svg {
      display: block;
      image-rendering: pixelated;
    }

    .prop-coffee { left: 6%; }
    .prop-plant { left: 24%; }
    .prop-laptop { right: 20%; }
    .prop-server { right: 7%; }

    .steam {
      position: absolute;
      top: -10px;
      left: 50%;
      font-size: 11px;
      color: rgba(248, 250, 252, 0.72);
      transform: translateX(-50%);
      animation: steamRise 2.2s ease-in-out infinite;
    }

    .stage-root.is-night .steam {
      color: rgba(254, 243, 199, 0.92);
    }

    @keyframes steamRise {
      0%, 100% { opacity: 0.2; transform: translateX(-50%) translateY(3px); }
      50% { opacity: 0.95; transform: translateX(-40%) translateY(-6px); }
    }

    .laptop-glow {
      position: absolute;
      inset: -6px -10px 6px -10px;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(0, 240, 255, 0.28) 0%, transparent 70%);
      opacity: 0.35;
      pointer-events: none;
      transition: opacity 240ms ease;
    }

    .stage-root.is-typing .laptop-glow,
    .stage-root.is-ai-busy .laptop-glow {
      opacity: 1;
      animation: pulseGlow 0.9s ease-in-out infinite alternate;
    }

    @keyframes pulseGlow {
      from { transform: scale(0.9); opacity: 0.65; }
      to { transform: scale(1.18); opacity: 1; }
    }

    .server-led {
      position: absolute;
      top: 10px;
      right: 7px;
      width: 4px;
      height: 4px;
      background: #00ff88;
      box-shadow: 0 0 6px #00ff88;
      animation: ledBlink 1.8s steps(2, end) infinite;
    }

    .stage-root.is-ai-busy .server-led {
      background: #00f0ff;
      box-shadow: 0 0 8px #00f0ff;
      animation-duration: 0.35s;
    }

    @keyframes ledBlink {
      0%, 100% { opacity: 0.35; }
      50% { opacity: 1; }
    }

    /* Actors walking layer */
    .actors-layer {
      position: absolute;
      inset: 0 0 22px 0;
      overflow: hidden;
      pointer-events: none;
    }

    .actor {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 52px;
      height: 52px;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      pointer-events: auto;
      cursor: pointer;
      will-change: transform, left;
      transform-origin: center bottom;
      filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.58));
      transition: filter 160ms ease;
      z-index: 5;
    }

    .actor:hover {
      filter: drop-shadow(0 0 12px var(--c-accent, #00ff88)) drop-shadow(0 4px 8px rgba(0, 0, 0, 0.6));
      z-index: 25;
    }

    .actor-sprite {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      transform-origin: center bottom;
    }

    .actor-sprite svg {
      display: block;
      image-rendering: pixelated;
    }

    .actor.anim-bob .actor-sprite { animation: aBob 1.1s steps(2, end) infinite; }
    .actor.anim-walk .actor-sprite { animation: aWalk 0.44s steps(2, end) infinite; }
    .actor.anim-run .actor-sprite { animation: aWalk 0.24s steps(2, end) infinite; }
    .actor.anim-sleep .actor-sprite { animation: aSleep 2.8s ease-in-out infinite; }
    .actor.anim-jump .actor-sprite { animation: aJump 0.56s cubic-bezier(0.22, 1, 0.36, 1) 1; }
    .actor.is-frozen .actor-sprite { animation: none !important; opacity: 0.72; }

    @keyframes aBob {
      0%, 100% { transform: translateY(0) scaleX(var(--dir, 1)); }
      50% { transform: translateY(-3px) scaleX(var(--dir, 1)); }
    }

    @keyframes aWalk {
      0%, 100% { transform: translateY(0) rotate(0deg) scaleX(var(--dir, 1)); }
      50% { transform: translateY(-5px) rotate(2deg) scaleX(var(--dir, 1)); }
    }

    @keyframes aSleep {
      0%, 100% { transform: scaleY(1) scaleX(var(--dir, 1)); }
      50% { transform: scaleY(0.92) scaleX(calc(var(--dir, 1) * 1.04)); }
    }

    @keyframes aJump {
      0% { transform: translateY(0) scaleY(0.86) scaleX(var(--dir, 1)); }
      40% { transform: translateY(-28px) scaleY(1.1) scaleX(var(--dir, 1)); }
      72% { transform: translateY(-3px) scaleY(0.93) scaleX(var(--dir, 1)); }
      100% { transform: translateY(0) scaleY(1) scaleX(var(--dir, 1)); }
    }

    .actor-shadow {
      position: absolute;
      bottom: -2px;
      left: 50%;
      width: 30px;
      height: 5px;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.45);
      transform: translateX(-50%);
      pointer-events: none;
      z-index: -1;
    }

    .actor-tag {
      position: absolute;
      top: -12px;
      left: 50%;
      transform: translateX(-50%);
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: var(--c-accent, #00ff88);
      text-transform: uppercase;
      white-space: nowrap;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
      opacity: 0;
      transition: opacity 150ms ease;
      pointer-events: none;
    }

    .actor.is-familiar .actor-tag {
      opacity: 0.9;
    }

    .actor-bubble {
      position: absolute;
      bottom: calc(100% + 10px);
      left: 50%;
      transform: translateX(-50%) translateY(4px);
      white-space: nowrap;
      background: rgba(8, 12, 22, 0.95);
      border: 1px solid var(--c-accent, rgba(0, 255, 136, 0.55));
      color: var(--text-primary);
      font-size: 10.5px;
      font-weight: 600;
      padding: 3px 9px;
      border-radius: 8px;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.55);
      opacity: 0;
      pointer-events: none;
      transition: opacity 180ms ease, transform 180ms ease;
      z-index: 40;
    }

    .actor-bubble::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 50%;
      transform: translateX(-50%);
      border: 5px solid transparent;
      border-top-color: var(--c-accent, rgba(0, 255, 136, 0.55));
    }

    .actor-bubble.is-visible {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    .particle {
      position: absolute;
      font-size: 12px;
      font-weight: 700;
      pointer-events: none;
      z-index: 35;
      text-shadow: 0 0 8px rgba(0, 0, 0, 0.8);
      animation: particleUp 1.05s ease-out forwards;
    }

    @keyframes particleUp {
      0% { opacity: 1; transform: translate(0, 0) scale(0.9); }
      100% { opacity: 0; transform: translate(var(--dx, 0px), -34px) scale(1.15); }
    }

    .snack {
      position: absolute;
      bottom: 4px;
      width: 16px;
      height: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      font-weight: 800;
      color: #facc15;
      text-shadow: 0 0 10px rgba(250, 204, 21, 0.85);
      pointer-events: none;
      z-index: 10;
      animation: snackDrop 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    @keyframes snackDrop {
      0% { transform: translate(-50%, -60px) scale(0.7); opacity: 0.4; }
      70% { transform: translate(-50%, 2px) scale(1.1); opacity: 1; }
      100% { transform: translate(-50%, 0) scale(1); opacity: 1; }
    }

    /* Subtle floating HUD controls (top-right, calm until hovered) */
    .stage-hud {
      position: absolute;
      top: 8px;
      right: 10px;
      display: flex;
      align-items: center;
      gap: 6px;
      z-index: 50;
      opacity: 0.52;
      transition: opacity 200ms ease;
    }

    .stage-root:hover .stage-hud,
    .stage-hud:focus-within {
      opacity: 1;
    }

    .hud-chip {
      appearance: none;
      background: rgba(10, 14, 24, 0.82);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: var(--text-secondary);
      border-radius: 999px;
      padding: 3px 9px;
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      backdrop-filter: blur(8px);
      transition: color 140ms ease, border-color 140ms ease, transform 140ms ease;
    }

    .hud-chip:hover {
      color: var(--text-primary);
      border-color: rgba(var(--horizon-rgb), 0.55);
      transform: translateY(-1px);
    }

    .hud-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: rgb(var(--horizon-rgb));
      box-shadow: 0 0 7px rgb(var(--horizon-rgb));
    }

    .status-hint {
      position: absolute;
      top: 10px;
      left: 12px;
      font-size: 10px;
      color: rgba(148, 163, 184, 0.65);
      pointer-events: none;
      z-index: 20;
    }

    .stage-off {
      position: absolute;
      inset: 0;
      display: none;
      align-items: center;
      justify-content: center;
      gap: 10px;
      font-size: 12px;
      color: var(--text-secondary);
      background: rgba(6, 8, 13, 0.92);
      z-index: 60;
    }

    .stage-off.is-visible {
      display: flex;
    }

    @media (max-width: 520px) {
      .prop-plant, .prop-server { display: none; }
      .status-hint { display: none; }
    }

    @media (prefers-reduced-motion: reduce) {
      .star, .steam, .laptop-glow, .server-led, .actor-sprite, .particle {
        animation: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="stage-root" id="stage-root">
    <div class="stars" id="stars"></div>
    <svg class="moon" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="4" y="1" width="4" height="1" fill="#fef3c7"/>
      <rect x="2" y="2" width="4" height="1" fill="#fef3c7"/>
      <rect x="1" y="3" width="3" height="2" fill="#fef3c7"/>
      <rect x="1" y="5" width="2" height="3" fill="#fde68a"/>
      <rect x="2" y="8" width="3" height="1" fill="#fde68a"/>
      <rect x="3" y="9" width="5" height="1" fill="#fef3c7"/>
      <rect x="7" y="8" width="3" height="1" fill="#fef3c7"/>
      <rect x="9" y="7" width="1" height="1" fill="#fef3c7"/>
    </svg>
    <div class="skyline"></div>

    <div class="status-hint" id="status-hint">Click the floor to toss a snack · click a buddy to pet</div>

    <div class="stage-hud" id="stage-hud">
      <button type="button" class="hud-chip" id="btn-cycle" title="Cycle lead companion">
        <span class="hud-dot"></span>
        <span id="hud-label">Kafgir Stage</span>
      </button>
      <button type="button" class="hud-chip" id="btn-snack" title="Toss a code snack">✦ Snack</button>
      <button type="button" class="hud-chip" id="btn-pick" title="Pick companion or mode">⋯ Pick</button>
    </div>

    <div class="props-layer" id="props-layer">
      <div class="prop prop-coffee" id="prop-coffee" title="Coffee break?">
        <span class="steam">~</span>
        <svg viewBox="0 0 12 12" width="26" height="26" shape-rendering="crispEdges" aria-hidden="true">
          <rect x="2" y="4" width="7" height="7" fill="#e2e8f0"/>
          <rect x="3" y="5" width="5" height="5" fill="#78350f"/>
          <rect x="9" y="5" width="2" height="1" fill="#e2e8f0"/>
          <rect x="10" y="6" width="1" height="3" fill="#e2e8f0"/>
          <rect x="9" y="9" width="2" height="1" fill="#e2e8f0"/>
          <rect x="1" y="10" width="9" height="1" fill="#94a3b8"/>
        </svg>
      </div>

      <div class="prop prop-plant" id="prop-plant" title="Desk cactus">
        <svg viewBox="0 0 12 12" width="28" height="28" shape-rendering="crispEdges" aria-hidden="true">
          <rect x="5" y="1" width="2" height="6" fill="#22c55e"/>
          <rect x="3" y="3" width="2" height="2" fill="#16a34a"/>
          <rect x="7" y="4" width="2" height="2" fill="#16a34a"/>
          <rect x="4" y="2" width="1" height="4" fill="#4ade80"/>
          <rect x="3" y="7" width="6" height="1" fill="#c2410c"/>
          <rect x="4" y="8" width="4" height="3" fill="#9a3412"/>
          <rect x="3" y="11" width="6" height="1" fill="#7c2d12"/>
        </svg>
      </div>

      <div class="prop prop-laptop" id="prop-laptop" title="Coding station">
        <div class="laptop-glow"></div>
        <svg viewBox="0 0 14 12" width="34" height="30" shape-rendering="crispEdges" aria-hidden="true">
          <rect x="2" y="2" width="10" height="7" fill="#334155"/>
          <rect x="3" y="3" width="8" height="5" fill="#0f172a"/>
          <rect x="4" y="4" width="3" height="1" fill="#00ff88"/>
          <rect x="4" y="6" width="5" height="1" fill="#00f0ff"/>
          <rect x="1" y="9" width="12" height="2" fill="#64748b"/>
          <rect x="0" y="10" width="14" height="1" fill="#94a3b8"/>
        </svg>
      </div>

      <div class="prop prop-server" id="prop-server" title="AI cluster">
        <span class="server-led"></span>
        <svg viewBox="0 0 12 14" width="28" height="34" shape-rendering="crispEdges" aria-hidden="true">
          <rect x="2" y="1" width="8" height="12" fill="#1e293b"/>
          <rect x="3" y="2" width="6" height="3" fill="#0f172a"/>
          <rect x="3" y="6" width="6" height="3" fill="#0f172a"/>
          <rect x="3" y="10" width="6" height="2" fill="#0f172a"/>
          <rect x="4" y="3" width="2" height="1" fill="#4285f4"/>
          <rect x="4" y="7" width="3" height="1" fill="#d97757"/>
          <rect x="4" y="11" width="4" height="1" fill="#00ff88"/>
        </svg>
      </div>
    </div>

    <div class="actors-layer" id="actors-layer"></div>
    <div class="ground"></div>

    <div class="stage-off" id="stage-off">
      <span>Companions are hidden for the Stage.</span>
      <button type="button" class="hud-chip" id="btn-enable-stage">Pick Mode</button>
    </div>
  </div>

  <script>
    let state = ${safeState};
    const COMPANION_DATA = ${buildCompanionClientPayload()};
    const CODE_GLYPHS = ['{}', '0x1', ';', '</>', '[]', '=>', '++'];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const vscode = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : { postMessage: () => {} };

    class ChiptuneSynth {
      constructor() { this.ctx = null; }
      chirp(pitch = 1) {
        if (state && state.soundEnabled === false) return;
        if (typeof AudioContext === 'undefined' && typeof webkitAudioContext === 'undefined') return;
        if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const now = this.ctx.currentTime;
        const base = 440 * Math.max(0.7, Math.min(1.8, pitch));
        [base, base * 1.25].forEach((freq, i) => {
          const t = now + i * 0.045;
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
          osc.stop(t + 0.1);
        });
      }
    }
    const synth = new ChiptuneSynth();

    function renderPixelSvg(id, frameName, size) {
      const meta = COMPANION_DATA.roster[id] || COMPANION_DATA.roster.cat;
      const rows = meta.frames[frameName] || meta.frames.idle0;
      const h = rows.length;
      const w = (rows[0] || '').length || 12;
      let out = '';
      for (let y = 0; y < h; y++) {
        const row = rows[y];
        let x = 0;
        while (x < row.length) {
          const ch = row[x];
          const color = meta.palette[ch];
          if (ch === '.' || !color) { x++; continue; }
          let span = 1;
          while (x + span < row.length && row[x + span] === ch) span++;
          out += '<rect x="' + x + '" y="' + y + '" width="' + span + '" height="1" fill="' + color + '"/>';
          x += span;
        }
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + size + '" height="' + size + '" shape-rendering="crispEdges" aria-hidden="true">' + out + '</svg>';
    }

    function pickRand(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    class StagePlayground {
      constructor() {
        this.root = document.getElementById('stage-root');
        this.layer = document.getElementById('actors-layer');
        this.starsEl = document.getElementById('stars');
        this.hudLabel = document.getElementById('hud-label');
        this.statusHint = document.getElementById('status-hint');
        this.stageOff = document.getElementById('stage-off');

        this.actors = [];
        this.snack = null;
        this.compState = null;
        this.lastSig = '';
        this.frameToggle = 0;
        this.lastStepAt = 0;
        this.loopId = null;
        this.pointerX = 0;
        this.lastWellnessTick = 0;
        this.lastSwitchSeen = 0;
        this.cameo = null;
        this.nextCameoAt = Date.now() + 25000;
        this.nextGlyphAt = Date.now() + 4500;
        this.nextGreetAt = Date.now() + 7000;

        this.seedStars();
        this.bindEvents();
        this.update(state);
      }

      seedStars() {
        let html = '';
        for (let i = 0; i < 36; i++) {
          const left = ((i * 37) % 98) + 1;
          const top = ((i * 23) % 72) + 4;
          const delay = ((i * 0.41) % 3.4).toFixed(2);
          const cls = i % 6 === 0 ? 'star lg' : 'star';
          html += '<span class="' + cls + '" style="left:' + left + '%;top:' + top + '%;animation-delay:' + delay + 's"></span>';
        }
        this.starsEl.innerHTML = html;
      }

      bindEvents() {
        window.addEventListener('pointermove', (e) => { this.pointerX = e.clientX; }, { passive: true });
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) this.stopLoop();
          else this.startLoop();
        });
        reduceMotion.addEventListener?.('change', () => this.refreshFrames());

        document.getElementById('btn-cycle').addEventListener('click', (e) => {
          e.stopPropagation();
          synth.chirp(1.2);
          vscode.postMessage({ type: 'cycleCompanion' });
        });
        document.getElementById('btn-pick').addEventListener('click', (e) => {
          e.stopPropagation();
          vscode.postMessage({ type: 'pickCompanion' });
        });
        document.getElementById('btn-enable-stage').addEventListener('click', (e) => {
          e.stopPropagation();
          vscode.postMessage({ type: 'pickCompanion' });
        });
        document.getElementById('btn-snack').addEventListener('click', (e) => {
          e.stopPropagation();
          const w = Math.max(120, this.layer.clientWidth);
          this.dropSnack(80 + Math.random() * (w - 160));
        });

        // Click anywhere on the floor/sky to toss a snack
        this.root.addEventListener('click', (e) => {
          if (e.target.closest('.actor') || e.target.closest('.stage-hud') || e.target.closest('.prop')) return;
          this.dropSnack(e.clientX);
        });

        // Prop clicks
        document.getElementById('prop-coffee').addEventListener('click', (e) => {
          e.stopPropagation();
          synth.chirp(1.0);
          this.spawnAt(e.clientX, this.layer.clientHeight - 28, '☕', '#fbbf24');
        });
        document.getElementById('prop-laptop').addEventListener('click', (e) => {
          e.stopPropagation();
          synth.chirp(1.3);
          this.spawnAt(e.clientX, this.layer.clientHeight - 30, '</>', '#00f0ff');
        });
        document.getElementById('prop-plant').addEventListener('click', (e) => {
          e.stopPropagation();
          synth.chirp(1.15);
          this.spawnAt(e.clientX, this.layer.clientHeight - 26, '♥', '#4ade80');
        });
        document.getElementById('prop-server').addEventListener('click', (e) => {
          e.stopPropagation();
          synth.chirp(0.95);
          this.spawnAt(e.clientX, this.layer.clientHeight - 34, '0x1', '#c084fc');
        });
      }

      getSpriteSize() {
        const h = this.layer.clientHeight || 160;
        if (h < 100) return 38;
        if (h < 145) return 44;
        return 50;
      }

      getDefaultState() {
        const busy = [];
        if (state?.skills) {
          ['openai', 'gemini', 'claude'].forEach((p) => {
            const rep = state.skills[p];
            if ((rep?.busySessions || 0) > 0 || rep?.sessions?.some((s) => s.busy)) busy.push(p);
          });
        }
        return {
          settings: { mode: 'all', character: 'auto', maxPets: 3, frequency: 'normal', typingReactive: true, speechBubbles: true },
          activeCharacter: 'cat',
          mood: 'active',
          typingRate: 0,
          isLateNight: new Date().getHours() >= 23 || new Date().getHours() < 5,
          sessionMinutes: 0,
          wellnessTick: 0,
          busyProviders: busy,
          quotaAlert: 'healthy',
          statusText: busy.length ? (busy[0].toUpperCase() + ' is working!') : 'Chilling on stage'
        };
      }

      isStageEnabled() {
        const m = this.compState?.settings?.mode || 'all';
        return m === 'all' || m === 'stage';
      }

      update(nextState) {
        if (nextState) state = nextState;
        const incoming = state?.companions || this.getDefaultState();
        const prev = this.compState;
        this.compState = incoming;

        const enabled = this.isStageEnabled();
        this.stageOff.classList.toggle('is-visible', !enabled);
        if (!enabled) {
          this.stopLoop();
          return;
        }

        // Atmosphere classes
        this.root.classList.toggle('is-night', !!incoming.isLateNight);
        this.root.classList.toggle('is-typing', incoming.mood === 'typing');
        this.root.classList.toggle('is-warning', incoming.quotaAlert === 'warning' && incoming.mood !== 'typing');
        this.root.classList.toggle('is-critical', incoming.quotaAlert === 'critical');
        this.root.classList.toggle('is-ai-busy', (incoming.busyProviders || []).length > 0);

        const lead = COMPANION_DATA.roster[incoming.activeCharacter] || COMPANION_DATA.roster.cat;
        const count = Math.max(1, incoming.settings.maxPets || 3);
        this.hudLabel.textContent = lead.name + (count > 1 ? ' + Squad' : '') + (incoming.mood === 'sleepy' || incoming.mood === 'frozen' ? ' zZ' : '');
        if (this.statusHint) {
          this.statusHint.textContent = incoming.statusText || 'Click the floor to toss a snack';
        }

        this.syncSquad();

        if (incoming.wellnessTick > this.lastWellnessTick) {
          this.lastWellnessTick = incoming.wellnessTick;
          if (incoming.settings.speechBubbles && this.actors[0]) {
            const pool = incoming.isLateNight ? COMPANION_DATA.lateNightQuips : COMPANION_DATA.wellnessQuips;
            this.showBubble(this.actors[0], pickRand(pool), 4500);
          }
        }
        if (incoming.lastSwitchAt && incoming.lastSwitchAt !== this.lastSwitchSeen) {
          this.lastSwitchSeen = incoming.lastSwitchAt;
          this.celebrateAll(pickRand(COMPANION_DATA.celebrateQuips));
        }
        if (prev && (prev.mood === 'sleepy' || prev.mood === 'frozen') && incoming.mood === 'active') {
          this.actors.forEach((a) => this.jump(a));
        }

        this.refreshFrames();
        if (incoming.mood === 'frozen') this.stopLoop();
        else this.startLoop();
      }

      handleEvent(payload) {
        if (!payload || !this.isStageEnabled()) return;
        if (payload.kind === 'celebrate') {
          this.celebrateAll(payload.text || pickRand(COMPANION_DATA.celebrateQuips));
        } else if (payload.kind === 'cycle') {
          this.actors.forEach((a) => {
            this.jump(a);
            this.spawnParticles(a, ['✦', '♪']);
          });
        } else if (payload.kind === 'wellness' && this.actors[0] && this.compState?.settings?.speechBubbles) {
          this.showBubble(this.actors[0], payload.text || pickRand(COMPANION_DATA.wellnessQuips), 4500);
        }
      }

      syncSquad() {
        const activeId = this.compState.activeCharacter;
        const maxPets = Math.max(1, Math.min(6, this.compState.settings.maxPets || 3));
        const ids = [activeId];
        const busy = this.compState.busyProviders || [];

        // Busy AI familiars join the stage automatically
        const familiarSet = new Set();
        busy.forEach((p) => {
          const fid = COMPANION_DATA.providerFamiliar[p];
          if (fid) {
            familiarSet.add(fid);
            if (!ids.includes(fid) && ids.length < maxPets + 2) ids.push(fid);
          }
        });

        // Fill remaining squad slots with varied buddies
        const others = COMPANION_DATA.ids.filter((id) => !ids.includes(id));
        const baseIdx = COMPANION_DATA.ids.indexOf(activeId);
        let step = 0;
        while (ids.length < maxPets && step < others.length) {
          ids.push(others[(baseIdx + step * 3 + 1) % others.length]);
          step++;
        }

        if (this.cameo && !ids.includes(this.cameo.id)) ids.push(this.cameo.id);

        const sig = ids.join(',') + '|' + Array.from(familiarSet).join(',');
        if (sig === this.lastSig) return;
        this.lastSig = sig;

        // Preserve positions for existing actors so updates feel seamless
        const prevMap = new Map(this.actors.map((a) => [a.id, a]));
        const nextActors = [];
        const stageW = Math.max(240, this.layer.clientWidth || 900);

        ids.forEach((id, i) => {
          const existing = prevMap.get(id);
          if (existing) {
            existing.isFamiliar = familiarSet.has(id);
            existing.el.classList.toggle('is-familiar', existing.isFamiliar);
            nextActors.push(existing);
            prevMap.delete(id);
          } else {
            const x = this.cameo && id === this.cameo.id
              ? (Math.random() < 0.5 ? -36 : stageW - 12)
              : Math.min(stageW - 60, Math.max(24, ((i + 0.5) / ids.length) * (stageW - 80) + 16));
            nextActors.push(this.createActor(id, x, i, familiarSet.has(id)));
          }
        });

        prevMap.forEach((a) => a.el.remove());
        this.actors = nextActors;
      }

      createActor(id, startX, index, isFamiliar) {
        const meta = COMPANION_DATA.roster[id] || COMPANION_DATA.roster.cat;
        const size = this.getSpriteSize();
        const el = document.createElement('div');
        el.className = 'actor anim-walk' + (isFamiliar ? ' is-familiar' : '');
        el.style.setProperty('--c-accent', meta.accent);
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('aria-label', meta.name);

        const tag = document.createElement('div');
        tag.className = 'actor-tag';
        tag.textContent = meta.provider === 'openai' ? 'CODEX' : meta.provider === 'gemini' ? 'AGY' : meta.provider === 'claude' ? 'CLAUDE' : meta.name;

        const bubble = document.createElement('div');
        bubble.className = 'actor-bubble';

        const sprite = document.createElement('div');
        sprite.className = 'actor-sprite';
        sprite.innerHTML = renderPixelSvg(id, 'idle0', size);

        const shadow = document.createElement('div');
        shadow.className = 'actor-shadow';

        el.appendChild(bubble);
        el.appendChild(tag);
        el.appendChild(sprite);
        el.appendChild(shadow);
        this.layer.appendChild(el);

        const actor = {
          id,
          meta,
          el,
          sprite,
          bubble,
          size,
          isFamiliar,
          x: startX,
          dir: index % 2 === 0 ? 1 : -1,
          speed: 32 + (index % 3) * 10,
          moving: true,
          pauseUntil: 0,
          bubbleTimer: null,
          jumpTimer: null
        };

        el.style.left = actor.x + 'px';
        el.style.setProperty('--dir', String(actor.dir));

        const pet = (e) => {
          e?.stopPropagation();
          synth.chirp(meta.pitchOffset || 1.0);
          this.jump(actor);
          this.spawnParticles(actor, ['♥', '✦', '♪']);
          if (this.compState?.settings?.speechBubbles !== false) {
            const quip = this.compState?.isLateNight && Math.random() < 0.3
              ? pickRand(COMPANION_DATA.lateNightQuips)
              : pickRand(meta.quips);
            this.showBubble(actor, quip, 3000);
          }
          vscode.postMessage({ type: 'companionInteract', payload: { id } });
        };

        el.addEventListener('click', pet);
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pet(); } });
        el.addEventListener('pointerenter', () => {
          const rect = el.getBoundingClientRect();
          actor.el.style.setProperty('--dir', this.pointerX < rect.left + rect.width / 2 ? '-1' : '1');
          const msg = actor.isFamiliar
            ? (meta.provider === 'claude' ? 'Claude is working!' : meta.provider === 'gemini' ? 'AntiGravity is working!' : 'Codex is working!')
            : (this.compState?.mood === 'typing' ? meta.name + ' · typing fast!' : this.compState?.mood === 'sleepy' ? meta.name + ' · napping zZ' : meta.name);
          this.showBubble(actor, msg, 0, true);
        });
        el.addEventListener('pointerleave', () => {
          actor.el.style.setProperty('--dir', String(actor.dir));
          if (!actor.bubbleTimer) actor.bubble.classList.remove('is-visible');
        });

        return actor;
      }

      dropSnack(clientX) {
        if (!this.isStageEnabled()) return;
        const rect = this.layer.getBoundingClientRect();
        const x = Math.max(24, Math.min(rect.width - 24, clientX - rect.left));
        if (this.snack?.el) this.snack.el.remove();
        const el = document.createElement('div');
        el.className = 'snack';
        el.textContent = pickRand(['✦', '{}', '★', '☕']);
        el.style.left = x + 'px';
        this.layer.appendChild(el);
        this.snack = { x, el, until: Date.now() + 9000 };
        synth.chirp(1.45);
        this.actors.forEach((a) => {
          a.pauseUntil = 0;
          a.moving = true;
          a.dir = x >= a.x + 26 ? 1 : -1;
          a.el.style.setProperty('--dir', String(a.dir));
        });
      }

      showBubble(actor, text, durationMs = 2800, hoverOnly = false) {
        actor.bubble.textContent = text;
        actor.bubble.classList.add('is-visible');
        if (hoverOnly) return;
        clearTimeout(actor.bubbleTimer);
        actor.bubbleTimer = setTimeout(() => {
          actor.bubble.classList.remove('is-visible');
          actor.bubbleTimer = null;
        }, durationMs);
      }

      spawnAt(clientX, y, sym, color) {
        if (reduceMotion.matches) return;
        const p = document.createElement('span');
        p.className = 'particle';
        p.textContent = sym;
        p.style.color = color || '#00ff88';
        p.style.left = Math.max(8, clientX - 6) + 'px';
        p.style.top = Math.max(12, y - 10) + 'px';
        p.style.setProperty('--dx', ((Math.random() - 0.5) * 28).toFixed(0) + 'px');
        this.layer.appendChild(p);
        setTimeout(() => p.remove(), 1100);
      }

      spawnParticles(actor, symbols) {
        if (reduceMotion.matches) return;
        symbols.forEach((sym, i) => {
          const p = document.createElement('span');
          p.className = 'particle';
          p.textContent = sym;
          p.style.color = actor.meta.accent;
          p.style.left = (actor.x + 20) + 'px';
          p.style.bottom = '46px';
          p.style.setProperty('--dx', ((i - (symbols.length - 1) / 2) * 18) + 'px');
          this.layer.appendChild(p);
          setTimeout(() => p.remove(), 1100);
        });
      }

      jump(actor) {
        if (reduceMotion.matches) return;
        actor.el.classList.remove('anim-jump');
        void actor.el.offsetWidth;
        actor.el.classList.add('anim-jump');
        actor.sprite.innerHTML = renderPixelSvg(actor.id, 'happy', actor.size);
        clearTimeout(actor.jumpTimer);
        actor.jumpTimer = setTimeout(() => {
          actor.el.classList.remove('anim-jump');
          actor.jumpTimer = null;
          this.refreshFrames();
        }, 580);
      }

      celebrateAll(text) {
        this.actors.forEach((a, i) => {
          this.jump(a);
          this.spawnParticles(a, ['✦', '♥', '★']);
          if (i === 0 && this.compState?.settings?.speechBubbles !== false) {
            this.showBubble(a, text, 3200);
          }
        });
      }

      refreshFrames() {
        const mood = this.compState?.mood || 'active';
        const frozen = mood === 'frozen' || reduceMotion.matches;
        const size = this.getSpriteSize();
        this.actors.forEach((a) => {
          a.size = size;
          a.el.classList.toggle('is-frozen', frozen);
          if (a.jumpTimer) return;
          a.el.classList.remove('anim-bob', 'anim-walk', 'anim-run', 'anim-sleep');
          if (mood === 'sleepy' || mood === 'frozen') {
            a.el.classList.add('anim-sleep');
            a.sprite.innerHTML = renderPixelSvg(a.id, 'sleep', size);
          } else if (this.snack) {
            a.el.classList.add('anim-run');
            a.sprite.innerHTML = renderPixelSvg(a.id, this.frameToggle ? 'walk1' : 'walk0', size);
          } else if (mood === 'typing') {
            a.el.classList.add('anim-run');
            a.sprite.innerHTML = renderPixelSvg(a.id, this.frameToggle ? 'walk1' : 'walk0', size);
          } else if (a.moving && !frozen) {
            a.el.classList.add('anim-walk');
            a.sprite.innerHTML = renderPixelSvg(a.id, this.frameToggle ? 'walk1' : 'walk0', size);
          } else {
            a.el.classList.add('anim-bob');
            a.sprite.innerHTML = renderPixelSvg(a.id, this.frameToggle ? 'idle1' : 'idle0', size);
          }
        });
      }

      startLoop() {
        if (this.loopId || document.hidden || !this.isStageEnabled()) return;
        this.lastStepAt = performance.now();
        const tick = (now) => {
          const dt = Math.min(0.1, (now - this.lastStepAt) / 1000);
          this.lastStepAt = now;
          this.step(now, dt);
          this.loopId = requestAnimationFrame(tick);
        };
        this.loopId = requestAnimationFrame(tick);
      }

      stopLoop() {
        if (this.loopId) {
          cancelAnimationFrame(this.loopId);
          this.loopId = null;
        }
      }

      step(now, dt) {
        if (!this.compState || this.compState.mood === 'frozen' || reduceMotion.matches) return;
        const mood = this.compState.mood;
        const freq = this.compState.settings.frequency || 'normal';
        const wall = Date.now();
        const stageW = Math.max(200, this.layer.clientWidth || 900);
        const maxX = stageW - 56;

        const frameMs = this.snack ? 190 : mood === 'typing' ? 230 : mood === 'sleepy' ? 920 : 420;
        const nextToggle = Math.floor(now / frameMs) % 2;
        if (nextToggle !== this.frameToggle) {
          this.frameToggle = nextToggle;
          this.refreshFrames();
        }

        // Expire snack if ignored
        if (this.snack && wall > this.snack.until) {
          this.snack.el.remove();
          this.snack = null;
        }

        // Cameo visitor strolls in periodically
        const cameoGap = freq === 'lively' ? 24000 : freq === 'calm' ? 85000 : 46000;
        if (this.cameo && wall > this.cameo.until) {
          this.cameo = null;
          this.nextCameoAt = wall + cameoGap;
          this.syncSquad();
        } else if (!this.cameo && wall > this.nextCameoAt && mood !== 'sleepy') {
          const pool = COMPANION_DATA.ids.filter((id) => !this.actors.some((a) => a.id === id));
          if (pool.length) {
            this.cameo = { id: pickRand(pool), until: wall + 16000 };
            this.syncSquad();
          }
        }

        // Move companions end-to-end across the ENTIRE bottom panel
        const speedMult = this.snack ? 2.15 : mood === 'typing' ? 1.5 : freq === 'lively' ? 1.3 : freq === 'calm' ? 0.72 : 1.0;
        if (mood !== 'sleepy') {
          for (const a of this.actors) {
            if (this.snack) {
              const target = this.snack.x - 26;
              const diff = target - a.x;
              if (Math.abs(diff) < 16) {
                const sx = this.snack.x;
                this.snack.el.remove();
                this.snack = null;
                this.jump(a);
                this.spawnParticles(a, ['✦', '♥', '+1']);
                synth.chirp(a.meta.pitchOffset || 1.15);
                if (this.compState.settings.speechBubbles) this.showBubble(a, 'nom nom! +XP', 2200);
                this.spawnAt(sx, this.layer.clientHeight - 24, '★', '#facc15');
                continue;
              }
              a.dir = diff >= 0 ? 1 : -1;
              a.el.style.setProperty('--dir', String(a.dir));
              a.x += a.dir * a.speed * speedMult * dt;
              a.moving = true;
            } else {
              if (wall < a.pauseUntil) { a.moving = false; continue; }
              if (!a.moving) {
                a.moving = true;
                if (Math.random() < 0.35) a.dir = -a.dir;
                a.el.style.setProperty('--dir', String(a.dir));
              }
              a.x += a.dir * a.speed * speedMult * dt;
              if (a.x <= 8) {
                a.x = 8; a.dir = 1; a.el.style.setProperty('--dir', '1');
                a.pauseUntil = wall + 1200 + Math.random() * 2000; a.moving = false;
              } else if (a.x >= maxX) {
                a.x = maxX; a.dir = -1; a.el.style.setProperty('--dir', '-1');
                a.pauseUntil = wall + 1200 + Math.random() * 2000; a.moving = false;
              } else if (Math.random() < 0.0022) {
                a.pauseUntil = wall + 1500 + Math.random() * 3200; a.moving = false;
              }
            }
            a.el.style.left = a.x.toFixed(1) + 'px';
          }

          // Friendly greeting when two companions pass each other
          if (wall > this.nextGreetAt && this.actors.length >= 2) {
            for (let i = 0; i < this.actors.length; i++) {
              for (let j = i + 1; j < this.actors.length; j++) {
                if (Math.abs(this.actors[i].x - this.actors[j].x) < 28) {
                  this.nextGreetAt = wall + 9000 + Math.random() * 6000;
                  this.spawnParticles(this.actors[i], ['♥']);
                  break;
                }
              }
            }
          }
        }

        // Ambient floating code firefly
        if (wall > this.nextGlyphAt && this.actors.length && mood !== 'sleepy') {
          const gap = mood === 'typing' ? 1800 : freq === 'lively' ? 4200 : 8000;
          this.nextGlyphAt = wall + gap + Math.random() * 2000;
          this.spawnParticles(pickRand(this.actors), [pickRand(CODE_GLYPHS)]);
        }
      }
    }

    const stage = new StagePlayground();
    window.addEventListener('message', (event) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === 'telemetryUpdate') stage.update(msg.payload);
      else if (msg.type === 'companionEvent') stage.handleEvent(msg.payload);
      else if (msg.type === 'switchSuccess') stage.handleEvent({ kind: 'celebrate' });
    });
    vscode.postMessage({ type: 'ready' });
  </script>
</body>
</html>`;
}
