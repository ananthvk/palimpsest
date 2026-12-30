// Some peoples stop. Not every valley wants a new plough, and a people with no strangers, no metal, no doubt or no
// hunger can live the same year for a thousand years. It ends when the world arrives, or when someone up there intervenes.
import { bitcount } from './tech';
import { L } from './laws';
import { NL, OFF, RESOURCES } from './terrain';
import { C, F, ev, fresh, holder, know } from './core';
import { isReal } from './real';
import { TK } from './tech';
import { chance } from './rng';
import type { Culture, World } from './types';

export type Why = 'alone' | 'creed' | 'comfort' | 'metal';
/** How much of a new idea gets through to a people that has stopped listening. */
export const heed = (cu: Culture) => (cu.still ? 0.07 : 1);
/** A people that has just woken learns like the young. */
export const wide = (w: World, cu: Culture) => (cu.still ? 0 : cu.woke && w.year - cu.woke < 80 ? 2.6 : 1);

/** No people stays the cleverest for long. Every triumph leaves behind people whose living depends on it, and they do not like the next one. */
export const spark = (w: World, cu: Culture) =>
  cu.spark ? cu.spark * Math.max(0, 1 - (w.year - cu.sparkY!) / 260) : 0;
export const weary = (w: World, cu: Culture) =>
  (w.cfg.off ?? 0) & OFF.still ? 1 : 1 / (1 + 0.45 * spark(w, cu));

