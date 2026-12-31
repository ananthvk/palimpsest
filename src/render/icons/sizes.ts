// Icons whose outline stays as thick from afar as from near cannot simply be shrunk. They are baked at a few sizes.
/** Camps, forts and other places. */
export const SIZES = [4, 7, 13];
/** The round sign of a lair. */
export const LAIRS = [13, 21];
/** Pictures of a banner in the wind, from one end of a wave to the other. */
export const WAVES = 7;

/** The baked size nearest to the one asked for. */
export function nearestSize(all: number[], s: number): number {
  const apart = (q: number) => Math.max(q / s, s / q);
  return all.reduce((best, q) => (apart(q) < apart(best) ? q : best));
}
