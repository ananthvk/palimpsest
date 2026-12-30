// Masters, pupils and ways of teaching, told for the pages about them.
import { C, V } from '../sim/core';
import { CRAFTS, CRAFT_KEYS, type CraftKey } from '../sim/learning/crafts';
import { masterOf, type Master } from '../sim/learning';
import { PART_KEYS, answer, worth, type Part, type Schooling } from '../sim/learning/ways';
import type { World } from '../sim/types';
import { shownPerson } from './people';
import type { Sitting } from '../render/figure';

export interface SchoolingD {
  id: number;
  name: string;
  people: string;
  y: number;
  parts: Record<Part, string>;
  /** What it replaced, in a sentence. */ from: string;
  made: number;
  good: { keeps: number; wide: number; tells: number; open: number; fresh: number };
  users: string[];
}
export function schoolingD(w: World, s: Schooling): SchoolingD {
  const L = w.learning!;
  const old = s.from ? L.ways[s.from - 1] : null;
  const parts = {} as Record<Part, string>;
  for (const p of PART_KEYS) parts[p] = answer(p, s[p]).say;
  return {
    id: s.id,
    name: s.name,
    people: C(w.cultures[s.cul]),
    y: s.y,
    parts,
    from: old && s.changed ? `Until ${s.y} it was ${answer(s.changed, old[s.changed]).say}` : '',
    made: s.made,
    good: worth(s),
    users: w.cultures.filter(c => c && !c.died && c.teaches === s.id && c.cells).map(c => C(c)),
  };
}
export interface HandD {
  id: number;
  name: string;
  craft: string;
  skill: number;
  born: number;
  died?: number;
  town: string;
}
const hand = (w: World, x: Master): HandD => ({
  id: x.id,
  name: `[[m${x.id}|${x.name}]]`,
  craft: CRAFTS[x.craft].who,
  skill: x.skill,
  born: x.born,
  died: x.died,
  town: V(w.cities[x.city]),
});
export interface MasterD extends HandD {
  house?: string;
  how?: string;
  people: string;
  secrets: { s: string; alone: boolean }[];
  /** From the first of the line down to whoever taught this one. */ line: HandD[];
  /** Teachers further back whom nobody remembers. */ gap: number;
  nth: number;
  way: string;
  pupils: HandD[];
  taught: number;
  sitter: Sitting | null;
}
export function masterPage(w: World, id: number): MasterD | null {
  const x = masterOf(w, id);
  if (!x) return null;
  const line: Master[] = [];
  let q = x.of ? masterOf(w, x.of) : undefined;
  while (q && line.length < 12) {
    line.unshift(q);
    q = q.of ? masterOf(w, q.of) : undefined;
  }
  const all = w.learning!.masters;
  const s = typeof x.way === 'number' ? w.learning!.ways[x.way - 1] : null;
  return {
    ...hand(w, x),
    house: x.house,
    how: x.how,
    people: C(w.cultures[x.cul]),
    secrets: x.secrets.map(t => ({
      s: t,
      alone: !all.some(o => !o.died && o.id !== x.id && o.secrets.includes(t)),
    })),
    line: line.map(o => hand(w, o)),
    gap: (line[0]?.nth ?? x.nth) - 1,
    nth: x.nth,
    way:
      x.way === 'parent'
        ? 'taught at home, by a parent'
        : s
          ? `taught ${answer('who', s.who).say}, ${answer('means', s.means).say}`
          : 'taught by nobody',
    pupils: all.filter(o => o.of === x.id).map(o => hand(w, o)),
    taught: x.taught,
    sitter: shownPerson(w, x.cul, x.id * 31 + 7, x.fem),
  };
}
export interface CraftsD {
  crafts: { name: string; v: number; mean: number; best: HandD | null }[];
  way: SchoolingD | null;
}
export function craftsOf(w: World, id: number): CraftsD | null {
  const c = w.cultures[id];
  const L = w.learning;
  if (!c?.crafts || !L) return null;
  const best = new Map<CraftKey, Master>();
  for (const x of L.masters) {
    if (x.died || w.cul[w.cities[x.city].cell] !== id) continue;
    if ((best.get(x.craft)?.skill ?? 0) < x.skill) best.set(x.craft, x);
  }
  return {
    crafts: CRAFT_KEYS.filter(k => (c.crafts![k] ?? 0) > 0.03 || best.has(k)).map(k => ({
      name: CRAFTS[k].name,
      v: c.crafts![k] ?? 0,
      mean: L.mean[k] ?? 0,
      best: best.has(k) ? hand(w, best.get(k)!) : null,
    })),
    way: c.teaches ? schoolingD(w, L.ways[c.teaches - 1]) : null,
  };
}
export const townHands = (w: World, id: number) =>
  (w.learning?.masters ?? [])
    .filter(x => !x.died && x.city === id)
    .sort((a, b) => b.skill - a.skill)
    .slice(0, 6)
    .map(x => hand(w, x));
export interface LearningD {
  best: HandD[];
  longest: (HandD & { nth: number }) | null;
  lost: { y: number; what: string; by: string; people: string }[];
  ways: SchoolingD[];
  parents: number;
  alone: number;
  alive: number;
}
export function learningBook(w: World): LearningD | null {
  const L = w.learning;
  if (!L) return null;
  const alive = L.masters.filter(x => !x.died);
  const long = alive.reduce<Master | null>((a, b) => (!a || b.nth > a.nth ? b : a), null);
  const used = new Map<number, number>();
  for (const c of w.cultures) {
    if (c && !c.died && c.teaches && c.cells) used.set(c.teaches, (used.get(c.teaches) ?? 0) + c.cells);
  }
  return {
    best: [...alive]
      .sort((a, b) => b.skill - a.skill || a.id - b.id)
      .filter((x, k, all) => all.slice(0, k).filter(q => q.craft === x.craft).length < 2)
      .slice(0, 14)
      .map(x => hand(w, x)),
    longest: long && { ...hand(w, long), nth: long.nth },
    lost: [...L.lost]
      .reverse()
      .slice(0, 14)
      .map(q => ({ y: q.y, what: q.what, by: q.by, people: C(w.cultures[q.cul]) })),
    ways: [...used]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([id]) => schoolingD(w, L.ways[id - 1])),
    parents: alive.filter(x => x.way === 'parent').length,
    alone: alive.filter(x => x.way === 'alone').length,
    alive: alive.length,
  };
}
