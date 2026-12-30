// What can be learned from somebody. Each craft says what it needs, and what a master can find out that nobody else knows.
// To add one: write it here, and ask `skill(w, people, 'key')` wherever it should matter.
import { earthBeasts, earthPlants } from '../life';
import { metalName } from '../metals';
import { pick } from '../rng';
import { choose } from '../building';
import { STUFF } from '../building/stuff';
import type { Culture, World } from '../types';

export interface Craft {
  /** "the craft of the smith" */ name: string;
  /** "a smith" */ who: string;
  who2: string;
  tech?: string;
  /** How much a people has use for it, 0 to 1. */ want: (w: World, c: Culture, i: number) => number;
  /** Something only its finder can do. It is said after "knows". */ secret: (
    w: World,
    c: Culture,
    i: number,
  ) => string;
  /** What good hands do for the trade of a town. */ trade: number;
}
const plantAt = (w: World, i: number) => {
  const all = (w.m.nat?.plants ?? earthPlants()).filter(p => p.biomes.includes(w.m.biome[i]));
  return all.length ? pick(w, all).name.toLowerCase() : 'grass';
};
const beastAt = (w: World, i: number) => {
  const all = (w.m.nat?.beasts ?? earthBeasts()).filter(
    b => !b.died && !b.sea && b.biomes.includes(w.m.biome[i]),
  );
  return all.length ? pick(w, all).name.toLowerCase() : 'dog';
};
const one = (s: string) => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`;
const stuffOf = (w: World, i: number) => STUFF[choose(w, w.cities[w.city[i]]) as keyof typeof STUFF].name;
export const CRAFTS = {
  smith: {
    name: 'smithing',
    who: 'a smith',
    who2: 'smiths',
    tech: 'bronze',
    want: (w, c) => (c.metal?.best.blade ? 0.9 : 0),
    secret: (w, c, i) => {
      const m = metalName(w, c.metal!.best.blade!);
      return pick(w, [
        `how to cool ${m} in ${plantAt(w, i)} juice, so that it does not crack`,
        `how to fold ${m} until the lines in it look like water`,
        `the colour ${m} has one breath before it is ready`,
        `why ${m} must be struck at night, when the colour can be seen`,
      ]);
    },
    trade: 0.02,
  },
  builder: {
    name: 'building',
    who: 'a builder',
    who2: 'builders',
    tech: 'pottery',
    want: () => 0.7,
    secret: (w, _c, i) =>
      pick(w, [
        `how to make ${stuffOf(w, i)} carry a roof nobody dares to stand under`,
        'where a wall will crack, years before it does',
        `how to set ${stuffOf(w, i)} so that it stands through an earthquake`,
        'how to raise a dome with no wood below it',
      ]),
    trade: 0.015,
  },
  healer: {
    name: 'healing',
    who: 'a healer',
    who2: 'healers',
    want: () => 0.8,
    secret: (w, _c, i) =>
      pick(w, [
        `how much ${plantAt(w, i)} heals, and how much more kills`,
        'how to tell from the breath what will happen',
        `which week the ${plantAt(w, i)} must be picked`,
        'how to set a bone so that it forgets',
      ]),
    trade: 0,
  },
  fighter: {
    name: 'fighting',
    who: 'a master of arms',
    who2: 'masters of arms',
    want: (_w, c) => 0.35 + 0.7 * c.tr[0],
    secret: (w, _c, i) => {
      const b = beastAt(w, i);
      return pick(w, [
        `the stance of the ${b}, from which one cannot be pushed over`,
        `a blow taken from watching ${one(b)} miss`,
        'how to lose on purpose until the last moment',
        'where to look, which is not at the sword',
      ]);
    },
    trade: 0,
  },
  weaver: {
    name: 'weaving',
    who: 'a weaver',
    who2: 'weavers',
    tech: 'herding',
    want: (w, _c, i) => 0.3 + 0.6 * w.m.graze[i],
    secret: (w, _c, i) =>
      pick(w, [
        `a red out of ${plantAt(w, i)} that no washing takes away`,
        'a knot that nobody has managed to copy',
        'how to weave cloth so thin that customs men miss it',
      ]),
    trade: 0.035,
  },
  sailor: {
    name: 'finding the way at sea',
    who: 'a pilot',
    who2: 'pilots',
    tech: 'boats',
    want: (w, _c, i) => (w.m.coast[i] ? 0.8 : 0),
    secret: w =>
      pick(w, [
        'a road over open water that is on no chart',
        'how to smell land before it can be seen',
        'which stars lie, and in what month',
        `the winds of ${w.year % 2 ? 'spring' : 'autumn'}, day by day`,
      ]),
    trade: 0.03,
  },
  scholar: {
    name: 'letters and numbers',
    who: 'a scholar',
    who2: 'scholars',
    tech: 'writing',
    want: (_w, c) => 0.3 + 0.7 * c.tr[4],
    secret: w =>
      pick(w, [
        'a proof that everybody understands only while it is being explained',
        'how to work out a harvest from one field',
        'three books by heart that exist nowhere else',
        'a way of counting that makes the treasury nervous',
      ]),
    trade: 0,
  },
  painter: {
    name: 'the arts',
    who: 'an artist',
    who2: 'artists',
    want: (_w, c) => 0.2 + 0.5 * c.tr[4],
    secret: (w, _c, i) =>
      pick(w, [
        `a blue made from ${plantAt(w, i)}`,
        'how to paint eyes that follow whoever owes money',
        'how to leave out the right thing',
      ]),
    trade: 0.01,
  },
  mage: {
    name: 'magic',
    who: 'a mage',
    who2: 'mages',
    want: (w, c) => (w.m.mana && w.magic?.skill[c.id] ? 0.9 : 0),
    secret: (w, _c, i) =>
      pick(w, [
        'one word that has to be forgotten after each use',
        `how to ask ${one(beastAt(w, i))} for the loan of its strength`,
        'how to draw from the ground without being drawn into it',
        'the name the river uses for itself',
      ]),
    trade: 0,
  },
} satisfies Record<string, Craft>;
export type CraftKey = keyof typeof CRAFTS;
export const CRAFT_KEYS = Object.keys(CRAFTS) as CraftKey[];
