// The slanted view of a city: how a place on the plan and a height above it become a place in the picture. Distances
// along the ground are squeezed, heights are not, and nothing gets smaller with distance.
import type { Pt } from '../../game/plan';
import type { G2 } from './roofs';
import type { View } from '../plan';

const Q = Math.SQRT1_2;
/** How flat the ground lies. */
export const FLAT = 0.56;
/** A place on the plan, `h` above the ground, in upright units. */
export const up = (p: Pt, h = 0): Pt => [(p[0] - p[1]) * Q, (p[0] + p[1]) * Q * FLAT - h];
/** The ground under a place in the picture. */
export const ground = (x: number, y: number): Pt => {
  const a = x / Q;
  const b = y / (Q * FLAT);
  return [(a + b) / 2, (b - a) / 2];
};
/** Makes what is drawn in plan units lie on the slanted ground. */
export function lay(g: G2, v: View) {
  const k = v.k * v.z * Q;
  const e = up([v.x, v.y]);
  g.setTransform(k, k * FLAT, -k, k * FLAT, v.k * (v.W / 2 - e[0] * v.z), v.k * (v.H / 2 - e[1] * v.z));
}
/** For things that stand: the same units, but upright. Places go through `up` first. */
export function stand(g: G2, v: View) {
  const e = up([v.x, v.y]);
  g.setTransform(v.k * v.z, 0, 0, v.k * v.z, v.k * (v.W / 2 - e[0] * v.z), v.k * (v.H / 2 - e[1] * v.z));
}
/** Pixels in the picture for a place on the plan, in either view. */
export function project(v: View, p: Pt, h = 0): Pt {
  if (!v.tilt) return [(p[0] - v.x) * v.z + v.W / 2, (p[1] - v.y) * v.z + v.H / 2];
  const a = up(p, h);
  const e = up([v.x, v.y]);
  return [(a[0] - e[0]) * v.z + v.W / 2, (a[1] - e[1]) * v.z + v.H / 2];
}
export const within = (v: View, p: Pt, r: number) => {
  if (!v.tilt) return Math.abs(p[0] - v.x) < v.W / 2 / v.z + r && Math.abs(p[1] - v.y) < v.H / 2 / v.z + r;
  const [x, y] = project(v, p);
  return x > -r * v.z && x < v.W + r * v.z && y > -r * v.z && y < v.H + r * v.z * 1.6;
};
/** How far one sees along the plan's own axes. */
export const span = (v: View): Pt =>
  v.tilt
    ? [(v.W / Q + v.H / (Q * FLAT)) / 2 / v.z, (v.W / Q + v.H / (Q * FLAT)) / 2 / v.z]
    : [v.W / v.z, v.H / v.z];
