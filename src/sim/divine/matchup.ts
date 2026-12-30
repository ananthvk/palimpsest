// How one god stands against another because of what the two are gods of.
import { clamp } from '../dmath';
import type { God } from '../pantheon';
import type { World } from '../types';
import { hash } from '../rng';
import { AUTHORITIES, authority, here, type AuthKey } from './authority';
import { FACTS, TURNED, at, edge, type Fact, type Nature } from './nature';

/** Every authority there is in this world. */
export const allHere = (w: World): AuthKey[] => [
  ...new Set((Object.keys(AUTHORITIES) as AuthKey[]).map(k => here(w, k))),
];
/** How far one deal of facts puts some authorities above others. `lean[f][a]` is what fact f gives a against all the rest. */
const unevenness = (lean: number[][], by: number[]) => {
  let s = 0;
  for (let a = 0; a < lean[0].length; a++) {
    let net = 0;
    for (let f = 0; f < by.length; f++) net += by[f] * lean[f][a];
    s += net * net;
  }
  return s;
};
const known = new Map<number, Fact[]>();
/** What beats what in this world. In one made from nothing other things are true: which way each fact runs is dealt from the
 *  seed, and how much each counts is then set so that no authority stands above the rest. */
export function factsOf(w: World): Fact[] {
  if (w.cfg.nature !== 'wild') return FACTS;
  const old = known.get(w.cfg.seed);
  if (old) return old;
  const all: Nature[] = allHere(w).map(k => authority(k).nature);
  let best: Fact[] = FACTS;
  let least = Infinity;
  for (let k = 0; k < 8; k++) {
    const deal = FACTS.map(([p, q, v, why], i): Fact =>
      hash(w.cfg.seed, k, i) % 10 < 5 ? [q, p, v, TURNED[i]] : [p, q, v, why],
    );
    const lean = deal.map(([p, q]) =>
      all.map(a => all.reduce((s, b) => s + at(a, p) * at(b, q) - at(b, p) * at(a, q), 0)),
    );
    const by = deal.map(f => f[2]);
    let now = unevenness(lean, by);
    for (let round = 0; round < 12; round++) {
      for (let f = 0; f < by.length; f++) {
        for (const step of [-0.2, 0.2]) {
          const was = by[f];
          by[f] = clamp(was + step, 0.3, 1.6);
          const then = unevenness(lean, by);
          if (then < now) now = then;
          else by[f] = was;
        }
      }
    }
    if (now < least) {
      least = now;
      best = deal.map(([p, q, , why], f): Fact => [p, q, by[f], why]);
    }
  }
  known.set(w.cfg.seed, best);
  return best;
}
/** From -1, where everything `v` has beats `g`, to 1, where it is the other way round. */
export function matchup(w: World, g: God, v: God): number {
  const facts = factsOf(w);
  let s = 0;
  let n = 0;
  for (const a of g.auth ?? []) {
    for (const b of v.auth ?? []) {
      s += edge(authority(a.k).nature, authority(b.k).nature, facts);
      n++;
    }
  }
  return n ? clamp((1.4 * s) / n, -1, 1) : 0;
}
