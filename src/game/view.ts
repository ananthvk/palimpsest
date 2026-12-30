// Collects what the picture of a city needs to know.
import { disk } from '../sim/land';
import { know } from '../sim/core';
import { TK, eraOf } from '../sim/tech';
import { hash } from '../sim/rng';
import type { CityView } from '../render/skyline';
import type { PlanIn } from './plan';
import type { City, World } from '../sim/types';

/** The same for its plan from above. Directions are the real ones on the map. */
export function planIn(w: World, t: City, deep = true): PlanIn {
  const m = w.m;
  const i = t.cell;
  const way = (a: number, b: number) => Math.atan2(m.sy[b] - m.sy[a], m.sx[b] - m.sx[a]);
  const r = w.religions[t.dead ? (t.rel ?? 0) : w.rel[i]];
  let sx = 0;
  let sy = 0;
  let up = -1;
  let uf = 6;
  for (let d = 0; d < 8; d++) {
    const j = m.nb[i * 8 + d];
    if (j < 0) continue;
    if (!m.land[j]) {
      sx += m.sx[j] - m.sx[i];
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
    for (const q of [...w.routes].sort((a, b) => b.v - a.v)) {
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
    pop: t.pop,
    rings: t.rings ?? [],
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
    era: Math.min(10, eraOf(w.k0[i], w.k1[i])),
    walls: know(w, i, TK.masonry) && t.peak > 8,
    sail: +know(w, i, TK.boats) + +know(w, i, TK.sailing),
    color: p?.color ?? 0xb9cbc7,
    faith: r && !r.folk ? r.color : -1,
    cap: p?.cap === i,
    siege: foes > 2,
    plague: w.plag[i] > 0,
    dead: !!t.dead,
    golden: !!p?.golden,
    wonders: t.wonders.map(q => ({ kind: q.kind, gone: !!q.gone })),
  };
}
