// The small figures on the map: towns by age and size, and the people, carts, ships and beasts that move between them.
// How they look is in icons/drawings. They come ready made from the baked sheet, see icons/sheet.ts.
import { stamp } from './icons/sheet';

type G = CanvasRenderingContext2D;
/** Units of the drawings across the size that a figure is asked for in. */
const UNITS = 48;

export const ageOf = (tech: number) =>
  tech < 9 ? 0 : tech < 17 ? 1 : tech < 28 ? 2 : tech < 34 ? 3 : tech < 41 ? 4 : 5;
export const tierOf = (pop: number) => (pop < 12 ? 0 : pop < 60 ? 1 : pop < 260 ? 2 : 3);
/** Half the width of the drawing, as a share of its size: names start here. */
export const WIDTH = [0.24, 0.38, 0.4, 0.46];
export function town(g: G, x: number, y: number, s: number, age: number, tier: number, flag: string | null) {
  stamp(g, `town ${age} ${tier}${flag ? ' flag' : ''}`, x, y + s * 0.12, s / UNITS, flag);
}

export type FigName =
  | 'walker'
  | 'porter'
  | 'camel'
  | 'cart'
  | 'golemcart'
  | 'drift'
  | 'coach'
  | 'train'
  | 'lorry'
  | 'pod'
  | 'glider'
  | 'canoe'
  | 'barge'
  | 'tug'
  | 'sail'
  | 'galleon'
  | 'steamer'
  | 'freighter'
  | 'skimmer'
  | 'plane'
  | 'airship'
  | 'satellite'
  | 'station'
  | 'spear'
  | 'sword'
  | 'rider'
  | 'musket'
  | 'tank'
  | 'mech'; /** `f` is the step, 0 or 1. */
export function fig(
  g: G,
  k: FigName,
  f: number,
  tint: string,
  x: number,
  y: number,
  s: number,
  flip = false,
) {
  stamp(g, `${k} ${f}`, x, y + s * 0.1, s / UNITS, tint, flip);
}
/** The same drawing turned to a heading. For things seen from above. */
export function turned(g: G, k: FigName, tint: string, x: number, y: number, s: number, turn: number) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  // It turns about its middle, which is 16 units above its foot.
  stamp(g, `${k} 0`, 0, (s * 16) / UNITS, s / UNITS, tint);
  g.restore();
}
/** What to call each kind of traveller. */
export const CALLED: Partial<Record<FigName, string>> = {
  porter: 'Porters',
  camel: 'Pack train',
  cart: 'Trade cart',
  golemcart: 'Cart pulled by a walking stone',
  drift: 'Floating load',
  coach: 'Coach',
  train: 'Goods train',
  lorry: 'Lorry',
  pod: 'Freight pod',
  glider: 'Floating barge',
  canoe: 'Trading canoe',
  barge: 'River barge',
  tug: 'Motor barge',
  sail: 'Sailing ship',
  galleon: 'Tall ship',
  steamer: 'Steamship',
  freighter: 'Freighter',
  skimmer: 'Wing ship',
  plane: 'Aircraft',
  airship: 'Ship held up by magic',
};
/** Ways to carry goods, and how many crafts a country knows when each one takes over. The last that fits is used. */
const BY_LAND: [number, FigName][] = [
  [0, 'porter'],
  [7, 'cart'],
  [19, 'coach'],
  [28, 'train'],
  [35, 'lorry'],
  [41, 'pod'],
  [47, 'glider'],
];
const BY_SEA: [number, FigName][] = [
  [0, 'canoe'],
  [7, 'sail'],
  [20, 'galleon'],
  [28, 'steamer'],
  [35, 'freighter'],
  [44, 'skimmer'],
];
const BY_RIVER: [number, FigName][] = [
  [0, 'canoe'],
  [7, 'barge'],
  [28, 'steamer'],
  [35, 'tug'],
];
const lastThatFits = (l: [number, FigName][], tech: number) => l.filter(q => q[0] <= tech).pop()![1];
/** What carries goods over land. Dry country keeps its pack beasts until there are rails. */
export const carrier = (tech: number, dry: boolean): FigName =>
  dry && tech >= 7 && tech < 28 ? 'camel' : lastThatFits(BY_LAND, tech);
/** The same where magic pulls. Rails and engines, once there are any, carry more than either. */
export const pulled = (tech: number, dry: boolean, by?: 'golem' | 'air'): FigName =>
  !by || tech >= 28 ? carrier(tech, dry) : by === 'air' ? 'drift' : 'golemcart';
export const vessel = (tech: number): FigName => lastThatFits(BY_SEA, tech);
/** The same on a river or a canal, where nothing with a deep keel gets far. */
export const riverBoat = (tech: number): FigName => lastThatFits(BY_RIVER, tech);
/** Old engines are sold on. Where anybody builds the newest ones, nobody is left with less than the ones before. */
export const handedDown = (own: number, best: number) => Math.max(own, best >= 47 ? 41 : best >= 41 ? 35 : 0);
export const soldier = (tech: number, k: number): FigName =>
  tech < 10
    ? 'spear'
    : tech < 24
      ? k % 3 === 2
        ? 'rider'
        : 'sword'
      : tech < 33
        ? k % 3 === 2
          ? 'rider'
          : 'musket'
        : tech < 41
          ? k % 2
            ? 'musket'
            : 'tank'
          : k % 2
            ? 'mech'
            : 'tank';
