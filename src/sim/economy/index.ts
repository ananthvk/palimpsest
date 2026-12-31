// The economy, once every five years. Needs and surpluses first, then trade and prices, then what people pay with,
// then what they owe. The rest of the simulation only reads a few small numbers from it, listed at the end.
import type { Polity, World } from '../types';
import { NG } from './goods';
import { dues } from './dues';
import { regionsOf } from './regions';
import { survey, trade } from './market';
import { mint } from './mint';
import { doubts, spread, tally } from './money';
import type { Economy, Money } from './types';
import { rulesOf } from './rules';
import { hash } from '../rng';

const PACE = 5;
function begin(w: World): Economy {
  const n = regionsOf(w.m).n;
  return {
    rng: hash(w.cfg.seed, 90210) | 0,
    rel: new Float32Array(n * NG),
    want: new Float32Array(n),
    use: new Uint16Array(n),
    all: [null as unknown as Money],
    log: [],
    // Where a world begins with the idea of money, nobody is the first to have it.
    first: w.cfg.age && w.firsts.coinage ? { coin: 1, money: 1 } : {},
  };
}
export function economy(w: World) {
  // Worlds of fiction run this for the years before the first one too, and those are below zero.
  if (((w.year % PACE) + PACE) % PACE !== 3) return;
  const fresh = !w.econ;
  const e = (w.econ ??= begin(w));
  const k = survey(w);
  trade(e, k, fresh);
  dues(w, e, k);
  doubts(w, e, k);
  spread(w, e, k);
  mint(w, e, k);
  tally(w, e, k);
}
/** Deals close faster when both sides count in the same money, and slower when there is none. */
export function handy(w: World, a: number, b: number): number {
  const e = w.econ;
  if (!e) return 1;
  const of = regionsOf(w.m).of;
  const x = e.use[of[a]];
  const y = e.use[of[b]];
  const v = !x || !y ? 0.95 : x === y ? 1.06 : 1;
  return 1 + (v - 1) * rulesOf(w.cfg).weight;
}
export const taxOf = (p: Polity) => p.econ?.tax ?? 1;
export const levyOf = (p: Polity) => p.econ?.levy ?? 1;
export const townOf = (p: Polity | null) => p?.econ?.town ?? 1;
export const fretOf = (p: Polity) => p.econ?.fret ?? 0;
/** The money used at a place, or null. */
export function moneyAt(w: World, cell: number): Money | null {
  const e = w.econ;
  return (e && e.all[e.use[regionsOf(w.m).of[cell]]]) || null;
}
export { wayOf, WAYS, type Way } from './dues';
