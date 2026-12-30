// Where a place lies on its world, in degrees, the way an atlas gives it.
import { eastAt, northAt } from '../sim/earth';
import type { StaticMap } from '../sim/terrain';

/** Degrees north of the equator, for a height on the map. Below nought is south. */
export const latitudeOf = (m: StaticMap, y: number) =>
  m.cfg.shape === 'earth' ? northAt(y / m.h) : 90 - (180 * y) / m.h;
/** Degrees east. On a made world the first meridian runs down the middle of the map, for want of anyone to argue. */
export const longitudeOf = (m: StaticMap, x: number) =>
  m.cfg.shape === 'earth' ? eastAt(x / m.w) : (180 * (x - m.w / 2)) / m.h;

export const northSouth = (d: number, digits = 0) =>
  Math.abs(d) < 0.05 ? '0°' : `${Math.abs(d).toFixed(digits)}° ${d > 0 ? 'N' : 'S'}`;
export const eastWest = (d: number, digits = 0) =>
  Math.abs(d) < 0.05 ? '0°' : `${Math.abs(d).toFixed(digits)}° ${d > 0 ? 'E' : 'W'}`;
/** The position of a point on the map, such as 41.2° N, 12.9° E. */
export const position = (m: StaticMap, x: number, y: number) =>
  `${northSouth(latitudeOf(m, y), 1)}, ${eastWest(longitudeOf(m, x), 1)}`;
