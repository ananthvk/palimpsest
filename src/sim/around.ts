// The way round the world. On a round one the east and west edges of the map are the same meridian, so every distance and
// every direction has to be the shorter of the two. On a flat one there is an edge, and beyond it nothing.
import { asked, dial } from './make';
import { hash } from './rng';
import type { MapConfig, StaticMap } from './terrain';

/** The setting: left to the world, round, or flat. */
export const FORM = { any: 0, round: 1, flat: 2 };
/** Flat worlds of a hundred, where gods and beasts had a hand in it, and where only chance did. */
const FLAT = { magic: 45, fantasy: 45, wild: 30, creatures: 30 };

export function isRound(cfg: MapConfig): boolean {
  if (cfg.fiction) return false;
  if (cfg.shape === 'earth') return true;
  const want = asked(cfg, 'form') ? Math.round(dial(cfg, 'form')) : FORM.any;
  if (want !== FORM.any) return want === FORM.round;
  return !cfg.nature || hash(cfg.seed, 7, 4242) % 100 >= FLAT[cfg.nature];
}
type Lie = Pick<StaticMap, 'w' | 'round'>;
/** The shorter way for a step of `dx` provinces east. */
export const shorter = (m: Lie, dx: number) =>
  !m.round ? dx : dx > m.w / 2 ? dx - m.w : dx < -m.w / 2 ? dx + m.w : dx;
/** How far east `a` lies of `b`, by the shorter way. */
export const eastOf = (m: StaticMap, a: number, b: number) => shorter(m, m.sx[a] - m.sx[b]);
/** The square of the distance between two provinces. */
export const apart = (m: StaticMap, a: number, b: number) => {
  const dx = eastOf(m, a, b);
  const dy = m.sy[a] - m.sy[b];
  return dx * dx + dy * dy;
};
/** A column that is on the map, or -1 beyond the edge of a flat world. */
export const column = (m: Lie, x: number) => (x >= 0 && x < m.w ? x : m.round ? ((x % m.w) + m.w) % m.w : -1);
/** A row of provinces with each east coordinate next to the one before, so that a line over the seam does not jump back. */
export function unrolled(m: StaticMap, cells: ArrayLike<number>): number[] {
  const out: number[] = [];
  for (let k = 0; k < cells.length; k++) {
    const x = m.sx[cells[k]];
    out.push(k ? out[k - 1] + shorter(m, x - (((out[k - 1] % m.w) + m.w) % m.w)) : x);
  }
  return out;
}
/** Something that changes from place to place, made to close on itself round the world. `f` reads it at any x and y. */
export function closed(m: Lie, f: (x: number, y: number) => number): (x: number, y: number) => number {
  if (!m.round) return f;
  const from = m.w * 0.86;
  return (x, y) => {
    if (x <= from) return f(x, y);
    const t = (x - from) / (m.w - from);
    const s = t * t * (3 - 2 * t);
    return f(x, y) * (1 - s) + f(x - m.w, y) * s;
  };
}
