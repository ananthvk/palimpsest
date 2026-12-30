// People outside the law, for their own pages, the pages of towns and realms, and the list of all of them.
import { C, P, V } from '../sim/core';
import { nearCity } from '../sim/land';
import { CODES, O, gangs, gangsIn, sizeOf, type Gang } from '../sim/outlaws';
import { LINES, lookAt } from '../sim/outlaws/lines';
import { manner } from '../sim/nobles';
import { isReal } from '../sim/real';
import type { World } from '../sim/types';

const people = (g: Gang) => {
  const n = Math.max(4, Math.round(g.men * 100));
  return n > 100 ? `about ${(Math.round(n / 50) * 50).toLocaleString('en')} people` : `${n} people`;
};
/** What they live off, as it would be said: the last two joined by "and". */
export const livesOff = (g: Gang) => {
  const all = g.lines.map(k => LINES[k].name);
  return all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}` : (all[0] ?? '');
};
export interface GangCard {
  id: number;
  name: string;
  what: string;
  lives: string;
  died?: number;
}
const card = (w: World, g: Gang): GangCard => ({
  id: g.id,
  name: g.name,
  what: `${g.died ? 'Was' : 'Now'} a ${sizeOf(g)} living off ${livesOff(g)}`,
  lives: g.died
    ? `${g.born} to ${g.died}. ${g.how}`
    : `They are ${people(g)}, near ${nearCity(w, g.cell)}, since ${g.born}. ${g.boss.name}, called ${g.alias}, runs it`,
  died: g.died,
});
export function gangPage(w: World, id: number) {
  const g = w.gangs?.[id - 1];
  if (!g) return null;
  const x = lookAt(w, g.cell, w.routes);
  const age = w.year - g.boss.born;
  return {
    ...card(w, g),
    boss: g.boss.name,
    alias: g.alias,
    who: `${age} years old, one of the ${C(w.cultures[g.cul])}, ${manner(g.boss)}`,
    people: people(g),
    where: nearCity(w, g.cell),
    lines: g.lines.map(k => ({ name: LINES[k].name, says: LINES[k].says(x) })),
    code: isReal(w) ? '' : CODES[g.code],
    heat: g.heat,
    towns: Object.entries(g.towns)
      .sort((a, b) => b[1] - a[1])
      .map(([c, v]) => ({ town: V(w.cities[+c]), v })),
    bought: Object.entries(g.bought)
      .filter(([p]) => !w.pol[+p].died)
      .map(([p, y]) => `${P(w.pol[+p])}, since ${y}`),
    feud: g.feud ? `${O(w.gangs![g.feud.with - 1])}, since ${g.feud.since}` : '',
    past: g.past,
    log: [...g.log].reverse(),
  };
}
export type GangD = NonNullable<ReturnType<typeof gangPage>>;
export const underworld = (w: World) => ({
  now: gangs(w)
    .sort((a, b) => b.men - a.men)
    .map(g => card(w, g)),
  gone: (w.gangs ?? [])
    .filter(g => g.died)
    .sort((a, b) => b.most - a.most)
    .slice(0, 20)
    .map(g => card(w, g)),
});
export type Underworld = ReturnType<typeof underworld>;
/** Who has a hand in the streets of a town. */
export const streets = (w: World, city: number) =>
  gangsIn(w, city)
    .map(g => ({ name: O(g), v: g.towns[city], how: livesOff(g) }))
    .sort((a, b) => b.v - a.v);
/** Who works in a realm, and whom they pay. */
export const shadows = (w: World, pol: number) =>
  gangs(w)
    .filter(g => w.own[g.cell] === pol || g.bought[pol])
    .sort((a, b) => b.men - a.men)
    .slice(0, 8)
    .map(
      g =>
        `${O(g)}, a ${sizeOf(g)} of ${people(g)} living off ${livesOff(g)}${g.bought[pol] ? `. They have paid officials here since ${g.bought[pol]}, which nobody at court knows officially` : ''}`,
    );
