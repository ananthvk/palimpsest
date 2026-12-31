// What lies under the ground. The first miners take what shows at the surface. The rest waits for people who can read
// rocks, then for those who can listen to them, then for machines that look from above. Seams also end.
import { view } from './thought/questions';
import { rint, rnd, chance, hash } from './rng';
import { B, R, RESOURCES } from './kinds';
import { earthGoods } from './earth';
import { C, P, ev, fresh, know } from './core';
import { isOn } from './rules';
import { TK } from './tech';
import { hides, oldWorld } from './oldworld';
import { nearCity } from './land';
import type { StaticMap } from './terrain';
import type { World } from './types';

/** Something found where nothing was known. */
export interface Find {
  c: number;
  r: R;
  y: number;
}
export interface Seams {
  /** What was found, in order. */ found: Find[];
  /** What ran out, in order. */ spent: Find[];
}
const SEAMS = {
  /** Share of dry provinces with something buried. */ share: 0.055,
  /** Provinces looked over in a year, for each thousand on the map. */ looks: 7,
};
/** The craft a seam at each depth waits for. */
const DEPTH = [TK.science, TK.electric, TK.computers];
/** Before this is known, nobody has a use for it. */
export const USE: Partial<Record<R, number>> = {
  [R.Coal]: TK.steam,
  [R.Oil]: TK.electric,
  [R.Heavy]: TK.radio,
  [R.Rare]: TK.computers,
};
/** Years that a seam lasts under hand tools in busy country. Engines are four times as fast. */
const LASTS: Partial<Record<R, number>> = {
  [R.Copper]: 2600,
  [R.Iron]: 5200,
  [R.Gold]: 1100,
  [R.Silver]: 1300,
  [R.Gems]: 1500,
  [R.Coal]: 2200,
  [R.Oil]: 700,
  [R.Heavy]: 1200,
  [R.Rare]: 1200,
};
const buried = new WeakMap<StaticMap, Uint8Array>();
/** What is under each province and how deep: the kind, and the depth above it in the high bits. Rolled once from the map. */
export function deep(m: StaticMap): Uint8Array {
  let a = buried.get(m);
  if (a) return a;
  a = new Uint8Array(m.n);
  const real = m.cfg.shape === 'earth';
  const before = real ? null : oldWorld(m);
  for (const i of m.landCells) {
    const g = { rng: hash(m.cfg.seed, i, 91) | 0 };
    const high = m.biome[i] === B.Mountain || m.elev[i] > 0.45 || m.fault[i] < 0.05;
    const basin = m.elev[i] < 0.2;
    const kinds: [R, number][] = [
      [R.Coal, before ? 5 * hides(before.coal, i) : basin ? 3 : 1],
      [R.Oil, before ? 1.9 * hides(before.oil, i) : basin ? 2.6 : 0.3],
      [R.Iron, 1.6],
      [R.Copper, high ? 1.6 : 0.5],
      [R.Gold, high ? 0.7 : 0.15],
      [R.Gems, high ? 0.5 : 0.1],
      [R.Heavy, high ? 0.9 : 0.6],
      [R.Rare, 0.6],
    ];
    let sum = 0;
    for (const k of kinds) {
      if (real) k[1] *= earthGoods(k[0], (i % m.w) / m.w, Math.floor(i / m.w) / m.h);
      sum += k[1];
    }
    if (rnd(g) > (SEAMS.share * sum) / 9) continue;
    let at = rnd(g) * sum;
    for (const [r, k] of kinds) {
      at -= k;
      if (at > 0) continue;
      const least = r === R.Heavy || r === R.Rare ? 1 : 0;
      const bed = r === R.Coal ? before?.coal : r === R.Oil ? before?.oil : undefined;
      const down = bed ? Math.floor(bed.cover[i] * 1.1) : least + rint(g, 3);
      a[i] = r | (Math.min(2, down) << 5);
      break;
    }
  }
  buried.set(m, a);
  return a;
}
/** The name of a good in this world. */
export const goodName = (w: World, r: R) => (w.m.nat?.goods ?? RESOURCES)[r].toLowerCase();
/** Whether anyone here can do something with what lies here. */
export const wanted = (w: World, i: number, r: R) => USE[r] === undefined || know(w, i, USE[r]);

