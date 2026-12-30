// Calamities that only one world has. Each made world joins a thing to a way of arriving, a few times over.
import { hash } from '../rng';
import { clamp } from '../dmath';
import type { MapConfig } from '../terrain';
import type { Calamity, Harm } from './kinds';

interface Thing {
  word: string;
  harm: Harm;
  /** What it leaves people doing. */ then: string;
}
const THINGS: Thing[] = [
  {
    word: 'glass',
    harm: { people: 0.1, works: 0.1, harvest: 0.4, unrest: 0.05 },
    then: 'Nobody goes out without a board over their head',
  },
  {
    word: 'salt',
    harm: { people: 0.01, works: 0, harvest: 0.6, unrest: 0.06 },
    then: 'The cooks are pleased, and nobody else is',
  },
  {
    word: 'ink',
    harm: { people: 0.01, works: 0.05, harvest: 0.3, unrest: 0.12 },
    then: 'It has handwriting in it, and people try to read it',
  },
  {
    word: 'thorns',
    harm: { people: 0.03, works: 0.2, harvest: 0.5, unrest: 0.04 },
    then: 'Doors have to be cut open from both sides',
  },
  {
    word: 'sleep',
    harm: { people: 0.07, works: 0, harvest: 0.4, unrest: 0.02 },
    then: 'Those who wake find the bread mouldy and a different month',
  },
  {
    word: 'silence',
    harm: { people: 0, works: 0, harvest: 0.05, unrest: 0.3 },
    then: 'Bells swing and give no sound. Several marriages improve',
  },
  {
    word: 'laughter',
    harm: { people: 0.03, works: 0.02, harvest: 0.15, unrest: 0.22 },
    then: 'It stops being funny on the second day',
  },
  {
    word: 'rust',
    harm: { people: 0.01, works: 0.35, harvest: 0.1, unrest: 0.06 },
    then: 'Ploughs, nails and swords come apart in the hand',
  },
  {
    word: 'moths',
    harm: { people: 0, works: 0.05, harvest: 0.35, unrest: 0.08 },
    then: 'By morning the whole town is dressed in curtains',
  },
  {
    word: 'cold light',
    harm: { people: 0.06, works: 0, harvest: 0.25, unrest: 0.15 },
    then: 'Shadows point the wrong way for a year',
  },
  {
    word: 'teeth',
    harm: { people: 0.12, works: 0.05, harvest: 0.1, unrest: 0.2 },
    then: 'Nobody can say whose they are',
  },
  {
    word: 'honey',
    harm: { people: 0.02, works: 0.1, harvest: 0.2, unrest: 0.03 },
    then: 'It is delightful for one hour',
  },
];
const WAYS: { name: string; reach: [number, number]; says: (thing: string, at: string) => string }[] = [
  { name: 'Rain of', reach: [2, 6], says: (x, at) => `It rains ${x} on ${at} for three days` },
  {
    name: 'Tide of',
    reach: [2, 4],
    says: (x, at) =>
      `A tide of ${x} comes up through the streets of ${at}, slowly, as if looking for an address`,
  },
  { name: 'Fog of', reach: [3, 7], says: (x, at) => `A fog lies down on ${at}, and it is made of ${x}` },
  { name: 'Wind of', reach: [4, 9], says: (x, at) => `The wind turns at ${at}, and what it carries is ${x}` },
  {
    name: 'Bloom of',
    reach: [1, 4],
    says: (x, at) => `One morning every wall in ${at} is in flower, and the flowers are ${x}`,
  },
];
const HOW_MANY = { magic: 5, fantasy: 5, wild: 3, creatures: 4 };
let kept: { seed: number; nature: string; all: Record<string, Calamity> } | null = null;

export function inventedFor(c: MapConfig): Record<string, Calamity> {
  if (!c.nature) return {};
  if (kept && kept.seed === c.seed && kept.nature === c.nature) return kept.all;
  const all: Record<string, Calamity> = {};
  for (let n = 0; n < HOW_MANY[c.nature]; n++) {
    const thing = THINGS[(hash(c.seed, 0, 901) + n * 5) % THINGS.length];
    const way = WAYS[hash(c.seed, n, 902) % WAYS.length];
    // It favours one sort of place: high or low, wet or dry, warm or cold.
    const likes = hash(c.seed, n, 903) % 4;
    all[`own${n}`] = {
      name: `${way.name} ${thing.word}`,
      often: 0.035,
      risk: (m, i) =>
        clamp([m.elev[i] * 2, 1 - m.moist[i], m.moist[i], 1.1 - m.temp[i]][likes]) *
        (m.mana ? 0.3 + m.mana[i] : 0.8),
      reach: way.reach,
      harm: thing.harm,
      only: 'made',
      says: at => [
        `${way.says(thing.word, at)}. ${thing.then}`,
        `The ${way.name.toLowerCase()} ${thing.word} finds ${at}. ${thing.then}`,
      ],
    };
  }
  kept = { seed: c.seed, nature: c.nature, all };
  return all;
}
