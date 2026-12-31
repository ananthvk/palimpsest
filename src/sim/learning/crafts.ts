// What can be learned from somebody. Each craft says what it needs, and what a master can find out that nobody else knows.
// To add one: write it here, and ask `skill(w, people, 'key')` wherever it should matter.
import type { Culture, World } from '../types';

export interface Craft {
  /** "the craft of the smith" */ name: string;
  /** "a smith" */ who: string;
  who2: string;
  tech?: string;
  /** How much a people has use for it, 0 to 1. */ want: (w: World, c: Culture, i: number) => number;
  /** What good hands do for the trade of a town. */ trade: number;
}
export const CRAFTS = {
  smith: {
    name: 'smithing',
    who: 'a smith',
    who2: 'smiths',
    tech: 'bronze',
    want: (w, c) => (c.metal?.best.blade ? 0.9 : 0),
    trade: 0.02,
  },
  builder: {
    name: 'building',
    who: 'a builder',
    who2: 'builders',
    tech: 'pottery',
    want: () => 0.7,
    trade: 0.015,
  },
  healer: {
    name: 'healing',
    who: 'a healer',
    who2: 'healers',
    want: () => 0.8,
    trade: 0,
  },
  fighter: {
    name: 'fighting',
    who: 'a master of arms',
    who2: 'masters of arms',
    want: (_w, c) => 0.35 + 0.7 * c.tr[0],
    trade: 0,
  },
  weaver: {
    name: 'weaving',
    who: 'a weaver',
    who2: 'weavers',
    tech: 'herding',
    want: (w, _c, i) => 0.3 + 0.6 * w.m.graze[i],
    trade: 0.035,
  },
  sailor: {
    name: 'finding the way at sea',
    who: 'a pilot',
    who2: 'pilots',
    tech: 'boats',
    want: (w, _c, i) => (w.m.coast[i] ? 0.8 : 0),
    trade: 0.03,
  },
  scholar: {
    name: 'letters and numbers',
    who: 'a scholar',
    who2: 'scholars',
    tech: 'writing',
    want: (_w, c) => 0.3 + 0.7 * c.tr[4],
    trade: 0,
  },
  painter: {
    name: 'the arts',
    who: 'an artist',
    who2: 'artists',
    want: (_w, c) => 0.2 + 0.5 * c.tr[4],
    trade: 0.01,
  },
  mage: {
    name: 'magic',
    who: 'a mage',
    who2: 'mages',
    want: (w, c) => (w.m.mana && w.magic?.skill[c.id] ? 0.9 : 0),
    trade: 0,
  },
} satisfies Record<string, Craft>;
export type CraftKey = keyof typeof CRAFTS;
export const CRAFT_KEYS = Object.keys(CRAFTS) as CraftKey[];
