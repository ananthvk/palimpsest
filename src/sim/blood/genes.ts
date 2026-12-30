// What people are born with. A trait spreads where it helps, in the ground's own terms, and is lost where it costs more
// than it gives. Some only turn up where the ground is poisoned or full of mana. One more trait is one more entry.
import { TK } from '../tech';
import { clamp } from '../dmath';
import { know } from '../core';
import type { Gain } from '../magic/parts';
import type { World } from '../types';

export interface Gene {
  /** Said after "They". */ say: string;
  /** Good for a family here, from about -1 to 1. */ pays: (w: World, i: number) => number;
  gives: Partial<Record<Gain, number>>;
  /** Can be seen across a street. People are treated by what shows. */ shows?: boolean;
  /** Where it comes from: absent is anywhere, otherwise only from bad ground, or from mana. */ from?:
    'poison' | 'mana';
}
const cold = (w: World, i: number) => clamp(1 - 2.4 * w.m.temp[i]);
const hot = (w: World, i: number) => clamp(3 * w.m.temp[i] - 1.9);
const high = (w: World, i: number) => clamp((w.m.rough[i] - 1.7) / 1.3);
const wet = (w: World, i: number) => (w.m.coast[i] ? 1 : w.m.flux[i] > 25 ? 0.4 : 0);
export const GENES: Record<string, Gene> = {
  milk: {
    say: 'can drink milk after they have grown up',
    pays: (w, i) => (know(w, i, TK.herding) ? 1.4 * w.m.graze[i] - 0.15 : -0.1),
    gives: { food: 0.04 },
  },
  thinair: {
    say: 'breathe easily where the air is thin',
    pays: (w, i) => high(w, i) - 0.45,
    gives: { food: 0.03, hold: 0.08 },
  },
  warm: {
    say: 'keep warm in the snow, and sweat at dinner',
    pays: (w, i) => 1.3 * cold(w, i) - 0.7 * hot(w, i) - 0.3,
    gives: { food: 0.03 },
    shows: true,
  },
  lean: {
    say: 'are tall and narrow, and do not mind the sun',
    pays: (w, i) => hot(w, i) - 0.8 * cold(w, i) - 0.35,
    gives: { food: 0.02 },
    shows: true,
  },
  fever: {
    say: 'do not catch marsh fever, though one child in twenty is born weak',
    pays: (w, i) => 1.6 * w.m.sick[i] - 0.6,
    gives: { health: 0.12 },
  },
  thrift: {
    say: 'get through a hungry year on almost nothing, and get fat in a good one',
    pays: (w, i) => 1.5 * clamp(1 - w.boon[i]) + 0.4 * w.m.thin[i] - 0.25,
    gives: { food: 0.02, health: 0.03 },
  },
  plague: {
    say: 'had grandparents who lived through the plague, and it shows in what they do not catch',
    pays: (w, i) => (w.plag[i] > 0 ? 1.6 : 0.6 * w.immu[i] - 0.12),
    gives: { health: 0.15 },
  },
  night: {
    say: 'see well in the dark',
    pays: (w, i) => 0.8 * w.m.trees[i] + 0.5 * cold(w, i) - 0.4,
    gives: { war: 0.05 },
    shows: true,
  },
  lungs: {
    say: 'can hold their breath for as long as it takes to be worrying',
    pays: (w, i) => wet(w, i) - 0.3,
    gives: { food: 0.02, trade: 0.03 },
  },
  salt: {
    say: 'can drink water that would make others ill',
    pays: (w, i) => clamp(1 - 2 * w.m.moist[i]) + 0.2 * wet(w, i) - 0.4,
    gives: { food: 0.03 },
  },
  early: {
    say: 'are up before the sun, all of them, and cannot be talked out of it',
    pays: (w, i) => 0.3 * w.m.fert[i] - 0.16,
    gives: { trade: 0.03, food: 0.01 },
  },
  ear: {
    say: 'can tell exactly which note a bucket is',
    pays: () => 0,
    gives: { calm: 0.03, learn: 0.02 },
  },
  temper: {
    say: 'have short tempers and long memories',
    pays: (w, i) => (w.occ[i] ? 0.6 : 0) + 0.3 * w.unrest[i] - 0.12,
    gives: { war: 0.07, calm: -0.05 },
  },
  // Out of bad ground.
  fingers: {
    say: 'have six fingers, and count in twelves',
    pays: () => 0.03,
    gives: { learn: 0.05, trade: 0.03 },
    shows: true,
    from: 'poison',
  },
  lids: {
    say: 'have a second pair of eyelids, clear as glass',
    pays: (w, i) => 0.3 * hot(w, i) + 0.1,
    gives: { food: 0.01 },
    shows: true,
    from: 'poison',
  },
  tough: {
    say: 'can live on poisoned ground as if it were a slightly bad neighbourhood',
    pays: (w, i) => 3 * (w.taint?.[i] ?? 0) - 0.05,
    gives: { health: 0.1 },
    from: 'poison',
  },
  scales: {
    say: 'have scales on their shoulders, which are thought rather elegant',
    pays: (w, i) => 0.3 * wet(w, i) + 0.15 * hot(w, i) - 0.05,
    gives: { hold: 0.06, war: 0.04 },
    shows: true,
    from: 'poison',
  },
  awake: {
    say: 'hardly sleep, and have had to find things to do',
    pays: () => 0.08,
    gives: { learn: 0.07, trade: 0.05, calm: -0.04 },
    from: 'poison',
  },
  glow: {
    say: 'give off a little light, more when they are embarrassed',
    pays: (w, i) => 0.2 * cold(w, i) - 0.02,
    gives: { calm: 0.03 },
    shows: true,
    from: 'poison',
  },
  twins: {
    say: 'are born in pairs, always',
    pays: (w, i) => 0.5 * w.boon[i] - 0.35,
    gives: { health: 0.2, food: -0.04 },
    from: 'poison',
  },
  // Out of mana.
  hum: {
    say: 'can hear the lines in the ground, and wish that they could not',
    pays: (w, i) => 0.6 * (w.m.mana?.[i] ?? 0) - 0.1,
    gives: { learn: 0.06 },
    from: 'mana',
  },
  horns: {
    say: 'grow small horns at twelve, with everything that goes with being twelve',
    pays: () => 0.04,
    gives: { war: 0.05 },
    shows: true,
    from: 'mana',
  },
  shed: {
    say: 'cast no shadow at noon like anyone else, and none in the evening either',
    pays: () => 0.02,
    gives: { war: 0.04 },
    shows: true,
    from: 'mana',
  },
  recall: {
    say: 'remember one thing that happened to a grandparent',
    pays: () => 0.1,
    gives: { learn: 0.08, calm: -0.02 },
    from: 'mana',
  },
};
export const GENE_KEYS = Object.keys(GENES);
