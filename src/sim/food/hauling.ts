// Bread that travels. Most of what the fields give is eaten by those who work them. What is left over goes to the towns of
// the same realm, as far as wheels, ships and rails can bring it. So a town can hold more people than its own fields feed,
// the country holds fewer, and what is eaten in one place is not eaten in another. People follow the bread.
import { settle } from '../land';
import { clamp, dpow } from '../dmath';
import { rint } from '../rng';
import { num } from '../rules';
import { kindOf, tables } from '../race';
import { has, TK } from '../tech';
import type { City, World } from '../types';
import { townOf } from '../economy';
import { curb } from '../town/supply';
import { index, cellsOf } from '../core';

/** Which part of a harvest a craft lets go, by what it does for the field, the road and the need for hands. */
const SPARE: Record<string, number> = {
  wheel: 0.015,
  sailing: 0.015,
  plough: 0.015,
  roads: 0.015,
  rotation: 0.02,
  steel: 0.015,
  steam: 0.06,
  railways: 0.12,
  fertiliser: 0.16,
  electric: 0.08,
  flight: 0.03,
};
const LEAST = 0.03;
const MOST = 0.75;
/** How a town draws on it. How much size counts is the number `hauling.pull`, and nobody moves to a town in more
 * than small parts. In a town of `crowd` thousand, rents and journeys to work turn half of those who would come away. */
const PULL = { trade: 60, seat: 2.2, move: 0.03, draws: 3, crowd: 30000 };

/** The part of its harvest that a province sends away. */
export function spared(w: World, i: number): number {
  let part = LEAST;
  for (const key in SPARE) if (has(w.k0[i], w.k1[i], TK[key])) part += SPARE[key];
  return Math.min(MOST, part * num(w, 'hauling.spare')) * w.ctl[i];
}
export function hauling(w: World) {
  index(w);
  const T = tables(w.m);
  const size = num(w, 'hauling.pull');
  const by = new Map<number, City[]>();
  for (const c of w.cities) {
    if (!c || c.dead) continue;
    c.fed = 0;
    const o = w.own[c.cell];
    if (o && !c.high) by.set(o, [...(by.get(o) ?? []), c]);
  }
  for (const [o, towns] of by) {
    const p = w.pol[o];
    const here = cellsOf(o);
    let load = 0;
    for (const i of here) {
      if (w.city[i]) continue;
      const part = spared(w, i);
      // What a province can feed is already less what it sends away. See people() in land.ts.
      load += (w.cap[i] / (1 - part)) * part;
    }
    const pulls = towns.map(
      c =>
        (dpow(c.pop + 1, size) / (1 + c.pop / PULL.crowd)) *
        (0.5 + c.trade / (c.trade + PULL.trade)) *
        (c.cell === p.cap ? PULL.seat : 1) *
        curb(c.civic) *
        (1 - 0.14 * Math.min(1.4, c.waste?.dirt ?? 0)) *
        (T ? T.races[kindOf(w, w.cul[c.cell])].town : 1) *
        townOf(p),
    );
    const all = pulls.reduce((a, b) => a + b, 0);
    towns.forEach((c, k) => {
      c.fed = (load * pulls[k]) / all;
      const i = c.cell;
      for (let n = 0; n < PULL.draws; n++) {
        const room = w.cap[i] + c.fed - w.pop[i];
        const j = here[rint(w, here.length)];
        if (room <= 0 || w.city[j] || w.pop[j] < 0.5) continue;
        settle(w, j, i, Math.min(w.pop[j] * PULL.move, room * 0.1));
      }
    });
  }
}
/** The part of a province's people who live in its town. */
export function townsfolk(w: World, c: City): number {
  const i = c.cell;
  const fed = c.fed ?? 0;
  const own = Math.max(0.01, w.cap[i] - fed);
  return clamp((own * (0.12 + 0.35 * w.dev[i]) + fed) / (own + fed), 0, 0.97);
}
