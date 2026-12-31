// A year has months in which a road is no road. Snow shuts the passes, the thaw turns the plains of the north to mud, and
// where the great rains fall a track is a stream until they stop. Rivers freeze, and then they carry sledges.
import { clamp, smooth } from '../dmath';
import { has, TK } from '../tech';
import { isOn, num } from '../rules';
import type { StaticMap } from '../terrain';
import type { World } from '../types';

export const SHUT = ['', 'snow', 'mud', 'rain'] as const;
export type Shut = (typeof SHUT)[number];
export interface Seasons {
  /** Months of a year in which a cart cannot pass on bare ground. */ months: Float32Array;
  /** Why, a number of SHUT. */ why: Uint8Array;
  /** Months in which the rivers are ice. */ ice: Float32Array;
}
/** The longest that each of them lasts, in months. */
const LONGEST = { snow: 8, mud: 4, rain: 4.5, ice: 7 };
/** The part of it that is left once there is paving, and once there are rails. */
const BETTER = { paved: { snow: 0.85, mud: 0.35, rain: 0.4 }, rails: { snow: 0.45, mud: 0.1, rain: 0.15 } };

const known = new WeakMap<StaticMap, [warm: number, all: Seasons]>();
/** The seasons of every province, from its warmth, its rain and its slopes. A warmer world opens some passes. */
export function seasons(w: World): Seasons {
  const m = w.m;
  // Counted again only when the world has warmed by a step that one could feel.
  const warm = Math.round(w.warm * 50) / 50;
  const had = known.get(m);
  if (had && had[0] === warm) return had[1];
  const all = { months: new Float32Array(m.n), why: new Uint8Array(m.n), ice: new Float32Array(m.n) };
  for (const i of m.landCells) {
    const t = m.temp[i] + warm;
    const wet = m.moist[i];
    const steep = clamp((m.rough[i] - 1.9) / 1.4);
    const cold = 1 - smooth(0.1, 0.5, t);
    const spells = [
      0,
      LONGEST.snow * cold * (0.25 + 0.75 * steep),
      LONGEST.mud *
        smooth(0.16, 0.3, t) *
        (1 - smooth(0.44, 0.62, t)) *
        smooth(0.28, 0.5, wet) *
        (1 - 0.7 * steep),
      LONGEST.rain * smooth(0.6, 0.74, t) * smooth(0.35, 0.68, wet),
    ];
    let worst = 0;
    for (let k = 1; k < spells.length; k++) if (spells[k] > spells[worst]) worst = k;
    all.months[i] = spells[worst];
    all.why[i] = spells[worst] >= 0.5 ? worst : 0;
    all.ice[i] = LONGEST.ice * (1 - smooth(0.12, 0.42, t));
  }
  known.set(m, [warm, all]);
  return all;
}
/** Months of a year in which the road through a province is shut, for somebody who knows how to build such roads. */
export function shutFor(w: World, i: number, k0: number, k1: number): number {
  if (!isOn(w, 'seasons')) return 0;
  const { months, why, ice } = seasons(w);
  const kind = SHUT[why[i]];
  if (!kind) return 0;
  const left = has(k0, k1, TK.railways) ? BETTER.rails[kind] : has(k0, k1, TK.roads) ? BETTER.paved[kind] : 1;
  // In the far north the best road of the year is a frozen river.
  const sledges = w.m.flux[i] >= 14 && ice[i] > 3 ? 0.6 : 1;
  return Math.min(11, months[i] * left * sledges * num(w, 'seasons.long'));
}
/** The same for the people who live there. */
export const shutHere = (w: World, i: number) => shutFor(w, i, w.k0[i], w.k1[i]);
/** The reason, in a word, or nothing where the road is open all year. */
export const shutBy = (w: World, i: number): Shut => SHUT[seasons(w).why[i]];
/** Months without boats. */
export const frozen = (w: World, i: number) => (isOn(w, 'seasons') ? seasons(w).ice[i] : 0);
