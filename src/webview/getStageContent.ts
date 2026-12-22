import { bootScripts, createNonce, cspMeta, PageAssets } from './page';

/** The Stage in the bottom panel, where the companions walk about. */
export function getStageContent(initialStateJson: string, assets: PageAssets): string {
  const nonce = createNonce();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  ${cspMeta(nonce, assets)}
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kafgir Stage</title>
  <link rel="stylesheet" href="${assets.style}">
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

    <div class="status-hint" id="status-hint">Click the floor to toss a snack · click a companion to pet it</div>

    <div class="stage-hud" id="stage-hud">
      <button type="button" class="hud-chip" id="btn-cycle" title="Next companion">
        <span class="hud-dot"></span>
        <span id="hud-label">Kafgir Stage</span>
      </button>
      <button type="button" class="hud-chip hud-level" id="btn-outfit" title="Pick an outfit" hidden></button>
      <button type="button" class="hud-chip" id="btn-snack" title="Toss a snack">Snack</button>
      <button type="button" class="hud-chip" id="btn-pick" title="Pick a companion, or where they appear">Pick</button>
    </div>

    <div class="props-layer" id="props-layer">
      <div class="prop prop-pot" id="prop-pot" title="Rice is on">
        <span class="steam">~</span>
        <svg viewBox="0 0 12 12" width="26" height="26" shape-rendering="crispEdges" aria-hidden="true">
          <rect x="8" y="0" width="1" height="4" fill="#bfae99"/>
          <rect x="3" y="3" width="6" height="1" fill="#f8efe1"/>
          <rect x="2" y="4" width="8" height="1" fill="#f6d98f"/>
          <rect x="1" y="5" width="10" height="1" fill="#e6a06e"/>
          <rect x="2" y="6" width="8" height="5" fill="#c97f4f"/>
          <rect x="3" y="7" width="1" height="3" fill="#e6a06e"/>
          <rect x="0" y="6" width="2" height="1" fill="#8d5230"/>
          <rect x="10" y="6" width="2" height="1" fill="#8d5230"/>
          <rect x="3" y="11" width="6" height="1" fill="#8d5230"/>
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

      <div class="prop prop-laptop" id="prop-laptop" title="Laptop">
        <div class="laptop-glow"></div>
        <svg viewBox="0 0 14 12" width="34" height="30" shape-rendering="crispEdges" aria-hidden="true">
          <rect x="2" y="2" width="10" height="7" fill="#334155"/>
          <rect x="3" y="3" width="8" height="5" fill="#0f172a"/>
          <rect x="4" y="4" width="3" height="1" fill="#86d492"/>
          <rect x="4" y="6" width="5" height="1" fill="#4fcabd"/>
          <rect x="1" y="9" width="12" height="2" fill="#64748b"/>
          <rect x="0" y="10" width="14" height="1" fill="#94a3b8"/>
        </svg>
      </div>

      <div class="prop prop-server" id="prop-server" title="Server">
        <span class="server-led"></span>
        <svg viewBox="0 0 12 14" width="28" height="34" shape-rendering="crispEdges" aria-hidden="true">
          <rect x="2" y="1" width="8" height="12" fill="#1e293b"/>
          <rect x="3" y="2" width="6" height="3" fill="#0f172a"/>
          <rect x="3" y="6" width="6" height="3" fill="#0f172a"/>
          <rect x="3" y="10" width="6" height="2" fill="#0f172a"/>
          <rect x="4" y="3" width="2" height="1" fill="#4285f4"/>
          <rect x="4" y="7" width="3" height="1" fill="#d97757"/>
          <rect x="4" y="11" width="4" height="1" fill="#86d492"/>
        </svg>
      </div>
    </div>

    <div class="actors-layer" id="actors-layer"></div>
    <div class="ground"></div>

    <div class="stage-off" id="stage-off">
      <span>Companions are turned off here.</span>
      <button type="button" class="hud-chip" id="btn-enable-stage">Show Them</button>
    </div>
  </div>

  ${bootScripts(nonce, assets, initialStateJson)}
</body>
</html>`;
}
