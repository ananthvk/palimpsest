// Weather by magic. Water is not made. Whoever brings rain takes it from the wind before it gets to somebody else, and
// somebody else notices.
import { P, ev, fresh } from '../core';
import { clamp } from '../dmath';
import { disk, nearCity } from '../land';
import { relOf } from '../realm';
import { chance } from '../rng';
import type { World } from '../types';
import type { Art } from './index';

const RAIN = {
  /** Chance in five years that rain is called in a year that has enough of it. */ idle: 0.04,
  /** The same when the fields are dry. */ dry: 0.5,
  gives: 0.45,
};
/** The province that the wind would have carried the rain to: downwind, on land, a day or two further. */
function behind(w: World, i: number): number {
  const wind = w.m.airs?.wx;
  const width = w.m.w;
  const x = i % width;
  const y = Math.floor(i / width);
  const dx = (wind ? Math.sign(wind[i]) : 1) || 1;
  for (let k = 5; k < 12; k++) {
    const X = (x + dx * k + width) % width;
    const j = y * width + X;
    if (w.m.land[j]) return j;
  }
  return -1;
}
export function rain(w: World, a: Art, i: number, v: number) {
  const dry = w.boon[i] < 0.85;
  if (!chance(w, dry ? RAIN.dry * v : RAIN.idle)) return;
  const j = behind(w, i);
  if (j < 0) return;
  disk(w, i, 4, (q, f) => {
    w.boon[q] *= 1 + RAIN.gives * v * f;
  });
  disk(w, j, 4, (q, f) => {
    w.boon[q] *= 1 - RAIN.gives * v * f;
  });
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const o = w.own[j] ? w.pol[w.own[j]] : null;
  const art = `[[g${a.id}|${a.name}]]`;
  if (!p || !o || o === p) {
    if (dry) {
      ev(
        w,
        'nature',
        0,
        `Rain is called near ${nearCity(w, i)} with ${art}, and comes. Near ${nearCity(w, j)} it had been expected, and does not`,
        i,
      );
    }
    return;
  }
  const r = relOf(o, p.id);
  r.gr = clamp(r.gr + 0.12);
  if (!dry && !chance(w, 0.4)) return;
  ev(
    w,
    'nature',
    1,
    fresh(w, [
      `${p.ruler.name} of ${P(p)} pays the masters of ${art}, and it rains for nine days. In ${P(o)} the clouds had already been seen, and then they turned`,
      `It rains on ${P(p)} and nowhere else. ${P(o)} sends somebody to ask where its own rain is. The answer is polite, and wet`,
      `The fields near ${nearCity(w, j)} crack. Everybody in ${P(o)} knows that ${P(p)} has people who do ${art}, and which way the wind blows`,
    ]),
    i,
  );
}
