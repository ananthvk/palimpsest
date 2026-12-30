// The peoples of a fantasy world. The words are old and belong to everybody: elves, dwarves, orcs, dragons. What they
// mean here is decided by the seed. Each world draws five to nine kinds, gives each a home country and a twist, and the
// twist changes the numbers and says so. Later kinds (half elves, elves gone dark, wolves with a fire) may follow.
import { clamp } from './dmath';
import { chance, gauss, hash, pick, rint, rnd, wpick, type HasRng } from './rng';
import { B } from './kinds';
import { hue, type Beast, type Folk } from './life';
import { habit } from './mindset';
import { GROUND, RACES, type Look, type Race, type Words } from './race';
import type { Pack } from './fiction/pack';
import { MORE_KINDS } from './morekinds';
import type { MapConfig, StaticMap } from './terrain';

const { Tundra, Taiga, Forest, Grass, Steppe, Desert, Savanna, Jungle, Mountain, Marsh, Mediterranean } = {
  Tundra: B.Tundra,
  Taiga: B.Taiga,
  Forest: B.Forest,
  Grass: B.Grass,
  Steppe: B.Steppe,
  Desert: B.Desert,
  Savanna: B.Savanna,
  Jungle: B.Jungle,
  Mountain: B.Mountain,
  Marsh: B.Marsh,
  Mediterranean: B.Mediterranean,
};
const HAIR = [0x2a2220, 0x4b3021, 0x7a4a25, 0xa9713a, 0xd8b45a];
const FACE = [0xf0d2b6, 0xdba67c, 0xb67a50, 0x8a5636, 0x5e3a26];
const PLAIN: Look = {
  form: 'person',
  skin: FACE,
  hair: HAIR,
  hide: 'skin',
  ear: 'round',
  snout: 'none',
  horns: '',
  tusk: 0,
  beard: 0.55,
  wings: '',
  tail: 0,
  crest: 0,
  bulk: 1,
  eye: 2,
  glow: 0,
};
export interface Kind {
  key: string;
  one: string;
  many: string;
  /** Likelihood of being drawn. */ odds: number;
  tall: number;
  /** Life, births, heads fed by a field, all against humans. */ life: number;
  breed: number;
  dens: number;
  might: number;
  craft: number;
  learn: number;
  magic: number;
  hardy?: number;
  barren?: number;
  shore?: number;
  homes: number[];
  tr: number[];
  look: Partial<Look>;
  taste: string[];
  way: string[];
  eats: string;
  words?: Words;
  /** Who can have children together. */ blood?: string;
  beastly?: boolean;
  digs?: boolean;
  flies?: boolean;
  swims?: boolean;
  risen?: boolean;
  drinks?: boolean;
}
const PUPS: Words = {
  young: 'pups',
  one: 'pup',
  hands: 'paws',
  greets: 'sniffs a stranger',
  siblings: 'Litter mates',
};
const FIRST_KINDS: Kind[] = [
  {
    key: 'human',
    one: 'human',
    many: 'humans',
    odds: 9,
    tall: 1.7,
    life: 1,
    breed: 1,
    dens: 1,
    might: 1,
    craft: 1.08,
    learn: 1.3,
    magic: 0.2,
    homes: [Grass, Forest, Mediterranean, Savanna, Steppe],
    tr: [0, 0, 0.04, 0, 0, 0.04],
    look: {},
    taste: ['blood', 'pair', 'clan', 'market'],
    way: [
      'Learns anything from anybody, and takes the credit',
      'Is everywhere, and surprised to meet the others',
    ],
    eats: 'Anything, twice a day',
    blood: 'human',
  },
  {
    key: 'elf',
    one: 'elf',
    many: 'elves',
    odds: 6,
    tall: 1.86,
    life: 6,
    breed: 0.5,
    dens: 0.55,
    might: 1.12,
    craft: 1.12,
    learn: 0.75,
    magic: 0.9,
    homes: [Forest, Taiga, Jungle, Mediterranean, Tundra],
    tr: [-0.05, 0.04, -0.1, 0.05, 0.1, 0],
    look: {
      ear: 'long',
      beard: 0,
      bulk: 0.86,
      hair: [0xe8dca8, 0xd9d4cc, 0x3a2a28, 0x8a5a3a, 0x9fb0b8],
      skin: [0xf2dfc8, 0xe2c4a0, 0xc09a78, 0x8a6a58],
    },
    taste: ['oldest', 'dream', 'ambush', 'grove'],
    way: [
      'Plants trees it means to sit under',
      'Remembers your grandmother, and compares',
      'Is never late. The others are early',
    ],
    eats: 'Fruit, leaves and long silences',
    blood: 'human',
  },
  {
    key: 'dwarf',
    one: 'dwarf',
    many: 'dwarves',
    odds: 6,
    tall: 1.28,
    life: 2.6,
    breed: 0.65,
    dens: 0.8,
    might: 1.02,
    craft: 1.3,
    learn: 0.8,
    magic: -0.2,
    hardy: 0.4,
    barren: 0.42,
    homes: [Mountain, Taiga, Tundra],
    tr: [0.04, 0, -0.1, 0.14, 0.12, -0.16],
    look: { beard: 0.95, bulk: 1.45, hair: [0x8a3a22, 0x5a3a24, 0xa9713a, 0x2a2220, 0xb8b2a8] },
    taste: ['maker', 'debt', 'wall', 'hall', 'clan'],
    way: [
      'Trusts stone, contracts and beards, in that order',
      'Keeps a list of everyone who owes it something',
      'Will not sell you the good one, but will show it to you',
    ],
    eats: 'Mushrooms, mutton and strong beer',
    digs: true,
    blood: 'human',
  },
  {
    key: 'orc',
    one: 'orc',
    many: 'orcs',
    odds: 6,
    tall: 1.98,
    life: 0.76,
    breed: 1.4,
    dens: 0.92,
    might: 1.22,
    craft: 0.86,
    learn: 0.95,
    magic: 0,
    hardy: 0.2,
    barren: 0.2,
    homes: [Steppe, Savanna, Desert, Marsh, Mountain],
    tr: [0.16, 0.04, 0.02, -0.08, -0.04, -0.02],
    look: {
      ear: 'point',
      tusk: 1,
      bulk: 1.35,
      beard: 0.2,
      hair: [0x1d1b22, 0x2a2220, 0x4b3021],
      skin: [0x8fa06a, 0x6f8a5e, 0xa3a878, 0x7a8a80],
    },
    taste: ['strongest', 'clan', 'charge', 'camp'],
    way: [
      'Settles by noon what others would take to court',
      'Sings before a fight, during it, and at the funerals',
      'Is polite to anyone who has hit it once',
    ],
    eats: 'Meat, and whatever was next to it',
    blood: 'human',
  },
  {
    key: 'goblin',
    one: 'goblin',
    many: 'goblins',
    odds: 5,
    tall: 1.15,
    life: 0.6,
    breed: 1.8,
    dens: 1.55,
    might: 0.88,
    craft: 1.02,
    learn: 1.05,
    magic: 0.1,
    barren: 0.24,
    homes: [Marsh, Mountain, Taiga, Jungle, Savanna],
    tr: [0.02, -0.08, 0.06, -0.16, 0.08, 0],
    look: {
      ear: 'long',
      snout: 'flat',
      bulk: 0.82,
      beard: 0,
      hair: [0x2a2220, 0x4a4030],
      skin: [0x9aac58, 0x7f9a50, 0xb8b060, 0x6a8a68],
    },
    taste: ['debt', 'strongest', 'flood', 'brood', 'hall'],
    way: [
      'Has already sold you something',
      'Fixes what is not broken, and then it is',
      'Counts in dozens, so that there is one to steal',
    ],
    eats: 'Anything that does not eat it first',
    words: { young: 'little ones', one: 'little one' },
    digs: true,
  },
  {
    key: 'giant',
    one: 'giant',
    many: 'giants',
    odds: 3,
    tall: 4.4,
    life: 2.4,
    breed: 0.5,
    dens: 0.3,
    might: 1.22,
    craft: 0.8,
    learn: 0.72,
    magic: 0.1,
    hardy: 0.6,
    barren: 0.3,
    homes: [Mountain, Tundra, Taiga, Steppe],
    tr: [0.02, 0.06, 0, -0.04, -0.06, -0.1],
    look: { bulk: 1.3, beard: 0.7, skin: [0xc9b8a4, 0xa8a49c, 0xb89a80, 0x8f9aa0] },
    taste: ['oldest', 'strongest', 'duel', 'circle'],
    way: [
      'Steps over walls out of habit, and then apologises to the wall',
      'Speaks slowly, so that the small can keep up',
    ],
    eats: 'An ox, on ordinary days',
  },
  {
    key: 'mer',
    one: 'merfolk',
    many: 'merfolk',
    odds: 4,
    tall: 1.9,
    life: 1.7,
    breed: 0.9,
    dens: 0.95,
    might: 0.95,
    craft: 0.95,
    learn: 1,
    magic: 0.5,
    shore: 1.75,
    homes: [Marsh, Mediterranean, Jungle, Forest, Taiga],
    tr: [-0.04, 0.06, 0.05, 0, 0, 0.3],
    look: {
      ear: 'fin',
      hide: 'scales',
      beard: 0.25,
      legs: 'fish',
      crest: 0.3,
      hair: [0x2f6a60, 0x3a4a78, 0xa8503a, 0x1d3a40],
      skin: [0x9fc4b4, 0x7aa8b0, 0xc4d4b8, 0x8a90b8],
    },
    taste: ['nine', 'dream', 'reef', 'three'],
    way: [
      'Knows the tide by the ache in its knees, and has no knees',
      'Sings to ships, mostly about the harbour fees',
    ],
    eats: 'Fish, weed and the occasional anchor',
    words: { young: 'fry', one: 'small fry', nest: 'rock pool' },
    swims: true,
  },
  {
    key: 'cat',
    one: 'cat folk',
    many: 'cat folk',
    odds: 3,
    tall: 1.62,
    life: 0.9,
    breed: 1.12,
    dens: 0.95,
    might: 1.05,
    craft: 0.98,
    learn: 1.02,
    magic: 0.3,
    homes: [Savanna, Jungle, Desert, Mediterranean],
    tr: [0.04, -0.04, 0.02, -0.12, 0.05, -0.12],
    look: {
      hide: 'fur',
      ear: 'cat',
      snout: 'cat',
      tail: 1,
      beard: 0,
      bulk: 0.9,
      skin: [0xd89a50, 0x4a4440, 0xe6dcc8, 0x9a948c, 0xb07840],
    },
    taste: ['nobody', 'strongest', 'ambush', 'clan'],
    way: ['Agrees to nothing and turns up anyway', 'Sleeps through sieges'],
    eats: 'Meat, birds and what you were saving',
    words: { young: 'kittens', one: 'kitten', hands: 'paws', siblings: 'Litter mates' },
    beastly: true,
  },
  {
    key: 'wolf',
    one: 'wolf folk',
    many: 'wolf folk',
    odds: 3,
    tall: 1.85,
    life: 0.8,
    breed: 1.15,
    dens: 0.85,
    might: 1.16,
    craft: 0.9,
    learn: 0.95,
    magic: 0.2,
    hardy: 0.45,
    homes: [Taiga, Tundra, Forest, Steppe],
    tr: [0.1, 0, -0.04, 0.08, -0.04, -0.06],
    look: {
      hide: 'fur',
      ear: 'wolf',
      snout: 'dog',
      tail: 1,
      beard: 0,
      bulk: 1.15,
      skin: [0x7d7a72, 0x4a4644, 0xc8c0b0, 0x8a6a4a],
    },
    taste: ['strongest', 'clan', 'charge', 'camp'],
    way: ['Does nothing alone, including thinking', 'Knows how you feel, and is too kind to say so'],
    eats: 'Meat, shared in strict order',
    words: PUPS,
    beastly: true,
  },
  {
    key: 'fox',
    one: 'fox folk',
    many: 'fox folk',
    odds: 3,
    tall: 1.6,
    life: 1.4,
    breed: 1,
    dens: 0.95,
    might: 0.92,
    craft: 1.1,
    learn: 1.15,
    magic: 0.8,
    homes: [Forest, Grass, Taiga, Tundra],
    tr: [-0.06, 0.05, 0.06, -0.08, 0.1, 0],
    look: {
      hide: 'fur',
      ear: 'fox',
      snout: 'dog',
      tail: 2,
      beard: 0,
      bulk: 0.85,
      skin: [0xd07a3a, 0xe6dcc8, 0x4a4040, 0xb8603a],
    },
    taste: ['debt', 'dream', 'ambush', 'pair'],
    way: [
      'Has never lied, and can explain',
      'Grows another tail when it has earned one. Few agree on the rules',
    ],
    eats: 'Whatever was not locked up',
    words: { ...PUPS, young: 'kits', one: 'kit' },
    beastly: true,
  },
  {
    key: 'rabbit',
    one: 'rabbit folk',
    many: 'rabbit folk',
    odds: 2.4,
    tall: 1.45,
    life: 0.65,
    breed: 1.95,
    dens: 1.5,
    might: 0.78,
    craft: 0.95,
    learn: 1.1,
    magic: 0.2,
    homes: [Grass, Forest, Steppe],
    tr: [-0.12, 0.03, 0.05, 0.05, 0, -0.08],
    look: {
      hide: 'fur',
      ear: 'rabbit',
      snout: 'cat',
      tail: 0.3,
      beard: 0,
      bulk: 0.9,
      skin: [0xc8b49a, 0xe8e2d8, 0x8a7a6a],
    },
    taste: ['vote', 'clan', 'all', 'hall', 'refuse'],
    way: [
      'Leaves early. History has so far agreed with it',
      'Introduces its family, which takes until supper',
    ],
    eats: 'Greens, on the move',
    words: { ...PUPS, young: 'kits', one: 'kit' },
    beastly: true,
    digs: true,
  },
  {
    key: 'bear',
    one: 'bear folk',
    many: 'bear folk',
    odds: 2.2,
    tall: 2.3,
    life: 1.1,
    breed: 0.8,
    dens: 0.6,
    might: 1.2,
    craft: 0.9,
    learn: 0.85,
    magic: 0.1,
    hardy: 0.6,
    homes: [Taiga, Forest, Mountain, Tundra],
    tr: [0, 0.05, -0.05, 0, 0, -0.08],
    look: {
      hide: 'fur',
      ear: 'bear',
      snout: 'dog',
      tail: 0.1,
      beard: 0,
      bulk: 1.55,
      skin: [0x5d4230, 0x7a5a3e, 0x3a2e28, 0xe8e4da],
    },
    taste: ['oldest', 'pair', 'duel', 'camp'],
    way: ['Signs nothing in winter', 'Is slow to anger, and slower to stop'],
    eats: 'Honey, fish and berries, in great amounts',
    words: { ...PUPS, young: 'cubs', one: 'cub' },
    beastly: true,
  },
  {
    key: 'mouse',
    one: 'mouse folk',
    many: 'mouse folk',
    odds: 2.2,
    tall: 0.8,
    life: 0.5,
    breed: 2.2,
    dens: 2,
    might: 0.8,
    craft: 1.1,
    learn: 1.15,
    magic: 0.1,
    homes: [Grass, Marsh, Savanna, Mediterranean, Forest],
    tr: [-0.08, 0.04, 0, 0.05, 0.08, 0.04],
    look: {
      hide: 'fur',
      ear: 'mouse',
      snout: 'mouse',
      tail: 0.9,
      beard: 0,
      bulk: 0.9,
      skin: [0xa89a8c, 0x6a605a, 0xe0d4c0, 0x8a6a50],
    },
    taste: ['vote', 'all', 'hall', 'flood', 'nest'],
    way: ['Is in the walls. The walls are also its work', 'Writes very small, and a great deal of it'],
    eats: 'Grain, by the crumb and by the shipload',
    words: { ...PUPS, young: 'little ones', one: 'little one' },
    beastly: true,
    digs: true,
  },
  {
    key: 'bird',
    one: 'bird folk',
    many: 'bird folk',
    odds: 3,
    tall: 1.55,
    life: 0.95,
    breed: 1,
    dens: 0.85,
    might: 0.98,
    craft: 1,
    learn: 1.2,
    magic: 0.4,
    barren: 0.34,
    homes: [Mountain, Jungle, Savanna, Desert],
    tr: [0, 0.06, 0.08, -0.06, 0.03, 0.12],
    look: {
      hide: 'feathers',
      ear: 'none',
      snout: 'beak',
      wings: 'bird',
      beard: 0,
      crest: 0.7,
      bulk: 0.8,
      skin: [0x4a6a90, 0xa8503a, 0xe0d8c0, 0x3a3a44, 0x6a8a50],
    },
    taste: ['vote', 'nine', 'three', 'duel'],
    way: ['Has seen your house from above and has suggestions', 'Leaves in autumn, and leaves the bill'],
    eats: 'Seeds, fish and small careless things',
    words: { young: 'chicks', one: 'chick', hands: 'wingtips', nest: 'nest', siblings: 'Nest mates' },
    beastly: true,
    flies: true,
  },
  {
    key: 'lizard',
    one: 'lizard folk',
    many: 'lizard folk',
    odds: 3.4,
    tall: 1.9,
    life: 1.5,
    breed: 1.05,
    dens: 1,
    might: 1.12,
    craft: 0.94,
    learn: 0.85,
    magic: 0.2,
    barren: 0.24,
    homes: [Marsh, Jungle, Desert, Savanna],
    tr: [0.04, 0.08, -0.08, 0.06, 0, 0.05],
    look: {
      hide: 'scales',
      ear: 'none',
      snout: 'lizard',
      tail: 1.3,
      beard: 0,
      crest: 0.6,
      bulk: 1.1,
      skin: [0x5f8a5a, 0x4a7a80, 0xa8884a, 0x7a5a4a],
    },
    taste: ['oldest', 'brood', 'ambush', 'reef'],
    way: ['Holds court at noon, and is not reasonable before', 'Sheds its skin and all promises made in it'],
    eats: 'Fish, eggs, and nothing for a week after',
    words: { young: 'hatchlings', one: 'hatchling', hands: 'claws', nest: 'nest', siblings: 'Nest mates' },
    beastly: true,
  },
  {
    key: 'demon',
    one: 'demon',
    many: 'demons',
    odds: 4,
    tall: 1.95,
    life: 3.4,
    breed: 0.75,
    dens: 0.72,
    might: 1.18,
    craft: 1.08,
    learn: 1,
    magic: 0.9,
    barren: 0.36,
    homes: [Desert, Mountain, Savanna, Steppe],
    tr: [0.08, 0.02, 0.02, 0.06, 0.05, 0],
    look: {
      ear: 'point',
      horns: 'curl',
      tail: 0.9,
      beard: 0.35,
      bulk: 1.05,
      glow: 0.4,
      hair: [0x1d1b22, 0x4a1a24, 0xe8e2d8],
      skin: [0xc06a5a, 0x9a5068, 0x7a5a90, 0xd98a70],
    },
    taste: ['strongest', 'debt', 'duel', 'market'],
    way: [
      'Remembers every promise, including yours',
      'Is the only one here that reads the whole contract',
      'Came from somewhere warmer, and says so all winter',
    ],
    eats: 'Pepper, smoke and red meat',
    words: { young: 'imps', one: 'imp' },
    blood: 'human',
  },
  {
    key: 'undead',
    one: 'risen',
    many: 'risen',
    odds: 3,
    tall: 1.7,
    life: 9,
    breed: 0.3,
    dens: 0.9,
    might: 1.08,
    craft: 0.8,
    learn: 0.62,
    magic: 1,
    hardy: 0.9,
    barren: 0.36,
    homes: [Tundra, Marsh, Desert, Taiga],
    tr: [0.02, 0.12, -0.12, 0.12, -0.06, -0.04],
    look: {
      hide: 'bone',
      ear: 'none',
      beard: 0.1,
      bulk: 0.8,
      glow: 0.8,
      hair: [0xc8c8c0, 0x6a6a68],
      skin: [0xe4decb, 0xcfd0bc, 0xb8c4b8],
    },
    taste: ['oldest', 'dream', 'hunger', 'flood', 'hall'],
    way: [
      'Died, and did not think that was a reason to stop',
      'Keeps the same appointments it had when it was alive',
    ],
    eats: 'Nothing. It attends meals out of politeness',
    words: {
      young: 'newly woken',
      one: 'newly woken one',
      nest: 'grave',
      food: 'candles',
      deaths: [
        'fell to dust',
        'forgot to get up',
        'lay down and meant it',
        'came apart on the stairs',
        'was finally buried',
      ],
    },
    risen: true,
  },
  {
    key: 'fairy',
    one: 'fairy',
    many: 'fairies',
    odds: 3.2,
    tall: 0.42,
    life: 4.5,
    breed: 0.75,
    dens: 0.9,
    might: 0.86,
    craft: 1,
    learn: 1,
    magic: 1.4,
    homes: [Forest, Jungle, Marsh, Grass],
    tr: [-0.1, 0, 0.08, -0.14, 0.12, 0],
    look: {
      ear: 'long',
      wings: 'fly',
      beard: 0,
      bulk: 0.75,
      glow: 0.7,
      hair: [0xe8b0c0, 0xa0d0b0, 0xe8dca8, 0x9a80d0],
      skin: [0xf0e0d0, 0xd8e8c8, 0xd0d0f0],
    },
    taste: ['maker', 'dream', 'ambush', 'grove', 'three'],
    way: ['Means every word, for as long as it lasts', 'Is small, and has never been told'],
    eats: 'Nectar, sugar and gossip',
    words: { nest: 'flower' },
    flies: true,
  },
  {
    key: 'dragon',
    one: 'dragon',
    many: 'dragons',
    odds: 1.5,
    tall: 9,
    life: 14,
    breed: 0.3,
    dens: 0.12,
    might: 1.42,
    craft: 0.8,
    learn: 0.6,
    magic: 0.8,
    hardy: 0.7,
    barren: 0.5,
    homes: [Mountain, Desert, Savanna],
    tr: [0.1, 0, -0.14, 0.04, -0.06, -0.05],
    look: { form: 'beast', hide: 'scales', skin: [0xa8423a, 0x3f7a5a, 0x4a5a90, 0xb8903a, 0x4a4048] },
    taste: ['strongest', 'oldest', 'duel', 'hall'],
    way: ['Does not want a kingdom. It wants yours', 'Counts its gold every evening, and knows'],
    eats: 'Cattle, and those who come about the cattle',
    words: { young: 'hatchlings', one: 'hatchling', hands: 'claws', nest: 'hoard', siblings: 'Clutch mates' },
    flies: true,
  },
  {
    key: 'small',
    one: 'small folk',
    many: 'small folk',
    odds: 3,
    tall: 1.05,
    life: 1.3,
    breed: 1.05,
    dens: 1.35,
    might: 0.74,
    craft: 1.02,
    learn: 1,
    magic: -0.1,
    homes: [Grass, Forest, Mediterranean],
    tr: [-0.16, 0.02, 0.02, 0.1, 0, -0.1],
    look: { bulk: 1.15, beard: 0.12, ear: 'point' },
    taste: ['vote', 'clan', 'refuse', 'hall'],
    way: [
      'Has no word for conquest, and six for lunch',
      'Wants to be left alone, and leaves out cake in case it is not',
    ],
    eats: 'Six meals, counted strictly',
    digs: true,
  },
  {
    key: 'slime',
    one: 'slime',
    many: 'slimes',
    odds: 1.8,
    tall: 0.9,
    life: 0.7,
    breed: 1.7,
    dens: 1.6,
    might: 0.84,
    craft: 0.82,
    learn: 1.25,
    magic: 0.7,
    barren: 0.3,
    homes: [Marsh, Jungle, Forest, Mountain],
    tr: [-0.06, -0.02, 0.16, -0.1, 0.02, 0.04],
    look: { form: 'jelly', skin: [0x6ab0c8, 0x8ac070, 0xc888b8, 0xe0b850], glow: 0.3 },
    taste: ['bud', 'nine', 'refuse', 'body'],
    way: ['Learns by holding things for a while', 'Has been everyone at some point, and speaks well of them'],
    eats: 'Whatever it is sitting on',
    words: {
      young: 'droplets',
      one: 'droplet',
      hands: 'edges',
      greets: 'touches a stranger',
      nest: 'puddle',
      food: 'mud',
      wedding: 'A royal mingling',
      siblings: 'Halves of one self',
      deaths: ['dried out', 'was spilled', 'dissolved in its sleep', 'froze and was dropped', 'soaked away'],
    },
  },
];

