// Storms at sea. Where the wind is strong and the water warm, ships are lost, and now and then somebody is washed up on a
// shore that nobody meant to visit.
import { clamp } from '../dmath';
import { chance, pick, rint, wpick } from '../rng';
import { C, P, V, addCul, ev, fresh, know, learn } from '../core';
import { NT, TK, canLearn, has } from '../tech';
import { L } from '../laws';
import { apart } from '../around';
import { note } from '../nobles';
import { logOf } from './log';
import type { Route, World } from '../types';

export const SEA = { loss: 0.05, castaway: 0.3, fleet: 0.012 };
/** How rough one province of sea is, from the wind over it and the warmth under it. */
export const rough = (w: World, i: number) => {
  const a = w.m.airs;
  const wind = a ? Math.sqrt(a.wx[i] * a.wx[i] + a.wy[i] * a.wy[i]) : 0.5;
  return clamp(0.15 + 0.6 * wind + 0.5 * clamp(w.m.temp[i] - 0.65));
};
const hull = (w: World, i: number) =>
  know(w, i, TK.steam) ? 0.25 : know(w, i, TK.ocean) ? 0.5 : know(w, i, TK.compass) ? 0.75 : 1;
function risk(w: World, r: Route) {
  let s = 0;
  for (const i of r.path) if (!w.m.land[i]) s += rough(w, i);
  return s * hull(w, w.cities[r.a].cell);
}
function wreck(w: World, r: Route) {
  const m = w.m;
  const water = r.path.filter(i => !m.land[i]);
  if (!water.length) return;
  const at = wpick(w, water, i => rough(w, i)) ?? water[0];
  const [a, b] = [w.cities[r.a], w.cities[r.b]];
  const ships = 1 + rint(w, 6) + Math.floor(Math.min(12, r.v));
  r.v *= 0.75;
  logOf(w).ships += ships;
  const many = ships > 1 ? `${ships} ships` : 'One ship';
  ev(
    w,
    'trade',
    ships > 9 ? 1 : 0,
    fresh(w, [
      `${many} from ${V(a)} to ${V(b)} ${ships > 1 ? 'sail' : 'sails'} into bad weather, and only the cargo arrives, over several months, on the beach`,
      `A storm sits down on the lane between ${V(a)} and ${V(b)}. ${many} ${ships > 1 ? 'do' : 'does'} not come out of it`,
      `The women of ${V(a)} count the sails coming home from ${V(b)}, and count again. ${many} missing`,
    ]),
    at,
  );
  if (chance(w, SEA.castaway)) washedUp(w, w.cul[a.cell], a.cell, at);
}
/** Sailors who reach the wrong shore bring what they know with them, and seldom leave. */
function washedUp(w: World, cul: number, from: number, at: number) {
  const m = w.m;
  let shore = -1;
  let near = 400;
  for (let k = 0; k < 60; k++) {
    const i = m.landCells[rint(w, m.landCells.length)];
    if (!m.coast[i] || w.cul[i] === cul) continue;
    const d = apart(m, i, at);
    if (d < near) {
      near = d;
      shore = i;
    }
  }
  if (shore < 0) return;
  addCul(w, shore, cul, 0.06);
  const news = [];
  for (let t = 0; t < NT; t++) {
    if (has(w.k0[from], w.k1[from], t) && !know(w, shore, t) && canLearn(w.k0[shore], w.k1[shore], t)) {
      news.push(t);
    }
  }
  const t = news.length ? pick(w, news) : -1;
  if (t >= 0) learn(w, shore, t);
  const host = w.cultures[w.cul[shore]];
  ev(
    w,
    'culture',
    t >= 0 ? 1 : 0,
    `${3 + rint(w, 20)} sailors of the ${C(w.cultures[cul])} are washed up among the ${C(host)}. They are fed, laughed at and kept${t >= 0 ? '. One of them knows a trade that nobody there had seen' : ''}`,
    shore,
  );
}
/** A fleet on its way to a war across the water can meet the weather first. */
function fleets(w: World) {
  const m = w.m;
  for (const id of w.active) {
    const W = w.wars[id];
    const a = w.pol[W.a[0]];
    const d = w.pol[W.d[0]];
    if (!a || !d || m.mass[a.cap] === m.mass[d.cap] || !chance(w, SEA.fleet * hull(w, a.cap) * 2)) continue;
    W.exA += 0.35;
    a.exhaust = clamp(a.exhaust + 0.15);
    const lost = 20 + rint(w, 180);
    logOf(w).ships += lost;
    const s = fresh(w, [
      `The fleet of ${P(a)} is two days from ${P(d)} when the wind changes. ${lost} ships go down. In ${P(d)} the wind is given a name and a holiday`,
      `${P(a)} sends ${lost + 40} ships against ${P(d)}, and 40 arrive. A storm had an opinion about the war`,
    ]);
    if (w.courts?.[a.id]) note(w.courts[a.id].log, [w.year, s]);
    ev(w, 'war', 2, s, d.cap);
  }
}
export function storms(w: World) {
  const lanes = w.routes.filter(r => r.sea);
  if (lanes.length && chance(w, SEA.loss * w.laws[L.calamity] * Math.min(8, Math.sqrt(lanes.length)))) {
    const r = wpick(w, lanes, q => risk(w, q));
    if (r) wreck(w, r);
  }
  fleets(w);
}
