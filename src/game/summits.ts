// The highest points of the land, and what a height is in metres.
import { apart } from '../sim/around';
import type { StaticMap } from '../sim/terrain';

/** Metres for one unit of height in `m.hm`. The highest land is a little over one unit. */
export const METRES = 5000;
const APART = 7;
const MOST = 60;
const done = new WeakMap<StaticMap, number[]>();

/** Cells that stand above everything near them, highest first. */
export function summits(m: StaticMap): number[] {
  const had = done.get(m);
  if (had) return had;
  const high = [...m.landCells].filter(i => m.elev[i] > 0.42).sort((a, b) => m.elev[b] - m.elev[a] || a - b);
  const out: number[] = [];
  for (const i of high) {
    if (out.length >= MOST) break;
    if (out.every(j => apart(m, i, j) > APART * APART)) out.push(i);
  }
  done.set(m, out);
  return out;
}
/** The exact top near a cell: map place and height, read off the finest heights there are. */
export function top(m: StaticMap, cell: number): [number, number, number] {
  const k = m.hw / m.w;
  const cx = Math.round(m.sx[cell] * k);
  const cy = Math.round(m.sy[cell] * k);
  let best: [number, number, number] = [m.sx[cell], m.sy[cell], m.elev[cell]];
  for (let y = Math.max(0, cy - 6); y <= Math.min(m.hh - 1, cy + 6); y++) {
    for (let x = Math.max(0, cx - 6); x <= Math.min(m.hw - 1, cx + 6); x++) {
      const h = m.hm[y * m.hw + x];
      if (h > best[2]) best = [(x + 0.5) / k, (y + 0.5) / k, h];
    }
  }
  return best;
}
