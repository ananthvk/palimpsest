// What a world and a people know of metal, for their pages.
import { C, P } from '../sim/core';
import { edge, metalName, metalOf } from '../sim/metals';
import { elements } from '../sim/metals/elements';
import { USES, type UseKey } from '../sim/metals/uses';
import type { World } from '../sim/types';

export interface MetalD {
  id: number;
  name: string;
  color: number;
  hard: number;
  tough: number;
  heavy: number;
  melt: number;
  smelt: number;
  rust: number;
  rare: number;
  wire: number;
  mana: number;
  holy: number;
  /** "9 parts copper, 1 part tin" */ made: string;
  how: string;
  /** What peoples make of it today, with how many of them. */ for: string[];
  who: number;
}
const parts = (w: World, of: [number, number, number]) => {
  const [a, b, y] = of;
  if (y < 0.05) return `${metalName(w, a)} with a pinch of ${metalName(w, b)}`;
  const n = y === 0.25 ? [3, 1] : y === 0.1 ? [9, 1] : [11, 9];
  return `${n[0]} parts ${metalName(w, a)}, ${n[1]} ${n[1] === 1 ? 'part' : 'parts'} ${metalName(w, b)}`;
};
export function metalBook(w: World): { all: MetalD[]; waiting: number } {
  const M = w.metals;
  const live = w.cultures.filter(c => c && !c.died && c.metal);
  const ids = [...elements(w.m).keys()].filter(k => k && M?.first[k]).concat((M?.made ?? []).map(x => x.id));
  const all = ids.map(id => {
    const x = metalOf(w, id);
    const f = M!.first[id];
    const made = M!.made.find(q => q.id === id);
    const uses = (Object.keys(USES) as UseKey[])
      .map(u => ({ u, n: live.filter(c => c.metal!.best[u] === id).length }))
      .filter(q => q.n)
      .sort((a, b) => b.n - a.n);
    const who = `the ${C(w.cultures[f.cul])}`;
    return {
      id,
      name: x.name,
      color: x.color,
      hard: x.hard,
      tough: x.tough,
      heavy: x.heavy,
      melt: x.melt,
      smelt: x.smelt,
      rust: x.rust,
      rare: x.rare,
      wire: x.wire,
      mana: x.mana,
      holy: x.holy,
      made: made?.of ? parts(w, made.of) : '',
      how:
        made?.how === 'fell'
          ? `It fell from the sky in ${f.y}, on the land of ${who}`
          : made?.how === 'left'
            ? `It is what was left in ${f.y}, where a god ended`
            : made
              ? `First melted ${made.by ? `by ${made.by} ` : ''}among ${who}, in ${f.y}`
              : `First won from its ore by ${who}, in ${f.y}`,
      for: uses.map(q => `${USES[q.u].name} (${q.n})`),
      who: live.filter(c => c.metal!.knows[id]).length,
    };
  });
  return {
    all: all.sort((a, b) => b.who - a.who || a.id - b.id),
    waiting: elements(w.m).length - 1 - all.filter(x => x.id < 64).length,
  };
}
export interface SmithyD {
  uses: { what: string; of: string; color: number }[];
  /** How its arms compare, 1 for as good as the neighbours. */ edge: number;
  realm: string;
}
export function smithy(w: World, id: number): SmithyD | null {
  const s = w.cultures[id]?.metal;
  if (!s) return null;
  const uses = (Object.keys(USES) as UseKey[])
    .filter(u => s.best[u])
    .map(u => ({ what: USES[u].name, of: metalName(w, s.best[u]!), color: metalOf(w, s.best[u]!).color }));
  const p = w.alive.map(q => w.pol[q]).find(q => q.cul === id);
  return uses.length ? { uses, edge: edge(w, id), realm: p ? P(p) : '' } : null;
}
