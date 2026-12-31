// Accidents. A town has what can go wrong as soon as it has the thing itself. Whether it does depends on how carefully
// people work, and care is learned the hard way: every disaster teaches the people it happens to, and those who only hear
// about it a little. Generations that have never seen one forget.
import { C, V, ev, fresh, scar, woven } from '../core';
import { afterwards } from '../small-told';
import { clamp } from '../dmath';
import { disk, nearCity, plague } from '../land';
import { person } from '../nobles';
import { record } from '../calamity/log';
import { foul } from '../after/poison';
import { chance } from '../rng';
import { num } from '../rules';
import type { City, World } from '../types';
import { ACCIDENTS, type Accident } from './kinds';
import { wearOff } from './marks';

export const CARE = {
  /** What one disaster teaches, of all that can be learned. */ taught: 0.45,
  /** And how much of that reaches peoples who trade with them. */ told: 0.12,
  /** What is left of it a year later. */ keeps: 0.994,
  /** The most that care can do. */ most: 0.9,
};
export const careOf = (w: World, cul: number, k: string) => w.care?.[cul]?.[k] ?? 0;
/** How sloppily a town works: anger, distance from the crown, and a ruler who is in a hurry. */
function sloppy(w: World, c: City) {
  const p = w.own[c.cell] ? w.pol[w.own[c.cell]] : null;
  return 0.5 + 0.8 * w.unrest[c.cell] + 0.5 * (1 - w.ctl[c.cell]) + (p ? 0.5 * (1 - p.ruler.stew) : 0.3);
}
function happen(w: World, c: City, k: string, a: Accident) {
  const i = c.cell;
  const cul = w.cul[i];
  let dead = (c.pop + w.pop[i] * 0.4) * a.people;
  c.pop *= 1 - a.people;
  w.pop[i] *= 1 - 0.4 * a.people;
  disk(w, i, a.reach ?? 0.6, (j, f) => {
    if (j !== i) {
      dead += w.pop[j] * a.people * f;
      w.pop[j] *= 1 - a.people * f;
    }
    w.dev[j] *= 1 - a.works * f;
    w.unrest[j] = clamp(w.unrest[j] + 0.12 * f);
  });
  w.stats.dead += dead;
  if (a.works > 0.1) scar(w, c, a.works, `in an accident (${a.name.toLowerCase()})`);
  if (a.fouls) foul(w, i, a.reach ?? 1.5, a.fouls);
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  if (p) p.legit = clamp(p.legit - 0.02 - 0.1 * a.works, 0.02, 1);
  record(w, { y: w.year, k, c: i, dead, at: nearCity(w, i) });
  const told = { w, town: c, realm: p, hero: person(w, cul).name, fool: person(w, cul).name };
  ev(w, 'nature', dead > 8 || a.fouls ? 2 : dead > 1 ? 1 : 0, fresh(w, a.says(told)), i);
  if (a.sick) plague(w, i);
  learnCare(w, c, k, a);
}
function learnCare(w: World, c: City, k: string, a: Accident) {
  const cul = w.cul[c.cell];
  const all = (w.care ??= {});
  const add = (id: number, n: number) => {
    const mine = (all[id] ??= {});
    mine[k] = clamp((mine[k] ?? 0) + n * (1 - (mine[k] ?? 0)));
  };
  const before = careOf(w, cul, k);
  add(cul, CARE.taught);
  for (const r of w.routes) {
    if (r.a !== c.id && r.b !== c.id) continue;
    const other = w.cul[w.cities[r.a === c.id ? r.b : r.a].cell];
    if (other && other !== cul) add(other, CARE.told);
  }
  if (before < 0.15) {
    ev(w, 'tech', 0, woven(w, ...afterwards(V(c), C(w.cultures[cul]), a.care)), c.cell);
  }
}
export function accidents(w: World) {
  wearOff(w);
  if (w.care) {
    for (const mine of Object.values(w.care)) for (const k of Object.keys(mine)) mine[k] *= CARE.keeps;
  }
  const rate = num(w, 'accidents.often');
  if (!rate) return;
  // A few towns are looked at each year, so that a crowded world does not have one every week.
  const towns = w.cities.filter(c => c && !c.dead && c.pop > 1.5);
  const few = Math.min(1, 45 / (towns.length + 1));
  for (const c of towns) {
    for (const [k, a] of Object.entries(ACCIDENTS)) {
      const has = a.has(w, c);
      if (!has) continue;
      const risk = a.often * has * sloppy(w, c) * (1 - CARE.most * careOf(w, w.cul[c.cell], k));
      if (chance(w, risk * few * rate)) {
        happen(w, c, k, a);
        if (k === 'reactor' && w.energy) w.energy.burned = { y: w.year, cell: c.cell };
        if (c.dead) break;
      }
    }
  }
}
/** What a realm is careful about, for its page. */
export const careful = (w: World, cul: number) =>
  Object.entries(w.care?.[cul] ?? {})
    .filter(([k, v]) => v > 0.25 && ACCIDENTS[k])
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => ACCIDENTS[k].care);
