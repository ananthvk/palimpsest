// Where waste goes when it leaves a town: down the river, into the sea, or onto a heap. It is still there, and other
// people live there.
import { V, ev, fresh, woven } from '../core';
import { heapLeaks } from '../small-told';
import { clamp } from '../dmath';
import { foul } from '../after/poison';
import { disk } from '../land';
import { chance, rint } from '../rng';
import { num } from '../rules';
import type { City, World } from '../types';
import type { Stuff } from './kinds';
import type { Waste } from '.';

export interface Heap {
  city: number;
  cell: number;
  y: number;
  /** Thousands of people's years of rubbish in it. */ size: number;
  /** What else is in it. */ holds: Partial<Record<Stuff, number>>;
  /** The last time it burned or slid. */ last?: number;
}
/** How dirty a unit of each makes the water. */
const DIRT: Record<Stuff, number> = { sewage: 1, rubbish: 0.6, smoke: 0, ward: 1.6, hot: 1, dregs: 1.2 };
const waste = (w: World): Waste => w.waste!;

/** Into the river, just below the town. */
export function pour(w: World, i: number, k: Stuff, much: number) {
  const to = w.m.down[i];
  const at = to >= 0 && w.m.land[to] ? to : i;
  // A great river makes little of what would kill a stream.
  const d = waste(w).water;
  d[at] = clamp(d[at] + (0.45 * DIRT[k] * much) / (14 + 0.25 * w.m.flux[i]), 0, 1.5);
  if (k === 'hot' && chance(w, 0.3)) foul(w, at, 1, 0.12);
}
export function toSea(w: World, i: number, k: Stuff, much: number) {
  const s = waste(w);
  s.water[i] = clamp(s.water[i] + (0.12 * DIRT[k] * much) / 40, 0, 1.5);
  intoSea(w, DIRT[k] * much);
}
export function heap(w: World, c: City, k: Stuff, much: number) {
  const s = waste(w);
  let h = s.heaps.find(q => q.city === c.id);
  if (!h) s.heaps.push((h = { city: c.id, cell: c.cell, y: w.year, size: 0, holds: {} }));
  h.size += much * 5;
  if (k !== 'rubbish') h.holds[k] = (h.holds[k] ?? 0) + much * 5;
}
/** How large the heap of a town is, where 1 is as large as anybody can bear. */
export const heapOf = (w: World, c: City) => (w.waste?.heaps.find(h => h.city === c.id)?.size ?? 0) / 5000;
/** What it takes to foul the sea by half, for each province that drains into it. */
const DEEP = 14;
/** The sea counts what lies in it as a part of what it can swallow. */
function intoSea(w: World, much: number) {
  waste(w).sea += much / (DEEP * w.m.landCells.length);
}
/** How foul the sea is, 0 to 1. A sea is large, but there is only the one. */
export const seaDirt = (w: World) => (w.waste ? w.waste.sea / (w.waste.sea + 1) : 0);
/** Rivers carry it on, the sea thins it, and small things eat what they can. */
export function flow(w: World) {
  const s = waste(w);
  const m = w.m;
  const next = new Float32Array(m.n);
  const harm = num(w, 'waste.harm');
  for (const i of m.landCells) {
    const d = s.water[i];
    if (d < 0.01) continue;
    const to = m.down[i];
    next[i] += d * 0.3;
    if (to >= 0 && m.land[to]) next[to] += d * 0.35;
    else intoSea(w, d * 4);
    // Whoever lives there drinks it, waters the beans with it, and fishes in it.
    const dead = w.pop[i] * 0.004 * harm * Math.min(1, d);
    w.pop[i] -= dead;
    w.stats.dead += dead;
    w.boon[i] *= 1 - 0.08 * harm * Math.min(1, d);
  }
  for (const i of m.landCells) s.water[i] = Math.min(1.5, next[i]);
  s.sea *= 0.94;
  const foulSea = seaDirt(w) * harm;
  if (foulSea > 0.05) for (const i of m.landCells) if (m.coast[i]) w.boon[i] *= 1 - 0.12 * foulSea;
}
/** Heaps settle, seep, slide and catch fire. Those that nobody adds to are hills after a few lifetimes. */
export function heaps(w: World) {
  const s = waste(w);
  for (const h of s.heaps) {
    h.size *= 0.985;
    const c = w.cities[h.city];
    const hot = h.holds.hot ?? 0;
    const bad = hot + (h.holds.dregs ?? 0);
    if (bad > 150 && chance(w, 0.0025)) {
      foul(w, h.cell, 1.2, Math.min(0.5, bad / 900));
      h.holds.hot = hot * 0.5;
      h.holds.dregs = (h.holds.dregs ?? 0) * 0.5;
      ev(
        w,
        'nature',
        2,
        woven(w, ...heapLeaks(V(c))),
        h.cell,
      );
    }
    if (h.size < 900 || w.year - (h.last ?? 0) < 90 || !chance(w, Math.min(0.006, h.size / 700000))) continue;
    h.last = w.year;
    if (c.dead) continue;
    if (rint(w, 2)) {
      c.waste!.lie.smoke += 0.7;
      ev(
        w,
        'city',
        1,
        fresh(w, [
          `The rubbish heap of ${V(c)} catches fire and burns for ${2 + rint(w, 9)} months. Washing is dried indoors`,
          `There is a fire deep in the heap outside ${V(c)}. It cannot be put out, so it is given a fence`,
        ]),
        h.cell,
      );
    } else {
      const dead = Math.min(c.pop * 0.02, 0.02 + h.size / 60000);
      c.pop -= dead;
      w.stats.dead += dead;
      ev(
        w,
        'city',
        1,
        fresh(w, [
          `After a week of rain the rubbish heap of ${V(c)} slides over the huts of those who lived off it`,
          `The heap outside ${V(c)} comes down in the night. The people under it had no address, so nobody can say how many there were`,
        ]),
        h.cell,
      );
    }
  }
  s.heaps = s.heaps.filter(h => h.size > 12);
}
/** Flies go no further than they have to. */
export function flies(w: World, i: number, much: number) {
  disk(w, i, 1.5, j => {
    w.unrest[j] = clamp(w.unrest[j] + 0.01 * much);
  });
}
