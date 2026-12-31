// Rivers carry mud. It comes from bare and thin soil upstream, and settles where the ground is flat. A free river spreads it
// over the fields, which is good for the fields. A river held between banks lays it down in its own bed, and the bed rises,
// and the banks are raised, until the water runs above the roofs of those who live beside it. Then one wet summer it breaks
// out, kills more people than any war, and may never go back to its old bed.
import { ev, index, know, P, setFood, V } from '../core';
import { clamp } from '../dmath';
import { groundOf } from '../dig';
import { disk, nearCity } from '../land';
import { chance, wpick } from '../rng';
import { num } from '../rules';
import { TK } from '../tech';
import { remember } from '../tales';
import { runsPast, type StaticMap } from '../terrain';
import type { World } from '../types';
import { flooded } from './bridges';
import { bedRaised, courseChanged, dugOut } from './told';
import { canalSteps, floats, springOf } from './water';

export const SILT = {
  /** A river must be this large to bury its own bed, and this flat. */ least: 25,
  flat: 0.035,
  /** Years between two looks at the mud. */ years: 10,
  /** How fast a bed rises in a year where all the ground upstream is bare and thin. */ rises: 0.007,
  /** The part of it that stays in the bed of a river without banks. */ free: 0.3,
  most: 1.6,
  /** People who live by the river from which there are banks along it. */ banks: 9,
  /** Height from which the banks can break by themselves, and the chance a year at the full height of 1. */ breaks: 0.5,
  often: 0.008,
  /** What is left of the height after it has broken out. */ after: 0.4,
  /** Height from which it may not come back, and the chance of that at 1. */ leaves: 0.45,
  goes: 0.11,
  /** Height at which people begin to speak of it. */ spoken: 0.8,
};
const flows = new WeakMap<StaticMap, number[]>();
/** Every province of land, those upstream before those further down. */
function downstream(m: StaticMap): number[] {
  const had = flows.get(m);
  if (had) return had;
  const above = new Uint8Array(m.n);
  for (const i of m.landCells) if (m.down[i] >= 0) above[m.down[i]]++;
  const out: number[] = [];
  for (const i of m.landCells) if (!above[i]) out.push(i);
  for (let k = 0; k < out.length; k++) {
    const to = m.down[out[k]];
    if (to >= 0 && m.land[to] && !--above[to]) out.push(to);
  }
  flows.set(m, out);
  return out;
}
/** How flat a river runs here, 0 in the hills and 1 on a plain. */
const flatness = (m: StaticMap, i: number) => {
  const to = m.down[i];
  return to < 0 ? 0 : clamp(1.3 - Math.max(0, m.elev[i] - Math.max(0, m.elev[to])) / SILT.flat);
};
/** People hold the river in its bed here. */
export const embanked = (w: World, i: number) => w.pop[i] > SILT.banks && know(w, i, TK.irrigation);
export const bedOf = (w: World, i: number) => w.bed?.[i] ?? 0;

