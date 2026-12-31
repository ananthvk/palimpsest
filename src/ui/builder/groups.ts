// The words of the world builder: which settings stand together, what they are called, and how a value is read aloud.
// A new setting is a line in sim/make.ts and a line here. The type check fails if either is missing.
import { PAGE } from '../../words/pages';
import { SAY } from '../../words/screen';
import { DIALS, type Dial } from '../../sim/make';

export interface Line {
  name: string;
  /** What the setting changes, in one sentence. */ note: string;
  /** How a value reads. Without it, a multiple of what is usual. */ say?: (v: number) => string;
  /** Whole numbers only. */ whole?: boolean;
}
const one = (v: number) => String(+v.toFixed(v < 10 ? 1 : 0));
const times = (v: number) => (v === 0 ? 'None' : v === 1 ? SAY.asUsual : `${+v.toFixed(2)} times`);
const share = (v: number) =>
  v === 0
    ? 'None'
    : v === 1
      ? SAY.asUsual
      : v < 0.5
        ? 'Rare'
        : v < 1
          ? 'Less'
          : v < 2.5
            ? 'More'
            : 'Everywhere';
const LIGHT = ['Red', 'Orange', 'Yellow', 'White', 'Blue'];

export const LINES: Record<Dial, Line> = {
  ashes: {
    name: 'An older world',
    note: 'Somebody had this place before, and it ended badly. Ruins that knew everything, poisoned ground, shut doors',
    say: v =>
      v === 0 ? 'Nobody was here' : v < 1.2 ? 'It ended' : v < 2.2 ? 'It was crowded' : 'It was everywhere',
  },
  lean: {
    name: 'The pull of history',
    note: 'On the Earth with real names, how far things lean to what truly happened. At nothing, only the land decides',
    say: v => (v === 0 ? 'None' : v < 1.5 ? 'A little' : v < 2.4 ? 'Strong' : 'Very strong'),
  },
  form: {
    name: SAY.shape,
    note: 'Sail far enough on a round world and you come home. A flat one has an edge',
    say: v => ['As chance has it', 'Round', 'Flat'][Math.round(v)],
    whole: true,
  },
  mass: {
    name: 'Mass',
    note: 'Heavy worlds have low mountains and tired walkers',
    say: v => (v === 1 ? 'As Earth' : `${one(v)} Earths`),
  },
  air: {
    name: 'Air',
    note: 'Thick air keeps the poles warm. Thin air leaves people breathless',
    say: v => (v === 1 ? 'As ours' : `${one(v)} times ours`),
  },
  oxygen: {
    name: 'Oxygen',
    note: 'More of it burns forests. Less of it keeps metal from melting',
    say: v => `${Math.round(v)}% of the air`,
  },
  warmth: {
    name: 'Warmth',
    note: 'Shifts every climate at once',
    say: v => (v ? `${v > 0 ? '+' : ''}${one(v)} degrees` : 'As here'),
  },
  tilt: {
    name: 'Tilt',
    note: 'None, and there are no seasons. Past 54 degrees the poles are the warm part',
    say: v => `${Math.round(v)} degrees`,
  },
  day: {
    name: 'Length of a day',
    note: 'Long nights are cold and long days burn',
    say: v => `${Math.round(v)} hours`,
  },
  year: {
    name: 'Length of a year',
    note: 'Lives are counted in local years, and seasons grow with it',
    say: v => `${Math.round(v)} days`,
  },
  moons: {
    name: 'Moons',
    note: 'They pull the tides, feed the flats and keep the climate steady',
    say: v => `${v}`,
    whole: true,
  },
  suns: { name: 'Suns', note: 'Each one more warms the world', say: v => `${v}`, whole: true },
  star: {
    name: 'Light',
    note: 'Plants take their colour from it, and red suns flare',
    say: v => LIGHT[Math.round(v)],
    whole: true,
  },
  shield: {
    name: 'Magnetic shield',
    note: 'Without one the sun reaches the ground, and one day the wires',
    say: v => (v === 0 ? 'None' : v < 0.8 ? 'Weak' : v <= 1.2 ? 'As here' : 'Strong'),
  },
  continents: {
    name: 'Pieces of land',
    note: 'Few large ones or many small ones',
    say: v => `About ${v}`,
    whole: true,
  },
  islands: { name: 'Islands', note: 'Scattered beyond the coasts' },
  mountains: { name: 'Mountains', note: 'They stop armies, split tongues and hold ore' },
  rough: { name: 'Rough ground', note: 'Broken country is slow to cross and hard to rule' },
  rivers: { name: 'Rivers', note: 'First fields and first cities like them' },
  rain: { name: 'Rain', note: 'Less makes steppe and sand, more makes forest and swamp' },
  desert: { name: 'Deserts', note: 'Dry belts, whatever falls elsewhere' },
  ice: { name: 'Ice', note: 'How far the cold reaches from the poles' },
  coast: { name: 'Broken coasts', note: 'Bays and headlands make sailors' },
  sea: {
    name: 'Sea level',
    note: 'Drown the plains or lay the shelves dry',
    say: v => (v ? `${v > 0 ? '+' : ''}${Math.round(v)} metres` : 'As it is'),
  },
  copper: { name: 'Copper', note: 'The first metal, if there is any', say: share },
  iron: { name: 'Iron', note: 'Without it the bronze age does not end', say: share },
  gold: { name: 'Gold', note: 'Soft, useless and worth a war', say: share },
  silver: { name: 'Silver', note: 'What most money is made of', say: share },
  gems: { name: 'Gems', note: 'For crowns and for spells', say: share },
  stone: { name: 'Fine stone', note: 'What wonders are built from', say: share },
  salt: { name: 'Salt', note: 'It keeps food, and roads follow it', say: share },
  coal: { name: 'Coal', note: 'Engines wait for it', say: share },
  oil: { name: 'Oil', note: 'Nobody cares, and then everybody does', say: share },
  soil: { name: 'Depth of soil', note: 'Deep soil forgives bad farmers' },
  mana: {
    name: 'Mana',
    note: 'Any at all, and someone will learn to use it',
    say: v => (v === 0 ? 'None' : v < 0.7 ? 'A trace' : v < 1.5 ? 'Strong' : 'Overflowing'),
  },
  abundance: { name: 'Abundance of life', note: 'Wild food, furs, spices and fish' },
  wildness: { name: 'Danger of the wild', note: 'How often beasts win' },
  monsters: { name: 'Monsters', note: 'Things with hoards, and with names', say: share },
  mounts: { name: 'Animals to ride', note: 'Without any, no horde and no knights', say: share },
  plants: { name: 'Kinds of plants', note: 'For the encyclopedia, and for the farmers' },
  beasts: { name: 'Kinds of animals', note: 'More of them, or fewer' },
  thinkers: {
    name: 'Thinking kinds',
    note: 'How many sorts of creature build fires and argue. In worlds from nothing',
    say: v => `${v}`,
    whole: true,
  },
  peoples: { name: 'First peoples', note: 'How many there are at the start' },
  spread: {
    name: 'Where they begin',
    note: 'In one valley, or everywhere at once',
    say: v => (v < 0.15 ? 'One valley' : v < 0.6 ? 'One region' : v < 1 ? 'Wide apart' : 'Everywhere'),
  },
  start: { name: 'How many begin', note: 'Souls in the first year' },
  temper: { name: 'Differences in temper', note: 'All alike, or saints beside wolves' },
  wits: { name: 'Curiosity', note: 'How quickly new things are found out' },
  life: {
    name: 'Length of life',
    note: 'Rulers live longer, and so do grudges',
    say: v => (v === 1 ? SAY.asUsual : `${one(v)} times`),
  },
  births: { name: 'Births', note: 'How quickly empty land fills' },
  disasters: { name: 'Disasters', note: 'Droughts, floods and quakes' },
  plague: { name: 'Plagues', note: 'They travel with trade' },
  volcanoes: { name: 'Fire mountains', note: 'Bad for the neighbours, good for the soil' },
  luck: { name: 'Luck', note: 'How much discovery depends on it' },
  heights: {
    name: 'Strange cities',
    note: 'Under the ground, in the trees, on the ice, and in the air where there is mana',
  },
  reform: {
    name: 'Restless politics',
    note: 'How readily a realm changes how it is ruled',
    say: v => (v === 0 ? 'Never' : times(v)),
  },
  gods: {
    name: 'How much gods matter',
    note: 'Left alone, gods are only belief, except where there is mana. Turned up, belief makes real ones. They grow with worship, quarrel, steal from each other and meddle.',
    say: v => (v < 0.05 ? 'Only belief' : v < 0.8 ? 'Whispers' : v < 1.4 ? 'They act' : 'They never stop'),
  },
  bite: {
    name: 'Weight of government',
    note: 'How much the form of rule and its laws matter to a realm',
    say: v => (v === 0 ? 'None' : times(v)),
  },
};
export const GROUPS: { name: string; note: string; dials: Dial[] }[] = [
  {
    name: 'The planet',
    note: 'What it weighs, what it breathes and what it turns around.',
    dials: [
      'form',
      'mass',
      'air',
      'oxygen',
      'warmth',
      'tilt',
      'day',
      'year',
      'moons',
      'suns',
      'star',
      'shield',
    ],
  },
  {
    name: 'The land',
    note: 'Coasts, mountains, rivers and weather.',
    dials: ['continents', 'islands', 'sea', 'coast', 'mountains', 'rough', 'rivers', 'rain', 'desert', 'ice'],
  },
  {
    name: PAGE.underGround,
    note: 'What can be dug up. Everything made of it waits for it.',
    dials: ['copper', 'iron', 'gold', 'silver', 'gems', 'stone', 'salt', 'coal', 'oil', 'soil', 'mana'],
  },
  {
    name: 'What lives there',
    note: 'Plants, animals, and things that are neither.',
    dials: ['abundance', 'wildness', 'mounts', 'monsters', 'plants', 'beasts', 'thinkers'],
  },
  {
    name: 'The first peoples',
    note: 'Who is there when the first fields are ploughed.',
    dials: ['peoples', 'spread', 'start', 'temper', 'wits', 'life', 'births'],
  },
  { name: 'How they are ruled', note: 'Governments, laws and gods.', dials: ['reform', 'bite', 'gods'] },
  {
    name: 'Fate',
    note: 'What nobody asked for.',
    dials: ['disasters', 'plague', 'volcanoes', 'luck', 'heights', 'ashes', 'lean'],
  },
];

export const say = (k: Dial, v: number) => (LINES[k].say ?? times)(v);

/** The slider runs from 0 to 1 with the usual value in the middle, unless that value is an end of the range. */
export function toSlide(k: Dial, v: number): number {
  const [lo, hi, usual] = DIALS[k];
  if (LINES[k].whole || usual === lo || usual === hi) return (v - lo) / (hi - lo);
  return v <= usual ? (0.5 * (v - lo)) / (usual - lo) : 0.5 + (0.5 * (v - usual)) / (hi - usual);
}
export function fromSlide(k: Dial, t: number): number {
  const [lo, hi, usual] = DIALS[k];
  if (LINES[k].whole) return Math.round(lo + t * (hi - lo));
  const v =
    usual === lo || usual === hi
      ? lo + t * (hi - lo)
      : t <= 0.5
        ? lo + 2 * t * (usual - lo)
        : usual + 2 * (t - 0.5) * (hi - usual);
  return +v.toPrecision(3);
}
