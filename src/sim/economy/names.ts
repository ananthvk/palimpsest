// What a money is called and how it is counted. Units are ordinary words of the language: the word for what is on the
// coin, or for what the thing weighs. How many small ones make a big one follows how that people counts.
import { isReal } from '../real';
import { isStrange } from '../nature';
import { CONCEPTS, word, wordFor, type Concept } from '../language';
import { hash, pick, rint, type HasRng } from '../rng';
import type { World } from '../types';
import type { Good } from './goods';

/** Ways of counting, and the steps each likes. */
const COUNTS: number[][] = [
  [10, 10, 100, 20],
  [12, 12, 24, 60],
  [20, 20, 5, 100],
  [8, 16, 8, 4],
  [6, 12, 30, 60],
];
const ODD: number[][] = [
  [7, 49, 7],
  [9, 27, 9],
  [14, 28, 7],
  [13, 26, 13],
  [11, 22, 33],
  [6, 36, 6],
];
export function ratioFor(w: World, g: HasRng, cul: number): number {
  const l = w.langs[w.cultures[cul].lang];
  const h = hash(l.seed, 606);
  const set = isStrange(w.m.nat?.kind) && h % 3 ? ODD[h % ODD.length] : COUNTS[(h >>> 4) % COUNTS.length];
  return pick(g, set);
}
const SIGNS: Partial<Record<string, Concept[]>> = {
  salt: ['salt', 'white'],
  gold: ['gold', 'sun'],
  silver: ['moon', 'white'],
  copper: ['red', 'fire'],
  iron: ['iron', 'black'],
  grain: ['grain'],
  herd: ['great'],
  shells: ['sea', 'white'],
  gems: ['star', 'fire'],
  stone: ['stone'],
  timber: ['oak'],
};
const USUAL: Concept[] = [
  'sun',
  'moon',
  'star',
  'eagle',
  'wolf',
  'king',
  'new',
  'great',
  'market',
  'fort',
  'hill',
  'stone',
  'temple',
];
const SMALL: Concept[] = [
  'grain',
  'water',
  'wind',
  'red',
  'black',
  'winter',
  'river',
  'salt',
  'mother',
  'fire',
];

/** Two words that sound unlike each other, with what the first one means. */
export function unitNames(w: World, g: HasRng, cul: number, good: Good | null, struck: boolean) {
  // On the Earth with real names a coin is a coin. Its true name is not ours to guess.
  if (isReal(w)) return { unit: 'coin', sub: 'small coins', gloss: '' };
  const lang = w.cultures[cul].lang;
  // A tongue from a book has no made up words either, and "one temple is four winters" helps nobody. Its money is
  // called coins. The meaning is still picked, so that the same numbers are drawn as before.
  const bookish = !!w.langs[lang].real;
  const say = (c: Concept) => {
    const s = wordFor(w.langs, lang, c);
    return s.length > 2 ? s : word(w.langs, lang, 1000 + CONCEPTS.indexOf(c), 2);
  };
  const about = good && SIGNS[good.key];
  const taken = new Set(
    w
      .econ!.all.filter(Boolean)
      .slice(-60)
      .map(c => (bookish ? c.gloss : c.unit)),
  );
  let mean = about && (!struck || rint(g, 3) === 0) ? pick(g, about) : pick(g, USUAL);
  for (let k = 0; k < 6 && taken.has(say(mean)); k++) mean = pick(g, USUAL);
  const unit = say(mean);
  let sub = say(pick(g, SMALL));
  for (let k = 0; k < 6 && sub === unit; k++) sub = say(pick(g, SMALL));
  if (sub === unit) sub = `small ${unit}`;
  if (bookish) return { unit: 'coin', sub: 'small coins', gloss: mean as string };
  return { unit, sub, gloss: mean as string };
}
