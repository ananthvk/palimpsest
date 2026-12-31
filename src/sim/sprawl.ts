// Towns that grow until they touch. When two great cities under one rule can be crossed on foot without seeing a field,
// people stop saying which one they live in. The whole has a name of its own and a life of its own.
import { apart } from './around';
import { V, ev, fresh, know } from './core';
import { clamp } from './dmath';
import { hash } from './rng';
import { TK } from './tech';
import type { City, World } from './types';

export interface Mega {
  id: number;
  name: string;
  y: number;
  cities: number[];
  pop: number;
  peak: number;
}
export const SPRAWL = {
  /** Thousands of people before a city reaches out. */ from: 110,
  reach: 5.6,
  /** A train reaches further. */ rail: 8,
};
const big = (w: World, c: City) => !c.dead && c.pop > SPRAWL.from && know(w, c.cell, TK.steam);
function near(w: World, a: City, b: City): boolean {
  const r = know(w, a.cell, TK.electric) ? SPRAWL.rail : SPRAWL.reach;
  const room = r * (0.75 + 0.25 * clamp((a.pop + b.pop) / 900));
  return w.own[a.cell] === w.own[b.cell] && apart(w.m, a.cell, b.cell) < room * room;
}
/** One name out of two, the way people say it when they are in a hurry. */
function joined(w: World, a: City, b: City): string {
  const cut = (s: string) => s.slice(0, Math.max(2, Math.ceil(s.length / 2))).replace(/[aeiouy]+$/, '');
  const end = b.name.slice(Math.floor(b.name.length / 2)).toLowerCase();
  return hash(a.id, b.id, 8) % 3 === 0
    ? `Greater ${a.name}`
    : cut(a.name) + (/^[aeiouy]/.test(end) ? '' : 'a') + end;
}
export function sprawl(w: World) {
  if (w.year % 5) return;
  const all = w.cities.filter(c => c && big(w, c));
  const old = w.megas ?? [];
  if (all.length < 2 && !old.length) return;
  const seen = new Set<number>();
  const next: Mega[] = [];
  for (const s of [...all].sort((a, b) => b.pop - a.pop || a.id - b.id)) {
    if (seen.has(s.id)) continue;
    const group = [s];
    seen.add(s.id);
    for (let k = 0; k < group.length; k++) {
      for (const c of all) {
        if (!seen.has(c.id) && near(w, group[k], c)) {
          seen.add(c.id);
          group.push(c);
        }
      }
    }
    if (group.length < 2) continue;
    const pop = group.reduce((n, c) => n + c.pop, 0);
    const was = old.find(m => !next.includes(m) && m.cities.some(id => group.some(c => c.id === id)));
    const m: Mega = was ?? {
      id: (w.megaId = (w.megaId ?? 0) + 1),
      name: joined(w, group[0], group[1]),
      y: w.year,
      cities: [],
      pop,
      peak: pop,
    };
    m.cities = group.map(c => c.id);
    m.pop = pop;
    m.peak = Math.max(m.peak, pop);
    next.push(m);
    if (!was) {
      // Towns shrink and touch again. That is worth a word, and not the same wonder twice.
      const key = `mega ${group[0].id}`;
      const again = !!w.firsts[key] || !!w.firsts[`mega ${group[1].id}`];
      for (const c of group) w.firsts[`mega ${c.id}`] ??= w.year;
      if (again) {
        ev(
          w,
          'city',
          0,
          `The gap between ${V(group[0])} and ${V(group[1])} is built over again. The old name for the whole of it was never quite forgotten: ${m.name}`,
          s.cell,
        );
        continue;
      }
      ev(
        w,
        'city',
        next.length + old.length < 2 ? 3 : 2,
        `${group.length > 2 ? `${V(group[0])}, ${V(group[1])} and ${group.length - 2 === 1 ? V(group[2]) : `${group.length - 2} more`}` : `${V(group[0])} and ${V(group[1])}`} have grown into each other. There is no field left between them. People call the whole of it ${m.name}, and it never goes dark`,
        s.cell,
      );
    }
  }
  for (const m of old) {
    if (!next.includes(m) && m.cities.length) {
      ev(
        w,
        'city',
        1,
        fresh(w, [
          `Grass comes up between the old suburbs of ${m.name}. It is ${m.cities.length} towns again, and some of those are generous counting`,
          `There is a field in the middle of what was ${m.name}. Somebody has put a cow in it`,
          `The last lamp between the towns of ${m.name} is not replaced. From a hill one can count them again: ${m.cities.length}`,
          `The carriers of ${m.name} turn round earlier every year. In the end each of its towns has its own again`,
        ]),
        w.cities[m.cities[0]].cell,
      );
    }
  }
  w.megas = next;
}
