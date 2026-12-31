// What the simulation knows about something that moves on the map: a ship, a cart, an army. And what a mountain is called.
import { inYears } from '../sim/words/time';
import { PAGE } from '../words/pages';
import type { Told } from './shapes';
import { heads } from '../sim/amounts';
import { gainOf } from '../sim/magic';
import { know, the, upper, P, V } from '../sim/core';
import { hash } from '../sim/rng';
import { isReal } from '../sim/real';
import { monarchic, title } from '../sim/realm';
import { cap, wordFor, type Concept } from '../sim/language';
import { RESOURCES } from '../sim/terrain';
import { TK } from '../sim/tech';
import type { World } from '../sim/types';
import { nearCity } from '../sim/land';
import { shutHere } from '../sim/rivers/seasons';
import { shutAt } from './crossings';
import { MOST_TRAVELLERS, fromRouteRef } from './refs';
import { summits } from './summits';

/** Things a crew would name a ship after. */
const HULLS: Concept[] = [
  'sun',
  'moon',
  'star',
  'wind',
  'sea',
  'mother',
  'eagle',
  'wolf',
  'horse',
  'fire',
  'gold',
  'king',
  'white',
  'red',
  'great',
  'old',
  'oak',
  'salt',
];
const list = (a: string[]) =>
  a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;

function goodsOf(w: World, cell: number): number {
  return w.own[cell] ? w.pol[w.own[cell]].goods : 0;
}
/** What one end has and the other lacks. That is what trade is for, and what the simulation weighs. */
function wares(w: World, from: number, to: number): string[] {
  const extra = goodsOf(w, from) & ~goodsOf(w, to);
  return (w.m.nat?.goods ?? RESOURCES).filter((_, i) => i && (extra >> i) & 1).map(s => s.toLowerCase());
}
/** A ship is named in the language of its home port. */
export function route(w: World, ref: number): Told | null {
  const { a: from, b: to, nth } = fromRouteRef(ref);
  const a = w.cities[from];
  const b = w.cities[to];
  const r = w.routes.find(q => q.a === a?.id && q.b === b?.id);
  if (!r) return null;
  const out = wares(w, a.cell, b.cell);
  const home = wares(w, b.cell, a.cell);
  const lines: string[] = [];
  if (out.length) lines.push(`Takes ${list(out.slice(0, 4))} to ${V(b)}`);
  if (home.length) lines.push(`Brings ${list(home.slice(0, 4))} back to ${V(a)}`);
  if (!out.length && !home.length) lines.push('Neither end has a treasure the other lacks');
  const part = r.afloat ?? 0;
  if (part > 0.05)
    {lines.push(
      part > 0.8
        ? 'Nearly all of the way goes by river'
        : part > 0.45
          ? 'More than half of the way goes by river'
          : 'A part of the way goes by river',
    );}
  const worst = r.path.reduce(
    (a, i) => (w.m.land[i] && shutHere(w, i) > (a < 0 ? 0 : shutHere(w, a)) ? i : a),
    -1,
  );
  const shut = !r.sea && part < 0.8 && worst >= 0 ? shutAt(w, worst) : '';
  if (shut) lines.push(`Near ${nearCity(w, worst)} the road is shut for ${shut}`);
  const paved = w.roads?.find(q => (q.a === a.id && q.b === b.id) || (q.a === b.id && q.b === a.id));
  lines.push(`This route has been open for ${inYears(w.year - r.born)}`);
  if (paved && w.year - paved.born > 60) {
    lines.push(`The road under it was paved ${inYears(w.year - paved.born)} ago`);
  }
  const lang = w.cultures[w.cul[a.cell]]?.lang;
  if (nth === MOST_TRAVELLERS) return { lines: [...lines, 'Both ends know how to fly'] };
  if (!r.sea || lang === undefined) return { lines };
  const c = HULLS[hash(a.id * 31 + nth, b.id, r.born) % HULLS.length];
  const word = cap(wordFor(w.langs, lang, c));
  if (!isReal(w)) lines.unshift(`Its name means ${c} in the language of its home port`);
  return { name: `The ${word}`, lines };
}
/** An army in the field: how many, who sent it, against whom and why. */
export function host(w: World, id: number): Told | null {
  const p = w.pol[id];
  if (!p || p.died) return null;
  const r = p.ruler;
  const men = Math.round(p.man);
  const lines = [
    `${P(p)} can call up about ${men > 0 ? heads(men) : PAGE.aFewHundred} people`,
    `Sent by ${title(p.gov, r.fem)} ${r.name}, ${w.year - r.born} years old${r.mart > 0.72 ? ', who is good at war' : r.mart < 0.28 ? ', who is bad at war' : ''}`,
  ];
  if ((p.hired ?? 0) > w.year) lines.push('Some of them are hired swords');
  if (p.exhaust > 0.5) lines.push('The realm is tired of war');
  if (monarchic(p.gov) && r.deeds.length) lines.push(`${r.name} ${r.deeds[r.deeds.length - 1]}`);
  for (const k of w.active) {
    const x = w.wars[k];
    const side = x.a.includes(id) ? x.d : x.d.includes(id) ? x.a : null;
    if (!side) continue;
    const foes = side.filter(q => !w.pol[q].died).map(q => P(w.pol[q]));
    if (foes.length) lines.push(`Fights ${list(foes.slice(0, 3))} in the ${x.name}, since year ${x.from}`);
  }
  return { lines: lines.map(upper) };
}
/** Who can send things up, and how many cities each keeps there. */
export const inSpace = (w: World) =>
  w.alive
    .filter(id => know(w, w.pol[id].cap, TK.space))
    .map(id => ({ pol: id, cities: w.pol[id].sky ?? 0 }))
    .sort((a, b) => b.cities - a.cities || w.pol[b.pol].pop - w.pol[a.pol].pop)
    .slice(0, 8);
export const isLifted = (w: World, a: number) => !know(w, w.cities[a].cell, TK.flight);
/** With engines, or because somebody there can lift a ship with magic. */
const flies = (w: World, i: number) => know(w, i, TK.flight) || gainOf(w, w.cul[i], 'fly') > 0.45;
export const canFly = (w: World, a: number, b: number) =>
  flies(w, w.cities[a].cell) && flies(w, w.cities[b].cell);

export interface Peak {
  cell: number;
  name: string;
  means: string;
  people: string;
}
const LOOKS: Concept[] = [
  'white',
  'old',
  'great',
  'black',
  'red',
  'winter',
  'eagle',
  'wind',
  'god',
  'mother',
];
/** Mountains keep the name that the oldest language of the place gave them, so the names outlive the peoples. */
export function peaks(w: World): Peak[] {
  // Real mountains have real names, and none of them are ours to give.
  if (isReal(w)) return [];
  const root = (l: number) => {
    while (w.langs[l].parent >= 0) l = w.langs[l].parent;
    return l;
  };
  const used = new Set<string>();
  return summits(w.m).flatMap(cell => {
    const people = w.cultures[w.cul[cell]];
    if (!people) return [];
    const lang = root(people.lang);
    for (let t = 0; t < LOOKS.length; t++) {
      const look = LOOKS[(hash(cell, w.cfg.seed) + t) % LOOKS.length];
      const first = wordFor(w.langs, lang, look);
      const last = wordFor(w.langs, lang, 'hill');
      const name = `${cap(first)} ${cap(last)}`;
      if (used.has(name)) continue;
      used.add(name);
      return [{ cell, name, means: `${look} hill`, people: the(people.name) }];
    }
    return [];
  });
}