export function still(w: World) {
  if (w.year % 10 || w.year < 150 || (w.cfg.off ?? 0) & OFF.still) return;
  const m = w.m;
  const n = w.cultures.length;
  const know1 = new Float64Array(n);
  const pop = new Float64Array(n);
  const out = new Float64Array(n);
  const edge = new Float64Array(n);
  const cells = new Float64Array(n);
  const full = new Float64Array(n);
  const calm = new Float64Array(n);
  const ore = new Uint8Array(n);
  const foreign = new Float64Array(n);
  const zeal = new Float64Array(n);
  for (const i of m.landCells) {
    const c = w.cul[i];
    const p = w.pop[i];
    const t = bitcount(w.k0[i]) + bitcount(w.k1[i]);
    cells[c]++;
    pop[c] += p;
    know1[c] += t * p;
    full[c] += p * Math.min(1, p / (w.cap[i] + 0.01));
    calm[c] += p * (1 - w.unrest[i]);
    zeal[c] +=
      p *
      (w.religions[w.rel[i]]?.folk
        ? 0.35
        : w.religions[w.rel[i]].hier * 0.6 + (1 - w.religions[w.rel[i]].toler) * 0.6);
    if (w.res[i] === 1 || w.res[i] === 2) ore[c] = 1;
    const o = holder(w, i);
    if (o && w.pol[o].cul !== c) foreign[c] += p;
    if (o && w.pol[o].goods & 6) ore[c] = 1;
    out[c] += Math.min(1, w.traffic[i]) * p;
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && m.land[j] && w.cul[j] !== c && w.pop[j] > 0.3) {
        edge[c]++;
        break;
      }
    }
    if (know(w, i, TK.boats)) {
      for (let d = 0; d < NL; d++) {
        const j = m.link[i * NL + d];
        if (j >= 0 && w.cul[j] !== c) {
          edge[c] += 0.4;
          break;
        }
      }
    }
  }
  const lead = w.cultures.reduce(
    (a, c) => (c && !c.died && pop[c.id] > 0 ? Math.max(a, know1[c.id] / pop[c.id]) : a),
    0,
  );
  const slow = Math.sqrt(w.laws[L.learning]);
  for (let c = 1; c < n; c++) {
    const cu = w.cultures[c];
    if (cu.died || pop[c] < 1 || cells[c] < 5) continue;
    const k = know1[c] / pop[c];
    const touch = edge[c] / cells[c];
    const road = out[c] / pop[c];
    const ruled = foreign[c] / pop[c];
    if (!cu.still) {
      if (w.year - cu.born < 120 || (cu.woke && w.year - cu.woke < 300) || cells[c] < 9) continue;
      const s: [Why, number][] = [
        ['alone', touch < 0.16 && road < 0.25 ? (0.16 - touch) * 5 : 0],
        ['creed', Math.max(0, zeal[c] / pop[c] - 0.5) * 1.6 * (1.1 - cu.tr[2]) * (0.4 + cu.tr[1])],
        ['comfort', full[c] / pop[c] > 0.8 && calm[c] / pop[c] > 0.78 && road < 0.8 ? cu.tr[3] * 0.4 : 0],
        ['metal', !ore[c] && k < 10 && touch < 0.5 ? 0.5 : 0],
      ];
      s.sort((a, b) => b[1] - a[1]);
      if (s[0][1] > 0.04 && chance(w, (Math.min(0.6, s[0][1]) * 0.085 * (1.15 - cu.tr[4])) / slow)) {
        cu.still = w.year;
        cu.why = s[0][0];
        cu.kept = Math.round(k);
        tell(w, cu);
      }
      continue;
    }
    const y = w.year - cu.still;
    const gap = lead - k;
    let end = '';
    if (ruled > 0.6 && y > 20) {
      end = `New masters rule the ${C(cu)}, and bring their own way of doing everything`;
    } else if (cu.why === 'alone' && (touch > 0.4 || road > 0.6)) {
      end = `Strangers come to the ${C(cu)} in numbers, and some of their tools are left behind`;
    } else if (cu.why === 'metal' && ore[c]) {
      end = `The ${C(cu)} get hold of metal at last, and spend a winter hitting it`;
    } else if (cu.why === 'comfort' && (calm[c] / pop[c] < 0.62 || full[c] / pop[c] < 0.55)) {
      end = `Hard years teach the ${C(cu)} to try things again`;
    } else if (chance(w, 0.012 + (gap > 14 && touch > 0.25 ? 0.03 : 0))) {
      end =
        gap > 8 && touch > 0.1
          ? `The ${C(cu)} look over the border and count what they do not have`
          : `A generation of the ${C(cu)} asks why, and does not stop at the first answer`;
    }
    if (end) {
      wake(
        w,
        cu,
        // Nothing may be made up about a real people, so only the number is told.
        isReal(w)
          ? `The ${C(cu)} learn something new again, after ${y} years`
          : `${end}${fresh(w, [`. They had made nothing new for ${y} years`, `. The last new idea there was ${y} years old`, `, after ${y} years of doing it the old way`, `. For ${y} years nobody had asked`])}`,
      );
    }
  }
}
function tell(w: World, cu: Culture) {
  const r = w.religions[w.rel[cu.home]];
  const x = `the ${C(cu)}`;
  const X = `The ${C(cu)}`;
  if (isReal(w)) {
    ev(w, 'culture', 1, `${X} have learned nothing new for some time`, cu.home);
    return;
  }
  const s =
    cu.why === 'alone'
      ? [
          `${X} have not met a stranger in living memory. Nothing new is made, and nobody misses it`,
          `No road leads to ${x}. They mend the old tools and forget there could be others`,
          `${X} live at the end of every path. News stops a valley short of them`,
        ]
      : cu.why === 'creed'
        ? [
            `Everything needful is already known, say the keepers of ${r ? F(r) : 'the old ways'}. ${X} stop looking`,
            `Among ${x}, a new idea is now something you apologise for`,
            `${X} settle all questions by asking what was done before`,
          ]
        : cu.why === 'comfort'
          ? [
              `${X} want for nothing, so they invent nothing`,
              `Life among ${x} is good enough that no one tries to improve it`,
              `${X} have full stores and quiet nights. Clever children are told to rest`,
            ]
          : [
              `There is no ${(w.m.nat?.goods ?? RESOURCES)[1].toLowerCase()} or ${(w.m.nat?.goods ?? RESOURCES)[2].toLowerCase()} in the hills of ${x}. They get very good at stone`,
              `${X} have never held metal. Their knives are as sharp as knives of stone can be`,
            ];
  ev(w, 'culture', 2, fresh(w, s), cu.home);
}
export function wake(w: World, cu: Culture, s: string) {
  cu.still = 0;
  cu.woke = w.year;
  if (s) ev(w, 'culture', 2, s, cu.home);
}
