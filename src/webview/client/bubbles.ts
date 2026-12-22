import type { TelemetryState } from '../../types';
import { reduceMotion } from './dom';

/** Remaining % → hue: 0 = red, ~45 = amber, 142 = green. */
export function toneHue(rem: number): number {
  const r = Math.max(0, Math.min(100, rem));
  return r <= 50 ? (r / 50) * 45 : 45 + ((r - 50) / 50) * 97;
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = (v) => Math.max(0, Math.min(1, v));

interface Bubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  speed: number;
  wobble: number;
  drift: number;
  hueJitter: number;
}

/**
 * Calm: bubbles drift up and fade. Working: they are drawn into an intake at the top centre,
 * speeding up, stretching and shrinking as they go in. "flow" (0…1) blends between the two, so
 * starting and stopping are eased; it surges when the agent produces output and ebbs in between.
 */
export class BubbleField {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  hue: number;
  targetHue: number;
  energy: number;
  busy: boolean;
  lastOutputAt: number;
  expiresAt: number;
  flow: number;
  gulp: number;
  known: boolean;
  visible: boolean;
  bubbles: Bubble[];
  frame: number;
  lastTick: number;
  /** From the kafgir.fieryIntensity setting; 0 keeps the bubbles still. */
  liveliness = 1;
  w = 0;
  h = 0;
  dpr = 0;

  constructor(canvasId: string) {
    this.canvas = document.getElementById(canvasId) as HTMLCanvasElement;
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

  spawn(anywhere: boolean): Bubble {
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
  setQuota(rem: number | null) {
    this.known = rem !== null && rem !== undefined;
    const r = this.known ? rem : 100;
    this.targetHue = this.known ? toneHue(r) : 215;
    this.energy = this.known ? 0.15 + (1 - r / 100) * 0.85 : 0.1;
    this.kick();
  }

  setIntensity(level: TelemetryState['fieryIntensity']) {
    this.liveliness = { minimal: 0, calm: 0.55, adaptive: 1, hyper: 1.6 }[level] ?? 1;
  }

  setActivity(busy: boolean, quietMs: number, ttlMs: number) {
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
    if (!this.visible || document.hidden || reduceMotion.matches || !this.liveliness) {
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
      this.move(dt * this.liveliness);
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
