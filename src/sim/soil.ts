// Land wears out. Thin or dry soil that feeds a crowd for centuries gets worse, slowly and then all at once. The people
// leave, the towns empty, and after a few quiet generations the grass is back. This is what makes ruins.
import { OFF } from './kinds';
import { L } from './laws';
import { V, C, P, cellsOf, ev, fresh, index, know } from './core';
import { clamp } from './dmath';
import { moveCapital } from './realm';
import { chance } from './rng';
import { fade } from './land';
import { TK } from './tech';
import type { City, World } from './types';

/** How easily each kind of country wears out, from ice to dry woodland. Deep wet soils hardly do. */
const THIN = [0, 0, 0, 0.1, 0.12, 0.16, 0.2, 0.7, 1, 0.75, 0.6, 0.55, 0.08, 0.8];
export const DUST = 2;
/** What worn soil still gives. Above 1 the land has failed and stays failed until it is nearly rested. */
export const yields = (t: number) => (t >= DUST ? 0.1 : 1 - 0.3 * t);
export function abandon(w: World, c: City, s: string | string[], lv = 1) {
  c.dead = w.year;
  w.city[c.cell] = 0;
  w.ruin[c.cell] = 1;
  if (c.peak > 5) {
    ev(
      w,
      'city',
      (c.peak > 40 ? Math.max(2, lv) : c.peak > 14 ? lv : Math.min(lv, 0)) as 0 | 1 | 2 | 3,
      typeof s === 'string' ? s : fresh(w, s),
      c.cell,
    );
  }
}
export function soil(w: World) {
  if ((w.cfg.off ?? 0) & OFF.soil || w.year % 4) return;
  index(w);
  const m = w.m;
  const s = (w.soil ??= new Float32Array(m.n));
  const hard = 4 * 0.003 * w.laws[L.calamity];
  for (const i of m.landCells) {
    const t = s[i];
    const full = Math.min(1.1, w.pop[i] / (w.cap[i] + 0.5));
    const crowd = clamp(w.pop[i] / 26);
    if (t >= DUST) {
      if (t < DUST + 0.5 && !know(w, i, TK.printing) && !((w.cfg.off ?? 0) & OFF.loss) && chance(w, 0.12)) {
        fade(w, i);
      }
      s[i] = t + 0.004 * 4 * (know(w, i, TK.fertiliser) ? 6 : 1);
      if (s[i] >= DUST + 0.72) s[i] = 0.12;
      continue;
    } // resting: 180 years or so
    let risk = THIN[m.biome[i]];
    if (know(w, i, TK.irrigation) && m.flux[i] > 14 && risk > 0.5) risk += 0.35;
    if (know(w, i, TK.rotation)) risk *= 0.35;
    if (know(w, i, TK.fertiliser)) risk = 0;
    let near = 0;
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && s[j] >= DUST && s[j] < DUST + 0.3) near++;
    }
    s[i] = clamp(
      t +
        hard * risk * full * full * crowd * (1 + near * 1.6) -
        0.0035 * 4 * (1 - full * crowd) * (1 - t * 0.5),
    );
    if (s[i] >= 1) {
      s[i] = DUST;
      w.unrest[i] = clamp(w.unrest[i] + 0.25);
    }
  }
  // A realm that loses its fields loses its reasons.
  for (const id of w.alive) {
    const p = w.pol[id];
    if (p.cells < 24 || w.year - p.born < 60 || (p.dust && w.year - p.dust < 250)) continue;
    const cs = cellsOf(id);
    let n = 0;
    let now = 0;
    let wet = 0;
    for (const i of cs) {
      if (s[i] >= DUST) {
        n++;
        if (s[i] < DUST + 0.24) now++;
        if (m.flux[i] > 14) wet++;
      }
    }
    if (n < 8 || n < cs.length * 0.22 || now < n * 0.4) continue; // land that died long ago is nobody's news
    p.dust = w.year;
    p.rot = clamp(p.rot + 0.25);
    p.legit = clamp(p.legit - 0.2, 0.02, 1);
    const part = n > cs.length * 0.45 ? 'Half' : n > cs.length * 0.3 ? 'A third' : 'A quarter';
    ev(
      w,
      'nature',
      p.cells > 140 ? 3 : 2,
      fresh(w, [
        `${part} of the fields of ${P(p)} are dead. The tax lists still count them`,
        wet > n / 3
          ? `The rivers of ${P(p)} have watered the same fields for too long. ${part} of the land is white with salt`
          : `${part} of ${P(p)} blows away in one long summer. The same grain had been sown there since before the crown`,
        `${P(p)} has eaten its own ground. ${part} of its land grows nothing, and the roads fill with carts`,
        `Dust over ${P(p)}. ${part} of its fields have been asked for one harvest too many`,
        `In ${P(p)} the price of bread is read aloud like bad news. ${part} of the fields have given up`,
        `${P(p)} still has its ploughs. What it lacks is soil, and ${part.toLowerCase()} of its land has none worth the name`,
      ]),
      p.cap,
    );
  }
  for (let k = 1; k < w.cities.length; k++) {
    const c = w.cities[k];
    const i = c.cell;
    if (
      c.dead ||
      s[i] < DUST ||
      c.pop > Math.max(1.6, c.peak * 0.3) ||
      w.year - c.founded < 60 ||
      !chance(w, 0.3)
    ) {
      continue;
    }
    const p = w.own[i] ? w.pol[w.own[i]] : null;
    if (p?.cap === i) {
      if (p.cells < 5 || w.occ[i]) continue;
      moveCapital(
        w,
        p,
        cellsOf(p.id).filter(j => s[j] < DUST),
      );
      if (p.cap === i) continue;
    }
    const v = V(c);
    const who = `the ${C(w.cultures[w.cul[i]])}`;
    const salt = m.flux[i] > 14 && know(w, i, TK.irrigation);
    abandon(
      w,
      c,
      salt
        ? [
            `The fields of ${v} have been watered for so long that they turn white with salt. The town empties, street by street`,
            `Nothing but salt grows around ${v} now. The last family locks the door out of habit`,
          ]
        : [
            `The soil around ${v} gives out after centuries of harvests. The town empties, street by street`,
            `The wind carries off the fields of ${v}. ${who} follow them`,
            `Three harvests fail at ${v}, then ten. Those who can walk have gone, and the town is left standing`,
            `The plough turns up stone at ${v}, and then only stone. By winter there is no one to complain`,
            `${v} sells its oxen, then its doors. ${who} have eaten everything the land had`,
            `In ${v} they measure the topsoil with a finger and pack the same evening`,
          ],
    );
  }
}
