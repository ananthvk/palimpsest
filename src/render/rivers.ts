// Rivers as they look from above: they wind, they widen with every stream that joins them, and each joins another or the sea.
import { closed, shorter } from '../sim/around';
import type { StaticMap } from '../sim/terrain';
import type { Box } from './marks';
import { h2 } from './wild';

export const RIVER = {
  /** Water a province must carry before its river is drawn. */ least: 5,
  /** Width in provinces: at the least, with the root of the water, and at most. */ thin: 0.012,
  grows: 0.017,
  most: 0.3,
  /** Points between two provinces. */ steps: 14,
  /** How much a mouth opens. */ mouth: 1.7,
  /** How often the course is eased, so that the grid of provinces does not show. */ ease: 3,
};
/** The bends: how many to a province and how wide, the great loops first and the small crooks last. */
const BENDS = [
  [0.45, 0.62],
  [1.1, 0.26],
  [2.7, 0.095],
  [6.5, 0.035],
];
/** One river from its spring to where it joins another or meets the sea. */
export interface Stream {
  /** Greatest width, in provinces. */ w: number;
  /** The line down the middle. */ p: Path2D;
  /** Points along it, for light on the water: x, y and which way it runs. */ glints: [
    number,
    number,
    number,
  ][];
  /** The water from bank to bank. */ water: Path2D;
  box: Box;
}
type Point = [x: number, y: number, width: number];

/** The way the water takes from the middle of a province to the middle of the next one, as it is drawn. */
export type Reach = [x: number, y: number][];
interface Drawn {
  streams: Stream[];
  /** By province. The last province of a side stream is not in it, because it belongs to the river it joins. */ reaches: Map<
    number,
    Reach
  >;
}
const drawn = new WeakMap<StaticMap, Drawn>();
function rivers(m: StaticMap): Drawn {
  const had = drawn.get(m);
  if (had) return had;
  const all = courses(m);
  const at = eased(m, all);
  const reaches = new Map<number, Reach>();
  const streams = all
    .map(cells => draw(winding(m, cells, at, reaches)))
    .filter(s => s !== null)
    .sort((a, b) => b.w - a.w);
  const done = { streams, reaches };
  drawn.set(m, done);
  return done;
}
/** Every river with its bends, the largest first. */
export const buildRivers = (m: StaticMap): Stream[] => rivers(m).streams;
/** The river as it is drawn from each province to the next, so that boats float on the water and bridges stand over it. */
export const reachesOf = (m: StaticMap): Map<number, Reach> => rivers(m).reaches;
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
type Place = [number, number];
/** Where the river crosses each province. Rivers cut corners, and streams that share a province still meet there. */
function eased(m: StaticMap, all: number[][]): Map<number, Place> {
  let at = new Map<number, Place>();
  for (const cells of all) for (const i of cells) at.set(i, [m.sx[i], m.sy[i]]);
  for (let round = 0; round < RIVER.ease; round++) {
    const next = new Map(at);
    for (const cells of all) {
      // The last province belongs to the river that this one joins, or to the sea.
      for (let k = 1; k < cells.length - 1; k++) {
        const [a, b, c] = [at.get(cells[k - 1])!, at.get(cells[k])!, at.get(cells[k + 1])!];
        const bend = shorter(m, a[0] - b[0]) + shorter(m, c[0] - b[0]);
        next.set(cells[k], [b[0] + bend / 4, (a[1] + 2 * b[1] + c[1]) / 4]);
      }
    }
    at = next;
  }
  return at;
}
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** A value from -1 to 1 that changes gently from place to place. */
function drift(x: number, y: number, k: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [smooth(x - i), smooth(y - j)];
  const at = (dx: number, dy: number) => h2((i + dx) * 7919 + (j + dy), 700 + k) * 2 - 1;
  const top = at(0, 0) + (at(1, 0) - at(0, 0)) * u;
  return top + (at(0, 1) + (at(1, 1) - at(0, 1)) * u - top) * v;
}
/** The ground pushes water aside, and the push belongs to the place, not to the river. */
function pushed(m: StaticMap, x: number, y: number): Place {
  let [px, py] = [x, y];
  // The same push on both sides of the seam of a round world.
  const inside = m.round ? ((x % m.w) + m.w) % m.w : x;
  BENDS.forEach(([often, far], k) => {
    const side = (n: number) => closed(m, (u, v) => drift(u * often, v * often, n))(inside, y) * far;
    px += side(k * 2);
    py += side(k * 2 + 1);
  });
  return [px, py];
}
function winding(
  m: StaticMap,
  cells: number[],
  where: Map<number, Place>,
  reaches: Map<number, Reach>,
): Point[] {
  const out: Point[] = [];
  const at = (k: number) => cells[Math.max(0, Math.min(cells.length - 1, k))];
  // Each place next to the one before it, so that a river over the seam does not turn back across the world.
  const line: Place[] = [];
  cells.forEach((i, k) => {
    const [x, y] = where.get(i)!;
    line.push([k ? line[k - 1][0] + shorter(m, x - (((line[k - 1][0] % m.w) + m.w) % m.w)) : x, y]);
  });
  const place = (k: number) => line[Math.max(0, Math.min(line.length - 1, k))];
  const toSea = !m.land[cells[cells.length - 1]];
  for (let k = 0; k + 1 < cells.length; k++) {
    const [b, c] = [at(k), at(k + 1)];
    const [A, B, C, D] = [k - 1, k, k + 1, k + 2].map(place);
    // Side streams come in at their own width, not at that of the river they join.
    const from = k ? widthOf(m.flux[b]) : widthOf(m.flux[b]) * 0.35;
    const last = k + 2 === cells.length;
    const to = last ? from * (toSea ? RIVER.mouth : 1) : widthOf(m.flux[c]);
    const reach: Reach = out.length ? [[out[out.length - 1][0], out[out.length - 1][1]]] : [];
    reaches.set(b, reach);
    for (let s = k ? 1 : 0; s <= RIVER.steps; s++) {
      const t = s / RIVER.steps;
      const [x, y] = pushed(m, curve(A[0], B[0], C[0], D[0], t), curve(A[1], B[1], C[1], D[1], t));
      out.push([x, y, from + (to - from) * t]);
      reach.push([x, y]);
      if (last && toSea && sunk(m, x, y)) return out;
    }
  }
  return out;
}
function sunk(m: StaticMap, x: number, y: number) {
  const k = m.hw / m.w;
  const row = Math.min(m.hh - 1, Math.max(0, Math.floor(y * k)));
  return m.hm[row * m.hw + Math.min(m.hw - 1, Math.max(0, Math.floor((((x % m.w) + m.w) % m.w) * k)))] < 0;
}
function draw(at: Point[]): Stream | null {
  if (at.length < 3) return null;
  const p = new Path2D();
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  const box: Box = [1e9, 1e9, -1e9, -1e9];
  let w = 0;
  const glints: Stream['glints'] = [];
  at.forEach(([x, y, width], k) => {
    const [ax, ay] = at[Math.max(0, k - 1)];
    const [bx, by] = at[Math.min(at.length - 1, k + 1)];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const nx = (-(by - ay) / long) * width * 0.5;
    const ny = ((bx - ax) / long) * width * 0.5;
    left.push([x + nx, y + ny]);
    right.push([x - nx, y - ny]);
    if (k % 5 === 2) glints.push([x, y, Math.atan2(by - ay, bx - ax)]);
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
  return { w, p, glints, water, box };
}