/** Ten years of mud, from the springs to the sea. */
function settleMud(w: World) {
  const m = w.m;
  const bed = (w.bed ??= new Float32Array(m.n));
  const mud = new Float32Array(m.n);
  const wash = num(w, 'rivers.mud');
  for (const i of downstream(m)) {
    // Woods hold the soil. Farmers cut them down.
    const bare = 1 - 0.85 * m.trees[i] * (1 - 0.7 * clamp(w.pop[i] / 20));
    const worn = 1 + 0.5 * clamp(w.soil?.[i] ?? 0);
    mud[i] += (0.12 + m.moist[i]) * m.thin[i] * bare * worn;
    const to = m.down[i];
    if (to >= 0 && m.land[to]) mud[to] += mud[i];
    if (m.flux[i] < SILT.least) {
      bed[i] = 0;
      continue;
    }
    // Clear rivers never bury themselves, however long they run.
    const thick = clamp((mud[i] / m.flux[i] - 0.22) * 2.6);
    const kept = embanked(w, i) ? 1 : SILT.free;
    const was = bed[i];
    bed[i] = clamp(
      was + SILT.years * SILT.rises * wash * thick * flatness(m, i) * kept - SILT.years * 0.0008,
      0,
      SILT.most,
    );
    if (was < SILT.spoken && bed[i] >= SILT.spoken && w.pop[i] > SILT.banks)
      {ev(w, 'nature', 1, bedRaised(w, nearCity(w, i)), i);}
  }
}
/** A careful court with money digs the river out before it has to. A poor or a careless one leaves it to the next. */
function care(w: World) {
  for (const id of w.alive) {
    const p = w.pol[id];
    if (p.gold < p.income || p.gold < 5 || !chance(w, 0.02 + 0.1 * p.ruler.stew)) continue;
    let worst = -1;
    for (const i of downstream(w.m)) {
      if (w.own[i] === id && bedOf(w, i) > 0.55 && (worst < 0 || w.bed![i] > w.bed![worst])) worst = i;
    }
    if (worst < 0) continue;
    p.gold -= p.income * 0.6;
    disk(w, worst, 4, j => (w.bed![j] *= 0.55));
    p.ruler.deeds.push('had the river dug out');
    ev(w, 'state', 1, dugOut(w, P(p), p.ruler.name, nearCity(w, worst)), worst);
  }
}
export function silt(w: World, burst: (cell: number, height: number) => void) {
  if (w.year % SILT.years === 0) {
    settleMud(w);
    care(w);
  }
  if (!w.bed) return;
  const wild = num(w, 'rivers.wild');
  for (const i of downstream(w.m)) {
    const high = w.bed[i];
    if (high > SILT.breaks && chance(w, SILT.often * wild * high * high * high)) {
      burst(i, high);
      return;
    }
  }
}
/** What a flood does beside drowning people: to bridges, to the bed, and to the course. `dead` are those it killed. */
export function afterFlood(w: World, at: number, reach: number, dead: number) {
  const m = w.m;
  let worst = -1;
  disk(w, at, reach, (j, f) => {
    if (m.flux[j] < 12) return;
    flooded(w, j, 0.25 + 0.45 * f + 0.3 * bedOf(w, j));
    if (
      m.flux[j] >= SILT.least &&
      (worst < 0 ||
        bedOf(w, j) > bedOf(w, worst) ||
        (bedOf(w, j) === bedOf(w, worst) && m.flux[j] > m.flux[worst]))
    )
      {worst = j;}
  });
  if (worst < 0) return;
  const spring = springOf(m, worst);
  const toll = ((w.toll ??= {})[spring] ??= [0, 0]);
  toll[0]++;
  toll[1] += dead;
  const high = bedOf(w, worst);
  const moves = high > SILT.leaves && chance(w, SILT.goes * num(w, 'rivers.wild') * high);
  if (w.bed) disk(w, worst, reach, j => (w.bed![j] *= SILT.after));
  if (moves) leave(w, worst, high);
}
/** Where a river could go from here instead: lower than its raised bed, and not back into itself. */
function wayOut(w: World, from: number, high: number): number | undefined {
  const m = w.m;
  const near = Array.from({ length: 8 }, (_, d) => m.nb[from * 8 + d]).filter(
    j =>
      j >= 0 &&
      m.land[j] &&
      j !== m.down[from] &&
      m.down[j] !== from &&
      m.down[j] >= 0 &&
      m.flux[j] < m.flux[from] &&
      m.elev[j] < m.elev[from] + 0.03 * high &&
      !runsPast(m, j, from),
  );
  // The lower the ground, the likelier. A way that ends back in the old bed a little later is a loop, and the least of it.
  return wpick(
    w,
    near,
    j => (runsPast(m, j, m.down[from]) ? 0.3 : 1) / (0.02 + Math.max(0, m.elev[j] - m.elev[from] + 0.05)),
  );
}
/** A river leaves its bed for good. The map of the world changes, and so does the life of everybody on either bed. */
export function leave(w: World, from: number, high: number): boolean {
  const to = wayOut(w, from, high);
  if (to === undefined) return false;
  const was = w.m;
  (w.courses ??= []).push([from, to, w.year]);
  w.m = groundOf(was, w.laid, w.courses);
  const m = w.m;
  const [lost, won]: number[][] = [[], []];
  for (let i = was.down[from]; i >= 0 && was.land[i]; i = was.down[i])
    {if (m.flux[i] < was.flux[i] * 0.6) lost.push(i);}
  for (let i = to; i >= 0 && m.land[i]; i = m.down[i]) if (m.flux[i] > was.flux[i] * 1.6) won.push(i);
  for (const i of [...lost, ...won]) if (w.bed) w.bed[i] = 0;
  for (const i of won) {
    const drowned = w.pop[i] * 0.12;
    w.pop[i] -= drowned;
    w.stats.dead += drowned;
    w.dev[i] *= 0.7;
    w.unrest[i] = clamp(w.unrest[i] + 0.15);
  }
  for (const i of m.landCells) if (was.fert[i] !== m.fert[i]) setFood(w, i);
  index(w);
  // Boats do not run on sand. Roads stay, though some of them have a river across them now.
  const dug = canalSteps(w);
  w.routes = w.routes.filter(r =>
    r.path.every((c, k) => !k || floats(m, dug, r.path[k - 1], c) || !floats(was, dug, r.path[k - 1], c)),
  );
  const dry = lost
    .filter(i => m.flux[i] < 14 && w.city[i])
    .map(i => w.cities[w.city[i]])
    .filter(c => !c.dead)
    .sort((a, b) => b.pop - a.pop);
  const wet = won
    .filter(i => was.flux[i] < 14 && w.city[i])
    .map(i => w.cities[w.city[i]])
    .filter(c => !c.dead)
    .sort((a, b) => b.pop - a.pop);
  const people = lost.concat(won).reduce((s, i) => s + w.pop[i], 0);
  ev(
    w,
    'nature',
    people > 60 && lost.length > 3 ? 3 : people > 8 ? 2 : 1,
    courseChanged(w, nearCity(w, from), lost.length, dry[0] && V(dry[0]), wet[0] && V(wet[0])),
    from,
  );
  if (people > 8) remember(w, 'flood', from);
  return true;
}
