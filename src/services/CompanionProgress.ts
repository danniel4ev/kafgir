import * as fs from 'fs';
import { award, milestone, NEW_GROWTH, OUTFITS } from '../shared/progress';
import { Growth } from '../types';
import { parseJson, readText, writeFileAtomic } from './auth/fsUtil';
import { Claims } from './Claims';
import { TurnEvent } from './TurnNotifier';

/** Windows notice the same finished turn within a few seconds of each other. */
const SAME_TURN_MS = 20_000;

/** What companions have earned, shared by every window through one small file. */
export class CompanionProgress {
  private cached: { mtime: number; growth: Growth } = { mtime: -1, growth: NEW_GROWTH };

  constructor(private file: string, private claims: Claims) {}

  public get(): Growth {
    let mtime = 0;
    try {
      mtime = fs.statSync(this.file).mtimeMs;
    } catch {
      /* nothing earned yet */
    }
    if (mtime !== this.cached.mtime) this.cached = { mtime, growth: clean(parseJson(readText(this.file))) };
    return this.cached.growth;
  }

  /** Counts a finished turn, in one window only. Returns what it unlocked, if anything. */
  public async finished(e: TurnEvent, now = Date.now()): Promise<string | undefined> {
    if (e.kind !== 'done' || !this.claims.takeFor(`xp:${e.provider}:${e.id}`, SAME_TURN_MS, now)) return undefined;
    const before = this.get();
    const after = award(before, e.tookMs, new Date(now));
    await this.save(after);
    return milestone(before, after);
  }

  public async wear(outfit: Growth['outfit']): Promise<void> {
    await this.save({ ...this.get(), outfit });
  }

  private async save(growth: Growth): Promise<void> {
    await writeFileAtomic(this.file, JSON.stringify(growth, null, 2));
    this.cached.mtime = -1;
  }
}

/** The file can be edited or damaged; anything unusable falls back to a fresh start for that part. */
function clean(raw: any): Growth {
  const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const known = ['auto', 'none', ...OUTFITS.map((o) => o.id)];
  return {
    xp: Math.min(count(raw?.xp), 10_000_000),
    turns: count(raw?.turns),
    streak: count(raw?.streak),
    bestStreak: count(raw?.bestStreak),
    lastDay: typeof raw?.lastDay === 'string' ? raw.lastDay : '',
    outfit: known.includes(raw?.outfit) ? raw.outfit : 'auto'
  };
}
