// Towns as places people live in: what they can get, what they have built because of it, and what goes wrong at night.
import { ev, fresh, know, P, V } from '../core';
import { clamp, dlog } from '../dmath';
import { fresher } from '../food/keeping';
import { disk } from '../land';
import { tonic } from '../herbs';
import { gainOf } from '../magic';
import { chance } from '../rng';
import { eraOf, TK } from '../tech';
import { thrive } from '../realm';
import type { City, World } from '../types';
import { BUILDINGS, type Life, type Works } from './buildings';
import { crimes } from './crime';
import { lackOf, measure, type Lack } from './supply';

export interface Civic {
  /** Bread, water and fuel against what is needed, 1 being just enough. */ food: number;
  water: number;
  fuel: number;
  /** What holds it back. */ lack: Lack;
  /** Grain put by, in years. */ grain: number;
  crime: number;
  /** What stands, and since when. */ built: Record<string, number>;
  /** What all of it adds up to. */ has: Works;
  /** The last thing worth telling, so it is not told every year. */ told?: number;
}
const NONE = (): Works => ({
  store: 0,
  water: 0,
  fuel: 0,
  health: 0,
  order: 0,
  learn: 0,
  teachWar: 0,
  trade: 0,
  craft: 0,
  hold: 0,
  calm: 0,
});
export const TOWN = {
  /** A town looks at itself once in this many years. */ every: 5,
  /** Buildings in a town of a thousand, and more with size. */ slots: 2.2,
  build: 0.55,
};
export const civic = (c: City): Civic =>
  (c.civic ??= { food: 1, water: 1, fuel: 1, lack: '', grain: 0, crime: 0, built: {}, has: NONE() });
/** What the town in a province has, or nothing. */
export const worksAt = (w: World, i: number, k: keyof Works): number =>
  w.city[i] ? (w.cities[w.city[i]].civic?.has[k] ?? 0) : 0;

