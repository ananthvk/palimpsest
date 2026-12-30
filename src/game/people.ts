// One of a people as a painter needs to see them: the looks of their kind in the clothes of their country.
import type { World } from '../sim/types';
import type { Sitting } from '../render/figure';
import { waysOf, type WaysD } from './ways';

export const sitting = (d: WaysD, seed: number, fem: boolean): Sitting => ({
  look: d.look,
  tall: d.tall,
  digs: d.digs,
  tone: d.tone,
  fem,
  seed,
  outfit: fem ? d.wear.woman : d.wear.man,
});
export function shownPerson(w: World, cul: number, seed: number, fem: boolean): Sitting | null {
  const d = waysOf(w, cul);
  return d && sitting(d, seed, fem);
}
