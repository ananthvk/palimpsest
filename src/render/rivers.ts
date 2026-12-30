// Rivers as they look from above: they wind, they widen with every stream that joins them, and each joins another or the sea.
import type { StaticMap } from '../sim/terrain';
import type { Box } from './marks';
import { h2 } from './wild';

export const RIVER = {
  /** Water a province must carry before its river is drawn. */ least: 5,
  /** Width in provinces: at the least, with the root of the water, and at most. */ thin: 0.012,
  grows: 0.017,
  most: 0.3,
  /** How far a river strays from the straight way, in provinces, on flat land and among mountains. */ stray: 0.24,
  held: 0.09,
  /** Points between two provinces. */ steps: 12,
  /** How much a mouth opens. */ mouth: 1.5,
};
/** One river from its spring to where it joins another or meets the sea. */
export interface Stream {
  /** Greatest width, in provinces. */ w: number;
  /** The line down the middle, for the current that runs along it. */ p: Path2D;
  /** The water from bank to bank. */ water: Path2D;
  box: Box;
}
type Point = [x: number, y: number, width: number];

/** Every river with its bends, the largest first. */
export function buildRivers(m: StaticMap): Stream[] {
  return courses(m)
    .map(cells => draw(winding(m, cells)))
    .filter(s => s !== null)
    .sort((a, b) => b.w - a.w);
}
/** Lists of cells from spring to end. A main river takes the branch with the most water, and the others end where they meet it. */
function courses(m: StaticMap): number[][] {
  const feeds = new Map<number, number[]>();
  const wet = (i: number) => m.land[i] && m.flux[i] >= RIVER.least && m.down[i] >= 0;
  const ends: number[] = [];
  for (const i of m.landCells) {
    if (!wet(i)) continue;
    const to = m.down[i];
    if (!wet(to)) ends.push(i);
    else if (feeds.has(to)) feeds.get(to)!.push(i);
    else feeds.set(to, [i]);
  }
  const out: number[][] = [];
  const todo = ends.map(i => [m.down[i], i]);
  while (todo.length) {
    const course = todo.pop()!;
    for (;;) {
      const at = course[course.length - 1];
      const from = (feeds.get(at) ?? []).sort((a, b) => m.flux[b] - m.flux[a]);
      if (!from.length) break;
      for (const side of from.slice(1)) todo.push([at, side]);
      course.push(from[0]);
    }
    out.push(course.reverse());
  }
  return out;
}
const widthOf = (flux: number) => Math.min(RIVER.most, RIVER.thin + Math.sqrt(flux) * RIVER.grows);
/** The value at `t` of a smooth curve through b and c, with a and d on either side. */
const curve = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
const TURN = Math.PI;
/** How far to the side the river lies at `t` between two cells. It is nought at both, so streams that share a cell still meet. */
function bend(i: number, t: number) {
  const push = (k: number) => h2(i, 700 + k) * 2 - 1;
  return (
    push(1) * Math.sin(TURN * t) +
    push(2) * 0.85 * Math.sin(2 * TURN * t) +
    push(3) * 0.5 * Math.sin(3 * TURN * t) +
    push(4) * 0.3 * Math.sin(5 * TURN * t) +
    push(5) * 0.16 * Math.sin(8 * TURN * t)
  );
}
function winding(m: StaticMap, cells: number[]): Point[] {
  const out: Point[] = [];
  const at = (k: number) => cells[Math.max(0, Math.min(cells.length - 1, k))];
  const toSea = !m.land[cells[cells.length - 1]];
  for (let k = 0; k + 1 < cells.length; k++) {
    const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    const dx = m.sx[c] - m.sx[b];
    const dy = m.sy[c] - m.sy[b];
    const steep = Math.min(1, Math.max(0, m.elev[b]) * 1.6);
    const stray = RIVER.stray + (RIVER.held - RIVER.stray) * steep;
    // Side streams come in at their own width, not at that of the river they join.
    const from = k ? widthOf(m.flux[b]) : widthOf(m.flux[b]) * 0.35;
    const last = k + 2 === cells.length;
    const to = last ? from * (toSea ? RIVER.mouth : 1) : widthOf(m.flux[c]);
    for (let s = k ? 1 : 0; s <= RIVER.steps; s++) {
      const t = s / RIVER.steps;
      const off = bend(b, t) * stray;
      const x = curve(m.sx[a], m.sx[b], m.sx[c], m.sx[d], t) - dy * off;
      const y = curve(m.sy[a], m.sy[b], m.sy[c], m.sy[d], t) + dx * off;
      out.push([x, y, from + (to - from) * t]);
      if (last && toSea && sunk(m, x, y)) return out;
    }
  }
  return out;
}
function sunk(m: StaticMap, x: number, y: number) {
  const k = m.hw / m.w;
  const row = Math.min(m.hh - 1, Math.max(0, Math.floor(y * k)));
  return m.hm[row * m.hw + Math.min(m.hw - 1, Math.max(0, Math.floor(x * k)))] < 0;
}
function draw(at: Point[]): Stream | null {
  if (at.length < 3) return null;
  const p = new Path2D();
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  const box: Box = [1e9, 1e9, -1e9, -1e9];
  let w = 0;
  at.forEach(([x, y, width], k) => {
    const [ax, ay] = at[Math.max(0, k - 1)];
    const [bx, by] = at[Math.min(at.length - 1, k + 1)];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const nx = (-(by - ay) / long) * width * 0.5;
    const ny = ((bx - ax) / long) * width * 0.5;
    left.push([x + nx, y + ny]);
    right.push([x - nx, y - ny]);
    if (k) p.lineTo(x, y);
    else p.moveTo(x, y);
    w = Math.max(w, width);
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.max(box[2], x);
    box[3] = Math.max(box[3], y);
  });
  const water = new Path2D();
  [...left, ...right.reverse()].forEach(([x, y], k) => (k ? water.lineTo(x, y) : water.moveTo(x, y)));
  water.closePath();
  return { w, p, water, box };
}