export function lifeOf(w: World, c: City, s: Civic): Life {
  const m = w.m;
  const i = c.cell;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const r = w.religions[w.rel[i]];
  const t = w.cultures[w.cul[i]].tr;
  let border = 0;
  let strangers = 0;
  let n = 0;
  disk(w, i, 4, (j, f) => {
    n++;
    if (w.own[j] && p && w.own[j] !== p.id) border = Math.max(border, f + 0.2);
    if (w.cul[j] !== w.cul[i]) strangers++;
  });
  return {
    pop: c.pop,
    hunger: clamp(1.15 - s.food),
    thirst: clamp(1.3 - s.water),
    cold: clamp(1.2 - s.fuel),
    crime: s.crime,
    unrest: w.unrest[i],
    sick: clamp(m.sick[i] * 0.5 + (w.plag[i] ? 0.6 : 0) + 0.09 * dlog(1 + c.pop) + 0.3 * (c.waste?.dirt ?? 0) - 0.5 * s.has.health),
    filth: clamp(c.waste?.lie.sewage ?? 0),
    trade: clamp(c.trade / (4 + c.pop * 0.06)),
    sea: m.coast[i] ? 1 : 0,
    river: m.flux[i] > 14 ? 1 : 0,
    wrecks: m.coast[i] ? clamp((w.woes?.ships ?? 0) / 40) : 0,
    war: p ? clamp(p.wars * 0.5 + p.exhaust) : 0,
    border: clamp(border),
    faith: r && !r.folk ? r.zeal : 0.15,
    open: t[2],
    craft: t[4],
    proud: t[0],
    court: p?.cap === i ? 1 : 0,
    mana: m.mana?.[i] ?? 0,
    wet: clamp(m.moist[i]),
    high: clamp(m.rough[i] - 1),
    shakes: m.fault[i] > 0.3 ? 0.6 : 0,
    fire: clamp(m.tinder[i] * 0.5 + ((c.scars?.length ?? 0) > 0 ? 0.2 : 0)),
    rich: p ? clamp(p.income / (6 + p.cells * 0.25)) : 0.2,
    strangers: strangers / Math.max(1, n),
    era: eraOf(w.k0[i], w.k1[i]),
  };
}
const add = (s: Civic, k: string) => {
  for (const [x, v] of Object.entries(BUILDINGS[k].does)) s.has[x as keyof Works] += v;
};
/** Builds the thing that is wanted most, if anything is wanted enough. */
function build(w: World, c: City, s: Civic, l: Life) {
  const have = Object.keys(s.built).length;
  if (
    have >= TOWN.slots + 2.4 * dlog(1 + c.pop) + 1.7 * Math.max(0, l.era - 2) ||
    !chance(w, TOWN.build * (0.5 + 0.8 * l.rich))
  ) {
    return;
  }
  let best = '';
  let v = 0.32;
  for (const [k, q] of Object.entries(BUILDINGS)) {
    if (
      s.built[k] ||
      c.pop < q.from ||
      (q.tech && !know(w, c.cell, TK[q.tech])) ||
      (q.until && know(w, c.cell, TK[q.until]))
    ) {
      continue;
    }
    const n = q.need(l);
    if (n > v) {
      v = n;
      best = k;
    }
  }
  if (!best) return;
  const q = BUILDINGS[best];
  s.built[best] = w.year;
  add(s, best);
  const first = !w.firsts[`built ${best}`];
  if (first) w.firsts[`built ${best}`] = w.year;
  // The second granary of a people is not news. It is on the page of the town, with the reason.
  const news = `built ${best} ${w.cul[c.cell]}`;
  if (w.firsts[news]) return;
  w.firsts[news] = w.year;
  ev(
    w,
    'city',
    first && (c.pop > 12 || q.from > 25) ? 1 : 0,
    first
      ? `${V(c)} builds ${q.name}, the first anywhere, because ${q.why}`
      : `${V(c)} builds ${q.name}, because ${q.why}`,
    c.cell,
  );
}
/** A failed harvest. What was put by is eaten first. */
function lean(w: World, c: City, s: Civic) {
  const i = c.cell;
  const bad = w.boon[i] < 0.72;
  // Mice, damp and time. What is put by is less every year.
  s.grain *= fresher(w, i, 8);
  if (!bad) {
    s.grain = Math.min(1.5, s.grain + s.has.store * 0.12 * clamp(s.food));
    return;
  }
  if (s.grain > 0.25) {
    s.grain -= 0.25;
    w.boon[i] = Math.min(1, w.boon[i] + 0.2);
    if (c.pop > 10 && w.year - (s.told ?? -99) > 25) {
      s.told = w.year;
      ev(
        w,
        'city',
        0,
        fresh(w, [
          `The harvest fails round ${V(c)}, and the granary doors are opened. Nobody has to leave`,
          `${V(c)} eats last year's bread and complains about it. It is the only town for miles with any`,
        ]),
        i,
      );
    }
    return;
  }
  c.pop *= 0.96;
  w.unrest[i] = clamp(w.unrest[i] + 0.05);
  if (c.pop > 14 && w.year - (s.told ?? -99) > 25) {
    s.told = w.year;
    const p = w.own[i] ? w.pol[w.own[i]] : null;
    ev(
      w,
      'city',
      c.pop > 60 ? 1 : 0,
      `Bread runs out in ${V(c)}. ${s.built.granary ? 'The granary was already empty' : 'There was no granary'}${p && p.cap === i ? `, and ${P(p)} hears about it from its own kitchen` : ''}`,
      i,
    );
  }
}
export function civics(w: World) {
  for (let k = 1; k < w.cities.length; k++) {
    const c = w.cities[k];
    if (c.dead) continue;
    const s = civic(c);
    if ((w.year + k) % 2 === 0) lean(w, c, s);
    if ((w.year + k) % TOWN.every) continue;
    measure(w, c, s);
    s.lack = lackOf(s);
    const l = lifeOf(w, c, s);
    const crowd = 0.075 * dlog(1 + c.pop);
    s.crime +=
      (clamp(0.02 + crowd + 0.45 * l.unrest + 0.35 * l.hunger + 0.12 * l.trade - 0.5 * s.has.order) -
        s.crime) *
      0.35;
    w.unrest[c.cell] = clamp(
      w.unrest[c.cell] +
        0.02 * s.crime -
        0.06 *
          w.unrest[c.cell] *
          (s.has.calm + gainOf(w, w.cul[c.cell], 'calm') + tonic(w, w.cul[c.cell], 'calm')),
    );
    thrive(c, 0.03 * (s.has.trade + gainOf(w, w.cul[c.cell], 'trade')));
    c.trade *= 1 - 0.04 * clamp(s.crime);
    if (w.plag[c.cell] && s.has.health > 0.5 && chance(w, 0.3 * s.has.health)) w.plag[c.cell] = 0;
    build(w, c, s, l);
    crimes(w, c, s, l);
  }
}
