// Collects what the picture of a city needs to know.
import type { CityView } from './shapes';
import { eastOf } from '../sim/around';
import { disk } from '../sim/land';
import { know } from '../sim/core';
import { TK, eraOf } from '../sim/tech';
import { hash } from '../sim/rng';
import { earthBeasts, earthPlants } from '../sim/life';
import { outdoors } from './art';
import { buildIn, lookNow } from './looks';
import type { PlanIn } from './plan';
import type { City, World } from '../sim/types';

/** What grows and what walks here, on Earth as elsewhere. */
export const plantsOf = (w: World) => w.m.nat?.plants ?? EARTH_PLANTS;
export const beastsOf = (w: World) => w.m.nat?.beasts ?? EARTH_BEASTS;
const EARTH_PLANTS = earthPlants();
const EARTH_BEASTS = earthBeasts();
/** How much of the country around a town is wood, by the kind of land. */
const GREEN: Record<number, number> = {
  3: 0.05,
  4: 0.75,
  5: 0.65,
  6: 0.18,
  7: 0.03,
  8: 0.01,
  9: 0.12,
  10: 0.9,
  11: 0.4,
  12: 0.35,
  13: 0.3,
};
/** The rings of a city, and the one it is growing now, so that a living town spreads a little every year. */
function growing(w: World, t: City): PlanIn['rings'] {
  const rings = t.rings ?? [];
  const last = rings[rings.length - 1];
  if (t.dead || !last || last[0] >= w.year || t.pop < last[1] * 1.03) return rings;
  return [...rings, [w.year, Math.round(t.pop * 100) / 100, eraOf(w.k0[t.cell], w.k1[t.cell]), 0]];
}
/** The same for its plan from above. Directions are the real ones on the map. */
export function planIn(w: World, t: City, deep = true): PlanIn {
  const m = w.m;
  const i = t.cell;
  const way = (a: number, b: number) => Math.atan2(m.sy[b] - m.sy[a], eastOf(m, b, a));
  const r = w.religions[t.dead ? (t.rel ?? 0) : w.rel[i]];
  let sx = 0;
  let sy = 0;
  let up = -1;
  let uf = 6;
  for (let d = 0; d < 8; d++) {
    const j = m.nb[i * 8 + d];
    if (j < 0) continue;
    if (!m.land[j]) {
      sx += eastOf(m, j, i);
      sy += m.sy[j] - m.sy[i];
    } else if (m.down[j] === i && m.flux[j] > uf) {
      uf = m.flux[j];
      up = j;
    }
  }
  const sea = m.coast[i] && sx * sx + sy * sy > 0.01 ? Math.atan2(sy, sx) : null;
  const down = m.down[i];
  const flows = m.flux[i] > 14 && down >= 0;
  const out = flows ? (m.land[down] || sea === null ? way(i, down) : sea) : 0;
  const roads = new Map<number, PlanIn['roads'][0]>();
  if (!t.dead) {
    for (const q of [...w.routes].sort((a, b) => a.born - b.born || a.a - b.a || a.b - b.b)) {
      const o = q.a === t.id ? q.b : q.b === t.id ? q.a : 0;
      if (o && !roads.has(o)) {
        const p = q.path;
        const at = p[0] === i ? p[Math.min(3, p.length - 1)] : p[Math.max(0, p.length - 4)];
        roads.set(o, {
          ang: way(i, at === i ? w.cities[o].cell : at),
          name: w.cities[o].name,
          id: o,
          sea: q.sea,
        });
      }
    }
  }
  return {
    seed: hash(w.cfg.seed, t.id, 47) | 0,
    name: t.name,
    founded: t.founded,
    now: t.dead || w.year,
    dead: t.dead,
    sunk: !!t.sunk,
    pop: t.pop,
    rings: growing(w, t),
    scars: t.scars,
    sea,
    river: flows
      ? [up >= 0 ? way(i, up) : out + Math.PI, out, Math.min(1.6, Math.sqrt(m.flux[i]) / 9)]
      : null,
    roads: [...roads.values()].slice(0, 6),
    cap: !t.dead && !!w.own[i] && w.pol[w.own[i]].cap === i,
    faith: r && !r.folk ? r.color : -1,
    faithName: r?.name ?? '',
    sail: know(w, i, TK.boats),
    dry: [7, 8, 9, 13].includes(m.biome[i]),
    wonders: t.wonders.map(q => ({ name: q.name, kind: q.kind, y: q.y, gone: q.gone })),
    green: GREEN[m.biome[i]] ?? 0.1,
    orchards: plantsOf(w).some(x => x.use === 'fruit' && x.biomes.includes(m.biome[i])),
    build: buildIn(w, t),
    statues: outdoors(w, t.id),
    over: deep && t.over ? planIn(w, w.cities[t.over], false) : null,
  };
}
export function cityView(w: World, t: City): CityView {
  const m = w.m;
  const i = t.cell;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const r = w.religions[w.rel[i]];
  let hills = false;
  let foes = 0;
  disk(w, i, 4, j => {
    if (m.biome[j] === 11) hills = true;
    if (p && w.occ[j] && w.own[j] === p.id) foes++;
  });
  return {
    seed: hash(w.cfg.seed, t.id, 31) | 0,
    biome: m.biome[i],
    sea: !!m.coast[i],
    river: m.flux[i] > 14,
    hills,
    pop: Math.round(2 ** (Math.round(Math.log2(1 + (t.dead ? t.peak * 0.7 : t.pop)) * 3) / 3) - 1),
    style: hash(w.langs[w.cultures[w.cul[i]]?.lang ?? t.lang].seed, 88) % 6,
    look: lookNow(w, t),
    era: Math.min(10, eraOf(w.k0[i], w.k1[i])),
    walls: know(w, i, TK.masonry) && t.peak > 8,
    sail: +know(w, i, TK.boats) + +know(w, i, TK.sailing),
    color: p?.color ?? 0xb9cbc7,
    faith: r && !r.folk ? r.color : -1,
    cap: p?.cap === i,
    siege: foes > 2,
    plague: w.plag[i] > 0,
    dead: !!t.dead,
    sunk: !!t.sunk,
    golden: !!p?.golden,
    wonders: t.wonders.map(q => ({ kind: q.kind, gone: !!q.gone })),
  };
}
