// Turns the plan of a pack into ground. The plan only says where coasts, ranges and rivers run. Noise makes the coast
// ragged and the hills uneven, so that each seed has the same geography and slightly other ground.
import { clamp, smooth, sq } from '../dmath';
import { cutBeds, type Beds } from '../earth';
import { Noise } from '../noise';
import type { StaticMap } from '../terrain';
import type { LandPlan, Line, Ridge } from './pack';

/** Heights are worked out for every so many samples and filled in between. */
const COARSE = 2;
const LIE = {
  /** The plain rises this much, over this many steps from the shore. */ plain: 0.13,
  inland: 16,
  /** Hills on the plain. */ hills: 0.05,
  /** How far the coast strays from the plan. */ stray: 0.75,
  /** How quickly the sea deepens. */ deep: 0.045,
};
function toSegment(x: number, y: number, a: readonly [number, number], b: readonly [number, number]): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1));
  return sq(x - a[0] - dx * t) + sq(y - a[1] - dy * t);
}
/** How far a place is from a line that does not close. */
export function toLine(x: number, y: number, l: Line): number {
  let best = Infinity;
  for (let k = 1; k < l.length; k++) best = Math.min(best, toSegment(x, y, l[k - 1], l[k]));
  return Math.sqrt(best);
}
/** How far a place lies inside an outline, below zero when it is outside. */
export function within(x: number, y: number, outline: Line): number {
  let inside = false;
  let best = Infinity;
  for (let k = 0, j = outline.length - 1; k < outline.length; j = k++) {
    const a = outline[k];
    const b = outline[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    best = Math.min(best, toSegment(x, y, a, b));
  }
  const d = Math.sqrt(best);
  return inside ? d : -d;
}
const deepest = (x: number, y: number, outlines: Line[]) =>
  outlines.reduce((most, o) => Math.max(most, within(x, y, o)), -Infinity);
const boxes = new WeakMap<Ridge, [number, number, number, number]>();
function boxOf(r: Ridge) {
  let b = boxes.get(r);
  if (!b) {
    const xs = r.along.map(p => p[0]);
    const ys = r.along.map(p => p[1]);
    b = [
      Math.min(...xs) - r.wide,
      Math.max(...xs) + r.wide,
      Math.min(...ys) - r.wide,
      Math.max(...ys) + r.wide,
    ];
    boxes.set(r, b);
  }
  return b;
}
/** How much mountain there is at a place. */
export function mountainAt(plan: LandPlan, x: number, y: number): number {
  let most = 0;
  for (const r of plan.ridges) {
    const [west, east, north, south] = boxOf(r);
    if (x < west || x > east || y < north || y > south) continue;
    const near = 1 - toLine(x, y, r.along) / r.wide;
    if (near > 0) most = Math.max(most, r.high * near * near * (3 - 2 * near));
  }
  return most;
}
/** Fills in the heights of the whole map. */
export function planHeights(plan: LandPlan, hm: Float32Array, hw: number, hh: number, seed: number) {
  const sway = new Noise(seed + 11);
  const swell = new Noise(seed + 12);
  const crag = new Noise(seed + 13);
  const cw = Math.ceil(hw / COARSE) + 2;
  const ch = Math.ceil(hh / COARSE) + 2;
  const coarse = new Float32Array(cw * ch);
  for (let j = 0; j < ch; j++) {
    for (let i = 0; i < cw; i++) {
      const x0 = (i * COARSE * plan.width) / hw;
      const y0 = (j * COARSE * plan.height) / hh;
      const x = x0 + LIE.stray * sway.fbm(x0 * 0.45, y0 * 0.45, 3);
      const y = y0 + LIE.stray * sway.fbm(x0 * 0.45 + 70, y0 * 0.45, 3);
      const shore = Math.min(deepest(x, y, plan.lands), -deepest(x, y, plan.waters));
      let high: number;
      if (shore > 0) {
        const rise = smooth(0, LIE.inland, shore);
        const rolling = LIE.hills * (0.5 + swell.fbm(x * 0.13, y * 0.13, 4)) * Math.min(1, shore / 3);
        const range = mountainAt(plan, x, y);
        high = 0.008 + LIE.plain * rise + rolling;
        if (range) {
          high += range * (0.62 + 0.75 * crag.ridge(x * 0.24, y * 0.24, 4)) * Math.min(1, shore / 1.5);
        }
      } else high = Math.max(-1, -0.02 + LIE.deep * shore);
      coarse[j * cw + i] = high;
    }
  }
  for (let y = 0; y < hh; y++) {
    const fy = (y + 0.5) / COARSE;
    const y0 = Math.floor(fy);
    const ty = fy - y0;
    for (let x = 0; x < hw; x++) {
      const fx = (x + 0.5) / COARSE;
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      const k = y0 * cw + x0;
      const north = coarse[k] * (1 - tx) + coarse[k + 1] * tx;
      const south = coarse[k + cw] * (1 - tx) + coarse[k + cw + 1] * tx;
      hm[y * hw + x] = Math.min(1.15, north * (1 - ty) + south * ty);
    }
  }
}
/** The middle of a province on the plan. */
export const onPlan = (plan: LandPlan, m: Pick<StaticMap, 'w' | 'h'>, i: number): [number, number] => [
  (((i % m.w) + 0.5) * plan.width) / m.w,
  ((Math.floor(i / m.w) + 0.5) * plan.height) / m.h,
];
/** Warmth and rain, from the places the plan gives them for. Woods, marshes and wastes have the last word. */
export function planClimate(m: StaticMap, plan: LandPlan) {
  const warmer = new Noise(m.cfg.seed + 21);
  const wetter = new Noise(m.cfg.seed + 22);
  for (let i = 0; i < m.n; i++) {
    const [x, y] = onPlan(plan, m, i);
    let all = 0;
    let warm = 0;
    let wet = 0;
    for (const [px, py, t, r] of plan.climate) {
      const k = 1 / sq(sq(px - x) + sq(py - y) + 20);
      all += k;
      warm += k * t;
      wet += k * r;
    }
    m.temp[i] = clamp(
      warm / all - Math.max(0, m.elev[i] - 0.15) * 0.42 + warmer.fbm(x * 0.09, y * 0.09, 2) * 0.03,
    );
    let rain = wet / all + wetter.fbm(x * 0.12, y * 0.12, 3) * 0.06;
    const edge = wetter.fbm(x * 0.3, y * 0.3, 2) * 1.5;
    if (deepest(x, y, plan.woods) > edge) rain = Math.max(rain, 0.62);
    if (deepest(x, y, plan.marshes) > 0) rain = 0.92;
    if (deepest(x, y, plan.wastes) > edge) rain = Math.min(rain, 0.1);
    m.moist[i] = clamp(rain);
  }
}
/** The beds of the rivers that the plan names. */
export const planRivers = (m: StaticMap, plan: LandPlan): Beds =>
  cutBeds(
    m,
    plan.rivers.map(l => l.map(([x, y]) => [(x * m.w) / plan.width, (y * m.h) / plan.height] as const)),
  );
/** Puts the goods that are known to lie somewhere where they lie. */
export function planGoods(m: StaticMap, plan: LandPlan) {
  for (const [good, x, y] of plan.goods ?? []) {
    const i = cellAt(m, plan, [x, y]);
    if (i >= 0) m.res[i] = good;
  }
}
/** The dry province nearest to a place on the plan, leaving out those already taken. */
export function cellAt(
  m: StaticMap,
  plan: LandPlan,
  at: readonly [number, number],
  taken?: Set<number>,
): number {
  const cx = Math.floor((at[0] * m.w) / plan.width);
  const cy = Math.floor((at[1] * m.h) / plan.height);
  let best = -1;
  let near = Infinity;
  for (let dy = -6; dy <= 6; dy++) {
    for (let dx = -6; dx <= 6; dx++) {
      const x = cx + dx;
      const y = cy + dy;
      if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
      const i = y * m.w + x;
      const d = dx * dx + dy * dy;
      if (d < near && m.land[i] && !taken?.has(i)) {
        near = d;
        best = i;
      }
    }
  }
  return best;
}
