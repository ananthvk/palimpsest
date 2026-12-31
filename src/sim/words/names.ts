// Names of things that several places have to agree on: the table that makes the thing, and whoever draws or lists it.
import type { Toll } from '../beastmind';
import type { Gov } from '../types';

/** The plain name of each kind of rule. The finer ones are in forms.ts. */
export const RULE_NAMES: Record<Gov, string> = {
  tribe: 'Tribal confederacy',
  'city-state': 'City-state',
  chiefdom: 'Chiefdom',
  kingdom: 'Kingdom',
  empire: 'Empire',
  republic: 'Republic',
  theocracy: 'Theocracy',
  horde: 'Horde',
  nation: 'Nation-state',
  union: 'Union of republics',
};

export const NAME = {
  firstAge: 'The Age of First Fields',
  olderThanMemory: 'Older than memory',
  fallingStar: 'Falling star',
  turnHearts: 'Turn hearts',
  sunAndGardens: 'Sun and gardens',
  starDrives: 'Star drives',
  orbit: 'Cities in orbit',
  whoOwnsLand: 'Who owns the land',
} as const;

/** Great works. The table in wonders.ts says who builds which, and render/works.ts draws each. */
export const WORK = {
  sunTemple: 'Sun Temple',
  silentCathedral: 'Silent Cathedral',
  goldenDome: 'Golden Dome',
  blackPyramid: 'Black Pyramid',
  stairOfPrayers: 'Stair of Prayers',
  whitePagoda: 'White Pagoda',
  greatLibrary: 'Great Library',
  starTower: 'Star Tower',
  moonObservatory: 'Moon Observatory',
  houseOfQuestions: 'House of Questions',
  hangingTerraces: 'Hanging Terraces',
  gardenOfGlass: 'Garden of Glass',
  thousandFountains: 'Thousand Fountains',
  lighthouse: 'Lighthouse',
  colossus: 'Colossus',
  canalOfKings: 'Canal of Kings',
  hallOfAThousandPillars: 'Hall of a Thousand Pillars',
  labyrinth: 'Labyrinth',
  longBridge: 'Long Bridge',
  bronzeGate: 'Bronze Gate',
  tombOfKings: 'Tomb of Kings',
} as const;

/** What a beast wants for leaving a realm alone. */
export const ASKS: Record<Toll, string> = {
  gold: 'its weight in gold, every year',
  lives: 'one young person, every spring',
  herds: 'the best of the herds, every autumn',
  company: 'a singer to keep it company, every winter',
};