/** Every people a fantasy world can draw. */
export const KINDS: Kind[] = [...FIRST_KINDS, ...MORE_KINDS];
const kindBy = new Map(KINDS.map(k => [k.key, k]));
/** What a kind is called without the name of its country in front. */
const bare = (f: Folk) => {
  const k = kindBy.get(f.race!.key);
  if (k) return { one: k.one, many: k.many };
  const last = (s: string) =>
    s
      .split(' ')
      .slice(/ folk$/.test(s) ? -2 : -1)
      .join(' ');
  return { one: last(f.name), many: last(f.many) };
};

/** What sets this world's version apart. Each changes the numbers, and the line says how. */
const TWISTS: { word?: string; way: string; turn: (d: Draft) => void }[] = [
  {
    way: 'Here they read at table, and in battle',
    turn: d => {
      d.r.craft *= 1.25;
      d.r.might *= 0.9;
      d.f.tr[4] += 0.12;
    },
  },
  {
    word: 'red',
    way: 'Here they are quick to draw a blade, and good with it',
    turn: d => {
      d.r.might *= 1.14;
      d.f.tr[0] += 0.14;
    },
  },
  {
    way: 'Here they have given up war as a bad habit. They keep good walls',
    turn: d => {
      d.f.tr[0] -= 0.18;
      d.r.guard *= 1.2;
      d.r.might *= 0.92;
    },
  },
  {
    way: 'Here their houses are full of young, and their lives are short',
    turn: d => {
      d.f.breed *= 1.35;
      d.f.life *= 0.72;
      d.r.dens *= 1.12;
    },
  },
  {
    word: 'grey',
    way: 'Here they live longer than is usual, and have few young',
    turn: d => {
      d.f.life *= 1.6;
      d.f.breed *= 0.8;
    },
  },
  {
    way: 'Here they call no country home, and are at ease in most',
    turn: d => {
      d.f.fit = [...new Set([...d.f.fit, Grass, Steppe, Forest, Savanna])];
      d.f.tr[2] += 0.1;
      d.r.dens *= 0.94;
    },
  },
  {
    way: 'Here they went down to the sea and never quite came back',
    turn: d => {
      d.f.tr[5] += 0.24;
      d.r.shore = Math.max(d.r.shore, 1.35);
    },
  },
  {
    word: 'star',
    way: 'Here the lines in the ground speak to them more than to others',
    turn: d => {
      d.r.magic += 0.55;
      d.f.tr[1] += 0.08;
      d.r.look.glow = Math.max(d.r.look.glow, 0.45);
    },
  },
  {
    word: 'iron',
    way: 'Here mana makes them sneeze, so they learned to work metal instead',
    turn: d => {
      d.r.magic = Math.min(d.r.magic, 0) - 0.3;
      d.r.craft *= 1.18;
      d.r.guard *= 1.08;
    },
  },
  {
    way: 'Here they live on very little, and are proud of it',
    turn: d => {
      d.r.dens *= 1.2;
      d.r.barren = Math.max(d.r.barren, 0.26);
    },
  },
  {
    word: 'great',
    way: 'Here they grow a head taller, and eat to match',
    turn: d => {
      d.f.tall *= 1.28;
      d.r.dens *= 0.82;
      d.r.might *= 1.12;
      d.r.look.bulk *= 1.1;
    },
  },
  {
    word: 'lesser',
    way: 'Here they are small, and there are a great many of them',
    turn: d => {
      d.f.tall *= 0.74;
      d.r.dens *= 1.25;
      d.f.breed *= 1.12;
      d.r.might *= 0.96;
    },
  },
  {
    way: 'Here they pray before they do anything, and often instead',
    turn: d => {
      d.f.tr[1] += 0.2;
      d.r.lean.faith = Math.min(1, d.r.lean.faith + 0.5);
    },
  },
  {
    way: 'Here they are fond of strangers, which has cost them a province or two',
    turn: d => {
      d.f.tr[2] += 0.2;
      d.r.learn *= 1.15;
      d.warm += 0.28;
    },
  },
  {
    way: 'Here they trust nobody whose teeth are a different shape',
    turn: d => {
      d.f.tr[2] -= 0.12;
      d.r.guard *= 1.1;
      d.warm -= 0.22;
    },
  },
  {
    word: 'deep',
    way: 'Here they moved under the ground, and see no reason to come up',
    turn: d => {
      d.f.digs = true;
      d.r.barren = Math.max(d.r.barren, 0.4);
      d.f.fit = [...new Set([...d.f.fit, Mountain])];
    },
  },
];
/** A kind being made. `warm` is how it feels about others before it has met them. */
interface Draft {
  f: Folk;
  r: Race;
  k: Kind;
  warm: number;
}
const about = (g: HasRng, v: number, by: number) => v * (1 + gauss(g) * by);
const pickHome = (g: HasRng, k: Kind, area: number[]) =>
  wpick(g, k.homes, b => Math.sqrt(area[b]) * (k.homes[0] === b ? 1.5 : 1)) ?? k.homes[0];