export function seams(w: World) {
  const m = w.m;
  const under = deep(m);
  w.seams ??= { found: [], spent: [] };
  const looks = Math.ceil((m.landCells.length / 1000) * SEAMS.looks);
  for (let k = 0; k < looks; k++) {
    const i = m.landCells[rint(w, m.landCells.length)];
    if (!w.own[i]) continue;
    if (w.res[i]) dig(w, i, w.res[i]);
    else if (under[i] && know(w, i, DEPTH[under[i] >> 5])) strike(w, i, under[i] & 31);
  }
}
/** A seam is worked harder where there are more people and better tools, and one day the last cart comes up. */
function dig(w: World, i: number, r: R) {
  const lasts = LASTS[r];
  if (!lasts || !wanted(w, i, r)) return;
  // Coal and oil are counted cart by cart in energy/power.ts, where that law runs.
  if ((r === R.Coal || r === R.Oil) && isOn(w, 'energy')) return;
  const pace = (1 + 0.5 * view(w, 'age', w.cul[i])) * (0.15 + w.dev[i]) * (know(w, i, TK.steam) ? 4 : 1);
  // Each province is looked at once in this many years.
  const seldom = 1000 / SEAMS.looks;
  if (chance(w, (pace * seldom) / lasts)) exhaust(w, i, r);
}
/** The end of a seam. */
export function exhaust(w: World, i: number, r: R) {
  w.res[i] = 0;
  (w.seams ??= { found: [], spent: [] }).spent.push({ c: i, r, y: w.year });
  const good = goodName(w, r);
  const at = nearCity(w, i);
  w.unrest[i] = Math.min(1, w.unrest[i] + 0.1);
  if (!chance(w, 0.35)) return;
  ev(
    w,
    'trade',
    1,
    fresh(w, [
      `The last cart of ${good} leaves the workings near ${at}. The inn stays open for a year out of politeness`,
      `There is no more ${good} near ${at}. People keep digging for a while, having always done so`,
      r === R.Oil
        ? `The wells near ${at} cough up sand. ${P(w.pol[w.own[i]])} begins to look at other people's maps`
        : `The ${good} near ${at} is finished. The hole remains, and is given a fence`,
    ]),
    i,
  );
}
function strike(w: World, i: number, r: R) {
  if (!wanted(w, i, r) && rnd(w) < 0.7) return;
  if (w.seams!.spent.some(q => q.c === i)) return;
  w.res[i] = r;
  const first = !w.seams!.found.some(q => q.r === r);
  w.seams!.found.push({ c: i, r, y: w.year });
  const good = goodName(w, r);
  const at = nearCity(w, i);
  const p = w.pol[w.own[i]];
  // The first find is news. After that, only some of them are.
  if (!first && !chance(w, 0.35)) return;
  const deepest = know(w, i, TK.computers);
  ev(
    w,
    'trade',
    first ? 2 : 1,
    fresh(w, [
      know(w, i, TK.steam)
        ? `Surveyors find ${good} under a field near ${at}. ${P(p)} buys it from its owner before telling them why`
        : `Surveyors find ${good} under ${at}, where the ${C(w.cultures[w.cul[i]])} had grazed animals for ever. ${P(p)} buys the field from its owner before telling them why`,
      deepest
        ? `A machine looks down at ${at} from very high up and sees ${good}. Nobody had walked there with that thought in mind`
        : `A well dug for water near ${at} brings up ${good} instead. ${P(p)} puts a guard on it by evening`,
      `Near ${at} lies a great deal of ${good}, much deeper than anyone had been able to look`,
    ]),
    i,
  );
}
