// What a town can be built of. Each material lies in some countries and not in others, costs what it costs to cut and
// carry, stands for so many years and burns or does not. To give the world another material, add it here.
import { clamp } from '../dmath';
import { B, R } from '../kinds';
import type { World } from '../types';

export interface Stuff {
  name: string;
  /** Years a common house of it stands before it has to be built again. */ lasts: number;
  /** How readily it burns, 0 to 1. */ burns: number;
  /** How rich a town has to be to use it for everybody, 0 to 1. */ cost: number;
  /** How good it is to live behind. */ worth: number;
  /** How much of it lies near a province, 0 to 1. */ here: (w: World, i: number) => number;
  tech?: string;
  /** It hangs on a frame of steel, so a house of it can be as tall as somebody dares. */ frame?: boolean;
  color: number;
  /** What is said of a town that turns to it. */ says: string;
}
const mana = (w: World, i: number) => w.m.mana?.[i] ?? 0;
const near = (w: World, i: number, res: number) => {
  if (w.res[i] === res) return 1;
  for (let d = 0; d < 8; d++) {
    const j = w.m.nb[i * 8 + d];
    if (j >= 0 && w.res[j] === res) return 0.8;
  }
  return 0;
};
export const STUFF: Record<string, Stuff> = {
  hide: {
    name: 'hides',
    lasts: 14,
    burns: 0.5,
    cost: 0,
    worth: 0.22,
    here: (w, i) => clamp(w.m.graze[i] * 1.1 - w.m.trees[i] - w.pop[i] * 0.02),
    color: 0xc9b08a,
    says: 'The whole town can leave in a morning',
  },
  reed: {
    name: 'reeds',
    lasts: 12,
    burns: 0.9,
    cost: 0,
    worth: 0.26,
    here: (w, i) => (w.m.biome[i] === B.Marsh ? 1 : w.m.flux[i] > 30 ? 0.55 * clamp(w.m.temp[i] * 1.5) : 0),
    color: 0xc8b46e,
    says: 'A house takes three days, and lasts until the next flood',
  },
  mud: {
    name: 'mud brick',
    lasts: 45,
    burns: 0.05,
    cost: 0.05,
    worth: 0.45,
    here: (w, i) => clamp(1.25 - w.m.moist[i] * 1.5),
    color: 0xd0b083,
    says: 'It is cool in summer, and has to be patched after every rain',
  },
  wood: {
    name: 'timber',
    lasts: 75,
    burns: 1,
    cost: 0.1,
    worth: 0.6,
    here: (w, i) => clamp(w.m.trees[i] * 1.5),
    color: 0x9a7650,
    says: 'It is warm, quick to build, and afraid of candles',
  },
  stone: {
    name: 'stone',
    lasts: 420,
    burns: 0.06,
    cost: 0.42,
    worth: 0.95,
    tech: 'masonry',
    here: (w, i) => clamp(0.18 + (w.m.rough[i] - 0.8) * 0.8),
    color: 0xb9b3a0,
    says: 'Grandchildren will hang pictures on the same nails',
  },
  marble: {
    name: 'marble',
    lasts: 650,
    burns: 0,
    cost: 0.55,
    worth: 1.2,
    tech: 'masonry',
    here: (w, i) => near(w, i, R.Marble),
    color: 0xece8dd,
    says: 'Visitors are asked to wipe their feet',
  },
  brick: {
    name: 'fired brick',
    lasts: 230,
    burns: 0.08,
    cost: 0.3,
    worth: 0.85,
    tech: 'pottery',
    here: (w, i) => 0.35 + 0.35 * clamp(w.m.moist[i]),
    color: 0xb06a4a,
    says: 'The kilns eat a wood every year',
  },
  coral: {
    name: 'coral blocks',
    lasts: 200,
    burns: 0,
    cost: 0.22,
    worth: 0.8,
    tech: 'boats',
    here: (w, i) => (w.m.coast[i] && w.m.temp[i] > 0.72 ? 0.8 : 0),
    color: 0xe9d6c4,
    says: 'The walls have shells in them, and some of the shells object',
  },
  concrete: {
    name: 'poured stone',
    lasts: 95,
    burns: 0.02,
    cost: 0.25,
    worth: 1,
    tech: 'steel',
    frame: true,
    here: () => 0.9,
    color: 0xbdbcb4,
    says: 'It goes up in a year and looks a hundred years old by the next',
  },
  framed: {
    name: 'brick on a steel frame',
    lasts: 130,
    burns: 0.04,
    cost: 0.32,
    worth: 1.12,
    tech: 'steel',
    frame: true,
    here: (w, i) => 0.5 + 0.45 * clamp(w.m.moist[i]),
    color: 0xb98264,
    says: 'The bricks carry nothing any more, and nobody has told them',
  },
  pressed: {
    name: 'pressed timber',
    lasts: 110,
    burns: 0.2,
    cost: 0.38,
    worth: 1.2,
    tech: 'computers',
    frame: true,
    here: (w, i) => clamp(w.m.trees[i] * 1.4),
    color: 0xc79b66,
    says: 'Whole woods are glued together again, thirty floors high, and smell of resin',
  },
  printed: {
    name: 'printed earth',
    lasts: 120,
    burns: 0,
    cost: 0.25,
    worth: 1.18,
    tech: 'computers',
    frame: true,
    here: (w, i) => clamp(1.3 - w.m.moist[i] * 1.6) * clamp(w.m.temp[i] * 1.6),
    color: 0xd9b48a,
    says: 'A machine lays the old mud in thin rounds, and the walls are cool again',
  },
  glass: {
    name: 'glass and steel',
    lasts: 70,
    burns: 0.02,
    cost: 0.5,
    worth: 1.55,
    tech: 'towers',
    frame: true,
    // Behind glass a hot country becomes an oven.
    here: (w, i) => 0.9 - 0.6 * clamp((w.m.temp[i] - 0.55) * 2.5) * (1 - w.m.moist[i] * 0.6),
    color: 0x9fbcc6,
    says: 'One can see everybody working, and they can see you watching',
  },
  crystal: {
    name: 'grown crystal',
    lasts: 900,
    burns: 0,
    cost: 0.4,
    worth: 1.15,
    tech: 'masonry',
    here: (w, i) => clamp(mana(w, i) * 1.6 - 0.75),
    color: 0xb9a8e0,
    says: 'The walls hum at night, always the same note',
  },
  living: {
    name: 'trees that are told how to grow',
    lasts: 500,
    burns: 0.35,
    cost: 0.2,
    worth: 0.9,
    here: (w, i) => clamp(Math.min(mana(w, i) * 1.4, w.m.trees[i] * 1.4) - 0.45),
    color: 0x7d9a5c,
    says: 'A room for a child has to be ordered nine years ahead',
  },
};
