import { Growth, OutfitId } from '../types';

/** How companions grow: XP for finished turns, levels, and the outfits those unlock. */

export const NEW_GROWTH: Growth = { xp: 0, turns: 0, streak: 0, bestStreak: 0, lastDay: '', outfit: 'auto' };

export interface Outfit {
  id: OutfitId;
  name: string;
  /** Either a level, or a run of days in a row. */
  level?: number;
  streak?: number;
}
/** In the order they usually unlock; "auto" wears the last one earned. */
export const OUTFITS: Outfit[] = [
  { id: 'beanie', name: 'Beanie', level: 2 },
  { id: 'cap', name: 'Cap', level: 3 },
  { id: 'party', name: 'Party hat', streak: 3 },
  { id: 'headphones', name: 'Headphones', level: 5 },
  { id: 'wizard', name: 'Wizard hat', level: 8 },
  { id: 'halo', name: 'Halo', streak: 7 },
  { id: 'crown', name: 'Crown', level: 12 }
];

/** XP needed to reach a level: 0, 50, 150, 300, 500… */
export const xpForLevel = (level: number): number => 25 * level * (level - 1);

export function levelOf(xp: number): { level: number; into: number; needed: number } {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return { level, into: xp - xpForLevel(level), needed: xpForLevel(level + 1) - xpForLevel(level) };
}

export const isUnlocked = (o: Outfit, g: Growth): boolean =>
  o.level !== undefined ? levelOf(g.xp).level >= o.level : g.bestStreak >= o.streak!;

/** What is worn right now, or undefined for nothing. */
export function wornOutfit(g: Growth | undefined): OutfitId | undefined {
  if (!g || g.outfit === 'none') return undefined;
  const unlocked = OUTFITS.filter((o) => isUnlocked(o, g));
  return (unlocked.find((o) => o.id === g.outfit) ?? unlocked.at(-1))?.id;
}

export const unlockText = (o: Outfit): string => (o.level !== undefined ? `Level ${o.level}` : `${o.streak}-day streak`);

const pad = (n: number): string => String(n).padStart(2, '0');
export const localDate = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayBefore = (d: Date): string => localDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));

/** The streak as it stands today: it's kept until a whole day goes by without a finished turn. */
export const currentStreak = (g: Growth, now = new Date()): number =>
  g.lastDay === localDate(now) || g.lastDay === dayBefore(now) ? g.streak : 0;

/** 10 XP for a finished turn, up to 20 more for a long one, and a bonus for the day's first. */
export function award(g: Growth, tookMs: number, now = new Date()): Growth {
  const today = localDate(now);
  const first = g.lastDay !== today;
  const streak = first ? currentStreak(g, now) + 1 : g.streak;
  const xp = 10 + Math.min(20, Math.floor(tookMs / 60_000)) + (first ? 5 * Math.min(streak, 7) : 0);
  return { ...g, xp: g.xp + xp, turns: g.turns + 1, streak, bestStreak: Math.max(g.bestStreak, streak), lastDay: today };
}

/** What a step up brought, in words; undefined when nothing was reached. */
export function milestone(before: Growth, after: Growth): string | undefined {
  const level = levelOf(after.xp).level;
  const won = OUTFITS.filter((o) => isUnlocked(o, after) && !isUnlocked(o, before)).map((o) => o.name);
  const up = level > levelOf(before.xp).level ? `Level ${level}!` : '';
  return [up, won.length ? `New: ${won.join(' + ')}` : ''].filter(Boolean).join(' ') || undefined;
}
