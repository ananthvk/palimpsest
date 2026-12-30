// How a clever god thinks. For each miracle it knows how much it is worth when ahead, when behind and when rich, and it
// knows when to save up. The numbers were not written by hand: scripts/breed.ts let hundreds of gods play each other and
// kept the winners. The temper of a god still matters. This only teaches it to use what it has.
import { clamp, dexp } from './dmath';
import type { PowerKey } from './powers';
export const MOVES: (PowerKey | 'wait')[] = ['wait', 'convert', 'prophet', 'bless', 'inspire', 'settle', 'heal', 'anoint', 'gold', 'peace', 'calm', 'hatred', 'holywar', 'shrine', 'madden', 'smite', 'schism', 'drought', 'plague', 'discord', 'quake', 'meteor'];
/** Per miracle: worth, how that changes with the lead over the best rival, and with the power in hand. Then one for boldness. */
export const GENES = MOVES.length * 3 + 1;
/** Bred minds. A god is dealt one at random, so clever gods do not all think alike. */
export const MINDS: number[][] = [
  [1.79,0.44,-0.39,2.9,-0.62,-1.83,-1.19,-0.08,0.63,-1.24,-0.17,0.57,0.78,-0.5,-0.78,-1.07,-0.49,2.18,-0.98,-1.27,-0.18,1.1,-0.08,0.38,0.49,1.47,0.56,-0.03,-0.02,0.08,-0.37,-0.03,0.45,0.4,-0.44,0.43,0.57,1.11,0.31,0.11,0.44,-0.27,-1.31,1.64,-0.2,-0.63,-1.59,0.33,-0.79,0.08,-0.92,0,-0.9,0.78,0.05,-0.81,1.56,-1.62,-0.91,0.41,-0.11,-0.23,0.8,-1.24,-0.23,-0.83,0.7],
  [1.97,-0.1,-0.3,2.65,-0.63,-1.85,-1.19,0.61,0.35,-1.28,-0.17,0.59,0.68,-0.35,-0.32,-0.86,-0.64,2.31,-0.99,-0.87,-0.19,1.11,0.1,0.01,0.28,1.48,0.69,-0.63,0.04,0.17,-0.43,0.07,0.14,0.25,-0.36,0.28,0.98,1.33,-0.18,-0.18,0.63,-0.41,-1.32,1.5,-0.68,-0.84,-0.82,0.65,-0.97,0.1,-0.81,0.06,-0.73,0.07,-0.03,-0.77,1.58,-1.41,-0.84,0.25,0.07,-0.31,0.53,-1.27,-0.01,-0.83,0.36],
  [1.6,0.5,-0.39,2.9,-0.62,-1.83,-1.05,-0.08,0.9,-1.02,0.53,0.58,0.79,-0.54,-0.25,-0.8,-0.5,2.2,-1.12,-1.28,0.39,1.24,-0.08,0.38,0.44,1.32,0.61,-0.03,0.01,0.08,-0.37,-0.01,0.46,0.39,-0.34,0.27,0.57,1.33,-0.45,0.11,0.31,-0.21,-1.56,1.66,-0.56,-0.64,-1.61,0.29,-1.28,0.08,-0.72,0.08,-0.6,0.76,0,-0.81,1.05,-1.58,-0.25,0.41,-0.25,-0.31,0.64,-1.19,-0.23,-0.52,0.7],
  [2.05,0.2,-0.16,2.71,-0.57,-1.96,-1.05,0.69,0.46,-1.02,0.17,0.58,0.92,-0.5,-0.41,-0.9,-0.15,2.5,-1.33,-1.02,-0.5,1.24,0.08,0.38,0.39,1.32,0.71,-0.03,-0.02,-0.2,-0.38,0.11,0.13,0.46,-0.48,0.21,0.68,1.22,-0.45,-0.02,0.62,-0.35,-1.36,1.47,-0.3,-0.45,-1.11,0.43,-0.64,0.03,-1,-0.08,-0.7,-0.05,0.14,-0.87,1.14,-1.6,-0.37,0.25,-0.2,-0.31,0.52,-1.23,0.03,-0.52,0.22],
];
export function worth(g: number[], k: PowerKey | 'wait', lead: number, rich: number): number { const i = MOVES.indexOf(k) * 3; return i < 0 ? 1 : dexp(clamp((g[i] + g[i + 1] * clamp(lead * 3, -1, 1) + g[i + 2] * (rich * 2 - 1)) * dexp(clamp(g[GENES - 1], -1, 1.6)), -8, 8)); }
