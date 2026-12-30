// The words that all kinds of magic share: what a people is like when it finds one, the ways of holding power, and what
// can be done with it. How they belong together is in sources.ts, because the source decides which of them can work.
import type { Concept } from '../language';

/** The country and the people a kind of magic is found by. Runs from 0 to 1. */
export interface Soil {
  mana: number;
  gems: number;
  trees: number;
  cold: number;
  hot: number;
  sea: number;
  river: number;
  high: number;
  beasts: number;
  martial: number;
  pious: number;
  open: number;
  ordered: number;
  clever: number;
  writing: number;
  grief: number;
  hunger: number;
  sick: number;
  war: number;
  trade: number;
}
interface Part {
  /** One word for it, for lists. */ word: string;
  /** Said in a sentence: "with circles drawn on the ground", "it can start fires". */ say: string;
  from: (s: Soil) => number;
  sign: Concept;
}
const p = (word: string, say: string, sign: Concept, from: Part['from']): Part => ({ word, say, sign, from });

export const METHODS = {
  circle: p('circles', 'closed circles drawn on the ground', 'sun', s => 0.4 + 0.4 * s.ordered),
  words: p('spoken words', 'words spoken in a fixed order', 'god', s => 0.5 + 0.2 * s.pious),
  song: p('song', 'songs held on certain notes', 'eagle', s => 0.4 + 0.3 * s.open),
  runes: p(
    'carved signs',
    'signs cut into stone, wood or bone',
    'stone',
    s => 0.7 * s.writing + 0.2 * s.high,
  ),
  brew: p('brews', 'brews that are drunk or poured', 'water', s => 0.3 + 0.5 * s.trees),
  dance: p('dance', 'a dance kept up by many people for hours', 'horse', s => 0.3 + 0.3 * s.hot),
  knots: p('knots', 'cords knotted while the power is in them', 'island', s => 0.7 * s.sea + 0.1),
  ink: p('ink under the skin', 'lines of ink set under the skin', 'king', s => 0.4 * s.martial + 0.2),
  engines: p(
    'engines',
    'machines that hold the power so that people do not have to',
    'iron',
    s => 0.9 * s.clever * (0.4 + 0.6 * s.gems),
  ),
  sleep: p('trained sleep', 'a sleep that is entered on purpose', 'moon', s => 0.25 + 0.2 * (1 - s.martial)),
  glass: p('glass', 'lenses and mirrors', 'white', s => 0.5 * s.clever + 0.2 * s.hot),
  hands: p('bare hands', 'bare hands and long practice', 'new', () => 0.35),
} satisfies Record<string, Part>;
export type MethodKey = keyof typeof METHODS;

export type Gain = 'war' | 'hold' | 'food' | 'health' | 'calm' | 'trade' | 'learn' | 'fly';
/** What it is good for. The numbers are what a people gains when it has mastered it. */
export interface Act extends Part {
  gives: Partial<Record<Gain, number>>;
  /** What is built with it once there are masters, and what that changes. */ makes: string;
  made: string;
}
const act = (
  word: string,
  say: string,
  sign: Concept,
  from: Part['from'],
  gives: Act['gives'],
  makes: string,
  made: string,
): Act => ({ word, say, sign, from, gives, makes, made });
export const ACTS = {
  fire: act(
    'fire',
    'set things alight from a distance',
    'fire',
    s => 0.4 + 0.6 * s.war,
    { war: 0.35 },
    'a tower for its fire masters',
    'Its army has a row of people whom the other rows leave room for',
  ),
  mind: act(
    'minds',
    'read a mood, and change it',
    'moon',
    s => 0.3 + 0.3 * s.trade + 0.2 * s.ordered,
    { calm: 0.3, trade: 0.1 },
    'a house where judges are trained',
    'Its courts ask fewer questions, and get truer answers',
  ),
  heal: act(
    'healing',
    'close wounds and drive out fevers',
    'mother',
    s => 0.35 + 0.7 * s.sick + 0.3 * s.grief,
    { health: 0.6, calm: 0.05 },
    'a hospital',
    'Its old people are older than anyone else’s',
  ),
  move: act(
    'moving things',
    'lift and carry loads without touching them',
    'eagle',
    s => 0.4 + 0.4 * s.trade + 0.3 * s.high,
    { trade: 0.3, fly: 1 },
    'a harbour for loads that travel through the air',
    'Its ships do not need the sea',
  ),
  grow: act(
    'growing',
    'make crops grow faster and larger',
    'grain',
    s => 0.35 + 0.9 * s.hunger,
    { food: 0.22 },
    'a walled garden where seed is raised for the whole country',
    'Its fields give two harvests in good years',
  ),
  see: act(
    'seeing',
    'see places that are far away',
    'star',
    s => 0.4 + 0.3 * s.open,
    { learn: 0.5, war: 0.08 },
    'a tower for those who watch',
    'Its scholars settle some arguments by looking',
  ),
  ward: act(
    'wards',
    'hold a wall in the air that stops arrows and men',
    'fort',
    s => 0.3 + 0.6 * s.war,
    { hold: 0.5 },
    'a ring of standing stones around its fields',
    'Its towns have a second wall, which is seen only in the rain',
  ),
  shape: act(
    'shaping',
    'bend stone and metal without a fire',
    'hill',
    s => 0.35 + 0.4 * s.clever,
    { hold: 0.2, trade: 0.15 },
    'a bridge made of one piece of rock',
    'Its masons need no mortar',
  ),
  weather: act(
    'weather',
    'bring rain here by keeping it from somewhere else',
    'wind',
    s => 0.3 + 0.5 * s.hunger + 0.3 * s.sea,
    { food: 0.12, war: 0.1 },
    'an open hall on a hill, for calling rain',
    'Its rulers are asked for rain, and blamed for drought',
  ),
  light: act(
    'light',
    'keep a light burning without fuel',
    'sun',
    s => 0.4 + 0.2 * s.cold,
    { learn: 0.15, calm: 0.12 },
    'lamps along its main streets',
    'Its streets are lit at night, and its thieves have moved',
  ),
  make: act(
    'made servants',
    'set clay and wood walking',
    'new',
    s => 0.15 + 0.5 * s.clever,
    { food: 0.1, war: 0.15, trade: 0.1 },
    'a workshop for clay servants',
    'Clay men carry its water',
  ),
  luck: act(
    'chance',
    'push small chances one way',
    'gold',
    s => 0.2 + 0.5 * s.trade,
    { trade: 0.25, war: 0.06 },
    'a counting house that insures ships',
    'Its ships come home more often than they should',
  ),
} satisfies Record<string, Act>;
export type ActKey = keyof typeof ACTS;
