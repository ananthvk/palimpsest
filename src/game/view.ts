// Collects what the picture of a city needs to know.
import { disk } from '../sim/land';
import { know } from '../sim/core';
import { TK, eraOf } from '../sim/tech';
import { hash } from '../sim/rng';
import type { CityView } from '../render/skyline';
import type { City, World } from '../sim/types';

export function cityView(w: World, t: City): CityView {
  const m = w.m, i = t.cell, p = w.own[i] ? w.pol[w.own[i]] : null, r = w.religions[w.rel[i]]; let hills = false, foes = 0; disk(w, i, 4, j => { if (m.biome[j] === 11) hills = true; if (p && w.occ[j] && w.own[j] === p.id) foes++; });
  return { seed: hash(w.cfg.seed, t.id, 31) | 0, biome: m.biome[i], sea: !!m.coast[i], river: m.flux[i] > 14, hills, pop: Math.round(2 ** (Math.round(Math.log2(1 + (t.dead ? t.peak * 0.7 : t.pop)) * 3) / 3) - 1), style: hash(w.langs[w.cultures[w.cul[i]]?.lang ?? t.lang].seed, 88) % 6, era: Math.min(8, eraOf(w.k0[i], w.k1[i])), walls: know(w, i, TK.masonry) && t.peak > 8, sail: +know(w, i, TK.boats) + +know(w, i, TK.sailing), color: p?.color ?? 0xb9cbc7, faith: r && !r.folk ? r.color : -1, cap: p?.cap === i, siege: foes > 2, plague: w.plag[i] > 0, dead: !!t.dead, golden: !!p?.golden, wonders: t.wonders.map(q => ({ kind: q.kind, gone: !!q.gone })) };
}
