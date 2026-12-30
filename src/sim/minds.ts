// How a clever god thinks. For each miracle it knows how much it is worth when ahead, when behind and when rich, and it
// knows when to save up. The numbers were not written by hand: scripts/breed.ts let hundreds of gods play each other and
// kept the winners. The temper of a god still matters. This only teaches it to use what it has.
import { clamp, dexp } from './dmath';
import type { PowerKey } from './powers';
export const MOVES: (PowerKey | 'wait')[] = ['wait', 'convert', 'prophet', 'bless', 'inspire', 'settle', 'heal', 'anoint', 'gold', 'peace', 'calm', 'hatred', 'holywar', 'shrine', 'madden', 'smite', 'schism', 'drought', 'plague', 'discord', 'quake', 'meteor'];
/** Per miracle: worth, how that changes with the lead over the best rival, and with the power in hand. Then one for boldness. */
export const GENES = MOVES.length * 3 + 1;
/** Bred minds, mildest first. */
export const MINDS: number[][] = [];
export function worth(g: number[], k: PowerKey | 'wait', lead: number, rich: number): number { const i = MOVES.indexOf(k) * 3; return i < 0 ? 1 : dexp(clamp((g[i] + g[i + 1] * clamp(lead * 3, -1, 1) + g[i + 2] * (rich * 2 - 1)) * dexp(clamp(g[GENES - 1], -1, 1.6)), -8, 8)); }
