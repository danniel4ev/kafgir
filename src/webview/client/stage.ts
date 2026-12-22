import type { AIProvider, AgentTurn, CompanionId, CompanionState, TelemetryState } from '../../types';
import { TOOL_NAME } from '../../shared/forecast';
import { isTired } from '../../shared/planner';
import { currentStreak, levelOf, wornOutfit } from '../../shared/progress';
import {
  CELEBRATE_QUIPS,
  COMPANION_IDS,
  COMPANION_PROVIDER_FAMILIAR,
  COMPANION_ROSTER,
  LATE_NIGHT_QUIPS,
  WELLNESS_QUIPS
} from '../companions';
import { reduceMotion, setText } from './dom';
import { boot, vscode } from './host';
import { Sprite } from './sprite';

let state = boot.state as TelemetryState;
const CODE_GLYPHS = ['{}', '0x1', ';', '</>', '[]', '=>', '++'];

const PROVIDERS: AIProvider[] = ['openai', 'gemini', 'claude'];
/** More agents than this are counted, not drawn. */
const MAX_AGENTS = 6;
/** How long an agent stays to celebrate a finished turn. */
const DONE_MS = 7000;
/** Raised hands keep this far apart, so their name plates can be read. */
const ELBOW_ROOM = 118;

/** An agent session on the Stage: one character per project being worked on. */
interface Agent {
  key: string;
  provider: AIProvider;
  id: string;
  project: string;
  label: string;
  state: 'working' | 'waiting' | 'done';
  waitingFor?: string;
  until?: number;
}

const waitText = (a: Agent) =>
  a.waitingFor === 'permission prompt' ? 'needs your approval' : a.waitingFor === 'input needed' ? 'has a question' : 'is waiting for you';
const agentText = (a: Agent) =>
  `${TOOL_NAME[a.provider]} ${a.state === 'done' ? 'is done' : a.state === 'waiting' ? waitText(a) : 'is working'}`;

function agentOf(provider: AIProvider, t: AgentTurn): Agent {
  const project = t.cwd?.split(/[\\/]/).filter(Boolean).pop() || t.label;
  return { key: `${provider}:${t.id}`, provider, id: t.id, project, label: t.label, state: t.state === 'waiting' ? 'waiting' : 'working', waitingFor: t.waitingFor };
}

class ChiptuneSynth {
  private ctx: AudioContext | null = null;

