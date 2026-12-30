// What towns build, and why. A building is one entry: what it is, what makes people want it, the skill it takes, and what
// it does. Nobody builds a thing because it is on a list. They build it because of what has been happening to them.
import type { R } from '../kinds';

/** What life in a town is like this year. Everything runs from about 0 to 1 unless it says otherwise. */
export interface Life {
  /** Thousands of people. */ pop: number;
  /** How short of each thing it is. */ hunger: number;
  thirst: number;
  cold: number;
  crime: number;
  unrest: number;
  sick: number;
  /** Sewage in the streets. */ filth: number;
  trade: number;
  sea: number;
  river: number;
  /** Ships lost near by. */ wrecks: number;
  war: number;
  /** An enemy land near by. */ border: number;
  faith: number;
  open: number;
  craft: number;
  proud: number;
  /** It is where the ruler sits. */ court: number;
  mana: number;
  wet: number;
  high: number;
  shakes: number;
  fire: number;
  rich: number;
  strangers: number;
  era: number;
}
/** What the buildings of a town add up to. */
export interface Works {
  store: number;
  water: number;
  fuel: number;
  health: number;
  order: number;
  learn: number;
  teachWar: number;
  trade: number;
  craft: number;
  hold: number;
  calm: number;
}
export interface Building {
  name: string;
  /** Said after "because". */ why: string;
  tech?: string;
  /** Outdated by another. */ until?: string;
  need: (l: Life) => number;
  does: Partial<Works>;
  /** Thousands of people before anyone would think of it. */ from: number;
  ore?: R;
}
const b = (
  name: string,
  why: string,
  from: number,
  tech: string | undefined,
  need: Building['need'],
  does: Partial<Works>,
  until?: string,
): Building => ({ name, why, from, tech, need, does, until });

