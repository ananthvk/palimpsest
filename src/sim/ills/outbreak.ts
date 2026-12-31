// One outbreak of a sickness, from the first house to the last. Most burn out near the town where they began. Now and then
// one is catching enough to walk from province to province until it runs out of people who have not had it, and then a
// fifth of mankind can be gone within a generation. How far it gets is not decided anywhere: it depends on how close
// together people live, on roads and ships, and on what they know.
import { V, ev, upper, woven } from '../core';
import { heads } from '../amounts';
import { clamp } from '../dmath';
import { rnd } from '../rng';
import type { World } from '../types';
import { illsOf } from './index';

export interface Outbreak {
  /** When and where it began. */ y: number;
  at: number;
  /** The chance that a sick province gives it to a neighbour, each time they meet. */ catching: number;
  /** How deadly this time, around 1. */ deadly: number;
  /** Thousands who died, and how many people there were at the start. */ dead: number;
  of: number;
  provinces: number;
}
const people = (w: World) => {
  let n = 0;
  for (const i of w.m.landCells) n += w.pop[i];
  return n;
};
/** A sickness starts in a province. Nobody knows yet which kind it will be. */
export function breaksOut(w: World, i: number) {
  const s = illsOf(w);
  const ill = s.all[s.at[i] - 1];
  if (!ill) return;
  const luck = rnd(w);
  ill.run = {
    y: w.year,
    at: i,
    catching: 0.05 + 0.5 * luck * luck * luck,
    deadly: 0.5 + 2.6 * rnd(w) * rnd(w),
    dead: 0,
    of: people(w),
    provinces: 1,
  };
}
const runOf = (w: World, i: number): Outbreak | undefined => w.ills?.all[w.ills.at[i] - 1]?.run;
/** How deadly it is in a province. */
export const deadlyAt = (w: World, i: number) => runOf(w, i)?.deadly ?? 1;
/** How easily a province passes it on. It gets milder with the years, or people get tougher, and crowds help it. */
export function catchingAt(w: World, i: number): number {
  const run = runOf(w, i);
  if (!run) return 0.3;
  const old = Math.max(0.3, 1 - (w.year - run.y) * 0.012);
  return run.catching * old * (0.75 + 0.35 * clamp(w.pop[i] / 30) + 0.25 * clamp(w.traffic[i] / 3));
}
/** Writes down the dead of a year in one province. */
export function buried(w: World, i: number, n: number) {
  const ill = w.ills?.all[w.ills.at[i] - 1];
  if (!ill) return;
  ill.dead += n;
  if (ill.run) ill.run.dead += n;
}
/** It has reached another province. */
export function reached(w: World, from: number, to: number) {
  if (!w.ills) return;
  w.ills.at[to] = w.ills.at[from];
  const run = runOf(w, from);
  if (run) run.provinces++;
}
/** Outbreaks that nobody has any more are over. The great ones are remembered. */
export function overNow(w: World) {
  const s = w.ills;
  if (!s?.all.some(x => x.run)) return;
  const still = new Set<number>();
  for (const i of w.m.landCells) if (w.plag[i] > 0) still.add(s.at[i]);
  s.all.forEach((x, k) => {
    const run = x.run;
    if (!run || still.has(k + 1)) return;
    x.run = undefined;
    const share = run.dead / Math.max(1, run.of);
    if (share < 0.03) return;
    const years = w.year - run.y;
    const town = w.cities.find(c => c && c.cell === run.at);
    ev(w, 'nature', share > 0.08 ? 3 : 2, upper(woven(w, ...lastWord(x.name, years, run, share, town ? V(town) : ''))), run.at);
  });
}
/** What is said when it is over, in parts for `woven`. */
function lastWord(ill: string, years: number, run: Outbreak, share: number, town: string): string[][] {
  const one = Math.round(1 / share);
  const dead = heads(run.dead);
  return [
    [
      `After ${years} years ${ill.replace(/^The /, 'the ')} is gone`,
      `Nobody has ${ill.replace(/^The /, 'the ')} any more, for the first time in ${years} years`,
      `${ill} runs out of people to visit after ${years} years`,
      ...(town ? [`${ill} left ${town} ${years} years ago, and is over now`] : []),
    ],
    [`. It has killed ${dead} people`, `. The dead are ${dead}`, `. ${dead} people are missing`],
    [
      one > 12 ? '. Most towns were spared, and say that they know why' : `, one in every ${one}`,
      `, in ${run.provinces} provinces`,
    ],
    [
      '. There is more land than hands now, and hands know it',
      '. Fields that fed three villages feed foxes',
      '. The living marry quickly',
      '. Whoever is left has inherited something',
    ],
  ];
}
