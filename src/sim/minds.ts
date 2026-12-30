// How a clever god thinks. For each miracle it knows how much it is worth when ahead, when behind and when rich, and it
// knows when to save up. The numbers were not written by hand: scripts/breed.ts let hundreds of gods play each other and
// kept the winners. The temper of a god still matters. This only teaches it to use what it has.
import { clamp, dexp } from './dmath';
import type { PowerKey } from './powers';
export const MOVES: (PowerKey | 'wait')[] = ['wait', 'convert', 'prophet', 'bless', 'inspire', 'settle', 'heal', 'anoint', 'gold', 'peace', 'calm', 'hatred', 'holywar', 'shrine', 'madden', 'smite', 'schism', 'drought', 'plague', 'discord', 'quake', 'meteor'];
/** Per miracle: worth, how that changes with the lead over the best rival, and with the power in hand. Then one for boldness. */
export const GENES = MOVES.length * 3 + 1;
/** Bred minds, mildest first. */
export const MINDS: number[][] = [
  [0.35,0.97,0.48,2.96,-1.03,-1.09,0.33,0.49,-0.07,-1.24,0.04,1.29,-0.98,-1.19,-1.38,-0.72,-0.18,2.75,-0.41,-2.69,-0.05,1.2,1.9,1.2,0.7,1.72,1.11,-3.16,1.12,-0.11,0.36,-0.46,1.66,0.08,2.05,-1.25,1.48,-0.09,0.9,0.08,-1,1.31,0.23,1.33,1.04,0.03,-0.61,-1.32,-0.76,1.96,-1.05,0.22,0.28,-0.73,-1.3,-0.35,1.02,-1.15,0.59,0.55,0.93,-1.4,-0.17,0.52,1.77,1.54,0.77],
  [0.41,1.07,-0.76,2.87,-1.09,-1.08,0.33,0.44,1.3,-1.66,-0.18,1.24,-0.62,-0.28,-1.43,-0.69,-0.22,2.63,-0.44,-2.32,-0.19,1.33,0.85,1.42,1.22,1.36,1.45,-3.1,0.84,-0.06,0.57,-0.2,1.43,0.22,2.31,-1.24,-1.33,-0.3,0.71,0.02,-1.05,1.29,0.23,1.02,-0.34,0.41,-0.62,-1.3,0.69,1.89,-0.76,-0.5,-0.84,-1.51,-0.9,-0.35,1.38,-1.13,1.01,0.31,1.05,-0.93,-0.12,0.28,1.47,0.11,0.4],
  [0.22,1.06,0.48,2.83,-1.27,-0.68,0.33,0.49,-0.07,-0.84,0,1.27,-0.13,-1.18,-1.89,-0.72,-0.29,3.13,-0.44,-2.66,-0.05,1.34,1.81,1.19,1.04,1.63,1.1,-3.16,1.12,-0.2,0.35,-0.24,1.64,0.08,1.9,-1.25,1.47,0.22,0.8,0.08,-1.08,1.31,0.05,1.5,0.19,0.41,-0.52,-1.25,-0.76,1.96,-1.04,0.66,0.2,-1.07,-1.11,-0.34,0.92,-1.15,0.58,0.54,0.93,-1.39,-0.17,0.57,1.58,1.52,0.48],
  [0.28,0.96,-0.77,3.02,-0.72,-1.09,0.33,0.49,1.31,-1.8,-0.18,1.25,-0.62,-0.3,-1.72,-0.46,0.02,2.62,-0.44,-2.09,-0.19,1.34,1.81,0.95,1.24,2.29,1.24,-3.16,1.12,-0.06,0.22,-0.21,0.8,0.34,2.13,-0.71,1.8,0.14,0.72,0.02,-1.49,1.31,0.05,1.36,-0.09,0.41,-0.52,-1.32,-0.76,1.96,-0.77,0.43,-0.36,-1.29,-1.04,-0.35,0.89,-1.15,0.95,0.35,0.94,-2.34,-0.25,0.28,1.51,0.41,1.09],
];
export function worth(g: number[], k: PowerKey | 'wait', lead: number, rich: number): number { const i = MOVES.indexOf(k) * 3; return i < 0 ? 1 : dexp(clamp((g[i] + g[i + 1] * clamp(lead * 3, -1, 1) + g[i + 2] * (rich * 2 - 1)) * dexp(clamp(g[GENES - 1], -1, 1.6)), -8, 8)); }
