// Who writes, and who taught them. Writing is hard to think of and easy to borrow, so most peoples take their letters from
// a parent, a holy book or a neighbour, and change them. Uses no dice, so it can never alter a history.
import { C, ev, know } from './core';
import { hash } from './rng';
import { TK } from './tech';
import type { World } from './types';

export interface Script {
  /** Shapes grow from this number. */ seed: number;
  /** One number for each time it passed to another people. */ chain: number[];
  /** Taught by this people, or 0. */ from: number;
  how: 'own' | 'parent' | 'faith' | 'neighbour';
  y: number;
  /** The year the last of them forgot how. */ lost?: number;
  /** The year scholars worked it out again after its people died. */ read?: number;
}
export function letters(w: World) {
  if (w.year % 10 !== 7) return;
  const m = w.m;
  const n = w.cultures.length;
  const all = new Float64Array(n);
  const can = new Float64Array(n);
  const touch = new Map<number, number>();
  for (const i of m.landCells) {
    const c = w.cul[i];
    const p = w.pop[i];
    all[c] += p;
    if (know(w, i, TK.writing)) can[c] += p;
    if (w.cultures[c].scr) continue;
    const add = (o: number) => {
      if (o && o !== c && w.cultures[o].scr) touch.set(c * 65536 + o, (touch.get(c * 65536 + o) ?? 0) + 1);
    };
    add(w.cul2[i]);
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && m.land[j] && w.pop[j] > 0.3) add(w.cul[j]);
    }
  }
  for (let c = 1; c < n; c++) {
    const cu = w.cultures[c];
    const s = cu.scr;
    if (cu.died || all[c] <= 0) continue;
    const part = can[c] / all[c];
    if (s) {
      if (!s.lost && part < 0.02) {
        s.lost = w.year;
        ev(
          w,
          'culture',
          2,
          `The last of the ${C(cu)} who could read is gone. Their old stones are now only stones`,
          cu.home,
        );
      } else if (s.lost && part > 0.25) {
        s.lost = 0;
        ev(w, 'culture', 1, `The ${C(cu)} learn to read their grandparents' letters again`, cu.home);
      }
      continue;
    }
    if (part < 0.25) continue;
    const pass = (from: number, how: Script['how']) => {
      const t = w.cultures[from].scr!;
      cu.scr = { seed: t.seed, chain: [...t.chain, hash(c, t.seed, 31)], from, how, y: w.year };
    };
    const par = cu.parents.find(p => w.cultures[p]?.scr && !w.cultures[p].scr!.lost);
    const r = w.religions[w.rel[cu.home]];
    if (par) {
      pass(par, 'parent');
      continue;
    }
    if (r && !r.folk && r.cul !== c && w.cultures[r.cul]?.scr) {
      pass(r.cul, 'faith');
      ev(
        w,
        'culture',
        1,
        `The priests of ${r.name} teach the ${C(cu)} to write, in the letters of the ${C(w.cultures[r.cul])}`,
        cu.home,
      );
      continue;
    }
    let best = 0;
    let v = 0;
    for (const [k, x] of touch) {
      if (Math.floor(k / 65536) === c && x > v) {
        v = x;
        best = k % 65536;
      }
    }
    if (best) {
      pass(best, 'neighbour');
      ev(
        w,
        'culture',
        1,
        `The ${C(cu)} learn to write from the ${C(w.cultures[best])}, and change some of the letters`,
        cu.home,
      );
    } else {
      cu.scr = { seed: hash(c, w.cfg.seed, w.year), chain: [], from: 0, how: 'own', y: w.year };
      ev(w, 'culture', 2, `The ${C(cu)} make up a way of writing. Nobody taught them`, cu.home);
    }
  }
}
