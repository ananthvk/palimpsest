// Who eats whom. Plants live on light and water, grazers on plants, hunters on grazers, and only about a tenth is passed on
// at each step. People take their share at every level, and a country can be hunted empty.
import { C, ev, fresh, know } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { chance } from '../rng';
import { num } from '../rules';
import { tonic } from '../herbs';
import { TK } from '../tech';
import type { World } from '../types';

/** Each against what the same land could carry with nobody on it. */
export interface Web {
  green: Float32Array;
  herds: Float32Array;
  hunters: Float32Array;
  /** Peoples who have hunted their country empty, and when. */ empty: Record<number, number>;
}
/** A province is looked at once in this many years. */
const EVERY = 4;
/** Light and water make plants. Heat without water makes nothing, and the other way round. */
export const growth = (w: World, i: number) => clamp(w.m.temp[i] * 1.5) * clamp(0.12 + w.m.moist[i] * 1.2);
const farmed = (w: World, i: number) =>
  clamp(w.pop[i] / (w.cap[i] + 1)) * (know(w, i, TK.rotation) ? 0.75 : know(w, i, TK.farming) ? 0.5 : 0.05);

export function web(w: World) {
  const n = w.m.n;
  w.web ??= {
    green: new Float32Array(n).fill(1),
    herds: new Float32Array(n).fill(0.9),
    hunters: new Float32Array(n).fill(0.8),
    empty: {},
  };
  const q = w.web;
  const pass = num(w, 'web.passes') / 10;
  const hunt = num(w, 'web.hunting');
  for (const i of w.m.landCells) {
    if ((i + w.year) % EVERY) continue;
    const people = w.pop[i];
    const fields = farmed(w, i);
    const green = (q.green[i] += (1 - fields - q.green[i]) * 0.5);
    // Grazers grow back quickly from many and slowly from few. Neighbours wander in.
    const h = q.herds[i];
    const j = w.m.nb[i * 8 + ((w.year / EVERY + i) & 7)];
    const room = Math.max(0.03, green * pass);
    const spear = people * (0.011 - 0.007 * Math.min(1, fields * 1.4)) * hunt;
    const eaten = h * (1 - Math.max(0.3, 1 - spear / (0.6 + 3 * growth(w, i)))) + 0.1 * h * q.hunters[i];
    let next = h + 0.5 * h * (1 - h / room) + 0.09 * h - eaten;
    if (j >= 0 && w.m.land[j]) next += 0.05 * (q.herds[j] - h);
    q.herds[i] = clamp(next, 0.004, 1.4);
    // Hunters need far more land than what they hunt, and people with sheep do not like them.
    const p = q.hunters[i];
    const feared = 0.04 + 0.02 * w.dev[i] + (know(w, i, TK.herding) ? 0.0025 * people : 0);
    q.hunters[i] = clamp(p + p * (0.3 * pass * q.herds[i] - 0.2 * p - feared) + 0.004, 0.002, 1.3);
    if (q.herds[i] < 0.12 && h >= 0.12 && !know(w, i, TK.farming)) emptied(w, i);
  }
}
/** The end of the great herds, once for each people. */
function emptied(w: World, i: number) {
  const c = w.cul[i];
  if (!c || w.web!.empty[c] || !chance(w, 0.15)) return;
  w.web!.empty[c] = w.year;
  ev(
    w,
    'nature',
    1,
    fresh(w, [
      `The ${C(w.cultures[c])} walk for nine days near ${nearCity(w, i)} and meet nothing with legs. Their grandparents had eaten it all`,
      `There are no great herds left near ${nearCity(w, i)}. The ${C(w.cultures[c])} begin to look harder at grass seeds`,
    ]),
    i,
  );
}
/** How well wild land feeds whoever lives there, around 1. It matters most to those who do not farm. */
export function table(w: World, i: number): number {
  if (!w.web) return 1;
  const meat = Math.min(1.15, w.web.herds[i] / 0.7);
  const wild = know(w, i, TK.farming) ? (know(w, i, TK.plough) ? 0.03 : 0.1) : 0.42;
  return (1 - wild + wild * meat) * (1 + 0.5 * tonic(w, w.cul[i], 'food'));
}
