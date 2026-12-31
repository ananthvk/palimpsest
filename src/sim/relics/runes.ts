// What is written on things that matter. A rune text is a real sentence in the language of whoever cut it: words of that
// language, in the order that language likes. Where the ground hums the words have force, as much as the metal and the
// place allow. Elsewhere they are words, which is also something.
import { hash } from '../rng';
import { habit, say, type Idea } from '../naming';
import type { World } from '../types';

/** What words can do where words do things. */
export type Force = 'edge' | 'ward' | 'home' | 'calm' | 'curse' | 'luck';
export interface Saying {
  /** Who does it, what they do, and to what. A name can stand where a word would. */
  who: Idea | '#maker' | '#place' | '#owner';
  how?: Idea;
  does: Idea;
  what?: Idea | '#maker' | '#place' | '#owner';
  /** How a reader would put it. */ says: string;
  force?: Force;
  /** The kinds of thing it suits, or all. */ on?: string[];
}
export const SAYINGS = {
  made: { who: '#maker', does: 'made', what: 'me', says: '#maker made me' },
  mine: { who: '#place', does: 'gave', what: 'me', says: '#place gave me' },
  owner: { who: 'me', does: 'serve', what: '#owner', says: 'I serve #owner' },
  sleep: { who: 'fire', does: 'sleep', what: 'stone', says: 'Fire sleeps in the stone', force: 'edge' },
  winter: { who: 'winter', does: 'know', what: 'me', says: 'Winter knows me', force: 'edge' },
  wolf: {
    who: 'wolf',
    how: 'old',
    does: 'fear',
    what: 'me',
    says: 'The old wolf fears me',
    force: 'edge',
  },
  river: { who: 'river', does: 'return', says: 'The river returns', force: 'home' },
  home: { who: 'me', does: 'return', what: '#place', says: 'I return to #place', force: 'home' },
  thief: {
    who: 'thief',
    does: 'eat',
    what: 'sand',
    says: 'Whoever steals me will eat sand',
    force: 'curse',
  },
  debt: { who: 'debt', does: 'know', what: 'thief', says: 'The debt knows the thief', force: 'curse' },
  wall: { who: 'hill', does: 'hold', what: 'me', says: 'The hill holds me up', force: 'ward' },
  oak: { who: 'oak', how: 'old', does: 'stand', says: 'The old oak stands', force: 'ward' },
  mother: { who: 'mother', does: 'hold', what: 'king', says: 'A mother held this king too', force: 'calm' },
  sea: { who: 'sea', does: 'sleep', says: 'The sea is asleep', force: 'calm' },
  grain: { who: 'grain', does: 'return', says: 'The grain comes back', force: 'luck' },
  sun: { who: 'sun', does: 'know', what: '#place', says: 'The sun knows the way to #place', force: 'luck' },
  king: {
    who: 'king',
    how: 'new',
    does: 'fear',
    what: 'late',
    says: 'Every new king is afraid of being late',
    on: ['crown', 'bell', 'mirror'],
  },
  truth: {
    who: 'liar',
    does: 'fear',
    what: 'me',
    says: 'Liars do not like me',
    on: ['mirror', 'cup', 'bell'],
  },
  god: {
    who: 'god',
    does: 'drink',
    what: 'water',
    says: 'The god drinks water, like you',
    force: 'calm',
    on: ['cup', 'bell'],
  },
  star: { who: 'star', does: 'fall', what: 'me', says: 'I am what fell', force: 'edge' },
  // For statues, which speak for whoever they show.
  stands: { who: '#owner', does: 'stand', what: '#place', says: '#owner stands in #place', on: ['ruler'] },
  watch: { who: 'god', does: 'know', what: '#place', says: 'The god knows #place by name', on: ['god'] },
  folk: {
    who: 'people',
    does: 'return',
    what: 'land',
    says: 'The people come back to the land',
    on: ['people'],
  },
  tame: { who: 'night', does: 'fear', what: 'me', says: 'The night is afraid of me', on: ['beast'] },
} satisfies Record<string, Saying>;
export type SayingKey = keyof typeof SAYINGS;
export const FORCES: Record<Force, string> = {
  edge: 'it cuts what other things do not',
  ward: 'whoever carries it is hard to kill',
  home: 'it finds its way back to where it was made',
  calm: 'people grow quiet near it',
  curse: 'it brings nothing good to whoever took it by force',
  luck: 'things go a little better where it is kept',
};
/** The words that stand in a text, filled in. */
export interface Runes {
  key: SayingKey;
  maker: string;
  place: string;
  owner?: string;
}
export type Role = 'who' | 'does' | 'what';
/** Which part of a sentence comes first is one of the oldest habits of a language. */
const ORDERS: Role[][] = [
  ['who', 'does', 'what'],
  ['who', 'what', 'does'],
  ['who', 'what', 'does'],
  ['does', 'who', 'what'],
  ['what', 'does', 'who'],
];
/** The order a tongue puts its sentences in. */
export const orderOf = (lang: number): Role[] => ORDERS[hash(lang, 8801, 7) % ORDERS.length];
export interface Read {
  /** The sentence in the language itself. */ text: string;
  /** Each word with its meaning, in their order. */ words: [string, string][];
  says: string;
  force?: Force;
}
/** Reads a text as its own people would. */
export function read(w: World, lang: number, r: Runes): Read {
  const s: Saying = SAYINGS[r.key];
  const fill = (x: string) =>
    x
      .replace('#maker', r.maker)
      .replace('#place', r.place)
      .replace('#owner', r.owner ?? 'nobody');
  const order = orderOf(lang);
  const first = habit(w.langs, lang).describeFirst;
  const words: [string, string][] = [];
  const put = (x: string) =>
    words.push(x[0] === '#' ? [fill(x), 'a name'] : [say(w.langs, lang, x as Idea), x]);
  for (const role of order) {
    const x = s[role];
    if (!x) continue;
    if (role === 'who' && s.how && first) put(s.how);
    put(x);
    if (role === 'who' && s.how && !first) put(s.how);
  }
  return { text: words.map(x => x[0].toLowerCase()).join(' '), words, says: fill(s.says), force: s.force };
}
