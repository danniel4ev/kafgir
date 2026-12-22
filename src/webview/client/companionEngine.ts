import type { AIProvider, CompanionSettings, CompanionState } from '../../types';
import { isTired } from '../../shared/planner';
import { wornOutfit } from '../../shared/progress';
import { COMPANION_PROVIDER_FAMILIAR, COMPANION_ROSTER } from '../companions';
import { reduceMotion } from './dom';
import { vscode } from './host';
import { Sprite } from './sprite';
import type { SoundSynth } from './synth';

const MINI_WONDER_GLYPHS = ['?', '...', '{}', '0x1', ';', '♪', '✦', '[]'];
const MINI_BUSY_GLYPHS = ['⚡', '</>', '++', '0xF', '★'];
const MINI_CARD_BUDDIES = {
  openai: ['cat', 'knight', 'jumper'],
  gemini: ['axolotl', 'slime', 'duck'],
  claude: ['fox', 'shiba', 'ghostie', 'invader']
};

function pickMini(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export class CompanionEngine {
  tracks: Record<AIProvider, HTMLElement>;
  groups: Record<AIProvider, any[]>;
  busy: Record<AIProvider, boolean>;
  compState: Pick<CompanionState, 'mood'> & { settings: Partial<CompanionSettings> };
  tired: Record<AIProvider, boolean> = { openai: false, gemini: false, claude: false };
  frameToggle: number;
  loopId: number | null;
  lastStepAt: number;
  pointerX: number;
  built: boolean;

  constructor(private synth: SoundSynth) {
    this.tracks = {
      openai: document.getElementById('perch-openai'),
      gemini: document.getElementById('perch-gemini'),
      claude: document.getElementById('perch-claude')
    };
    this.groups = { openai: [], gemini: [], claude: [] };
    this.busy = { openai: false, gemini: false, claude: false };
    this.compState = null;
    this.frameToggle = 0;
    this.loopId = null;
    this.lastStepAt = 0;
    this.pointerX = 0;
    this.built = false;

    window.addEventListener('pointermove', (e) => { this.pointerX = e.clientX; }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stopLoop();
      else this.syncLoop();
    });
    reduceMotion.addEventListener?.('change', () => {
      this.refreshAll();
      this.syncLoop();
    });
  }

  isPerchesEnabled() {
    const mode = this.compState?.settings?.mode || 'all';
    return mode === 'all' || mode === 'perches';
  }

  setBusy(provider, busy) {
    if (this.busy[provider] === busy) return;
    this.busy[provider] = busy;
    this.groups[provider].forEach((a) => this.refreshActor(a));
  }

  setAnim(actor, name) {
    ['anim-bob', 'anim-walk', 'anim-typing', 'anim-sleep'].forEach((c) => actor.el.classList.toggle(c, c === name));
  }

  update(nextState) {
    this.compState = nextState?.companions || {
      settings: { mode: 'all', speechBubbles: true },
      mood: 'active'
    };

    if (!this.isPerchesEnabled()) {
      ['openai', 'gemini', 'claude'].forEach((p) => {
        if (this.tracks[p]) this.tracks[p].innerHTML = '';
        this.groups[p] = [];
      });
      this.built = false;
      this.stopLoop();
      return;
    }

    if (!this.built) {
      this.buildTracks();
      this.built = true;
    }

    const outfit = wornOutfit(nextState?.companions?.growth);
    ['openai', 'gemini', 'claude'].forEach((p) => {
      this.tired[p] = isTired(nextState?.profiles ?? [], p as AIProvider);
      this.groups[p].forEach((a) => {
        a.el.classList.toggle('is-tired', this.tired[p]);
        if (a.isPrimary) a.sprite.dress(outfit);
      });
    });

    this.refreshAll();
    this.syncLoop();
  }

  buildTracks() {
    const now = Date.now();
    ['openai', 'gemini', 'claude'].forEach((p, pi) => {
      const track = this.tracks[p];
      if (!track) return;
      track.innerHTML = '';
      const famId = COMPANION_PROVIDER_FAMILIAR[p];
      const buddyPool = MINI_CARD_BUDDIES[p] || ['cat'];
      const cast = [famId, buddyPool[0]];
      const trackW = Math.max(120, track.clientWidth || 260);

      this.groups[p] = cast.map((id, i) => {
        const meta = COMPANION_ROSTER[id] || COMPANION_ROSTER.cat;
        const size = i === 0 ? 22 : 19;
        const el = document.createElement('div');
        el.className = 'companion-actor anim-walk';
        el.style.width = (size + 2) + 'px';
        el.style.height = (size + 2) + 'px';
        el.style.setProperty('--c-accent', meta.accent);
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.setAttribute('aria-label', meta.name);

        const bubble = document.createElement('div');
        bubble.className = 'companion-bubble';
        const sprite = document.createElement('div');
        sprite.className = 'companion-sprite';

        el.appendChild(bubble);
        el.appendChild(sprite);
        track.appendChild(el);

        const startX = i === 0 ? Math.min(trackW - 28, Math.round(trackW * 0.65)) : Math.max(6, Math.round(trackW * 0.18));
        const actor = {
          id,
          provider: p,
          meta,
          size,
          isPrimary: i === 0,
          track,
          el,
          sprite: new Sprite(sprite, id, size),
          bubble,
          x: startX,
          dir: i === 0 ? -1 : 1,
          speed: i === 0 ? 15 : 11,
          state: 'walk', // walk | wonder | sleep
          stateUntil: now + 3500 + (pi * 1200) + (i * 1800),
          nextGlyphAt: now + 3500 + Math.random() * 5000 + (pi * 900),
          bubbleTimer: null,
          jumpTimer: null
        };

        el.style.transform = 'translate3d(' + actor.x + 'px, 0, 0)';
        el.style.setProperty('--dir', String(actor.dir));

        const interact = (e?: Event) => {
          e?.stopPropagation();
          this.synth.playCompanionChirp(meta.pitchOffset || 1.15);
          this.jump(actor);
          this.spawnGlyph(actor, pickMini(['♥', '✦', '♪']));
          if (this.compState?.settings?.speechBubbles !== false) {
            const msg = this.busy[p]
              ? (p === 'openai' ? 'Codex working!' : p === 'gemini' ? 'AGY working!' : 'Claude working!')
              : pickMini(meta.quips);
            this.showBubble(actor, msg, 2200);
          }
          vscode.postMessage({ type: 'companionInteract', payload: { id } });
        };

        el.addEventListener('click', interact);
        el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); interact(); } });
        el.addEventListener('pointerenter', () => {
          const rect = el.getBoundingClientRect();
          actor.el.style.setProperty('--dir', this.pointerX < rect.left + rect.width / 2 ? '-1' : '1');
          const txt = this.busy[p]
            ? meta.name + (this.tired[p] ? ' · working, but nearly out of quota' : ' · working!')
            : this.tired[p]
            ? meta.name + ' · worn out: quota is low'
            : actor.state === 'wonder'
            ? meta.name + ' · wondering…'
            : actor.state === 'sleep' || this.compState?.mood === 'sleepy'
            ? meta.name + ' · napping zZ'
            : meta.name;
          this.showBubble(actor, txt, 0, true);
        });
        el.addEventListener('pointerleave', () => {
          actor.el.style.setProperty('--dir', String(actor.dir));
          if (!actor.bubbleTimer) actor.bubble.classList.remove('is-visible');
        });

        return actor;
      });
    });
  }

  handleEvent(payload) {
    if (!payload || !this.isPerchesEnabled()) return;
    if (['celebrate', 'cycle', 'levelUp'].includes(payload.kind)) {
      ['openai', 'gemini', 'claude'].forEach((p) => {
        this.groups[p].forEach((a) => {
          this.jump(a);
          this.spawnGlyph(a, '✦');
        });
      });
    }
  }

  showBubble(actor, text, durationMs = 2000, hoverOnly = false) {
    actor.bubble.textContent = text;
    actor.bubble.classList.add('is-visible');
    if (hoverOnly) return;
    clearTimeout(actor.bubbleTimer);
    actor.bubbleTimer = setTimeout(() => {
      actor.bubble.classList.remove('is-visible');
      actor.bubbleTimer = null;
    }, durationMs);
  }

  spawnGlyph(actor, sym) {
    if (reduceMotion.matches) return;
    const p = document.createElement('span');
    p.className = 'companion-particle';
    p.textContent = sym;
    p.style.setProperty('--dx', ((Math.random() - 0.5) * 14).toFixed(0) + 'px');
    actor.el.appendChild(p);
    setTimeout(() => p.remove(), 940);
  }

  jump(actor) {
    if (reduceMotion.matches) return;
    actor.el.classList.remove('anim-jump');
    void actor.el.offsetWidth;
    actor.el.classList.add('anim-jump');
    actor.sprite.show('happy');
    clearTimeout(actor.jumpTimer);
    actor.jumpTimer = setTimeout(() => {
      actor.el.classList.remove('anim-jump');
      actor.jumpTimer = null;
      this.refreshActor(actor);
    }, 500);
  }

  refreshActor(actor) {
    const mood = this.compState?.mood || 'active';
    const isBusy = this.busy[actor.provider];
    const frozen = !isBusy && (mood === 'frozen' || reduceMotion.matches);
    actor.el.classList.toggle('is-frozen', frozen);
    if (actor.jumpTimer) return;

    if (isBusy) {
      this.setAnim(actor, 'anim-typing');
      actor.sprite.show(this.frameToggle ? 'walk1' : 'walk0');
    } else if (mood === 'sleepy' || mood === 'frozen' || actor.state === 'sleep') {
      this.setAnim(actor, 'anim-sleep');
      actor.sprite.show('sleep');
    } else if (actor.state === 'wonder') {
      this.setAnim(actor, 'anim-bob');
      actor.sprite.show(this.frameToggle ? 'idle1' : 'idle0');
    } else {
      this.setAnim(actor, 'anim-walk');
      actor.sprite.show(this.frameToggle ? 'walk1' : 'walk0');
    }
  }

  refreshAll() {
    ['openai', 'gemini', 'claude'].forEach((p) => {
      this.groups[p].forEach((a) => this.refreshActor(a));
    });
  }

  syncLoop() {
    const shouldRun = this.isPerchesEnabled() && !document.hidden && !reduceMotion.matches;
    if (!shouldRun) {
      this.stopLoop();
      return;
    }
    if (this.loopId) return;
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
    const wall = Date.now();
    const mood = this.compState?.mood || 'active';
    const hasBusy = this.busy.openai || this.busy.gemini || this.busy.claude;
    const frameMs = hasBusy ? 260 : 480;
    const nextToggle = Math.floor(now / frameMs) % 2;
    if (nextToggle !== this.frameToggle) {
      this.frameToggle = nextToggle;
      this.refreshAll();
    }

    ['openai', 'gemini', 'claude'].forEach((p) => {
      const track = this.tracks[p];
      if (!track || track.offsetParent === null) return;
      const trackW = track.clientWidth;
      if (trackW < 60) return;
      const isBusy = this.busy[p];
      const maxX = Math.max(8, trackW - 26);

      this.groups[p].forEach((a) => {
        if (!isBusy && (mood === 'frozen' || mood === 'sleepy')) {
          return;
        }

        // Pick a fresh mini behavior when timer ends
        if (wall >= a.stateUntil) {
          if (isBusy) {
            a.state = 'walk';
            a.stateUntil = wall + 2200 + Math.random() * 2000;
          } else {
            const roll = Math.random();
            if (roll < 0.34) {
              a.state = 'wonder';
              a.stateUntil = wall + 2200 + Math.random() * 2600;
              if (Math.random() < 0.65) this.spawnGlyph(a, pickMini(['?', '...', '👀']));
            } else if (roll < 0.44 && !a.isPrimary) {
              a.state = 'sleep';
              a.stateUntil = wall + 4500 + Math.random() * 4000;
            } else {
              a.state = 'walk';
              if (Math.random() < 0.4) a.dir = -a.dir;
              a.el.style.setProperty('--dir', String(a.dir));
              a.stateUntil = wall + 3200 + Math.random() * 4200;
            }
          }
          this.refreshActor(a);
        }

        // Patrol along the card top border
        if (a.state === 'walk' || isBusy) {
          const speedMult = (isBusy ? 1.85 : mood === 'typing' ? 1.35 : 1.0) * (this.tired[p] ? 0.45 : 1);
          a.x += a.dir * a.speed * speedMult * dt;
          if (a.x <= 2) {
            a.x = 2; a.dir = 1; a.el.style.setProperty('--dir', '1');
          } else if (a.x >= maxX) {
            a.x = maxX; a.dir = -1; a.el.style.setProperty('--dir', '-1');
          }
          a.el.style.transform = 'translate3d(' + a.x.toFixed(1) + 'px, 0, 0)';
        }

        // Occasional wandering / working mini glyphs
        if (wall >= a.nextGlyphAt) {
          a.nextGlyphAt = wall + (isBusy ? 2200 + Math.random() * 1800 : 7000 + Math.random() * 6000);
          const pool = this.tired[p] ? ['💧', '…'] : isBusy ? MINI_BUSY_GLYPHS : MINI_WONDER_GLYPHS;
          if (a.state !== 'sleep') this.spawnGlyph(a, pickMini(pool));
        }
      });
    });
  }
}
