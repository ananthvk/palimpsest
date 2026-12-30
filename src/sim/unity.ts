// Rulers who want one faith, or one people, in the whole country, and what that does to those who are neither. Some bow,
// some leave, and sometimes two peoples who had nothing in common but the decree walk out together and found a realm.
import { C, F, P, addCul, addRel, cellsOf, ev, index } from './core';
import { clamp } from './dmath';
import { secede } from './realm';
import { chance, hash } from './rng';
import { region, settle } from './land';
import type { Polity, World } from './types';

export interface Decree {
  kind: 'faith' | 'people';
  y: number;
  by: string;
  /** Thousands who have left. */ left: number;
}
const share = (w: World, cs: Int32Array, ok: (i: number) => boolean) => {
  let a = 0;
  let b = 0;
  for (const i of cs) {
    b += w.pop[i];
    if (ok(i)) a += w.pop[i];
  }
  return a / (b + 0.01);
};
function wish(w: World, p: Polity, cs: Int32Array): Decree['kind'] | '' {
  const r = p.ruler;
  const f = w.religions[p.rel];
  const t = w.cultures[p.cul].tr;
  const hard = clamp(r.mart * 0.4 + r.amb * 0.5 + (r.mad ? 0.4 : 0) - r.dipl * 0.35);
  const other = share(w, cs, i => w.rel[i] !== p.rel);
  if (
    !f.folk &&
    other > 0.06 &&
    other < 0.5 &&
    r.piety > 0.55 &&
    chance(w, 0.4 * f.zeal * (1 - 0.7 * f.toler) * (0.5 + hard))
  ) {
    return 'faith';
  }
  const strange = share(w, cs, i => w.cul[i] !== p.cul);
  if (strange > 0.08 && strange < 0.5 && chance(w, 0.3 * hard * (1 - t[2]) * t[0])) return 'people';
  return '';
}
function proclaim(w: World, p: Polity, kind: Decree['kind']) {
  p.one = { kind, y: w.year, by: p.ruler.name, left: 0 };
  ev(
    w,
    kind === 'faith' ? 'faith' : 'culture',
    p.cells > 90 ? 2 : 1,
    kind === 'faith'
      ? `${p.ruler.name} of ${P(p)} allows one faith from now on, ${F(w.religions[p.rel])}. Everyone else has until spring`
      : `${p.ruler.name} of ${P(p)} wants one people in the country, the ${C(w.cultures[p.cul])}. Signs, songs and first names are to be corrected`,
    p.cap,
  );
}
/** A year under the decree, in every province it is aimed at. */
function press(w: World, p: Polity, cs: Int32Array) {
  const d = p.one!;
  const m = w.m;
  for (const i of cs) {
    const aimed = d.kind === 'faith' ? w.rel[i] !== p.rel : w.cul[i] !== p.cul;
    if (!aimed || (w.year + i) % 3) continue;
    const grip = 0.03 + 0.09 * (w.ctl[i] ?? 0.5);
    if (d.kind === 'faith') addRel(w, i, p.rel, grip);
    else addCul(w, i, p.cul, grip * 0.7);
    w.unrest[i] = clamp(w.unrest[i] + 0.045);
    for (let k = 0; k < 8; k++) {
      const j = m.nb[i * 8 + k];
      if (j < 0 || !m.land[j] || w.own[j] === p.id || w.pol[w.own[j]]?.one) continue;
      const go = w.pop[i] * 0.03;
      settle(w, i, j, go);
      d.left += go;
      break;
    }
  }
}
/** Two peoples in one corner of the country, both tired of it. */
function together(w: World, p: Polity, cs: Int32Array): boolean {
  const angry = (i: number) =>
    w.own[i] === p.id && i !== p.cap && w.unrest[i] > 0.42 && w.cul[i] !== p.cul && !w.occ[i];
  for (const s of cs) {
    if (!angry(s) || hash(s, w.year) % 7) continue;
    const g = region(w, s, angry, 60);
    if (g.length < 5) continue;
    const n = new Map<number, number>();
    for (const i of g) n.set(w.cul[i], (n.get(w.cul[i]) ?? 0) + w.pop[i]);
    const top = [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    if (top.length < 2 || top[1][1] < top[0][1] * 0.3 || !chance(w, 0.12)) continue;
    const [a, b] = [w.cultures[top[0][0]], w.cultures[top[1][0]]];
    const q = secede(w, p, g, s, `Founded together by the ${a.name} and the ${b.name}`);
    ev(
      w,
      'state',
      2,
      `The ${C(a)} and the ${C(b)} have different gods for bread and no word in common for tomorrow. They walk out of ${P(p)} together and found ${P(q)}`,
      q.cap,
    );
    index(w);
    return true;
  }
  return false;
}
export function unity(w: World) {
  index(w);
  for (const id of [...w.alive]) {
    const p = w.pol[id];
    if (p.died || p.cells < 9 || (w.year + id) % 3) continue;
    const cs = cellsOf(id);
    if (!p.one) {
      const k = w.year - p.ruler.from > 2 && chance(w, 0.05) ? wish(w, p, cs) : '';
      if (k) proclaim(w, p, k);
      else if (p.unrest > 0.25 && chance(w, 0.15)) together(w, p, cs);
      continue;
    }
    press(w, p, cs);
    if (together(w, p, cs)) continue;
    const d = p.one;
    const done = share(w, cs, i => (d.kind === 'faith' ? w.rel[i] !== p.rel : w.cul[i] !== p.cul)) < 0.02;
    if (done || (p.ruler.name !== d.by && chance(w, 0.25))) {
      delete p.one;
      const left = d.left > 3 ? ` ${Math.round(d.left)} thousand people had left by then` : '';
      ev(
        w,
        'faith',
        done || d.left > 40 ? 1 : 0,
        done
          ? `There is nobody left in ${P(p)} for the decree of ${d.by} to be aimed at.${left}`
          : `${p.ruler.name} of ${P(p)} lets the decree of ${d.by} sleep.${left}`,
        p.cap,
      );
    }
  }
}
