// What the tests and the scripts have in common: the worlds they start and the check for a text that broke. Nothing here
// runs by itself. No imports, so that plain node can read it too and the .mjs scripts can use it.

/** The kind of map that most of them start: one or more continents, a bit more than a third of it land. */
const continents = { shape: 'continents' as const, land: 0.38 };
/** Small and quick. For a world of its own add a seed: `{ ...MAPS.small, seed: 4 }`. */
export const MAPS = {
  small: { w: 100, h: 64, ...continents },
  /** What the scores and the fingerprints are measured on. A change here makes old results useless. */
  score: { w: 132, h: 82, ...continents },
  /** Small, medium and large are the sizes of the world builder. This is its small one. */
  played: { w: 136, h: 86, ...continents },
  /** The medium size of the world builder. */
  medium: { w: 176, h: 110, ...continents },
};

/** What stands in a text when a value was missing. No text of the game may match this. */
export const HOLES = /undefined|NaN/;
/** The same for whole sentences, where a list, a link without a name or an empty value can have slipped in as well. */
export const HOLES_IN_TELLING = /undefined|NaN|\[object|\[\[\w+\|\]\]|\bnull\b/;

/** The check for holes, with whatever else must not stand in this kind of text. */
export const holesOr = (...more: string[]) => new RegExp([HOLES.source, ...more].join('|'));
