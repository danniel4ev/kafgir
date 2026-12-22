import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Every VS Code window runs its own Kafgir. A claim is a marker file only one of them can create,
 * so something worth saying is said once and not once per window.
 */
export class Claims {
  constructor(private dir: string) {}

  /** True for the first caller only, until `release`. */
  public take(key: string): boolean {
    try {
      fs.mkdirSync(this.dir, { recursive: true, mode: 0o700 });
      fs.writeFileSync(this.file(key), '', { flag: 'wx', mode: 0o600 });
      return true;
    } catch {
      return false;
    }
  }

  public release(key: string): void {
    fs.rmSync(this.file(key), { force: true });
  }

  /** True for the first caller within about `ms`. */
  public takeFor(key: string, ms: number, now = Date.now()): boolean {
    const slot = Math.floor(now / ms);
    this.release(`${key}@${slot - 2}`);
    return !fs.existsSync(this.file(`${key}@${slot - 1}`)) && this.take(`${key}@${slot}`);
  }

  /** Clears markers nobody can still be waiting on. */
  public prune(olderThanMs: number): void {
    try {
      for (const f of fs.readdirSync(this.dir)) {
        const p = path.join(this.dir, f);
        if (Date.now() - fs.statSync(p).mtimeMs > olderThanMs) fs.rmSync(p, { force: true });
      }
    } catch {
      /* nothing claimed yet */
    }
  }

  private file(key: string): string {
    return path.join(this.dir, crypto.createHash('sha256').update(key).digest('hex').slice(0, 24));
  }
}
