// What a feast is made of: what it keeps, what is done on the day, and what people say it is for once they have forgotten.
// Add a row to a table and the world can come upon it.
import { B } from '../kinds';
import type { Concept } from '../language';
import type { Culture, World } from '../types';

export type SeasonKey = 'harvest' | 'longnight' | 'longday' | 'thaw' | 'rain' | 'flood' | 'shoals' | 'newborn' | 'fruit';
export type PastKey = 'won' | 'sickness' | 'free' | 'ruined' | 'called';
export type RootKey = SeasonKey | PastKey;

interface Season {
  word: Concept;
  /** When it falls, as a share of the sun's year in the northern half. */ at: number;
  /** How much the land asks for it. */ fit: (w: World, c: Culture) => number;
  /** Comes after "because". */ why: string;
}
const biome = (w: World, c: Culture) => w.m.biome[c.home];
export const SEASONS: Record<SeasonKey, Season> = {
  harvest: { word: 'grain', at: 0.74, fit: (w, c) => 1.3 * w.m.fert[c.home], why: 'the last of the grain is in' },
  longnight: {
    word: 'winter',
    at: 0.99,
    fit: (w, c) => (w.m.temp[c.home] < 0.5 ? 1.5 - w.m.temp[c.home] * 2 : 0),
    why: 'the longest night is over, and the days grow again',
  },
  longday: {
    word: 'sun',
    at: 0.48,
    fit: (w, c) => (w.m.temp[c.home] < 0.6 ? 0.6 : 0.1),
    why: 'it is the longest day, and nobody wants to go to bed',
  },
  thaw: { word: 'water', at: 0.24, fit: (w, c) => (w.m.temp[c.home] < 0.36 ? 1.2 : 0), why: 'the ice breaks' },
  rain: {
    word: 'wind',
    at: 0.44,
    fit: (w, c) => (w.m.temp[c.home] > 0.6 ? 1.2 - w.m.moist[c.home] : 0),
    why: 'the first rain has come',
  },
  flood: {
    word: 'river',
    at: 0.56,
    fit: (w, c) => (w.m.flux[c.home] > 40 ? 1.1 : 0),
    why: 'the river has risen, and has gone down again',
  },
  shoals: { word: 'sea', at: 0.3, fit: (w, c) => (w.m.coast[c.home] ? 0.6 + c.tr[5] * 0.6 : 0), why: 'the shoals are back' },
  newborn: {
    word: 'mother',
    at: 0.32,
    fit: (w, c) => (biome(w, c) === B.Steppe || biome(w, c) === B.Savanna ? 1.2 : 0.15),
    why: 'the young animals can be counted',
  },
  fruit: {
    word: 'forest',
    at: 0.64,
    fit: (w, c) => Math.min(1, w.m.trees[c.home]) * 0.7,
    why: 'everything on the trees is ripe at once',
  },
};
export const isSeason = (k: RootKey): k is SeasonKey => k in SEASONS;
/** The word that a feast of remembrance is named with. */
export const PAST_WORD: Record<PastKey, Concept> = {
  won: 'war',
  sickness: 'black',
  free: 'bridge',
  ruined: 'fire',
  called: 'god',
};

interface Custom {
  /** What is done, as a full sentence without its point. */ s: string;
  /** How much it is like them. */ fit: (w: World, c: Culture) => number;
  /** Fits feasts that mourn, that thank, or both. */ mood?: 'glad' | 'grave';
}
const cold = (w: World, c: Culture) => (w.m.temp[c.home] < 0.42 ? 1.4 : 0.1);
const wet = (w: World, c: Culture) => (w.m.coast[c.home] || w.m.flux[c.home] > 30 ? 1.3 : 0);
export const CUSTOMS: Custom[] = [
  { s: 'A lamp is put in every window, and for those who have no window somebody holds one', fit: () => 0.8 },
  { s: 'A chair is left empty at each table, and is served first', fit: (_, c) => 0.4 + c.tr[1] * 0.6, mood: 'grave' },
  { s: 'Nobody speaks until noon. Then everybody does', fit: (_, c) => 0.3 + c.tr[3] * 0.8, mood: 'grave' },
  { s: 'The youngest gives the orders for a day, and is obeyed', fit: (_, c) => 0.9 - c.tr[3] * 0.7, mood: 'glad' },
  { s: 'Servants sit down and masters carry the plates, badly', fit: (_, c) => 0.9 - c.tr[3] * 0.7, mood: 'glad' },
  { s: 'Masks are worn, and nobody admits to having known who was under them', fit: () => 0.7, mood: 'glad' },
  { s: 'Debts are read aloud in the street. Many are paid the day before', fit: (_, c) => 0.3 + c.tr[3] * 0.7 },
  { s: 'Little boats with candles go down the water, one for each of the dead', fit: wet, mood: 'grave' },
  { s: 'Everybody is thrown into the water, starting with whoever is best dressed', fit: wet, mood: 'glad' },
  { s: 'A straw king is beaten, tried and burned, in that order', fit: (_, c) => 0.3 + c.tr[0] * 0.8 },
  { s: 'Men with their faces blackened knock at the doors and have to be fed', fit: cold },
  { s: 'The fires in all the houses go out, and are lit again from a single one', fit: cold, mood: 'grave' },
  { s: 'Every house cooks too much and carries it to the house next door, which has done the same', fit: () => 0.8, mood: 'glad' },
  { s: 'They fast from dawn, and complain about it until dark', fit: (_, c) => 0.2 + c.tr[1] },
  { s: 'Old weapons are taken out, cleaned, admired and put away', fit: (_, c) => c.tr[0] * 1.1 },
  { s: 'Two halves of each village pull at one rope until it breaks. It is the same rope every year, with more knots', fit: () => 0.6, mood: 'glad' },
  { s: 'The animals eat at the table, and behave no worse', fit: (w, c) => (biome(w, c) === B.Steppe ? 1 : 0.5), mood: 'glad' },
  { s: 'A list of names is read out. It takes all night, and nobody may leave', fit: (_, c) => 0.2 + c.tr[3] * 0.6, mood: 'grave' },
  { s: 'Whoever has quarrelled must dance together, and be seen to enjoy it', fit: (_, c) => 0.3 + c.tr[2] * 0.6, mood: 'glad' },
  { s: 'Bread is baked in the shape of whatever each house is most afraid of, and eaten from the head', fit: () => 0.6 },
  { s: 'Strangers are invited in and asked for news, true or not', fit: (_, c) => c.tr[2], mood: 'glad' },
  { s: 'Something broken is mended in every house. Something is broken for it if need be', fit: (_, c) => 0.2 + c.tr[4] * 0.8 },
  { s: 'Bells, pans and lids are beaten from one end of the town to the other', fit: () => 0.6 },
  { s: 'Stones are carried up the nearest hill, and nobody can say what happens to them', fit: (w, c) => (w.m.elev[c.home] > 0.45 ? 1.2 : 0.2) },
];

/** What people come to believe a feast is for, when nobody remembers. Comes after "because". */
export const BELIEVED: string[] = [
  'a king once lost a shoe, and would not go home without it',
  'two brothers shared one coat, and one of them was warm',
  'a bear came to a wedding and was given a chair',
  'an old woman refused to pay, and was right',
  'on this day nobody died, once',
  'the moon was late',
  'a ferryman carried a god across and asked for the fare',
  'a thief brought everything back',
  'somebody guessed the weight of the world',
  'the wolves came to the door and only wanted to talk',
  'a baker fell asleep, and the bread was better',
  'a girl counted the stars and reached the end',
  'it is good for the cows',
];
