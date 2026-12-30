// The country a story was first told in: what could be seen from the door, read off the real map.
import { isStrange } from '../../sim/nature';
import { column } from '../../sim/around';
import { hash } from '../../sim/rng';
import { B, R } from '../../sim/kinds';
import { nearCity } from '../../sim/land';
import { natureOf, type Nature } from '../../sim/nature';
import type { Beast } from '../../sim/life';
import type { World } from '../../sim/types';

/** Things in the land and sky that a story may have to explain. */
export type Feature =
  | 'river'
  | 'sea'
  | 'mountain'
  | 'volcano'
  | 'desert'
  | 'forest'
  | 'jungle'
  | 'grass'
  | 'marsh'
  | 'ice'
  | 'moon'
  | 'moons'
  | 'dark'
  | 'suns';
export interface Place {
  cell: number;
  /** What is there, nearest and largest first. */ has: Feature[];
  /** "to the north" for each feature with a direction worth naming. */ way: Partial<Record<Feature, string>>;
  moons: string[];
  /** A town near by, as a link, or the name of the country. */ near: string;
  /** Real beasts of this country: any, small, large, winged, of the water. */
  beasts: { all: string[]; small: string[]; big: string[]; bird: string[]; fish: string[] };
  tree: string;
  grain: string;
  n: Nature;
}
const WAYS = ['east', 'south east', 'south', 'south west', 'west', 'north west', 'north', 'north east'];
const KIND: Partial<Record<number, Feature>> = {
  [B.Mountain]: 'mountain',
  [B.Desert]: 'desert',
  [B.Forest]: 'forest',
  [B.Taiga]: 'forest',
  [B.Mediterranean]: 'forest',
  [B.Jungle]: 'jungle',
  [B.Grass]: 'grass',
  [B.Steppe]: 'grass',
  [B.Savanna]: 'grass',
  [B.Marsh]: 'marsh',
  [B.Ice]: 'ice',
  [B.Tundra]: 'ice',
};
const REACH = 7;
const low = (s: string) => s.toLowerCase();
function lookAround(w: World, cell: number) {
  const m = w.m;
  const n = new Map<Feature, { n: number; d: number; x: number; y: number }>();
  const biomes = new Set<number>();
  const [cx, cy] = [cell % m.w, Math.floor(cell / m.w)];
  const see = (f: Feature, x: number, y: number, d: number, k = 1) => {
    const o = n.get(f) ?? { n: 0, d: 99, x: 0, y: 0 };
    o.n += k;
    o.x += (x - cx) * k;
    o.y += (y - cy) * k;
    o.d = Math.min(o.d, d);
    n.set(f, o);
  };
  for (let y = Math.max(0, cy - REACH); y <= Math.min(m.h - 1, cy + REACH); y++) {
    for (let x = cx - REACH; x <= cx + REACH; x++) {
      const col = column(m, x);
      if (col < 0) continue;
      const i = y * m.w + col;
      const d = Math.hypot(x - cx, y - cy);
      if (d > REACH) continue;
      if (!m.land[i]) {
        see('sea', x, y, d);
        continue;
      }
      if (d < 5) biomes.add(m.biome[i]);
      const f = KIND[m.biome[i]];
      if (f) see(f, x, y, d);
      if (m.flux[i] > 25 && d < 5) see('river', x, y, d, 3);
      if (m.biome[i] === B.Mountain && m.fault[i] > 0.55) see('volcano', x, y, d, 0.5);
    }
  }
  return { n, biomes };
}
/** The way something lies, when it lies clearly to one side. */
function wayOf(o: { x: number; y: number; n: number }): string {
  const [x, y] = [o.x / o.n, o.y / o.n];
  if (Math.hypot(x, y) < 1.6) return '';
  return WAYS[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8];
}
function beastsOf(n: Nature, biomes: Set<number>, coast: boolean): Place['beasts'] {
  const at = (b: Beast) =>
    b.biomes.some(q => biomes.has(q) || (coast && (q === B.Shallows || q === B.Ocean)));
  const live = n.beasts.filter(b => !b.died && !b.monster && b.folk === undefined && at(b));
  const some = (f: (b: Beast) => boolean) => live.filter(f).map(b => low(b.name));
  return {
    all: some(b => !b.sea),
    small: some(b => !b.sea && b.size < 1.2 && b.size > 0.1),
    big: some(b => !b.sea && b.size >= 1.4),
    bird: some(b => b.body.wings > 0 && b.size > 0.2),
    fish: some(b => b.sea || (b.body.foot === 'fin' && b.size > 0.2)),
  };
}
export function placeOf(w: World, cell: number): Place {
  const n = natureOf(w.cfg, w.m);
  const { n: seen, biomes } = lookAround(w, cell);
  const has = [...seen]
    .filter(([f, o]) => o.n >= (f === 'river' ? 3 : f === 'volcano' ? 1 : 4))
    .sort((a, b) => b[1].n / (1 + b[1].d) - a[1].n / (1 + a[1].d))
    .map(x => x[0]);
  has.push(n.moons.length > 1 ? 'moons' : n.moons.length ? 'moon' : 'dark');
  if (n.suns > 1) has.push('suns');
  const way: Place['way'] = {};
  for (const [f, o] of seen) {
    const q = wayOf(o);
    if (q && f !== 'river') way[f] = q;
  }
  const plant = (use: string, or: string) => {
    const p = n.plants.filter(q => q.use === use && q.biomes.some(b => biomes.has(b)));
    return p.length ? low(p[hash(cell, 5) % p.length].name) : or;
  };
  const wood = n.plants.filter(
    q => (q.form === 'tree' || q.form === 'fir' || q.form === 'palm') && q.biomes.some(b => biomes.has(b)),
  );
  return {
    cell,
    has,
    way,
    moons: n.moons.map(q => q.name),
    near: nearCity(w, cell),
    beasts: beastsOf(n, biomes, has.includes('sea')),
    tree: wood.length ? low(wood[hash(cell, 6) % wood.length].name) : 'thorn bush',
    grain: plant('grain', isStrange(n.kind) ? 'bread root' : 'barley'),
    n,
  };
}
export const metalOf = (n: Nature) => low(n.goods[R.Copper]);