  chirp(pitch = 1) {
    if (state && state.soundEnabled === false) return;
    if (typeof AudioContext === 'undefined') return;
    if (!this.ctx) this.ctx = new AudioContext();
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

function pickRand(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

class StagePlayground {
  root: HTMLElement;
  layer: HTMLElement;
  starsEl: HTMLElement;
  hudLabel: HTMLElement;
  statusHint: HTMLElement;
  stageOff: HTMLElement;
  actors: any[];
  agents = new Map<string, Agent>();
  hiddenAgents = 0;
  outfitBtn: HTMLElement;
  snack: any;
  compState: CompanionState | null;
  lastSig: string;
  frameToggle: number;
  lastStepAt: number;
  loopId: number | null;
  pointerX: number;
  lastWellnessTick: number;
  lastSwitchSeen: number;
  cameo: any;
  nextCameoAt: number;
  nextGlyphAt: number;
  nextGreetAt: number;

  constructor() {
    this.root = document.getElementById('stage-root');
    this.layer = document.getElementById('actors-layer');
    this.starsEl = document.getElementById('stars');
    this.hudLabel = document.getElementById('hud-label');
    this.statusHint = document.getElementById('status-hint');
    this.stageOff = document.getElementById('stage-off');
    this.outfitBtn = document.getElementById('btn-outfit');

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
    this.outfitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      vscode.postMessage({ type: 'pickOutfit' });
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
      if ((e.target as Element).closest('.actor, .stage-hud, .prop')) return;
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

  getDefaultState(): CompanionState {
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

    const lead = COMPANION_ROSTER[incoming.activeCharacter] || COMPANION_ROSTER.cat;
    const count = Math.max(1, incoming.settings.maxPets || 3);
    setText(this.hudLabel, lead.name + (count > 1 ? ' + Squad' : '') + (incoming.mood === 'sleepy' || incoming.mood === 'frozen' ? ' zZ' : ''));
    const growth = incoming.growth;
    this.outfitBtn.hidden = !growth;
    if (growth) {
      const { level, into, needed } = levelOf(growth.xp);
      const streak = currentStreak(growth);
      setText(this.outfitBtn, `Lv ${level}` + (streak > 1 ? ` · ${streak}-day streak` : ''));
      this.outfitBtn.style.setProperty('--xp', String(into / needed));
      this.outfitBtn.title = `${into} of ${needed} XP to level ${level + 1}. Click to pick an outfit.`;
    }
    this.syncAgents();
    const waiting = [...this.agents.values()].filter((a) => a.state === 'waiting');
    setText(
      this.statusHint,
      waiting.length
        ? `${TOOL_NAME[waiting[0].provider]} ${waitText(waiting[0])} in ${waiting[0].project}` + (waiting.length > 1 ? `, and ${waiting.length - 1} more` : '')
        : (incoming.statusText || 'Click the floor to toss a snack') + (this.hiddenAgents ? ` (+${this.hiddenAgents} more agents)` : '')
    );

    this.syncSquad();

    if (incoming.wellnessTick > this.lastWellnessTick) {
      this.lastWellnessTick = incoming.wellnessTick;
      if (incoming.settings.speechBubbles && this.actors[0]) {
        const pool = incoming.isLateNight ? LATE_NIGHT_QUIPS : WELLNESS_QUIPS;
        this.showBubble(this.actors[0], pickRand(pool), 4500);
      }
    }
    if (incoming.lastSwitchAt && incoming.lastSwitchAt !== this.lastSwitchSeen) {
      this.lastSwitchSeen = incoming.lastSwitchAt;
      this.celebrateAll(pickRand(CELEBRATE_QUIPS));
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
    if (payload.kind === 'levelUp') {
      synth.chirp(1.5);
      this.celebrateAll(payload.text);
    } else if (payload.kind === 'celebrate') {
      this.celebrateAll(payload.text || pickRand(CELEBRATE_QUIPS));
    } else if (payload.kind === 'cycle') {
      this.actors.forEach((a) => {
        this.jump(a);
        this.spawnParticles(a, ['✦', '♪']);
      });
    } else if (payload.kind === 'wellness' && this.actors[0] && this.compState?.settings?.speechBubbles) {
      this.showBubble(this.actors[0], payload.text || pickRand(WELLNESS_QUIPS), 4500);
    }
  }

  /** Who is on stage for the agents: everyone working or waiting, and briefly whoever just finished. */
  syncAgents() {
    const now = Date.now();
    const next = new Map<string, Agent>();
    for (const p of PROVIDERS) {
      for (const t of state?.skills?.[p]?.turns ?? []) {
        const a = agentOf(p, t);
        const before = this.agents.get(a.key);
        if (t.state === 'working' || t.state === 'waiting') next.set(a.key, a);
        else if (t.state === 'idle' && before?.state === 'done' && before.until > now) next.set(a.key, before);
        else if (t.state === 'idle' && before && before.state !== 'done') {
          next.set(a.key, { ...before, state: 'done', until: now + DONE_MS });
          // The Stage may be still by then, with no step to notice the time is up.
          setTimeout(() => this.isStageEnabled() && (this.syncAgents(), this.syncSquad(), this.refreshFrames()), DONE_MS + 50);
        }
      }
    }
    const rank = { waiting: 0, working: 1, done: 2 };
    const sorted = [...next.values()].sort((a, b) => rank[a.state] - rank[b.state] || a.key.localeCompare(b.key));
    this.hiddenAgents = Math.max(0, sorted.length - MAX_AGENTS);
    this.agents = new Map(sorted.slice(0, MAX_AGENTS).map((a) => [a.key, a]));
  }

  syncSquad() {
    const activeId = this.compState.activeCharacter;
    const maxPets = Math.max(1, Math.min(6, this.compState.settings.maxPets || 3));
    const ids = [activeId];
    const busy = this.compState.busyProviders || [];

    // Busy AI familiars join the stage automatically
    const familiarSet = new Set();
    const shown = new Set([...this.agents.values()].map((a) => a.provider));
    // A tool whose sessions can't be told apart gets one character for all of them.
    busy.filter((p) => !shown.has(p)).forEach((p) => {
      const fid = COMPANION_PROVIDER_FAMILIAR[p];
      if (fid) {
        familiarSet.add(fid);
        if (!ids.includes(fid) && ids.length < maxPets + 2) ids.push(fid);
      }
    });

    // Fill remaining squad slots with varied buddies
    const others = COMPANION_IDS.filter((id) => !ids.includes(id) && !(shown.size && COMPANION_ROSTER[id].provider));
    const baseIdx = COMPANION_IDS.indexOf(activeId);
    let step = 0;
    while (ids.length < maxPets && step < others.length) {
      ids.push(others[(baseIdx + step * 3 + 1) % others.length]);
      step++;
    }

    if (this.cameo && !ids.includes(this.cameo.id)) ids.push(this.cameo.id);

    const agents = [...this.agents.values()];
    const sig = JSON.stringify([ids, [...familiarSet], agents]);
    if (sig === this.lastSig) return;
    this.lastSig = sig;

    // Preserve positions for existing actors so updates feel seamless
    const prevMap = new Map<string, any>(this.actors.map((a) => [a.id, a]));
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

    agents.forEach((agent, i) => {
      let actor = prevMap.get(agent.key);
      prevMap.delete(agent.key);
      if (!actor) {
        const x = 24 + ((i + 0.5) / agents.length) * (stageW - 100);
        actor = this.createActor(COMPANION_PROVIDER_FAMILIAR[agent.provider], x, i, false, agent);
      }
      this.applyAgent(actor, agent, nextActors);
      nextActors.push(actor);
    });

    prevMap.forEach((a) => a.el.remove());
    this.actors = nextActors;
  }

  applyAgent(actor, agent: Agent, others: any[]) {
    const before = actor.agent.state;
    const isNew = !actor.placed;
    actor.placed = true;
    actor.agent = agent;
    actor.tag.textContent = agent.project;
    actor.el.classList.toggle('is-waiting', agent.state === 'waiting');
    actor.el.classList.toggle('is-done', agent.state === 'done');
    actor.el.setAttribute('aria-label', `${agentText(agent)} in ${agent.project}. Go there.`);
    if (agent.state === before && !isNew) return;
    if (agent.state === 'waiting') {
      const maxX = Math.max(60, this.layer.clientWidth - 90);
      const taken = others.filter((o) => o.agent?.state === 'waiting').map((o) => o.x);
      const free = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5]
        .map((n) => actor.x + n * ELBOW_ROOM)
        .find((x) => x >= 34 && x <= maxX && taken.every((t) => Math.abs(t - x) >= ELBOW_ROOM - 8));
      actor.x = free ?? Math.min(maxX, Math.max(34, actor.x));
      actor.el.style.left = actor.x + 'px';
      if (!isNew) synth.chirp(1.3);
    } else if (agent.state === 'done') {
      this.jump(actor);
      this.spawnParticles(actor, ['✦', '★', '✦']);
      if (this.compState.settings.speechBubbles) this.showBubble(actor, 'Done!', DONE_MS - 1500);
    }
  }

  createActor(id: CompanionId, startX: number, index: number, isFamiliar: boolean, agent?: Agent) {
    const meta = COMPANION_ROSTER[id] || COMPANION_ROSTER.cat;
    const size = this.getSpriteSize();
    const el = document.createElement('div');
    el.className = 'actor anim-walk' + (isFamiliar ? ' is-familiar' : '') + (agent ? ' is-agent' : '');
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

    const shadow = document.createElement('div');
    shadow.className = 'actor-shadow';

    if (agent) {
      const hand = document.createElement('div');
      hand.className = 'actor-hand';
      hand.textContent = '✋';
      hand.setAttribute('aria-hidden', 'true');
      el.appendChild(hand);
    }
    el.appendChild(bubble);
    el.appendChild(tag);
    el.appendChild(sprite);
    el.appendChild(shadow);
    this.layer.appendChild(el);

    const actor = {
      id: agent?.key ?? id,
      agent,
      placed: false,
      tag,
      meta,
      el,
      sprite: new Sprite(sprite, id, size),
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

    const pet = (e?: Event) => {
      e?.stopPropagation();
      if (actor.agent) {
        synth.chirp(1.2);
        vscode.postMessage({ type: 'openProject', payload: { provider: actor.agent.provider, id: actor.agent.id } });
        return;
      }
      synth.chirp(meta.pitchOffset || 1.0);
      this.jump(actor);
      this.spawnParticles(actor, ['♥', '✦', '♪']);
      if (this.compState?.settings?.speechBubbles !== false) {
        const quip = this.compState?.isLateNight && Math.random() < 0.3
          ? pickRand(LATE_NIGHT_QUIPS)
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
      const about = actor.agent;
      const msg = about
        ? agentText(about) + (about.label !== about.project ? ` on “${about.label.slice(0, 40)}”` : '') + ' · click to go there'
        : actor.isFamiliar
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
    this.actors.filter((a) => !a.agent).forEach((a) => {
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
    actor.sprite.show('happy');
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
    const outfit = wornOutfit(this.compState?.growth);
    const tired = Object.fromEntries(PROVIDERS.map((p) => [p, isTired(state?.profiles ?? [], p)]));
    this.actors.forEach((a) => {
      a.size = size;
      a.sprite.resize(size);
      a.sprite.dress(a.id === this.compState?.activeCharacter ? outfit : undefined);
      const provider = a.agent?.provider ?? a.meta.provider;
      a.tired = provider ? tired[provider] : this.compState?.quotaAlert === 'critical';
      a.el.classList.toggle('is-tired', a.tired);
      a.el.classList.toggle('is-frozen', frozen && (!a.agent || reduceMotion.matches));
      if (a.jumpTimer) return;
      a.el.classList.remove('anim-bob', 'anim-walk', 'anim-run', 'anim-sleep');
      if (a.agent) {
        const running = a.agent.state === 'working';
        a.el.classList.add(running ? 'anim-run' : 'anim-bob');
        a.sprite.show(a.agent.state === 'done' ? 'happy' : running ? (this.frameToggle ? 'walk1' : 'walk0') : this.frameToggle ? 'idle1' : 'idle0');
      } else if (mood === 'sleepy' || mood === 'frozen') {
        a.el.classList.add('anim-sleep');
        a.sprite.show('sleep');
      } else if (this.snack) {
        a.el.classList.add('anim-run');
        a.sprite.show(this.frameToggle ? 'walk1' : 'walk0');
      } else if (mood === 'typing') {
        a.el.classList.add('anim-run');
        a.sprite.show(this.frameToggle ? 'walk1' : 'walk0');
      } else if (a.moving && !frozen) {
        a.el.classList.add('anim-walk');
        a.sprite.show(this.frameToggle ? 'walk1' : 'walk0');
      } else {
        a.el.classList.add('anim-bob');
        a.sprite.show(this.frameToggle ? 'idle1' : 'idle0');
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
      const pool = COMPANION_IDS.filter((id) => !this.actors.some((a) => a.id === id));
      if (pool.length) {
        this.cameo = { id: pickRand(pool), until: wall + 16000 };
        this.syncSquad();
      }
    }

    // Move companions end-to-end across the ENTIRE bottom panel
    const speedMult = this.snack ? 2.15 : mood === 'typing' ? 1.5 : freq === 'lively' ? 1.3 : freq === 'calm' ? 0.72 : 1.0;
    if (mood !== 'sleepy') {
      for (const a of this.actors) {
        if (a.agent && a.agent.state !== 'working') continue;
        const pace = a.speed * speedMult * (a.tired ? 0.45 : 1);
        if (this.snack && !a.agent) {
          const target = this.snack.x - 26;
          const diff = target - a.x;
          if (Math.abs(diff) < 16) {
            const sx = this.snack.x;
            this.snack.el.remove();
            this.snack = null;
            this.jump(a);
            this.spawnParticles(a, ['✦', '♥', '+1']);
            synth.chirp(a.meta.pitchOffset || 1.15);
            if (this.compState.settings.speechBubbles) this.showBubble(a, 'nom nom!', 2200);
            this.spawnAt(sx, this.layer.clientHeight - 24, '★', '#facc15');
            continue;
          }
          a.dir = diff >= 0 ? 1 : -1;
          a.el.style.setProperty('--dir', String(a.dir));
          a.x += a.dir * pace * dt;
          a.moving = true;
        } else {
          if (wall < a.pauseUntil) { a.moving = false; continue; }
          if (!a.moving) {
            a.moving = true;
            if (Math.random() < 0.35) a.dir = -a.dir;
            a.el.style.setProperty('--dir', String(a.dir));
          }
          a.x += a.dir * pace * dt;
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
      const who = pickRand(this.actors);
      this.spawnParticles(who, [who.tired ? '💧' : pickRand(CODE_GLYPHS)]);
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
