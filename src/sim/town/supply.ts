// What a town can get: bread, clean water and something to burn. All three come from the country round about, as far as a
// cart, a boat or a train can bring them. The scarcest one decides how big the town may grow.
import { know } from '../core';
import { clamp } from '../dmath';
import { daysPer, fresher } from '../food/keeping';
import { disk } from '../land';
import { R } from '../kinds';
import { TK } from '../tech';
import type { StaticMap } from '../terrain';
import type { City, World } from '../types';
import type { Civic } from './index';

/** Thousands of people that one province's fields can feed in a town, for each thousand who work them. */
const SPARE = 0.09;
export const cartsFrom = (w: World, i: number) =>
  2.2 +
  (know(w, i, TK.wheel) ? 0.6 : 0) +
  (know(w, i, TK.roads) ? 0.9 : 0) +
  ((w.m.coast[i] || w.m.flux[i] > 14) && know(w, i, TK.boats) ? 1.2 : 0) +
  (know(w, i, TK.railways) ? 4 : 0);

/** Measures the country round a town. Each comes out near 1 when there is just enough. */
export function measure(w: World, c: City, s: Civic) {
  const m = w.m;
  const i = c.cell;
  const spare =
    SPARE +
    (know(w, i, TK.plough) ? 0.06 : 0) +
    (know(w, i, TK.rotation) ? 0.08 : 0) +
    (know(w, i, TK.fertiliser) ? 0.6 : 0);
  let bread = 0;
  let wood = 0;
  let coal = 0;
  let river = 0;
  const far = cartsFrom(w, i);
  const days = daysPer(w, i);
  disk(w, i, far, (j, f) => {
    const near = 0.35 + 0.65 * f;
    const ripe = fresher(w, i, far * Math.sqrt(1 - f) * days);
    bread += Math.min(w.pop[j], w.cap[j]) * spare * ripe + (m.coast[j] ? 0.5 * ripe : 0);
    wood += (m.trees[j] * 3.2 + 0.25) * near;
    if (w.res[j] === R.Coal) coal += 30 * near;
    if (m.flux[j] > 14) river = Math.max(river, near * Math.min(1, 0.5 + m.flux[j] / 120));
  });
  const need = c.pop + 0.4;
  s.food = clamp((bread * w.boon[i] + c.trade * 1.6) / need, 0, 3);
  // Rain gives wells. A river gives as much as anybody can carry.
  const wells = 5 + 26 * clamp(m.moist[i]) * (w.ruin[i] ? 1.1 : 1);
  // Pumps lift what a bucket cannot, and pipes bring it from far away.
  const pumps = know(w, i, TK.electric) ? 12 : know(w, i, TK.steam) ? 5 : 1;
  s.water = clamp(((wells + river * 160) * pumps + s.has.water * 60) / need, 0, 3);
  const burns = know(w, i, TK.electric) ? 400 : know(w, i, TK.steam) ? coal + wood * 0.7 : wood + coal * 0.25;
  s.fuel = clamp((burns * 2.1 + s.has.fuel * 25) / (need * (1.3 - 0.8 * clamp(m.temp[i]))), 0, 3);
}
const drinks = new WeakMap<StaticMap, Float32Array>();
/** How easily whoever lives in a province finds something to drink, around 1. Rivers first, then rain, then springs by the sea. */
export function drink(m: StaticMap): Float32Array {
  const old = drinks.get(m);
  if (old) return old;
  const out = new Float32Array(m.n);
  for (const i of m.landCells) {
    let river = m.flux[i] > 14 ? 1 : 0;
    for (let d = 0; d < 8 && !river; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && m.land[j] && m.flux[j] > 14) river = 0.6;
    }
    out[i] = 0.74 + 0.5 * Math.max(river, 0.75 * clamp(m.moist[i]), m.coast[i] ? 0.45 : 0);
  }
  drinks.set(m, out);
  return out;
}
/** What holds a town back, in the order people would notice. */
export type Lack = '' | 'food' | 'water' | 'fuel';
export function lackOf(s: Civic): Lack {
  const all: [Lack, number][] = [
    ['water', s.water],
    ['food', s.food],
    ['fuel', s.fuel],
  ];
  const worst = all.reduce((a, b) => (b[1] < a[1] ? b : a));
  return worst[1] < 0.95 ? worst[0] : '';
}
/** How much of its natural size a town may reach. */
export function curb(s: Civic | undefined): number {
  if (!s) return 1;
  const least = Math.min(s.food, s.water, s.fuel);
  // People put up with a good deal of want. They do not put up with none at all.
  return 0.4 * clamp(0.25 + least * 3) + 0.6 * clamp(least) + 0.06 * clamp(least - 1);
}
