// What an authority is like, and what follows from it. Each has a nature on six scales, such as cold to hot. Two that pull
// in opposite directions strain the god that holds both. Which beats which follows from a few plain facts, such as that
// water puts out fire, applied to those natures. So one short table answers both questions, for the authorities that
// people name and also for those that are put together in worlds made from nothing.
import { clamp } from '../dmath';

/** The two ends of each scale. The first is +1 and the second -1. */
export const SCALES = [
  ['hot', 'cold'],
  ['wet', 'dry'],
  ['swift', 'still'],
  ['living', 'dead'],
  ['orderly', 'wild'],
  ['bright', 'dark'],
] as const;
export type Pole = (typeof SCALES)[number][number];
export const POLES = SCALES.flat() as Pole[];
export type Nature = readonly [number, number, number, number, number, number];
/** One end of a scale beats another, how much that counts, and why. The weights were found by scripts/matchups.ts, so that
 *  no authority wins against most of the others. */
export type Fact = [Pole, Pole, number, string];
export const FACTS: Fact[] = [
  ['wet', 'hot', 0.5, 'water puts out fire'],
  ['hot', 'cold', 0.6, 'warmth melts ice'],
  ['cold', 'wet', 1.5, 'frost stops water'],
  ['hot', 'living', 1.2, 'fire eats what grows'],
  ['living', 'still', 1.4, 'roots split stone'],
  ['still', 'swift', 0.5, 'the mountain waits until the wind is tired'],
  ['swift', 'hot', 0.8, 'a gust blows out the candle'],
  ['dry', 'living', 0.4, 'nothing grows without water'],
  ['wet', 'dry', 1.1, 'rain ends a drought'],
  ['dead', 'living', 0.9, 'everybody dies'],
  ['orderly', 'dead', 1.6, 'a name on a wall outlives its owner'],
  ['wild', 'orderly', 0.5, 'no fence holds for ever'],
  ['bright', 'dark', 1.0, 'one lamp is enough'],
  ['dark', 'orderly', 0.8, 'nobody keeps the law at night'],
  ['still', 'wild', 1.0, 'whatever runs has to rest'],
  ['living', 'bright', 0.5, 'leaves make shade'],
  ['swift', 'dark', 0.3, 'whoever is quick is home before night'],
  ['dead', 'swift', 0.7, 'nobody outruns it'],
  ['wild', 'bright', 0.3, 'clouds cover the sun'],
  ['dry', 'cold', 0.8, 'without water there is no ice'],
];
/** The same facts the other way round, in the same order, for worlds where that is how it is. */
export const TURNED = [
  'fire here drinks',
  'ice here does not melt, it spreads',
  'water here will not hold still for frost',
  'what grows here feeds on fire',
  'stone here closes over roots',
  'the wind here wears itself out on rocks, and never the rocks',
  'flames here run faster than any gust',
  'roots here drink the desert',
  'sand here swallows any rain',
  'nobody here stays dead who is still wanted',
  'the dead here take their names with them',
  'fences here grow higher by themselves',
  'the dark here puts out lamps',
  'the law here is kept best where nobody can see',
  'whatever runs here never tires, and stones do',
  'nothing here can stay in the shade for long',
  'night here is always there first',
  'death here is slow, and can be outrun by anyone who starts early',
  'light here tames whatever it falls on',
  'cold here makes water out of nothing',
];
export const at = (n: Nature, p: Pole) => {
  const i = POLES.indexOf(p);
  return Math.max(0, i % 2 ? -n[i >> 1] : n[i >> 1]);
};
const size = (n: Nature) => Math.sqrt(n.reduce((s, x) => s + x * x, 0)) || 1;
/** Above this one of two is plainly the stronger. Below it they are even. */
export const PLAIN = 0.4;
/** How much `a` has over `b`, from -1 to 1. What one gains the other loses. */
export function edge(a: Nature, b: Nature, facts: Fact[] = FACTS): number {
  let s = 0;
  for (const [p, q, v] of facts) s += v * (at(a, p) * at(b, q) - at(b, p) * at(a, q));
  return clamp((1.6 * s) / (size(a) * size(b)), -1, 1);
}
/** The fact that says the most about why `a` beats `b`. */
export function because(a: Nature, b: Nature, facts: Fact[] = FACTS): string {
  let best = 0;
  let why = '';
  for (const [p, q, by, s] of facts) {
    const v = by * at(a, p) * at(b, q);
    if (v > best) {
      best = v;
      why = s;
    }
  }
  return why;
}
/** How badly two sit together in one god, from 0 to 1. Opposites pull it apart. */
export function pull(a: Nature, b: Nature): number {
  const dot = a.reduce((s, x, i) => s + x * b[i], 0);
  return clamp((-1.9 * dot) / (size(a) * size(b)) - 0.1, 0, 1);
}
