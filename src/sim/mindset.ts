// How a kind lives together: who leads, what a family is, how it makes war, what a city is to it. Every row is one line
// to read and a few numbers that make the line true in the simulation. A kind draws one row from each table, so habits
// combine freely, and `fits` keeps a stone from hatching.
import { rnd, wpick, type HasRng } from './rng';
import { noLean, type Lean, type Mind, type Unit } from './race';

interface Row {
  key: string;
  s: string;
  /** Which sorts of being can live like this. */ fits: Unit[];
}
interface Leader extends Row {
  lean: Partial<Lean>;
  /** Civil wars over an empty seat, and reach of orders. */ feud: number;
  order: number;
}
interface Family extends Row {
  breed: number;
  learn: number;
}
interface War extends Row {
  might: number;
  guard: number;
}
interface City extends Row {
  town: number;
  digs?: boolean;
  flies?: boolean;
}
const BODIES: Unit[] = ['person', 'herd', 'pack', 'flock', 'school'];

export const LEADERS: Leader[] = [
  {
    key: 'blood',
    s: 'The seat goes from parent to child, and so do the grudges',
    fits: BODIES,
    lean: { crown: 1 },
    feud: 1,
    order: 1.05,
  },
  {
    key: 'oldest',
    s: 'The oldest leads, which makes it dangerous to be the second oldest',
    fits: ['person', 'herd', 'stone', 'grove', 'jelly', 'school'],
    lean: { elder: 1, council: 0.3 },
    feud: 0.5,
    order: 1,
  },
  {
    key: 'strongest',
    s: 'Whoever cannot be pushed over leads. This is tested often',
    fits: ['person', 'herd', 'pack', 'flock', 'stone'],
    lean: { sword: 1, crown: 0.3 },
    feud: 1.7,
    order: 1.1,
  },
  {
    key: 'vote',
    s: 'Everyone who turns up may choose the leader. Not everyone is told the day',
    fits: ['person', 'herd', 'flock', 'school', 'grove'],
    lean: { council: 1 },
    feud: 0.7,
    order: 0.98,
  },
  {
    key: 'dream',
    s: 'Somebody dreams of leading, and if enough others had the same dream, it is settled',
    fits: [...BODIES, 'jelly', 'web', 'grove'],
    lean: { faith: 1, elder: 0.2 },
    feud: 0.9,
    order: 1,
  },
  {
    key: 'mother',
    s: 'There is one mother and everyone is her child. Nobody has thought of another way',
    fits: ['hive', 'swarm', 'pack'],
    lean: { swarm: 1, crown: 0.6 },
    feud: 0.35,
    order: 1.2,
  },
  {
    key: 'nobody',
    s: 'Nobody leads. A thing is decided when no one is against it any more. Strangers are shown whoever stands nearest',
    fits: ['web', 'swarm', 'grove', 'school', 'herd', 'stone'],
    lean: { none: 1, council: 0.4 },
    feud: 0.25,
    order: 0.86,
  },
  {
    key: 'nine',
    s: "Nine lead together and finish one another's sentences. One of them does the talking",
    fits: ['person', 'hive', 'web', 'flock', 'jelly', 'school'],
    lean: { council: 0.7, elder: 0.6 },
    feud: 0.6,
    order: 1,
  },
  {
    key: 'maker',
    s: 'Whoever made the finest thing leads, until someone makes a finer one',
    fits: ['person', 'hive', 'stone', 'jelly'],
    lean: { council: 0.5, sword: 0.2 },
    feud: 0.9,
    order: 0.96,
  },
  {
    key: 'debt',
    s: 'Whoever is owed the most favours leads. Gifts are given with great care',
    fits: ['person', 'pack', 'herd', 'school'],
    lean: { crown: 0.5, council: 0.5 },
    feud: 1,
    order: 1.02,
  },
];
export const FAMILIES: Family[] = [
  { key: 'pair', s: 'Two raise their young together, and argue about how', fits: BODIES, breed: 1, learn: 1 },
  {
    key: 'clan',
    s: 'A family is everyone under one roof, and the roofs are long',
    fits: ['person', 'pack', 'herd'],
    breed: 1.08,
    learn: 0.95,
  },
  {
    key: 'three',
    s: 'It takes three to make a family, and all three have to agree on the name',
    fits: ['person', 'flock', 'school', 'jelly'],
    breed: 0.88,
    learn: 1.12,
  },
  {
    key: 'all',
    s: 'The young belong to everyone. Few know whose they were',
    fits: ['person', 'herd', 'flock', 'hive', 'school', 'swarm'],
    breed: 1.05,
    learn: 1.1,
  },
  {
    key: 'brood',
    s: 'Eggs are laid by the hundred. The first to hatch gets the best of everything',
    fits: ['hive', 'swarm', 'school', 'pack', 'flock'],
    breed: 1.35,
    learn: 0.9,
  },
  {
    key: 'bud',
    s: 'One grows until it is two, and both remember everything the one did',
    fits: ['jelly', 'web', 'stone', 'swarm'],
    breed: 0.9,
    learn: 1.25,
  },
  {
    key: 'spore',
    s: 'The young are given to the wind. Those who come back are family',
    fits: ['web', 'grove'],
    breed: 1.25,
    learn: 0.9,
  },
  {
    key: 'graft',
    s: 'Families are grafted. A branch may belong to four of them',
    fits: ['grove'],
    breed: 0.95,
    learn: 1.15,
  },
  {
    key: 'carve',
    s: 'A young one is broken off an old one, and shaped for a century before it speaks',
    fits: ['stone'],
    breed: 0.85,
    learn: 1.1,
  },
];
export const WARS: War[] = [
  {
    key: 'charge',
    s: 'War is one long run at the enemy, with shouting',
    fits: ['person', 'herd', 'pack'],
    might: 1.14,
    guard: 0.9,
  },
  {
    key: 'ambush',
    s: 'War is patience. The enemy hears nothing, and then a great deal',
    fits: ['person', 'pack', 'web', 'swarm', 'grove', 'school'],
    might: 0.98,
    guard: 1.18,
  },
  {
    key: 'wall',
    s: 'War is standing in line and not moving. It is harder than it sounds',
    fits: ['person', 'herd', 'stone', 'hive'],
    might: 0.92,
    guard: 1.28,
  },
  {
    key: 'duel',
    s: 'Two champions fight first. If either side dislikes the result, everyone else does too',
    fits: ['person', 'pack', 'flock', 'herd'],
    might: 1.04,
    guard: 1,
  },
  {
    key: 'hunger',
    s: 'War is closing the roads and waiting. They bring something to read',
    fits: ['person', 'web', 'grove', 'stone', 'jelly'],
    might: 1,
    guard: 1.08,
  },
  {
    key: 'flood',
    s: 'War is all of them at once. The dead are stepped over and not discussed',
    fits: ['hive', 'swarm', 'pack', 'person'],
    might: 1.18,
    guard: 0.88,
  },
  {
    key: 'above',
    s: 'War comes out of the sky at first light and is gone by breakfast',
    fits: ['flock', 'swarm'],
    might: 1.12,
    guard: 0.96,
  },
  {
    key: 'refuse',
    s: 'War is a thing that happens to them. They shut everything and wait for it to finish',
    fits: ['grove', 'stone', 'jelly', 'school', 'herd', 'web'],
    might: 0.74,
    guard: 1.42,
  },
];
export const CITIES: City[] = [
  { key: 'market', s: 'A city is a market that grew walls', fits: ['person', 'pack', 'school'], town: 1.05 },
  {
    key: 'hall',
    s: 'A city is a hall cut deeper every year. The best addresses are at the bottom',
    fits: ['person', 'hive', 'stone', 'pack'],
    town: 1.05,
    digs: true,
  },
  {
    key: 'grove',
    s: 'A city is grown, not built. Moving a street takes forty years',
    fits: ['person', 'grove', 'web', 'swarm'],
    town: 0.9,
  },
  {
    key: 'roost',
    s: 'A city starts at the top of something high. Visitors complain about the stairs',
    fits: ['flock', 'swarm'],
    town: 0.95,
    flies: true,
  },
  {
    key: 'camp',
    s: 'A city is wherever enough of them stopped, and could stop again elsewhere',
    fits: ['person', 'herd', 'pack', 'flock'],
    town: 0.78,
  },
  {
    key: 'reef',
    s: 'A city stands with its feet in the water, built on the houses of the dead',
    fits: ['school', 'jelly', 'person'],
    town: 1,
  },
  {
    key: 'body',
    s: 'A city is one of them. The streets are aware of you',
    fits: ['web', 'swarm', 'jelly'],
    town: 1.2,
  },
  {
    key: 'nest',
    s: 'A city is one house with ten thousand rooms and no signs',
    fits: ['hive', 'flock'],
    town: 1.3,
  },
  {
    key: 'circle',
    s: 'A city is a ring where they stand together. The buildings are for guests',
    fits: ['stone', 'grove', 'herd'],
    town: 0.8,
  },
];
export const UNITS: Record<Unit, string> = {
  person: 'One body, one mind, and one opinion about most things',
  herd: 'One body each, though they feel unwell if fewer than forty are in sight',
  pack: 'One body each, and a place in the order that all the others know',
  flock: 'One body each, and a common mind when they turn in the air',
  hive: 'Thousands of small bodies share a will. A single one of them is a finger, not a person',
  swarm: 'One person is a cloud of tiny bodies. Lose a few and it forgets a word',
  web: 'One mind in threads under a whole valley. What stands above ground is only its face',
  grove: 'One body each, rooted at night. A thought takes an afternoon',
  stone: 'One body each, warm when thinking. It thinks slowly and does not change its mind',
  school: 'One body each, at the edge of land and water, never far from the others',
  jelly: 'One soft body with no middle. It thinks with all of itself',
};
export interface Habit {
  mind: Mind;
  lean: Lean;
  feud: number;
  order: number;
  breed: number;
  learn: number;
  might: number;
  guard: number;
  town: number;
  digs: boolean;
  flies: boolean;
}
/** Draws one row from each table. `taste` names rows this kind is more likely to live by. */
export function habit(
  g: HasRng,
  unit: Unit,
  taste: string[] = [],
  can: { digs?: boolean; flies?: boolean } = {},
): Habit {
  const from = <T extends Row>(rows: T[]): T =>
    wpick(
      g,
      rows.filter(r => r.fits.includes(unit)),
      r => (taste.includes(r.key) ? 6 : 1),
    )!;
  const L = from(LEADERS);
  const F = from(FAMILIES);
  const W = from(WARS);
  const C = from(CITIES.filter(c => can.digs !== false || !c.digs));
  const lean = noLean();
  for (const k of Object.keys(lean) as (keyof Lean)[]) {
    lean[k] = Math.min(1, (L.lean[k] ?? 0) * 0.85 + rnd(g) * 0.15);
  }
  return {
    mind: {
      unit,
      one: UNITS[unit],
      leader: L.s,
      family: F.s,
      war: W.s,
      city: C.s,
      keys: { leader: L.key, family: F.key, war: W.key, city: C.key },
    },
    lean,
    feud: L.feud,
    order: L.order,
    breed: F.breed,
    learn: F.learn,
    might: W.might,
    guard: W.guard,
    town: C.town,
    digs: !!C.digs || !!can.digs,
    flies: !!C.flies || !!can.flies,
  };
}
