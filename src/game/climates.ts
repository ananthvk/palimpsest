// The climate of a whole map, for its own layer, and of one place, in words.
import type { Overlay } from './shapes';
import { CLIMATES, koppen, monthsAt, type Months } from '../sim/koppen';
import type { StaticMap } from '../sim/terrain';

const CODES = Object.keys(CLIMATES);
/** Every province's class, the most common first in the list. */
export function climateMap(m: StaticMap): Overlay {
  const of = new Uint16Array(m.n);
  const many = new Map<number, number>();
  for (const i of m.landCells) {
    of[i] = CODES.indexOf(koppen(monthsAt(m, i))) + 1;
    many.set(of[i], (many.get(of[i]) ?? 0) + 1);
  }
  const list = [...many]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => ({
      id,
      name: `${CLIMATES[CODES[id - 1]].name} (${CODES[id - 1]})`,
      color: CLIMATES[CODES[id - 1]].color,
    }));
  return { of, list };
}
const FROM = ['west', 'north west', 'north', 'north east', 'east', 'south east', 'south', 'south west'];
/** Where something goes that moves east by `x` and down the map by `y`, or nothing where it hardly moves. */
export const towards = (x: number, y: number) =>
  Math.hypot(x, y) < 0.18 ? '' : FROM[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 12) % 8];
export interface Weather extends Months {
  code: string;
  name: string;
  says: string;
  /** Where the wind comes from, or nothing where the air is still. */ wind: string;
}
export function weatherAt(m: StaticMap, i: number): Weather {
  const t = monthsAt(m, i);
  const code = koppen(t);
  const [x, y] = [m.airs?.wx[i] ?? 0, m.airs?.wy[i] ?? 0];
  const way = Math.round(Math.atan2(y, x) / (Math.PI / 4));
  return { ...t, code, ...CLIMATES[code], wind: Math.hypot(x, y) < 0.18 ? '' : FROM[(way + 8) % 8] };
}
