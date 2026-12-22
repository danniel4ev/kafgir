import { CompanionId, OutfitId } from '../types';
import { CompanionMeta, COMPANION_ROSTER } from './companions';

interface Art {
  rows: string[];
  palette: Record<string, string>;
  /** Rows of the head it covers; negative floats above it. */
  sink: number;
}

export const OUTFIT_ART: Record<OutfitId, Art> = {
  beanie: { sink: 1, palette: { W: '#f8fafc', R: '#ef4444', D: '#b91c1c' }, rows: ['...WW...', '..RRRR..', '.RRRRRR.', 'DDDDDDDD'] },
  cap: { sink: 1, palette: { B: '#3b82f6', D: '#1d4ed8' }, rows: ['..BBBB....', '.BBBBBB...', '.BBBBBBDDD'] },
  party: { sink: 1, palette: { Y: '#fde047', P: '#ec4899', C: '#22d3ee' }, rows: ['...Y...', '...P...', '..PCP..', '..CPC..', '.PCPCP.'] },
  headphones: { sink: 3, palette: { K: '#e2e8f0', C: '#f43f5e' }, rows: ['..KKKKKK..', '.K......K.', 'CC......CC', 'CC......CC'] },
  wizard: { sink: 1, palette: { V: '#7c3aed', Y: '#fde047' }, rows: ['....VV..', '...VV...', '..VVYV..', '..YVVV..', 'VVVVVVVV'] },
  halo: { sink: -1, palette: { Y: '#fde047' }, rows: ['.YYYYYY.', 'Y......Y', '.YYYYYY.'] },
  crown: { sink: 1, palette: { Y: '#facc15', R: '#ef4444', B: '#38bdf8' }, rows: ['Y..Y..Y', 'YYYYYYY', 'YRYBYRY'] }
};

export interface PixelRun {
  x: number;
  y: number;
  width: number;
  fill: string;
}

/** Where a hat goes: the topmost stretch 3 or more pixels wide across the middle, which skips ears and antennas. */
function headOf(rows: string[]): { y: number; middle: number } {
  for (let y = 0; y < rows.length; y++) {
    const run = [...rows[y].matchAll(/[^.]{3,}/g)].find((m) => m.index! <= 5 && m.index! + m[0].length > 5);
    if (run) return { y, middle: run.index! + run[0].length / 2 };
  }
  return { y: 0, middle: 6 };
}

function runs(rows: string[], palette: Record<string, string>, dx = 0, dy = 0): PixelRun[] {
  return rows.flatMap((row, y) =>
    [...row.matchAll(/([^.])\1*/g)]
      .filter((m) => palette[m[1]])
      .map((m) => ({ x: m.index! + dx, y: y + dy, width: m[0].length, fill: palette[m[1]] }))
  );
}

/** A companion as rows of colour on its 12×12 grid. A hat can reach above it, into negative y. */
export function spriteRuns(id: CompanionId, frame: keyof CompanionMeta['frames'], outfit?: OutfitId): PixelRun[] {
  const meta = COMPANION_ROSTER[id] ?? COMPANION_ROSTER.cat;
  const rows = meta.frames[frame] ?? meta.frames.idle0;
  const body = runs(rows, meta.palette);
  if (!outfit) return body;
  const art = OUTFIT_ART[outfit];
  const head = headOf(rows);
  return [...body, ...runs(art.rows, art.palette, Math.round(head.middle - art.rows[0].length / 2), head.y - art.rows.length + art.sink)];
}

export function buildPixelSpriteSvg(id: CompanionId, frame: keyof CompanionMeta['frames'] = 'idle0', size = 28, outfit?: OutfitId): string {
  const rects = spriteRuns(id, frame, outfit).map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="1" fill="${r.fill}"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" width="${size}" height="${size}" overflow="visible" shape-rendering="crispEdges" aria-hidden="true">${rects.join('')}</svg>`;
}
