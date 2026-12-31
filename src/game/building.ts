// Styles and materials of building, for the pages of peoples, towns and the encyclopedia.
import { C, V } from '../sim/core';
import type { Style } from '../sim/building';
import { DOORS, PLANS, ROOFS, TOWERS, TRIMS } from '../sim/building/shapes';
import { STUFF } from '../sim/building/stuff';
import type { World } from '../sim/types';
import { styleIn, type Look } from './looks';

export interface StyleD {
  id: number;
  name: string;
  people: string;
  y: number;
  died: number;
  city: string;
  why: string;
  towns: number;
  most: number;
  looks: string;
  from: string[];
  led: string[];
  /** For its picture. */ look: Look;
  dry: boolean;
}
const spoken = (s: Style) => {
  const g = s.genes;
  return `${ROOFS[g.roof].says[0].toUpperCase()}${ROOFS[g.roof].says.slice(1)}, ${DOORS[g.door].says}, ${TOWERS[g.tower].says}. ${PLANS[g.plan].says[0].toUpperCase()}${PLANS[g.plan].says.slice(1)}. ${s.dress < 0.25 ? 'The walls are almost bare' : `On the walls, ${s.dress > 0.75 && g.trim !== 'plain' ? 'wherever there is room, ' : ''}${TRIMS[g.trim].says}`}`;
};
function read(w: World, s: Style, n: number, stuff: string): StyleD {
  const at = w.cities[s.city].cell;
  return {
    id: s.id,
    name: s.name,
    people: C(w.cultures[s.cul]),
    y: s.y,
    died: s.died ?? 0,
    city: V(w.cities[s.city]),
    why: s.why,
    towns: n,
    most: s.most,
    looks: spoken(s),
    from: (s.from ?? []).map(i => w.styles![i - 1].name),
    led: w.styles!.filter(x => x.from?.includes(s.id)).map(x => x.name),
    look: { ...styleIn(w, s), stuff, wall: STUFF[stuff].color, era: s.era },
    dry: w.m.moist[at] < 0.32,
  };
}
/** How many towns stand in each style, and what they are mostly made of. */
function count(w: World) {
  const n = new Map<number, number>();
  const stuff = new Map<number, Map<string, number>>();
  for (const c of w.cities) {
    if (!c || c.dead || !c.built) continue;
    const { style, stuff: k } = c.built;
    n.set(style, (n.get(style) ?? 0) + 1);
    const m = stuff.get(style) ?? new Map<string, number>();
    m.set(k, (m.get(k) ?? 0) + 1);
    stuff.set(style, m);
  }
  const top = (id: number) => {
    const live = [...(stuff.get(id) ?? [])].sort((a, b) => b[1] - a[1])[0]?.[0];
    if (live) return live;
    const old = w.cities.find(c => c?.built?.log.some(e => e[1] === id));
    return old?.built?.log.find(e => e[1] === id)?.[2] ?? 'wood';
  };
  return { n, top };
}
export interface BuildingD {
  styles: StyleD[];
  gone: number;
  stuff: { name: string; towns: number; lasts: number; burns: number }[];
}
export function buildingBook(w: World): BuildingD {
  const { n, top } = count(w);
  const all = w.styles ?? [];
  const live = all.filter(s => n.get(s.id)).sort((a, b) => n.get(b.id)! - n.get(a.id)!);
  const dead = all.filter(s => !n.get(s.id) && s.most > 2).sort((a, b) => b.most - a.most);
  const uses = new Map<string, number>();
  for (const c of w.cities) {
    if (c && !c.dead && c.built) uses.set(c.built.stuff, (uses.get(c.built.stuff) ?? 0) + 1);
  }
  return {
    styles: [...live.slice(0, 18), ...dead.slice(0, 8)].map(s => read(w, s, n.get(s.id) ?? 0, top(s.id))),
    gone: all.length - live.length,
    stuff: [...uses]
      .sort((a, b) => b[1] - a[1])
      .map(([k, towns]) => ({ name: STUFF[k].name, towns, lasts: STUFF[k].lasts, burns: STUFF[k].burns })),
  };
}
export function peopleBuild(w: World, id: number): StyleD | null {
  const s = w.cultures[id]?.style;
  if (!s) return null;
  const { n, top } = count(w);
  return read(w, w.styles![s - 1], n.get(s) ?? 0, top(s));
}
export interface TownBuildD {
  now: string;
  says: string;
  style: StyleD;
  since: number;
  fires: number;
  log: string[];
}
export function townBuild(w: World, id: number): TownBuildD | null {
  const b = w.cities[id]?.built;
  if (!b?.style) return null;
  const { n, top } = count(w);
  return {
    now: STUFF[b.stuff].name,
    says: STUFF[b.stuff].says,
    style: read(w, w.styles![b.style - 1], n.get(b.style) ?? 0, top(b.style)),
    since: b.y,
    fires: w.cities[id].fires ?? 0,
    log: b.log.map(([y, s, k]) => `${y}: ${STUFF[k].name}, ${w.styles![s - 1].name}`),
  };
}
