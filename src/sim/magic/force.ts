// The physics of magic. Every world that hums does it in its own way: at some hour it is loud, some stuff stops it, some
// stuff carries it, a part of it is always lost, and what was drawn comes back slowly. Nobody is told. Peoples find it out
// by getting it wrong. See lore.ts.
import { hash, hash01 } from '../rng';
import type { World } from '../types';

const LOUD = [
  'at midnight',
  'at noon',
  'when the moon is new',
  'when the moon is full',
  'just before a storm',
  'on the shortest days of the year',
  'on the longest days of the year',
  'at sunrise',
];
const STOPS = ['salt', 'running water', 'lead', 'iron', 'ash', 'glass', 'wool', 'clay'];
const LEADS = ['silver', 'copper', 'quartz', 'bone', 'amber', 'wet rope', 'gold', 'oak'];
export interface Force {
  loud: string;
  stops: string;
  leads: string;
  /** The part of all work that is lost on the way, 0 to 1. */ lost: number;
  /** Years until a place that was emptied hums again. */ back: number;
}
/** How magic works here. Worked out from the seed, so it is the same whenever it is asked. */
export function forceOf(w: World): Force {
  const s = w.cfg.seed;
  const from = <T>(l: T[], k: number) => l[hash(s, 6100 + k) % l.length];
  return {
    loud: from(LOUD, 1),
    stops: from(STOPS, 2),
    leads: from(LEADS, 3),
    lost: 0.2 + 0.4 * hash01(s, 6104),
    back: 25 + Math.round(90 * hash01(s, 6105)),
  };
}
/** The things about it that can be found out, one after another. */
export const FACTS = {
  loud: (f: Force) => `It is strongest ${f.loud}`,
  stops: (f: Force) => `It does not pass through ${f.stops}`,
  leads: (f: Force) => `It runs along ${f.leads} as water runs along a pipe`,
  lost: (f: Force) =>
    `Of all that is drawn, ${Math.round(f.lost * 100)} parts in a hundred are lost on the way, whoever does it`,
  back: (f: Force) => `A place that has been emptied needs about ${f.back} years to fill again`,
} as const;
export type Fact = keyof typeof FACTS;
export const FACT_KEYS = Object.keys(FACTS) as Fact[];
