// The shapes that buildings can have. A style takes one of each kind. The weather, the material and the faith make some
// likelier than others. To give the world another roof or tower, add it here and draw it in render/city/solid.ts.
import type { World } from '../types';

/** What a shape is weighed by. */
export interface Place {
  w: World;
  i: number;
  /** 0 to 1 each. */ warm: number;
  wet: number;
  high: number;
  mana: number;
  /** What most is built of. */ stuff: string;
  /** Character of the people, as in Culture.tr. */ tr: number[];
  noimage: boolean;
  /** The age of its tools, 0 to 10. */ era: number;
}
export interface Shape {
  /** What a style is called that has just taken it up. */ adj: string;
  says: string;
  fits: (p: Place) => number;
}
type Shapes = Record<string, Shape>;
const soft = ['mud', 'reed', 'hide'];
export const ROOFS = {
  flat: {
    adj: 'Level',
    says: 'flat roofs that serve as one more room',
    fits: p => (p.wet < 0.35 ? 2.4 * p.warm : 0.05),
  },
  dome: {
    adj: 'Domed',
    says: 'domes',
    fits: p => (p.stuff === 'wood' ? 0.1 : 0.5 + p.warm * (1 - p.wet) + (p.stuff === 'reed' ? 1 : 0)),
  },
  onion: {
    adj: 'Bulbed',
    says: 'domes that swell and end in a point',
    fits: p => (p.warm < 0.45 && p.era > 1 ? 0.7 : 0.2),
  },
  steep: {
    adj: 'Steep',
    says: 'steep roofs that throw off the snow',
    fits: p => (1 - p.warm) * 2 + p.wet * 0.5,
  },
  curled: {
    adj: 'Curled',
    says: 'wide roofs with corners that curl up, one above the other',
    fits: p => (p.stuff === 'wood' ? 1.1 : 0.25) * (0.4 + p.wet),
  },
  gable: { adj: 'Gabled', says: 'plain gables with a carved board in front', fits: p => 0.35 + p.wet * 0.7 },
  cone: { adj: 'Coned', says: 'cones', fits: p => (soft.includes(p.stuff) ? 0.9 : 0.12) },
  steps: {
    adj: 'Stepped',
    says: 'roofs that go up in steps like a hill',
    fits: p => (p.stuff === 'mud' || p.stuff === 'stone' ? 0.3 + p.high * 0.6 : 0.05),
  },
  garden: {
    adj: 'Green',
    says: 'roofs with gardens on them',
    fits: p => p.mana * 0.8 + (p.stuff === 'living' ? 3 : 0),
  },
  shard: {
    adj: 'Splintered',
    says: 'roofs like broken glass, all points',
    fits: p => (p.stuff === 'crystal' ? 3 : p.mana * 0.3),
  },
} satisfies Shapes;
export const DOORS = {
  beam: { adj: 'Beamed', says: 'square doors under a beam', fits: p => (p.stuff === 'wood' ? 1.4 : 0.6) },
  round: {
    adj: 'Arched',
    says: 'round arches',
    fits: p => (p.stuff === 'stone' || p.stuff === 'brick' ? 1.3 : 0.4),
  },
  pointed: { adj: 'Pointed', says: 'pointed arches', fits: p => (p.era > 2 ? 0.9 : 0.2) },
  horseshoe: { adj: 'Hooped', says: 'arches that close in again at the foot', fits: p => 0.2 + p.warm * 0.6 },
  lobed: { adj: 'Petalled', says: 'arches cut like petals', fits: p => (p.noimage ? 0.9 : 0.3) },
  slant: { adj: 'Leaning', says: 'doors that lean inwards', fits: p => p.high * 0.7 + 0.15 },
  oval: {
    adj: 'Burrowed',
    says: 'round doors, like burrows',
    fits: p => (soft.includes(p.stuff) ? 0.8 : 0.12),
  },
} satisfies Shapes;
export const TOWERS = {
  none: { adj: 'Low', says: 'no towers, because nobody should look down on a neighbour', fits: () => 0.45 },
  square: { adj: 'Towered', says: 'square towers', fits: () => 0.7 },
  needle: { adj: 'Slender', says: 'thin towers with a balcony for calling', fits: p => 0.3 + p.tr[1] * 0.6 },
  storeys: { adj: 'Tiered', says: 'towers of many roofs', fits: p => (p.stuff === 'wood' ? 0.9 : 0.35) },
  spire: { adj: 'Spired', says: 'spires', fits: p => 0.2 + (1 - p.warm) * 0.8 },
  stub: { adj: 'Stout', says: 'fat round towers', fits: p => 0.4 + p.high * 0.4 },
  horns: { adj: 'Horned', says: 'towers in pairs, like horns', fits: p => 0.18 + p.tr[0] * 0.3 },
} satisfies Shapes;
export const PLANS = {
  court: {
    adj: 'Closed',
    says: 'houses that turn their backs to the street and live around a court',
    fits: p => p.warm * (1.4 - p.wet),
  },
  row: { adj: 'Ranked', says: 'houses in rows, wall to wall', fits: p => 0.4 + 0.1 * p.era },
  hall: { adj: 'Long', says: 'one long hall for everybody and the cattle', fits: p => 1.2 - p.warm },
  porch: { adj: 'Open', says: 'deep porches, where life is lived', fits: p => p.warm * p.wet * 2 },
  legs: { adj: 'Raised', says: 'houses that stand on legs', fits: p => (p.wet > 0.6 ? p.warm * 1.2 : 0.03) },
} satisfies Shapes;
/** What walls are covered with. */
export const TRIMS = {
  plain: { adj: 'Bare', says: 'bare walls', fits: p => 0.5 + (p.tr[1] < 0.3 ? 0.3 : 0) },
  knots: { adj: 'Knotted', says: 'knots that never end', fits: () => 0.8 },
  stars: { adj: 'Starred', says: 'stars that lock into each other', fits: p => (p.noimage ? 1.8 : 0.5) },
  leaves: { adj: 'Leafy', says: 'leaves', fits: p => 0.5 + p.wet * 0.5 },
  beasts: { adj: 'Beastly', says: 'beasts biting one another', fits: p => (p.noimage ? 0 : 0.7) },
  faces: { adj: 'Watchful', says: 'faces, so that nobody feels alone', fits: p => (p.noimage ? 0 : 0.5) },
  letters: { adj: 'Written', says: 'writing', fits: p => (p.era > 1 ? 0.6 : 0) + (p.noimage ? 0.6 : 0) },
  bands: { adj: 'Banded', says: 'bands of colour', fits: () => 0.7 },
  tiles: { adj: 'Glazed', says: 'glazed tiles', fits: p => (p.era > 1 ? 0.3 + p.warm * 0.5 : 0) },
} satisfies Shapes;
export const PARTS = { roof: ROOFS, door: DOORS, tower: TOWERS, plan: PLANS, trim: TRIMS } as const;
export type Part = keyof typeof PARTS;
export type Genes = { [K in Part]: keyof (typeof PARTS)[K] };
