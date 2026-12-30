// What the pages say about waste: a town's own, and the world's.
import { P, V } from '../sim/core';
import { KINDS, STUFF, type Stuff } from '../sim/waste/kinds';
import { WAYS } from '../sim/waste/ways';
import { heapOf, seaDirt } from '../sim/waste/places';
import type { World } from '../sim/types';

export interface TownWasteD {
  rows: { name: string; color: string; lies: number; way: string; says: string; since: number }[];
  water: string;
  /** Extra lines, with links. */ more: string[];
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function townWaste(w: World, id: number): TownWasteD | null {
  const c = w.cities[id];
  const t = c?.waste;
  if (!t || c.dead) return null;
  const more: string[] = [];
  const heap = heapOf(w, c);
  const h = w.waste!.heaps.find(x => x.city === id);
  if (h && heap > 0.02) {
    more.push(
      `The heap outside the wall was begun in ${h.y}${heap > 0.8 ? ', and nobody can see over it any more' : heap > 0.3 ? ', and has a road up it' : ''}`,
    );
  }
  const to = t.to ? w.cities[t.to] : null;
  if (to) more.push(`Some of it goes to ${V(to)}, for money`);
  const from = [...w.waste!.sent].filter(([, x]) => x === id).map(([x]) => V(w.cities[x]));
  if (from.length) more.push(`It takes in the waste of ${from.slice(0, 4).join(', ')}, for money`);
  const d = w.waste!.water[c.cell];
  return {
    rows: STUFF.filter(k => t.lie[k] > 0.03 || t.way[k]).map(k => {
      const way = t.way[k] ?? 'leave';
      return {
        name: KINDS[k].name,
        color: KINDS[k].color,
        lies: Math.min(1, t.lie[k]),
        way: `They ${WAYS[way].name}`,
        says: WAYS[way].says,
        since: t.since[k] ?? 0,
      };
    }),
    water:
      d > 0.8
        ? 'The river has a colour, and it is not always the same one'
        : d > 0.35
          ? 'People upstream are careless, and the water tastes of them'
          : d > 0.1
            ? 'The water is cloudy after rain'
            : '',
    more,
  };
}
export interface WasteD {
  kinds: { name: string; color: string; says: string; lies: number; stayed: number }[];
  /** Year, then how thick each lay in the towns, in thousandths. */ log: number[][];
  sea: number;
  ways: {
    stuff: string;
    list: { name: string; says: string; gives: string; towns: number; first: number }[];
  }[];
  worst: { town: string; dirt: number }[];
  rivers: string[];
  trade: string[];
}
export function wastePage(w: World): WasteD | null {
  const s = w.waste;
  if (!s) return null;
  const live = w.cities.filter(c => c && !c.dead && c.waste);
  const people = live.reduce((a, c) => a + c.pop, 0) || 1;
  const kinds = STUFF.filter(k => s.made[k] > 0 || s.log.some(l => l[1 + STUFF.indexOf(k)] > 0));
  const using = (k: Stuff, way: string) => live.filter(c => c.waste!.way[k] === way).length;
  return {
    kinds: kinds.map(k => ({
      ...{ name: KINDS[k].name, color: KINDS[k].color, says: KINDS[k].says },
      lies: live.reduce((a, c) => a + c.pop * c.waste!.lie[k], 0) / people,
      stayed: s.made[k] ? s.stayed[k] / s.made[k] : 0,
    })),
    log: s.log.map(l => [l[0], ...kinds.map(k => l[1 + STUFF.indexOf(k)] ?? 0)]),
    sea: seaDirt(w),
    ways: kinds.map(k => ({
      stuff: KINDS[k].name,
      list: Object.entries(WAYS)
        .filter(([key]) => w.firsts[`waste ${k} ${key}`])
        .map(([key, x]) => ({
          ...{ name: cap(x.name), says: x.says, gives: x.gives ?? '' },
          towns: using(k, key),
          first: w.firsts[`waste ${k} ${key}`],
        }))
        .sort((a, b) => b.towns - a.towns || a.first - b.first),
    })),
    worst: [...live]
      .sort((a, b) => b.waste!.dirt - a.waste!.dirt)
      .slice(0, 6)
      .map(c => ({ town: V(c), dirt: Math.min(1, c.waste!.dirt) })),
    rivers: live
      .filter(c => s.water[c.cell] > 0.5)
      .sort((a, b) => s.water[b.cell] - s.water[a.cell])
      .slice(0, 6)
      .map(V),
    trade: [...s.sent]
      .filter(
        ([a, b]) =>
          !w.cities[a].dead && !w.cities[b].dead && w.own[w.cities[a].cell] && w.own[w.cities[b].cell],
      )
      .slice(0, 8)
      .map(
        ([a, b]) =>
          `${V(w.cities[a])}, of ${P(w.pol[w.own[w.cities[a].cell]])}, sends it to ${V(w.cities[b])}, of ${P(w.pol[w.own[w.cities[b].cell]])}`,
      ),
  };
}