export const BUILDINGS: Record<string, Building> = {
  well: b('a deep well', 'the stream was not enough', 2, undefined, l => l.thirst, { water: 0.4 }),
  cistern: b(
    'a cistern',
    'summers had begun to end in fights over buckets',
    5,
    'masonry',
    l => l.thirst * (1.2 - l.wet),
    { water: 0.7 },
  ),
  aqueduct: b(
    'an aqueduct',
    'the wells ran dry behind so many people',
    20,
    'math',
    l => l.thirst * 1.2 + 0.1 * l.proud,
    { water: 2, health: 0.1 },
  ),
  granary: b(
    'a granary',
    'grain rots, and a bad year comes to every town',
    3,
    'pottery',
    l => 0.38 + l.hunger,
    { store: 0.5 },
  ),
  silos: b(
    'great storehouses',
    'nobody had forgotten the last hungry winter',
    40,
    'masonry',
    l => l.hunger * 1.1,
    { store: 0.6 },
  ),
  lanterns: b(
    'a street of paper lanterns',
    'the ships and the garrison were paid on the same day, and nobody wanted to go to bed alone',
    14,
    'coinage',
    l => 0.35 * l.sea + 0.35 * l.trade + 0.4 * l.war + 0.2 * l.rich - 0.4 * l.faith,
    { trade: 0.25, calm: 0.1, order: -0.15, health: -0.05 },
  ),
  mill: b(
    'a mill',
    'there were more mouths than hands to grind for them',
    6,
    'wheel',
    l => 0.2 + 0.5 * l.river + 0.2 * l.hunger,
    { craft: 0.2, store: 0.1 },
  ),
  woodlot: b('a guarded wood', 'the hills had been cut bare', 8, 'law', l => l.cold, { fuel: 0.7 }),
  charcoal: b(
    'charcoal yards',
    'green wood smokes and the smiths complained',
    6,
    'iron',
    l => l.cold * 0.8 + 0.2 * l.craft,
    { fuel: 0.6, craft: 0.1 },
  ),
  smithy: b(
    'a street of smiths',
    'every farm wanted a blade and every army wanted more',
    4,
    'bronze',
    l => 0.2 + 0.5 * l.craft + 0.3 * l.war,
    { craft: 0.35 },
  ),
  kilns: b('potters’ kilns', 'things break', 3, 'pottery', l => 0.15 + 0.3 * l.craft, {
    craft: 0.15,
    trade: 0.05,
  }),
  foundry: b(
    'a foundry',
    'one smith at a time was no longer fast enough',
    60,
    'steel',
    l => 0.4 * l.craft + 0.4 * l.war,
    { craft: 0.6 },
  ),
  market: b(
    'a covered market',
    'the stalls had filled the only street',
    5,
    undefined,
    l => 0.2 + 0.7 * l.trade,
    { trade: 0.3 },
  ),
  harbour: b(
    'a stone harbour',
    'boats were waiting three days to unload',
    6,
    'boats',
    l => l.sea * (0.35 + 0.6 * l.trade),
    { trade: 0.45 },
  ),
  lighthouse: b(
    'a lighthouse',
    'too many ships had not come home',
    6,
    'masonry',
    l => l.sea * l.wrecks * 1.6,
    { trade: 0.25 },
  ),
  inn: b(
    'an inn for travellers',
    'strangers kept sleeping in the temple',
    4,
    undefined,
    l => 0.45 * l.trade + 0.3 * l.strangers,
    { trade: 0.12, calm: 0.05 },
  ),
  exchange: b(
    'an exchange',
    'merchants were shouting prices at each other in the rain',
    50,
    'banking',
    l => 0.7 * l.trade * l.rich,
    { trade: 0.5 },
  ),
  baths: b(
    'public baths',
    'the whole town had begun to smell of itself',
    12,
    'masonry',
    l => 0.35 * l.wet + 0.35 * l.proud + 0.3 * l.sick,
    { health: 0.35, calm: 0.15 },
  ),
  drains: b(
    'drains under the streets',
    'fever kept coming up from the gutters',
    25,
    'masonry',
    l => l.sick * 0.7 + l.filth * 0.8,
    { health: 0.6 },
  ),
  healers: b(
    'a house of healers',
    'the sick were lying in doorways',
    10,
    'philosophy',
    l => 0.8 * l.sick + 0.2 * l.faith,
    { health: 0.4 },
    'medicine',
  ),
  hospital: b(
    'a hospital',
    'somebody had started counting who died of what',
    30,
    'medicine',
    l => 0.5 + 0.5 * l.sick,
    { health: 1 },
  ),
  school: b('a school', 'nobody could find a clerk who could read', 6, 'writing', l => 0.2 + 0.45 * l.open, {
    learn: 0.35,
  }),
  library: b(
    'a library',
    'the old people who knew things kept dying',
    15,
    'writing',
    l => 0.15 + 0.4 * l.open + 0.25 * l.proud,
    { learn: 0.45 },
  ),
  university: b(
    'a university',
    'the teachers wanted somebody to argue with',
    25,
    'universities',
    l => 0.3 + 0.5 * l.open,
    { learn: 0.9, trade: 0.05 },
  ),
  laboratory: b('laboratories', 'guessing had become embarrassing', 120, 'science', l => 0.4 + 0.4 * l.open, {
    learn: 1.1,
  }),
  warschool: b(
    'a school of war',
    'the last war had been lost by brave people',
    10,
    'law',
    l => 0.55 * l.war + 0.35 * l.border,
    { teachWar: 1 },
  ),
  wall: b(
    'a wall',
    'the neighbours had been seen counting the houses',
    4,
    'masonry',
    l => 0.5 * l.border + 0.6 * l.war,
    { hold: 0.35, calm: 0.05 },
    'rifles',
  ),
  barracks: b(
    'barracks',
    'soldiers and daughters were living under the same roofs',
    10,
    'bronze',
    l => 0.5 * l.war + 0.25 * l.border + 0.2 * l.court,
    { hold: 0.15, order: 0.15 },
  ),
  watch: b('a watch house', 'things went missing after dark', 8, 'law', l => l.crime, { order: 0.45 }),
  prison: b(
    'a prison',
    'there were more thieves than stocks to put them in',
    20,
    'law',
    l => l.crime * 1.1 - 0.1,
    { order: 0.45, calm: -0.05 },
  ),
  court: b(
    'a courthouse',
    'every quarrel was ending in a fire',
    10,
    'law',
    l => 0.4 * l.crime + 0.4 * l.unrest,
    { order: 0.3, calm: 0.15 },
  ),
  almshouse: b(
    'an almshouse',
    'there were children asleep on the temple steps',
    15,
    'philosophy',
    l => 0.6 * l.hunger + 0.35 * l.faith,
    { calm: 0.25, order: 0.15 },
  ),
  theatre: b(
    'a theatre',
    'people were bored, which had ended badly before',
    15,
    'philosophy',
    l => 0.3 * l.proud + 0.4 * l.unrest + 0.2 * l.rich,
    { calm: 0.3 },
  ),
  arena: b(
    'an arena',
    'a crowd that shouts at a fight is not shouting at the palace',
    30,
    'masonry',
    l => 0.5 * l.unrest + 0.3 * l.war,
    { calm: 0.35 },
  ),
  gardens: b(
    'gardens',
    'nobody could remember the last tree',
    30,
    'philosophy',
    l => 0.35 * l.rich + 0.25 * l.proud,
    { calm: 0.2, health: 0.1 },
  ),
  bridge: b(
    'a stone bridge',
    'the ferry had sunk again',
    6,
    'masonry',
    l => l.river * (0.3 + 0.4 * l.trade),
    { trade: 0.2 },
  ),
  firewatch: b('a fire watch', 'half the town had burned in one night', 12, 'law', l => l.fire, {
    health: 0.05,
    order: 0.1,
  }),
  braces: b('houses that sway', 'the ground could not be trusted', 8, 'masonry', l => l.shakes, {
    calm: 0.05,
  }),
  cloister: b(
    'a cloister',
    'some people wanted to be left alone with the question',
    6,
    'writing',
    l => 0.7 * l.faith - 0.15,
    { learn: 0.25, calm: 0.1 },
  ),
  chimneys: b(
    'works with tall chimneys',
    'the hands were there, and so was the coal',
    60,
    'steam',
    l => 0.35 + 0.4 * l.craft,
    { craft: 1, health: -0.15 },
  ),
  station: b(
    'a railway station',
    'everybody was suddenly going somewhere',
    40,
    'railways',
    l => 0.5 + 0.3 * l.trade,
    { trade: 0.6 },
  ),
  powerhouse: b('a power house', 'the lamps were lit by hand, one by one', 60, 'electric', () => 0.6, {
    fuel: 1,
    craft: 0.4,
  }),
  airfield: b('an airfield', 'the sea had become a waste of time', 150, 'flight', l => 0.4 + 0.3 * l.trade, {
    trade: 0.5,
  }),
  exchanges: b(
    'halls of computers',
    'nobody could add up the city by hand',
    200,
    'computers',
    l => 0.5 + 0.2 * l.rich,
    { learn: 0.8, trade: 0.4 },
  ),
  farms: b(
    'farms stacked in towers',
    'the fields were too far away for so many people',
    400,
    'electric',
    l => l.hunger * 1.2,
    { store: 1 },
  ),
  circle: b('a warded circle', 'the air had begun to hum at night', 5, 'sight', l => l.mana * 0.9, {
    learn: 0.3,
    calm: 0.1,
  }),
  spire: b(
    'a spire for those with the gift',
    'it is safer when they all live in one place',
    20,
    'wards',
    l => 0.3 + 0.6 * l.mana,
    { learn: 0.6, hold: 0.2 },
  ),
};
export type BuildingKey = keyof typeof BUILDINGS;
