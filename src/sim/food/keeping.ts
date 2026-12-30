// Food rots. How fast depends on the weather, and on what a people has found out about keeping it. A town can only eat
// what reaches it before it goes off, so every way of keeping food is also a way of building a larger town.
import { C, ev, know } from '../core';
import { clamp, dexp } from '../dmath';
import { R } from '../kinds';
import { nearCity } from '../land';
import { chance, pick } from '../rng';
import { isOn, num } from '../rules';
import { TK } from '../tech';
import type { World } from '../types';

export interface Keeping {
  name: string;
  /** What is left of the rot when food is kept like this, 0 to 1. */ rot: number;
  /** How likely a people is to come upon it here, 0 to 1. */ here: (w: World, i: number) => number;
  /** The table can only have it once this is known. */ tech?: string;
  /** What everybody notices about it. */ says: string;
}
const cold = (w: World, i: number) => clamp((0.42 - w.m.temp[i] - w.warm) * 3);
const salty = (w: World, i: number) =>
  w.res[i] === R.Salt ? 1 : w.m.coast[i] ? 0.4 * clamp(w.m.temp[i] * 1.4) : 0;
/** To teach the world another way to keep food, add it here. */
export const KEEPING: Record<string, Keeping> = {
  wind: {
    name: 'drying food in the wind',
    rot: 0.72,
    here: (w, i) => clamp(1 - w.m.moist[i] * 1.8),
    says: 'Strips of it hang from every roof, and the dogs look up',
  },
  smoke: {
    name: 'smoking food over a slow fire',
    rot: 0.7,
    here: (w, i) => w.m.trees[i],
    says: 'Everything tastes of the same tree',
  },
  salt: {
    name: 'packing food in salt',
    rot: 0.55,
    here: salty,
    says: 'It keeps for a year and has to be soaked for a day',
  },
  sour: {
    name: 'letting food go sour on purpose',
    rot: 0.66,
    tech: 'pottery',
    here: (w, i) => 0.25 + 0.5 * clamp(w.m.moist[i]),
    says: 'It was an accident, and somebody was brave',
  },
  ice: {
    name: 'burying food in ice',
    rot: 0.4,
    here: cold,
    says: 'Every village has a hole that nobody may leave open',
  },
  honey: {
    name: 'laying food in honey and fat',
    rot: 0.74,
    here: (w, i) => clamp(w.m.graze[i] * 0.4 + w.m.trees[i] * 0.3),
    says: 'It is mostly eaten by children, at night',
  },
  bread: {
    name: 'baking bread twice',
    rot: 0.6,
    tech: 'plough',
    here: () => 0.35,
    says: 'It lasts two years and has broken teeth',
  },
  tins: {
    name: 'cooking food in sealed tins',
    rot: 0.12,
    tech: 'steam',
    here: () => 0.9,
    says: 'The tin came first. A way to open it took longer',
  },
  cooling: {
    name: 'cooling food with machines',
    rot: 0.08,
    tech: 'electric',
    here: () => 1,
    says: 'There is fruit in winter, and nobody is surprised',
  },
};
/** Looks for new ways to keep food, and carries the old ones along the roads. */
export function keeping(w: World) {
  for (const c of w.cultures) if (c && !c.died && c.keeps) c.spoils = spoiling(c.keeps);
  if (w.year % 2) return;
  for (const c of w.cultures) {
    if (!c || c.died || c.pop < 3 || (c.id + w.year / 2) % 4) continue;
    const own = (c.keeps ??= {});
    const i = c.home;
    if (!w.m.land[i]) continue;
    const key = pick(w, Object.keys(KEEPING));
    const k = KEEPING[key];
    if (own[key] || (k.tech && !know(w, i, TK[k.tech]))) continue;
    if (!chance(w, 0.05 * k.here(w, i) * num(w, 'keeping.wits'))) continue;
    own[key] = w.year;
    const first = !w.firsts[`keep ${key}`];
    if (first) w.firsts[`keep ${key}`] = w.year;
    ev(
      w,
      'culture',
      first ? 1 : 0,
      `The ${C(c)} near ${nearCity(w, i)} ${first ? 'are the first to think of' : 'take to'} ${k.name}. ${k.says}`,
      i,
    );
  }
  for (const r of w.routes) {
    if ((r.a + w.year) % 10) continue;
    const a = w.cultures[w.cul[w.cities[r.a].cell]];
    const b = w.cultures[w.cul[w.cities[r.b].cell]];
    if (!a || !b || a === b) continue;
    lend(w, a.keeps, (b.keeps ??= {}));
    lend(w, b.keeps, (a.keeps ??= {}));
  }
}
function lend(w: World, from: Record<string, number> | undefined, to: Record<string, number>) {
  for (const key in from) if (!to[key] && chance(w, 0.12)) to[key] = w.year;
}
/** What is left of the usual rot after everything a people knows. Each way helps with some foods, so the second helps less than the first. */
function spoiling(own: Record<string, number>): number {
  let left = 1;
  Object.keys(own)
    .map(k => KEEPING[k]?.rot ?? 1)
    .sort((a, b) => a - b)
    .forEach((k, n) => (left *= n ? 1 - (1 - k) / (n * 2 + 1) : k));
  return left;
}
/** The part of a load of food that goes bad in a day, for the people and the weather of a province. */
export function rotting(w: World, i: number): number {
  const damp = 0.5 + 0.9 * clamp(w.m.moist[i]);
  const heat = 0.25 + 1.3 * clamp(w.m.temp[i] + w.warm);
  return (num(w, 'keeping.rot') / 100) * (w.cultures[w.cul[i]]?.spoils ?? 1) * damp * heat;
}
/** Days that a load of food needs to cross a province. */
export const daysPer = (w: World, i: number) =>
  (know(w, i, TK.railways) ? 0.4 : know(w, i, TK.roads) ? 3 : know(w, i, TK.wheel) ? 4.5 : 7) *
  Math.min(2, 0.6 + 0.3 * w.m.rough[i]) *
  (w.m.flux[i] > 14 && know(w, i, TK.boats) ? 0.4 : 1);
/** What part of a load is still food after so many days on the road. */
export const fresher = (w: World, i: number, days: number) =>
  isOn(w, 'keeping') ? dexp(-rotting(w, i) * days) : Math.max(0.35, 1 - days * 0.02);
