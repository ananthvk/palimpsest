// What a kind of magic is made of. Four questions: where the power comes from, how it is held, what it does, and what it
// takes from whoever uses it. A people that finds magic answers each of them out of its own country and habits, so there
// are more kinds than anyone could list. A new answer is one more entry here.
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
  /** Said after "It is drawn from", "It is done with", "It can" or "It takes". */ say: string;
  /** One word for it, for lists. */ word: string;
  from: (s: Soil) => number;
  sign: Concept;
}
const p = (word: string, say: string, sign: Concept, from: Part['from']): Part => ({ word, say, sign, from });

export const SOURCES = {
  ground: p('the ground', 'the lines that hum under the ground', 'hill', s => 0.3 + s.mana),
  air: p('the air', 'the air, which is full of it on a still day', 'wind', s => 0.3 + 0.7 * s.mana),
  crystal: p(
    'crystals',
    'crystals that have lain in the rock long enough to remember',
    'stone',
    s => 1.4 * s.gems,
  ),
  blood: p('blood', 'blood, their own when they are polite', 'red', s => 0.7 * s.martial * (0.3 + s.war)),
  names: p(
    'true names',
    'the true names of things, which are longer than the usual ones',
    'old',
    s => 0.6 * s.writing + 0.3 * s.pious,
  ),
  dead: p('the dead', 'the dead, who have nothing else to do', 'black', s => 0.9 * s.grief + 0.2 * s.pious),
  dreams: p(
    'dreams',
    'whatever is left over in the morning from a dream',
    'moon',
    s => 0.35 + 0.3 * s.pious - 0.2 * s.ordered,
  ),
  stars: p('starlight', 'starlight caught in dark water', 'star', s => 0.3 + 0.4 * s.hot * (1 - s.trees)),
  heat: p(
    'heat',
    'heat, which has to be taken from something',
    'fire',
    s => 0.2 + 0.6 * s.cold + 0.3 * s.clever,
  ),
  tide: p('the tide', 'the tide, twice a day and never when it is convenient', 'sea', s => 1.1 * s.sea),
  sap: p('sap', 'the slow blood of old trees', 'forest', s => 1.1 * s.trees),
  beasts: p('beasts', 'beasts that agree to lend it', 'wolf', s => 0.9 * s.beasts),
  faith: p(
    'belief',
    'the belief of a crowd, which spoils within the hour',
    'temple',
    s => 1 * s.pious * s.pious,
  ),
  numbers: p('numbers', 'the small error at the end of every sum', 'bridge', s => 0.9 * s.clever * s.writing),
  silence: p('silence', 'silence, collected in deep places', 'winter', s => 0.5 * s.high + 0.3 * s.cold),
} satisfies Record<string, Part>;
export const METHODS = {
  circle: p('circles', 'circles drawn without lifting the hand', 'sun', s => 0.4 + 0.4 * s.ordered),
  words: p('spoken words', 'words that must not be said by accident', 'god', s => 0.5 + 0.2 * s.pious),
  song: p(
    'song',
    'songs in three parts, of which one is not sung by anyone present',
    'eagle',
    s => 0.4 + 0.3 * s.open,
  ),
  runes: p(
    'carved signs',
    'signs cut into stone, bone or whatever will hold still',
    'stone',
    s => 0.7 * s.writing + 0.2 * s.high,
  ),
  brew: p('brews', 'brews that are stirred the other way', 'water', s => 0.3 + 0.5 * s.trees),
  dance: p(
    'dance',
    'a dance that takes all night and cannot be stopped halfway',
    'horse',
    s => 0.3 + 0.3 * s.hot,
  ),
  bargain: p(
    'bargains',
    'bargains with something that reads the small print',
    'market',
    s => 0.7 * s.trade + 0.2,
  ),
  knots: p('knots', 'knots, tied with the wind in the right place', 'island', s => 0.7 * s.sea + 0.1),
  ink: p(
    'ink under the skin',
    'ink put under the skin, a little more each year',
    'king',
    s => 0.4 * s.martial + 0.2,
  ),
  engines: p(
    'engines',
    'engines with a glowing thing in the middle',
    'iron',
    s => 0.9 * s.clever * (0.4 + 0.6 * s.gems),
  ),
  sleep: p('sleep', 'sleep, by people who are paid to do it', 'moon', s => 0.25 + 0.2 * (1 - s.martial)),
  masks: p('masks', 'masks, and nobody asks who is behind them', 'wolf', s => 0.3 + 0.3 * s.beasts),
  glass: p(
    'glass',
    'lenses and mirrors that show the wrong hour',
    'white',
    s => 0.5 * s.clever + 0.2 * s.hot,
  ),
  hands: p('bare hands', 'bare hands, held just so', 'new', () => 0.35),
} satisfies Record<string, Part>;
/** What it is good for. The numbers are what a people gains when it has mastered it. */
export interface Act extends Part {
  gives: Partial<Record<Gain, number>>;
  /** What is built with it, and at what mastery. */ makes: string;
  made: string;
}
export type Gain = 'war' | 'hold' | 'food' | 'health' | 'calm' | 'trade' | 'learn' | 'fly';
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
    'throw fire, and with practice choose where',
    'fire',
    s => 0.4 + 0.6 * s.war,
    { war: 0.35 },
    'a tower with a scorched roof',
    'Its army has a row of people whom the other rows leave room for',
  ),
  mind: act(
    'minds',
    'walk into a mind and move the furniture',
    'moon',
    s => 0.3 + 0.3 * s.trade + 0.2 * s.ordered,
    { calm: 0.3, trade: 0.1 },
    'a house without mirrors',
    'Its judges do not ask questions any more. They look',
  ),
  heal: act(
    'healing',
    'close wounds, and sometimes older things',
    'mother',
    s => 0.35 + 0.7 * s.sick + 0.3 * s.grief,
    { health: 0.6, calm: 0.05 },
    'a hall of white beds',
    'Its old people are older than anyone else’s',
  ),
  move: act(
    'moving things',
    'lift what cannot be lifted, and usually put it down again',
    'eagle',
    s => 0.4 + 0.4 * s.trade + 0.3 * s.high,
    { trade: 0.3, fly: 1 },
    'a mast that ships tie up to in the air',
    'Its ships do not need the sea',
  ),
  grow: act(
    'growing',
    'make things grow, including things that had finished',
    'grain',
    s => 0.35 + 0.9 * s.hunger,
    { food: 0.22 },
    'a garden under glass that is always in June',
    'Its fields give two harvests and nobody is allowed to say why',
  ),
  see: act(
    'seeing',
    'see what is far away, or not yet',
    'star',
    s => 0.4 + 0.3 * s.open,
    { learn: 0.5, war: 0.08 },
    'a tower with one window facing the wrong way',
    'Its scholars settle arguments by looking',
  ),
  ward: act(
    'walls',
    'make a wall out of nothing much',
    'fort',
    s => 0.3 + 0.6 * s.war,
    { hold: 0.5 },
    'a ring of standing stones',
    'Its towns have walls that can only be seen in the rain',
  ),
  call: act(
    'calling',
    'call things that come when they are called',
    'black',
    s => 0.3 + 0.3 * s.war + 0.3 * s.grief,
    { war: 0.4, calm: -0.08 },
    'a cellar with a very thick door',
    'Something large walks in front of its armies and is not on the payroll',
  ),
  shape: act(
    'shaping',
    'talk stone and metal into another shape',
    'hill',
    s => 0.35 + 0.4 * s.clever,
    { hold: 0.2, trade: 0.15 },
    'a bridge made of one piece',
    'Its masons whistle, and the stones get up',
  ),
  weather: act(
    'weather',
    'bring rain, or bring it to somebody else',
    'wind',
    s => 0.3 + 0.5 * s.hunger + 0.3 * s.sea,
    { food: 0.12, war: 0.1 },
    'a hill with a chair on it',
    'It rains there on Tuesdays',
  ),
  door: act(
    'doors',
    'open a door here and walk out there',
    'temple',
    s => 0.15 + 0.4 * s.trade + 0.2 * s.clever,
    { trade: 0.45, war: 0.1 },
    'an arch that is warm on one side',
    'Its merchants are home for supper',
  ),
  light: act(
    'light',
    'keep a light burning with nothing under it',
    'sun',
    s => 0.4 + 0.2 * s.cold,
    { learn: 0.15, calm: 0.12 },
    'a lamp on every corner',
    'Its streets are never dark, and its thieves have moved',
  ),
  make: act(
    'making life',
    'make something that opens its eyes',
    'new',
    s => 0.15 + 0.5 * s.clever,
    { food: 0.1, war: 0.15, trade: 0.1 },
    'a workshop where the tools put themselves away',
    'Clay men carry its water, and nobody looks at them for long',
  ),
  time: act(
    'time',
    'borrow time from somewhere else in the day',
    'old',
    s => 0.12 + 0.3 * s.clever + 0.15 * s.pious,
    { learn: 0.35, trade: 0.1 },
    'a clock with too many hands',
    'Its letters are sometimes answered before they are sent',
  ),
  luck: act(
    'luck',
    'lean on the dice, so slightly that nobody can prove it',
    'gold',
    s => 0.2 + 0.5 * s.trade,
    { trade: 0.25, war: 0.06 },
    'a gaming house nobody wins at',
    'Its harvests are good more often than they should be',
  ),
} satisfies Record<string, Act>;
/** What it takes. `toll` is how much harm it does to a people that uses it a great deal. */
export interface Price extends Part {
  toll: { births?: number; food?: number; unrest?: number; learn?: number };
  /** What happens when it goes wrong. */ wrong: string;
}
const cost = (
  word: string,
  say: string,
  sign: Concept,
  from: Part['from'],
  toll: Price['toll'],
  wrong: string,
): Price => ({ word, say, sign, from, toll, wrong });
export const PRICES = {
  years: cost(
    'years',
    'a year of life for each large working. Masters die young and look old',
    'old',
    () => 0.5,
    { births: 0.05 },
    'Everyone in the street wakes up eleven years older',
  ),
  memory: cost(
    'memories',
    'a memory each time, and never says which',
    'white',
    s => 0.3 + 0.3 * s.writing,
    { learn: 0.25 },
    'Nobody in the quarter can remember their own name, and the letters on the doors do not help',
  ),
  warmth: cost(
    'warmth',
    'warmth. The hands go first',
    'winter',
    s => 0.3 + 0.4 * s.cold,
    { food: 0.05 },
    'The river freezes in August, with people in it',
  ),
  sleep: cost(
    'sleep',
    'sleep, which has to be paid back all at once',
    'moon',
    () => 0.4,
    { unrest: 0.03 },
    'A whole town falls asleep for forty days, and the harvest does not wait',
  ),
  colour: cost(
    'colour',
    'the colours one can see, one after another. Blue is the last to go',
    'red',
    () => 0.35,
    { unrest: 0.01 },
    'Everything within a mile turns grey and stays grey',
  ),
  luck: cost(
    'other people’s luck',
    'the luck of whoever is standing nearest',
    'gold',
    s => 0.25 + 0.3 * s.trade,
    { unrest: 0.05 },
    'For a year every bridge, boat and marriage near by comes apart',
  ),
  soil: cost(
    'the soil',
    'the goodness out of the ground where it is done',
    'grain',
    s => 0.3 + 0.2 * s.trees,
    { food: 0.12 },
    'The fields turn to glass from one hedge to the next',
  ),
  voice: cost(
    'the voice',
    'the voice, a word at a time, until there is only one left',
    'wind',
    () => 0.35,
    { learn: 0.1 },
    'No sound is heard there for a season, not even thunder',
  ),
  shadow: cost(
    'the shadow',
    'the shadow. It is not known who gets it',
    'black',
    () => 0.35,
    { unrest: 0.03 },
    'The shadows get up and leave, and some of them have been seen since',
  ),
  crystal: cost(
    'crystals',
    'a crystal, burned to dust',
    'stone',
    s => 1.1 * s.gems,
    {},
    'Every crystal in the store goes off together',
  ),
  hunger: cost(
    'hunger',
    'three days of food in an afternoon',
    'grain',
    () => 0.35,
    { food: 0.08 },
    'They eat everything in the town, and then the thatch',
  ),
  children: cost(
    'something later',
    'something from the children, who are told when they are older',
    'mother',
    s => 0.15 + 0.3 * s.grief,
    { births: 0.1, unrest: 0.02 },
    'No child is born there for seven years',
  ),
} satisfies Record<string, Price>;
export type SourceKey = keyof typeof SOURCES;
export type MethodKey = keyof typeof METHODS;
export type ActKey = keyof typeof ACTS;
export type PriceKey = keyof typeof PRICES;
