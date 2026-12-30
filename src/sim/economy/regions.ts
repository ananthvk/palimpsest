// Market regions: the country around a stretch of good soil, bounded by mountains and water. They come from the map
// alone and never change, so what people there accept as money outlives the realms that come and go above them.
import { hash01 } from '../rng';
import { NL, type StaticMap } from '../terrain';

export interface Link {
  a: number;
  b: number;
  /** Ease of walking between them. */ land: number;
  /** Ease of sailing between them, and how far that is at the shortest. */ sea: number;
  far: number;
}
export interface Regions {
  n: number;
  /** Region of each cell. Sea cells have 65535. */ of: Uint16Array;
  size: number[];
  /** Its most fertile cell, where the market is. */ heart: number[];
  links: Link[];
}
const BOX = 8;
const NONE = 65535;
const kept = new WeakMap<StaticMap, Regions>();
const boxOf = (m: StaticMap, i: number) => Math.floor((i % m.w) / BOX) + Math.floor(i / m.w / BOX) * 1000;

/** The most fertile land cell of each square of the map. Markets grow where the food is. */
function hearts(m: StaticMap): number[] {
  const best = new Map<number, number>();
  const good = (i: number) => m.fert[i] + (m.coast[i] ? 0.1 : 0) + hash01(i, 77) * 0.05;
  for (const i of m.landCells) {
    const k = boxOf(m, i);
    const b = best.get(k);
    if (b === undefined || good(i) > good(b)) best.set(k, i);
  }
  return [...best.keys()].sort((a, b) => a - b).map(k => best.get(k)!);
}
/** Grows every market outward at walking pace until all land is taken. */
function grow(m: StaticMap, seeds: number[]): Uint16Array {
  const of = new Uint16Array(m.n).fill(NONE);
  const cost = new Float32Array(m.n).fill(1e9);
  const queue: number[][] = [];
  const put = (c: number, i: number) => (queue[Math.floor(c * 4)] ??= []).push(i);
  seeds.forEach((i, r) => {
    of[i] = r;
    cost[i] = 0;
    put(0, i);
  });
  for (let q = 0; q < queue.length; q++) {
    const row = queue[q];
    if (!row) continue;
    for (let k = 0; k < row.length; k++) {
      const i = row[k];
      if (Math.floor(cost[i] * 4) !== q) continue;
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j < 0 || !m.land[j]) continue;
        const c = cost[i] + 0.3 + m.rough[j] * (d & 1 ? 1.4 : 1);
        if (c < cost[j] - 1e-6) {
          cost[j] = c;
          of[j] = of[i];
          put(c, j);
        }
      }
    }
  }
  // An islet with no market of its own belongs to the one across the water.
  const box = new Map(seeds.map((i, r) => [boxOf(m, i), r]));
  for (const i of m.landCells) if (of[i] === NONE) of[i] = box.get(boxOf(m, i))!;
  return of;
}
function connect(m: StaticMap, of: Uint16Array): Link[] {
  const all = new Map<number, Link>();
  const get = (a: number, b: number) => {
    if (a > b) [a, b] = [b, a];
    const k = a * NONE + b;
    let l = all.get(k);
    if (!l) all.set(k, (l = { a, b, land: 0, sea: 0, far: 99 }));
    return l;
  };
  for (const i of m.landCells) {
    for (let d = 0; d < 4; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && m.land[j] && of[j] !== of[i]) get(of[i], of[j]).land += 0.12 / (m.rough[i] + m.rough[j]);
    }
    if (!m.coast[i]) continue;
    for (let q = 0; q < NL; q++) {
      const j = m.link[i * NL + q];
      if (j < 0 || of[j] === of[i]) continue;
      const l = get(of[i], of[j]);
      l.sea += 0.02;
      l.far = Math.min(l.far, m.linkd[i * NL + q]);
    }
  }
  const out = [...all.values()].sort((p, q) => p.a - q.a || p.b - q.b);
  for (const l of out) {
    l.land = Math.min(1, l.land);
    l.sea = Math.min(0.6, l.sea);
  }
  return out;
}
export function regionsOf(m: StaticMap): Regions {
  let r = kept.get(m);
  if (r) return r;
  const heart = hearts(m);
  const of = grow(m, heart);
  const size = heart.map(() => 0);
  for (const i of m.landCells) size[of[i]]++;
  r = { n: heart.length, of, size, heart, links: connect(m, of) };
  kept.set(m, r);
  return r;
}
