// The town records. Every year each city writes down what changed for it: who rules it, what it believes, whether people
// are sick, whether the realm is at war, and what it has learned. No law reads this and nothing here rolls a die, so it
// cannot change a world. The city map and its stories read it, which is how they can be true about any past year.
import { clamp } from './dmath';
import type { City, World } from './types';

/** Flat lists of numbers, because every snapshot copies them. */
export interface Annals {
  /** year, realm (0 for nobody) */ own: number[];
  /** year, faith */ rel: number[];
  /** first year, last year */ sick: number[];
  /** first year, last year, war */ war: number[];
  /** first year, last year as a capital */ seat: number[];
  /** year, tool */ tech: number[];
  /** What it knew when it last looked. */ k: [number, number];
}
/** Old entries fall away, so a city of three thousand years does not drown in paper. */
export const KEEP = { own: 80, rel: 40, sick: 60, war: 180, seat: 40 };

const blank = (): Annals => ({ own: [], rel: [], sick: [], war: [], seat: [], tech: [], k: [0, 0] });

/** Notes a change of one value: a new pair only when it differs from the last one. */
function turn(list: number[], year: number, value: number, most: number) {
  if (list.length && list[list.length - 1] === value) return;
  list.push(year, value);
  if (list.length > most) list.splice(0, 2);
}
/** Stretches the last span when it reached last year, or opens a new one. */
function span(list: number[], year: number, most: number) {
  const n = list.length;
  if (n && list[n - 1] >= year - 1) list[n - 1] = year;
  else list.push(year, year);
  if (list.length > most) list.splice(0, 2);
}
function learned(a: Annals, half: 0 | 1, known: number, year: number) {
  let fresh = (known & ~a.k[half]) >>> 0;
  if (!fresh) return;
  a.k[half] = (a.k[half] | known) >>> 0;
  for (let bit = 0; fresh; bit++, fresh >>>= 1) if (fresh & 1) a.tech.push(year, half * 32 + bit);
}
/** What a town that empties may be short of. The words finish the sentence "When it emptied, ...". */
export const FAILED = {
  soil: 'the fields around it had failed',
  bread: 'there was not enough bread',
  water: 'the wells were not enough',
  fuel: 'there was nothing left to burn',
  sick: 'a plague was in the streets',
  harvest: 'the harvest had been bad',
  war: 'its realm was at war',
  wreck: 'it had just been wrecked',
  fled: 'almost nobody was left in the country round it',
};
/** The state of a town in its last year. Written once, because the land forgets. */
export interface LastYear {
  pop: number;
  why: (keyof typeof FAILED)[];
}
function lastYear(w: World, c: City): LastYear {
  const i = c.cell;
  const s = c.civic;
  const p = w.own[i];
  const hit = c.scars?.[c.scars.length - 1];
  const all: [keyof typeof FAILED, boolean][] = [
    ['soil', (w.soil?.[i] ?? 0) >= 2],
    ['wreck', !!hit && c.dead - hit[0] < 4],
    ['bread', !!s && s.food < 0.7],
    ['water', !!s && s.water < 0.7],
    ['fuel', !!s && s.fuel < 0.5],
    ['sick', w.plag[i] > 0],
    ['harvest', w.boon[i] < 0.72],
    ['war', p > 0 && w.active.some(id => w.wars[id].a.includes(p) || w.wars[id].d.includes(p))],
    ['fled', w.pop[i] < 0.5],
  ];
  return { pop: clamp(c.pop, 0, 1e6), why: all.filter(x => x[1]).map(x => x[0]) };
}
export function annals(w: World) {
  const y = w.year;
  const fights = new Map<number, number[]>();
  for (const id of w.active) {
    for (const p of [...w.wars[id].a, ...w.wars[id].d]) {
      const l = fights.get(p);
      if (l) l.push(id);
      else fights.set(p, [id]);
    }
  }
  for (let n = 1; n < w.cities.length; n++) {
    const c = w.cities[n];
    if (c?.dead && !c.last) c.last = lastYear(w, c);
    if (!c || c.dead) continue;
    const i = c.cell;
    const a = (c.annals ??= blank());
    const p = w.own[i];
    turn(a.own, y, p, KEEP.own);
    turn(a.rel, y, w.rel[i], KEEP.rel);
    if (w.plag[i] > 0) span(a.sick, y, KEEP.sick);
    if (p && w.pol[p].cap === i) span(a.seat, y, KEEP.seat);
    for (const id of fights.get(p) ?? []) {
      let k = a.war.length - 3;
      while (k >= 0 && a.war[k + 2] !== id) k -= 3;
      if (k >= 0) a.war[k + 1] = y;
      else a.war.push(y, y, id);
    }
    if (a.war.length > KEEP.war) a.war.splice(0, 3);
    learned(a, 0, w.k0[i], y);
    learned(a, 1, w.k1[i], y);
  }
}