const dye = (c: number, g: HasRng, by: number) => {
  const q = (s: number) => clamp(((c >> s) & 255) + (rnd(g) - 0.5) * by, 0, 255) & 255;
  return (q(16) << 16) | (q(8) << 8) | q(0);
};

function draft(g: HasRng, k: Kind, home: number, twist: (typeof TWISTS)[number], monsters: Beast[]): Draft {
  const unit = k.key === 'slime' ? 'jelly' : 'person';
  const h = habit(g, unit, k.taste, { digs: k.digs, flies: k.flies });
  const near = k.homes.filter(b => b !== home && chance(g, 0.45)).slice(0, 2);
  const tint = (a: number[]) => a.map(c => dye(c, g, 26));
  const look: Look = {
    ...PLAIN,
    ...k.look,
    skin: tint(k.look.skin ?? FACE),
    hair: tint(k.look.hair ?? HAIR),
  };
  if (k.key === 'demon') look.horns = pick(g, ['stub', 'curl', 'tall', 'antler'] as const);
  if (k.key === 'dragon') {
    const own = monsters.find(x => x.monster!.hoards && x.body.wings);
    if (own) {
      const [c1, c2] = [pick(g, look.skin), hue(rnd(g), 0.45, 0.62)];
      look.body = { ...own.body, c1, c2 };
    } else look.form = 'person';
  }
  const f: Folk = {
    name: k.one,
    many: k.many,
    beast: -1,
    skin: look.skin,
    ear: look.ear === 'long' ? 1.3 : 0.3,
    horn: look.horns ? 2 : 0,
    brow: look.crest,
    eye: look.eye,
    tall: about(g, k.tall, 0.05),
    life: about(g, k.life, 0.12),
    breed: about(g, k.breed, 0.08) * h.breed,
    fit: [home, ...near],
    tr: k.tr.map(t => t + gauss(g) * 0.04),
    digs: h.digs,
    flies: h.flies,
    swims: !!k.swims,
    ways: [pick(g, k.way), twist.way],
  };
  const r: Race = {
    key: k.key,
    dens: about(g, k.dens, 0.08),
    might: about(g, k.might, 0.06) * h.might,
    guard: h.guard * (k.key === 'dwarf' ? 1.12 : 1),
    craft: about(g, k.craft, 0.08),
    learn: about(g, k.learn, 0.06) * h.learn,
    magic: k.magic,
    hardy: k.hardy ?? 0,
    barren: k.barren ?? 0,
    shore: k.shore ?? 1,
    feud: h.feud,
    order: h.order,
    town: h.town,
    risen: k.risen,
    drinks: k.drinks,
    like: [],
    mix: [],
    lean: h.lean,
    mind: h.mind,
    look,
    words: k.words ?? {},
    eats: k.eats,
  };
  const d: Draft = { f, r, k, warm: 0 };
  twist.turn(d);
  f.race = r;
  return d;
}
/** Snow elves, red orcs: a kind takes its name from its country or its twist, or from neither. */
function christen(g: HasRng, d: Draft, home: number, word: string | undefined) {
  const adj = d.k.swims
    ? pick(g, ['reef', 'tide', 'shoal', ''])
    : word && chance(g, 0.6)
      ? word
      : d.k.key === 'human' || chance(g, 0.35)
        ? ''
        : GROUND[home];
  if (!adj) return;
  d.f.name = `${adj} ${d.f.name}`;
  d.f.many = `${adj} ${d.f.many}`;
}
/** Tastes between kinds: a throw of the dice, warmer for the open handed, colder for those who want the same land. */
export function tastes(g: HasRng, folk: Folk[], warm: number[]) {
  const n = folk.length;
  const both = Array.from({ length: n }, () => Array.from({ length: n }, () => 0));
  for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) both[a][b] = both[b][a] = gauss(g) * 0.2;
  for (let a = 0; a < n; a++) {
    folk[a].race!.like = folk.map((o, b) => {
      if (a === b) return 0;
      const rival = folk[a].fit[0] === o.fit[0] ? 0.14 : 0;
      return clamp(-0.1 + both[a][b] + gauss(g) * 0.09 + warm[a] + folk[a].tr[2] - rival, -0.75, 0.6);
    });
  }
}
/** Between two parents, with a little of its own. */
function halfway(g: HasRng, a: Folk, b: Folk, of: [number, number]): Folk {
  const [A, Z] = [a.race!, b.race!];
  const mid = (x: number, y: number) => ((x + y) / 2) * (0.96 + rnd(g) * 0.1);
  const short = (f: Folk) => bare(f).one;
  const odd = short(a) === 'human' ? b : a;
  const { one, many } = bare(odd);
  const both = short(a) === 'human' || short(b) === 'human';
  const other = odd === a ? b : a;
  const look: Look = {
    ...odd.race!.look,
    skin: [...a.skin.slice(0, 2), ...b.skin.slice(0, 2)],
    hair: [...A.look.hair.slice(0, 2), ...Z.look.hair.slice(0, 2)],
    ear: odd.race!.look.ear === 'long' ? 'point' : odd.race!.look.ear,
    horns: A.look.horns || Z.look.horns ? 'stub' : '',
    tusk: (A.look.tusk + Z.look.tusk) / 2,
    beard: (A.look.beard + Z.look.beard) / 2,
    bulk: mid(A.look.bulk, Z.look.bulk),
  };
  return {
    ...odd,
    name: both ? `half ${one}` : `${short(other)} ${one}`,
    many: both ? `half ${many}` : `${short(other)} ${many}`,
    skin: look.skin,
    tall: mid(a.tall, b.tall),
    life: mid(a.life, b.life),
    breed: mid(a.breed, b.breed),
    fit: [...new Set([...a.fit, ...b.fit])],
    tr: a.tr.map((t, i) => (t + b.tr[i]) / 2),
    digs: a.digs && b.digs,
    flies: a.flies && b.flies,
    swims: a.swims && b.swims,
    ways: [
      'Belongs to two peoples, and is asked about it by both',
      'Speaks both languages, and swears in a third',
    ],
    race: {
      ...odd.race!,
      key: 'half',
      dens: mid(A.dens, Z.dens),
      might: mid(A.might, Z.might),
      guard: mid(A.guard, Z.guard),
      craft: mid(A.craft, Z.craft) * 1.06,
      learn: mid(A.learn, Z.learn) * 1.12,
      magic: mid(A.magic, Z.magic),
      look,
      later: { how: 'half', of },
    },
  };
}
/** What the ones who went away are called. */
const AFAR: Record<number, string> = { [Tundra]: 'frost', [Desert]: 'dust', [Marsh]: 'mire' };
const DARK: Record<string, string> = { deep: 'Went down to be safe, and grew to like it' };
/** The same kind after long centuries somewhere else. */
export function splitOff(g: HasRng, a: Folk, of: number, home: number, word: string): Folk {
  const A = a.race!;
  const cold = home === Tundra || home === Taiga || home === Mountain;
  const fade = (c: number, to: number) => {
    const q = (s: number) => Math.round(((c >> s) & 255) * 0.55 + ((to >> s) & 255) * 0.45) & 255;
    return (q(16) << 16) | (q(8) << 8) | q(0);
  };
  const to = cold ? 0xc8d4dc : home === Desert || home === Savanna ? 0xb8804a : 0x4a5a48;
  const { one: base, many } = bare(a);
  const look = { ...A.look, skin: A.look.skin.map(c => fade(c, to)) };
  if (look.body) look.body = { ...look.body, c1: fade(look.body.c1, to) };
  return {
    ...a,
    name: `${word} ${base}`,
    many: `${word} ${many}`,
    skin: look.skin,
    tall: a.tall * (0.86 + rnd(g) * 0.24),
    life: a.life * (0.8 + rnd(g) * 0.35),
    fit: [home],
    tr: a.tr.map(t => t + gauss(g) * 0.07),
    ways: [
      DARK[word] ?? 'Went away for a season, and stayed until it was somebody else',
      ...a.ways.slice(0, 1),
    ],
    race: {
      ...A,
      hardy: cold ? Math.max(0.5, A.hardy) : A.hardy,
      barren: Math.max(0.3, A.barren),
      might: about(g, A.might, 0.06),
      craft: about(g, A.craft, 0.08),
      look,
      later: { how: 'split', of },
    },
  };
}
/** An animal that has started to keep a fire. */
export function risenBeast(g: HasRng, x: Beast, name: { one: string; many: string }): Folk {
  const d = x.body;
  const unit = x.herd > 0.6 ? (x.diet === 'plants' ? 'herd' : 'pack') : 'pack';
  const h = habit(g, unit, [], { digs: false });
  const dens = clamp(1.05 - x.size * 0.14, 0.35, 1.3);
  const life = clamp(0.45 + x.life / 90, 0.45, 1.4);
  const race: Race = {
    key: 'beast',
    dens,
    might: h.might * (0.95 + x.temper * 0.3),
    guard: h.guard,
    craft: 0.9 + rnd(g) * 0.2,
    learn: h.learn * (0.95 + rnd(g) * 0.25),
    magic: 0.3,
    hardy: x.biomes.includes(Tundra) || x.biomes.includes(Taiga) ? 0.5 : 0.15,
    barren: 0.3,
    shore: 1,
    feud: h.feud,
    order: h.order,
    town: h.town,
    like: [],
    mix: [],
    lean: h.lean,
    mind: h.mind,
    look: {
      ...PLAIN,
      form: 'beast',
      body: { ...d, hands: d.legs >= 4 },
      skin: [d.c1, d.c2, d.c3],
      beard: 0,
      hide: 'fur',
    },
    words: { ...PUPS },
    eats: {
      plants: 'Grass and leaves',
      meat: 'Meat',
      anything: 'Anything at all',
      drift: 'What the water brings',
    }[x.diet],
    later: { how: 'beast', beast: x.id },
  };
  return {
    name: name.one,
    many: name.many,
    beast: x.id,
    skin: [d.c1, d.c2],
    ear: d.ears,
    horn: 0,
    brow: 0,
    eye: d.eyes,
    tall: x.size,
    life,
    breed: h.breed / Math.sqrt(life),
    fit: [...x.biomes],
    tr: [(x.temper - 0.4) * 0.3, 0, (x.herd - 0.5) * 0.3, 0, 0.04, -0.08],
    digs: h.digs,
    flies: false,
    swims: false,
    ways: [
      'Was an animal until lately, and is touchy about it',
      'Still turns round three times before sitting down',
    ],
    race,
  };
}
/** Fills in the tastes and the family ties once every kind, early and late, is known. */
export function settleTastes(g: HasRng, folk: Folk[], warm: number[], blood: (string | undefined)[]) {
  tastes(g, folk, warm);
  folk.forEach((f, a) => {
    const L = f.race!.later;
    f.race!.mix = folk.map(
      (o, b) => a !== b && !!blood[a] && blood[a] === blood[b] && Math.max(f.tall, o.tall) < 2.6,
    );
    // Kinds that come of others are at least on speaking terms with them, at first.
    if (L?.how === 'half') for (const p of L.of) f.race!.like[p] = folk[p].race!.like[a] = 0.15;
    if (L?.how === 'split') f.race!.like[L.of] = folk[L.of].race!.like[a] = -0.12;
  });
}
const CLEVER: Record<string, { one: string; many: string }> = {
  Wolf: { one: 'talking wolf', many: 'talking wolves' },
  Bear: { one: 'talking bear', many: 'talking bears' },
  Elephant: { one: 'talking elephant', many: 'talking elephants' },
  Horse: { one: 'talking horse', many: 'talking horses' },
};
export function fantasyFolk(c: MapConfig, m: StaticMap, beasts: Beast[]): Folk[] {
  const g = { rng: hash(c.seed, 8282) | 0 };
  const area = new Array(14).fill(0);
  for (const i of m.landCells) area[m.biome[i]]++;
  const [lo, hi] = RACES.fantasy;
  const n = lo + rint(g, hi - lo + 1);
  const pool = KINDS.filter(k => k.homes.some(b => area[b] > 30));
  const drawn: Kind[] = [];
  while (drawn.length < n && pool.length) {
    const furred = drawn.filter(k => k.beastly).length;
    const k = wpick(g, pool, q => q.odds * (q.beastly && furred > 2 ? 0 : 1))!;
    pool.splice(pool.indexOf(k), 1);
    drawn.push(k);
  }
  const monsters = beasts.filter(x => x.monster);
  const twists = [...TWISTS];
  const taken: number[] = [];
  const made = drawn.map(k => {
    const free = area.map((a, b) => a / (1 + 3 * taken.filter(t => t === b).length));
    const home = pickHome(g, k, free);
    taken.push(home);
    const twist = twists.splice(rint(g, twists.length), 1)[0];
    const d = draft(g, k, home, twist, monsters);
    christen(g, d, home, twist.word);
    return d;
  });
  const folk = made.map(d => d.f);
  const warm = made.map(d => d.warm);
  const blood = made.map(d => d.k.blood);
  // Those who may come later: two or three halves, one or two splits, one clever beast.
  const pairs: [number, number][] = [];
  made.forEach((a, i) =>
    made.slice(0, i).forEach((b, j) => {
      if (a.k.blood && a.k.blood === b.k.blood && Math.max(a.f.tall, b.f.tall) < 2.6) pairs.push([j, i]);
    }),
  );
  for (let q = 2 + rint(g, 2); q > 0 && pairs.length; q--) {
    const of = pairs.splice(rint(g, pairs.length), 1)[0];
    folk.push(halfway(g, folk[of[0]], folk[of[1]], of));
    warm.push(0.1);
    blood.push('human');
  }
  for (let q = 1 + rint(g, 2); q > 0; q--) {
    const of = rint(g, made.length);
    const a = made[of];
    if (
      a.k.key === 'dragon' ||
      a.k.swims ||
      folk.some(f => f.race!.later?.how === 'split' && f.race!.later.of === of)
    ) {
      continue;
    }
    const away = [Tundra, Taiga, Mountain, Desert, Marsh, Jungle, Steppe, Forest].filter(
      b => area[b] > 40 && !a.f.fit.includes(b),
    );
    if (!away.length) continue;
    const home = wpick(g, away, b => Math.sqrt(area[b]))!;
    const word = home === Mountain ? 'deep' : (AFAR[home] ?? GROUND[home]);
    if (folk.some(f => f.name.startsWith(word))) continue;
    const s = splitOff(g, a.f, of, home, word);
    if (word === 'deep') s.digs = true;
    folk.push(s);
    warm.push(-0.08);
    blood.push(a.k.blood);
  }
  const wits = beasts.filter(x => CLEVER[x.name] && !drawn.some(k => x.name.toLowerCase() === k.key));
  if (wits.length && !folk.some(f => f.race!.look.form === 'beast')) {
    const x = pick(g, wits);
    folk.push(risenBeast(g, x, CLEVER[x.name]));
    warm.push(0);
    blood.push(undefined);
  }
  settleTastes(g, folk, warm, blood);
  return folk;
}

