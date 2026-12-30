// The late age. When there is nothing left to invent, the question becomes whether anyone can stop.
import { clamp } from './dmath';
import { chance, hash, pick, rint, wpick } from './rng';
import { P, V, cellsOf, ev, index, setFood } from './core';
import { disk } from './land';
import { NT, TECHS, TK, has } from './tech';
import { peace } from './war';
import type { World } from './types';

export interface Late { council: { name: string; from: number; seat: number; broken: number } | null; quiet: number; winter: number; arks: number; ark: number; star: string }

export function late(w: World) {
  if (!w.firsts.atom && !w.late.winter) return; council(w); lastWar(w); arks(w);
}
/** After enough burning cities, the powers build a room to argue in. It works until the strong stop turning up. */
function council(w: World) {
  const l = w.late, c = l.council;
  if (!c) { if (w.year < l.quiet || !w.firsts.atom || w.alive.length < 8 || !chance(w, w.active.length > 5 ? 0.03 : 0.008)) return;
    const t = wpick(w, w.cities.filter(x => x && !x.dead && x.pop > 20 && w.own[x.cell]), x => x.pop); if (!t) return; const name = pick(w, ['Council of Realms', 'Assembly of Nations', 'Long Table', 'Parliament of Peoples']); l.council = { name, from: w.year, seat: t.id, broken: 0 };
    for (const x of [...w.active]) if (chance(w, 0.6)) peace(w, w.wars[x], '', 'Settled at the table'); ev(w, 'state', 3, `Tired of counting the dead, ${w.alive.length} realms found the ${name} in ${V(t)}. The first session is spent on the shape of the table`, t.cell); return; }
  c.broken = Math.max(0, c.broken - 0.004) + w.active.length * 0.0022; const big = w.pol[w.stats.big], hub = w.cities[c.seat], strong = big && big.pop > w.stats.pop * 0.33;
  if (hub.dead || (w.year - c.from > 25 && chance(w, 0.003 + c.broken * 0.05 + (strong ? 0.02 : 0)))) { l.council = null; l.quiet = w.year + 60 + rint(w, 120); ev(w, 'state', 3, `The ${c.name} falls after ${w.year - c.from} years. ${hub.dead ? `${V(hub)} is gone, and no one agrees where to meet` : strong ? `${P(big)} leaves the table, and no one can make it come back` : pick(w, ['No one votes to end it. They simply stop coming', 'Its last resolution condemns everyone'])}`, hub.cell); }
}
/** Two powers that can each end the world, already at war, and no table left to sit at. */
function lastWar(w: World) {
  const l = w.late; if (!w.firsts.atom || w.year - w.firsts.atom < 70 || (l.winter && w.year - l.winter < 700)) return; const tot = w.stats.pop;
  for (const x of w.active) { const W = w.wars[x], a = w.pol[W.a[0]], d = w.pol[W.d[0]]; if (a.died || d.died || !has(a.k0, a.k1, TK.atom) || !has(d.k0, d.k1, TK.atom) || Math.min(a.pop, d.pop) < tot * 0.055) continue;
    const dread = (l.council ? 0.15 : 1) * (a.ruler.mad || d.ruler.mad ? 3 : 1) * (0.4 + Math.max(W.exA, W.exD)); if (chance(w, 0.011 * dread)) { ruin(w, a.id, d.id); return; } }
}
function ruin(w: World, a: number, d: number) {
  const l = w.late, m = w.m, sides = new Set([a, d]); for (const x of w.active) { const W = w.wars[x], all = [...W.a, ...W.d]; if (all.includes(a) || all.includes(d)) for (const q of all) sides.add(q); } for (const q of w.alive) if (sides.has(w.pol[q].over)) sides.add(q);
  const hit = w.cities.filter(c => c && !c.dead && sides.has(w.own[c.cell])).sort((x, y) => y.pop - x.pop).slice(0, 60); const A = P(w.pol[a]), D = P(w.pol[d]), before = w.stats.pop;
  for (const c of hit) { c.pop *= 0.12; w.ruin[c.cell] = 1; disk(w, c.cell, 3.5, (j, f) => { w.pop[j] *= 1 - 0.8 * f; w.dev[j] *= 1 - f; w.boon[j] = Math.min(w.boon[j], 0.3); }); }
  for (const c of hit.slice(0, 14)) ev(w, 'city', 2, `${V(c)}, home to ${c.pop / 0.12 > 1000 ? `${(c.pop / 120).toFixed(1)} million` : `${Math.max(1, Math.round(c.pop / 0.12))},000`}, is gone`, c.cell);
  l.winter = w.year; if (l.council) { l.council = null; l.quiet = w.year + 200; }
  for (const x of [...w.active]) peace(w, w.wars[x], '', 'No one was left to sign it');
  // The sky closes over everyone. What each land still knows afterwards depends on who lived, so it differs from valley to valley.
  for (const i of m.landCells) { w.pop[i] *= 0.62; w.boon[i] *= 0.3; w.dev[i] *= 0.4; w.unrest[i] = clamp(w.unrest[i] + 0.3); w.traffic[i] *= 0.2; const keep = [2, 3, 3, 4, 4, 4][hash(w.cfg.seed + w.year, Math.floor(m.sx[i] / 14), Math.floor(m.sy[i] / 12)) % 6];
    for (let t = NT - 1; t > 3; t--) if (TECHS[t].era > keep) { if (t < 32) w.k0[i] = (w.k0[i] & ~(1 << t)) >>> 0; else w.k1[i] = (w.k1[i] & ~(1 << (t - 32))) >>> 0; } setFood(w, i); }
  for (const id of w.alive) { const p = w.pol[id]; p.k0 = w.k0[p.cap]; p.k1 = w.k1[p.cap]; p.gold = 0; p.legit = Math.min(p.legit, sides.has(id) ? 0.05 : 0.25); p.golden = 0; for (const i of [...cellsOf(id)]) if (i !== p.cap && w.dist[i] > p.reach * 0.3 && !w.occ[i] && hash(id, Math.floor(m.sx[i] / 9), Math.floor(m.sy[i] / 9)) % 5 < 3) w.own[i] = 0; }
  for (const t of TECHS) if (t.era > 2 && !m.landCells.some(i => has(w.k0[i], w.k1[i], t.id))) delete w.firsts[t.key];
  let now = 0; for (const i of m.landCells) now += w.pop[i]; w.stats.dead += before - now; index(w);
  ev(w, 'war', 3, `${A} and ${D} empty their silos in one afternoon. ${hit.length} cities are gone before dark. Then the sky closes`, hit[0]?.cell ?? w.pol[a].cap);
}
const VOICES = ['They ask if we are still fighting', 'They have a king now. They ask if that is normal', 'They have forgotten our word for rain', 'They say the soil is good and the sunsets last a week', 'They want to know who won'];
/** Some people look at all this and leave. */
function arks(w: World) {
  const l = w.late; if (!w.firsts.space) return;
  if (l.star && w.year - l.ark > 60 && chance(w, 0.01)) { ev(w, 'culture', 2, `A faint voice reaches us from ${l.star}. ${pick(w, VOICES)}`, w.pol[w.stats.big]?.cap ?? -1); l.star = ''; }
  if (w.year - l.ark < 70 || !chance(w, 0.02)) return; const p = wpick(w, w.alive.map(q => w.pol[q]).filter(q => has(q.k0, q.k1, TK.space) && q.legit > 0.45 && q.gold > 0 && !q.over && w.city[q.cap]), q => q.pop); if (!p) return;
  const n = 2 + rint(w, 9), c = w.cities[w.city[p.cap]], star = w.religions[p.rel].god || w.cultures[p.cul].name; l.arks++; l.ark = w.year; l.star = `${star}'s star`; w.pop[p.cap] = Math.max(1, w.pop[p.cap] - n);
  ev(w, 'tech', l.arks === 1 ? 3 : 2, `${l.arks === 1 ? 'The first ark' : `Ark number ${l.arks}`} rises from ${V(c)} with ${n},000 people aboard, bound for a light they have named after ${star}. ${pick(w, ['No one now living will see it arrive', 'The whole city stands on its roofs', 'They took seeds, songs and one very old tree'])}`, p.cap);
}
