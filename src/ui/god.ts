// Which god is the player, if any. In the Pantheon game it is always the first. In a world where gods come and go by
// themselves it may be any of them, or nobody yet.
import type { Frame } from '../protocol';

/** The contest of the Pantheon game, or null where gods are only part of the world. */
export const contest = (f: Frame | null | undefined) => (f?.pan && !f.pan.free ? f.pan : null);
/** The god the player is now, dead or alive. */
export function myGod(f: Frame | null | undefined) {
  const pan = f?.pan;
  return pan?.gods[(pan.free ? (pan.you ?? 0) : 1) - 1] ?? null;
}
/** The god that pays for the player's miracles, if they are paid for at all. */
export function payer(f: Frame | null | undefined) {
  const g = myGod(f);
  return g && !g.fell && (!f!.pan!.free || f!.pan!.fair) ? g : null;
}