/** The kinds of a world of fiction: known ones, with what the pack changes about them, and no twists. */
export function packFolk(c: MapConfig, pack: Pack, beasts: Beast[]): Folk[] {
  const g = { rng: hash(c.seed, 8383) | 0 };
  const monsters = beasts.filter(x => x.monster);
  const bases = pack.kinds!.map(k => {
    const { like, way, ...own } = k;
    return { ...kindBy.get(like)!, ...own, way: [way] };
  });
  const folk = bases.map((k, i) => {
    const own = { way: pack.kinds![i].way, turn: () => {} };
    const f = draft(g, k, k.homes[0], own, monsters).f;
    f.fit = [...k.homes];
    f.ways = [own.way];
    return f;
  });
  const warm = folk.map(() => 0);
  const blood = bases.map(k => k.blood);
  for (const of of pack.halves ?? []) {
    folk.push(halfway(g, folk[of[0]], folk[of[1]], of));
    warm.push(0);
    blood.push('human');
  }
  settleTastes(g, folk, warm, blood);
  pack.tastes?.forEach((row, a) => row.forEach((v, b) => (folk[a].race!.like[b] = v)));
  const pairs = new Set((pack.halves ?? []).flatMap(([a, b]) => [`${a} ${b}`, `${b} ${a}`]));
  const n = bases.length;
  folk.forEach(
    (f, a) => (f.race!.mix = folk.map((_, b) => (a < n && b < n ? pairs.has(`${a} ${b}`) : f.race!.mix[b]))),
  );
  return folk;
}
