// Every kind of calamity, one entry each. Where it can strike follows from the ground, the sea and the sky, never from a
// date. Made worlds have some that our own planet is spared, and each of them invents a few more, see invented.ts.
import { NAME } from '../words/names';
import { clamp } from '../dmath';
import { TK } from '../tech';
import { heavensOf } from '../sky';
import type { TaleKind } from '../tales';
import type { StaticMap } from '../terrain';
import type { World } from '../types';

export interface Harm {
  /** Share of the people lost at the heart of it. */ people: number;
  /** Of what they built. */ works: number;
  /** Of the harvest. Below 0 means a better one afterwards. */ harvest: number;
  /** How much angrier it leaves them. */ unrest: number;
}
export interface Calamity {
  name: string;
  /** Chances a year, somewhere in the world. */ often: number;
  /** How likely a place is to suffer it, 0 to 1. */ risk: (m: StaticMap, i: number, w: World) => number;
  /** In provinces, least and most. */ reach: [number, number];
  harm: Harm;
  /** A skill that softens it, and what a town that has been hit once builds against it. */ skill?: number;
  guard?: string;
  tale?: TaleKind;
  /** Only in worlds of this sort. */ only?: 'magic' | 'made';
  says: (at: string) => string[];
}
const flat = (m: StaticMap, i: number) => clamp(1.6 - m.rough[i] * 0.4);
const river = (m: StaticMap, i: number) => clamp((m.flux[i] - 12) / 60);
/** The steepest step down to a neighbour. */
const steep = (m: StaticMap, i: number) => {
  let most = 0;
  for (let d = 0; d < 8; d++) {
    const j = m.nb[i * 8 + d];
    if (j >= 0) most = Math.max(most, Math.abs(m.elev[i] - m.elev[j]));
  }
  return clamp(most * 2.2);
};
/** Does the ground break close to the sea? */
const drowned = (m: StaticMap, i: number) => {
  if (!m.coast[i]) return 0;
  let most = 0;
  for (let d = 0; d < 8; d++) {
    const j = m.nb[i * 8 + d];
    if (j >= 0) most = Math.max(most, m.fault[j]);
  }
  return most;
};

export const CALAMITIES: Record<string, Calamity> = {
  flood: {
    name: 'Flood',
    often: 0.12,
    risk: (m, i, w) =>
      river(m, i) * flat(m, i) * clamp(0.6 + m.moist[i] + w.warm * 4 + 0.8 * (w.bed?.[i] ?? 0)),
    reach: [2, 5],
    harm: { people: 0.12, works: 0.25, harvest: -0.15, unrest: 0.08 },
    skill: TK.irrigation,
    guard: 'banks along the river',
    tale: 'flood',
    says: at => [
      `The river comes over its banks at ${at} and stays for a month. The mud it leaves is very good mud`,
      `${at} wakes up with fish in the streets. What was built on the low ground is now on the sea bed`,
      `Rain in the hills, and four days later a wall of brown water at ${at}`,
      `The river at ${at} takes the mill, considers, and comes back for the miller’s cow`,
      `The people of ${at} spend nine nights on their roofs, and learn a lot about their neighbours`,
      `The water at ${at} rises a hand an hour. It has all the time in the world, and the houses do not`,
      `The bank gives way above ${at} at night. By morning the temple is an island`,
      `Cows float past ${at}, and then a haystack with a dog on it, and then the first roofs`,
      `The people of ${at} had marked how high the last flood came. This one covers the mark, and the post`,
      `The snow in the hills melts in one week, and all of it comes through ${at}`,
      `They ring every bell in ${at}, and then the towers stand in the water too and it is quiet`,
      `The fields around ${at} are a lake. In spring they will be the best fields for days around, for whoever is left`,
      `The river at ${at} comes in by the front door and goes out by the back, and takes the kitchen`,
      `For three days nobody at ${at} can say where the river is. It is everywhere`,
      `At ${at} the graves open and the dead go down the river ahead of the living`,
      `Boats are rowed through the market of ${at}, from window to window, with bread`,
    ],
  },
  gale: {
    name: 'Great storm',
    often: 0.09,
    risk: (m, i) => (m.coast[i] ? clamp((m.temp[i] - 0.45) * 2) * 0.9 + 0.1 : 0),
    reach: [2, 4],
    harm: { people: 0.05, works: 0.3, harvest: 0.3, unrest: 0.05 },
    guard: 'storm walls and low roofs',
    tale: 'storm',
    says: at => [
      `A storm walks up from the sea and takes the roofs of ${at} with it, and some of the walls`,
      `For one hour the wind at ${at} stops, and people come out to look. It was the middle of the storm`,
      `Boats are found in the orchards of ${at}, and an orchard in the harbour`,
      `The wind at ${at} blows for three days, and on the fourth there is nothing left for it to move`,
      `At ${at} it rains upward for an hour. Then the harbour wall goes`,
      `The roof of the largest barn of ${at} is seen passing over the market, quite high, in good condition`,
      `They tie down the boats at ${at}, then the carts, then the children`,
    ],
  },
  wave: {
    name: 'Great wave',
    often: 0.05,
    risk: (m, i) => clamp(drowned(m, i) * 1.3 - 0.25),
    reach: [1, 3],
    harm: { people: 0.35, works: 0.5, harvest: 0.3, unrest: 0.12 },
    guard: 'a watchtower and a rule about high ground',
    tale: 'wave',
    says: at => [
      `The sea goes out at ${at}, further than anyone has seen, and children run after it. Then it comes back`,
      `A wave as high as the temple breaks over ${at}. The bells ring under the water for a while`,
      `The fishermen of ${at} feel the sea lift them a little, far out, and think nothing of it. There is no harbour when they come home`,
      `The birds of ${at} go inland all at once. An hour later the sea does too`,
    ],
  },
  slide: {
    name: 'Landslide',
    often: 0.07,
    risk: (m, i) => steep(m, i) * clamp(m.moist[i] + 0.2) * (1 - 0.6 * m.trees[i]),
    reach: [1, 1],
    harm: { people: 0.2, works: 0.3, harvest: 0.2, unrest: 0.04 },
    guard: 'trees on the slope above, by law',
    says: at => [
      `After nine days of rain the hillside above ${at} sits down on it`,
      `The trees above ${at} had been sold for timber. This spring the slope they held comes down`,
    ],
  },
  avalanche: {
    name: 'Avalanche',
    often: 0.04,
    risk: (m, i) => steep(m, i) * clamp((0.38 - m.temp[i]) * 5),
    reach: [1, 1],
    harm: { people: 0.15, works: 0.2, harvest: 0, unrest: 0.02 },
    says: at => [`Somebody shouts in the wrong place near ${at}, and the mountain answers with all its snow`],
  },
  winter: {
    name: 'Killing winter',
    often: 0.05,
    risk: (m, i, w) => clamp((0.56 - m.temp[i] - w.warm * 2) * 4) * clamp(m.temp[i] * 6 - 0.6),
    reach: [5, 11],
    harm: { people: 0.045, works: 0, harvest: 0.35, unrest: 0.06 },
    skill: TK.steam,
    guard: 'a store of wood that nobody may touch before midwinter',
    tale: 'cold',
    says: at => [
      `The winter at ${at} forgets to end. In the sixth month they begin on the furniture`,
      `Birds fall out of the air near ${at}, and wolves come in to sit by the bakery`,
    ],
  },
  heat: {
    name: 'Great heat',
    often: 0.04,
    risk: (m, i, w) => clamp((m.temp[i] + w.warm * 2 - 0.72) * 4) * clamp(1.1 - m.moist[i]),
    reach: [4, 9],
    harm: { people: 0.04, works: 0, harvest: 0.4, unrest: 0.08 },
    skill: TK.electric,
    guard: 'deep wells and covered streets',
    says: at => [
      `The heat stands over ${at} for forty days. The wells go down, and tempers go up`,
      `Candles bend over in the windows of ${at}. The old are the first to go`,
      `In ${at} the dogs lie in the fountains, and nobody sends them away`,
      `It does not cool down at night any more in ${at}. People carry their beds onto the roofs, and the old are not carried down again`,
      `The river at ${at} can be crossed in shoes. On its bed stands a stone that says: if you can read me, weep`,
    ],
  },
  locusts: {
    name: 'Locusts',
    often: 0.06,
    risk: (m, i) => m.graze[i] * clamp((m.temp[i] - 0.45) * 3) * clamp(1.1 - m.moist[i] * 1.4),
    reach: [4, 9],
    harm: { people: 0.02, works: 0, harvest: 0.55, unrest: 0.1 },
    skill: TK.flight,
    tale: 'locusts',
    says: at => [
      `A brown cloud lands near ${at} and eats. When it leaves, it leaves the stones`,
      `At noon it gets dark near ${at}, and the dark has wings. The fields are bare before anybody has found a drum to beat`,
      `They come down on ${at} like rain and sound like fire. Afterwards even the broom handles have been gnawed`,
      `Near ${at} the crop was the best in memory for eleven days. Then came the locusts`,
      `Locusts at ${at}. They eat the wheat, the thatch and a hat. After a week the people eat the locusts`,
    ],
  },
  blight: {
    name: 'Blight',
    often: 0.05,
    // The same crop on every field is one long table for whatever eats it.
    risk: (m, i, w) => clamp(m.fert[i] - 0.4) * clamp(w.pop[i] / 25) * clamp(m.moist[i] * 1.6),
    reach: [4, 9],
    harm: { people: 0.03, works: 0, harvest: 0.5, unrest: 0.12 },
    skill: TK.science,
    guard: 'three kinds of grain where there was one',
    says: at => [
      `The crop around ${at} turns black in one wet week. They had planted the same seed everywhere, because it was the best`,
      `Something small has found the fields of ${at}. The stores smell of it, and the ships leave full of people`,
    ],
  },
  murrain: {
    name: 'Cattle plague',
    often: 0.04,
    risk: (m, i, w) => m.graze[i] * clamp(w.pop[i] / 6),
    reach: [4, 10],
    harm: { people: 0.02, works: 0, harvest: 0.35, unrest: 0.06 },
    skill: TK.medicine,
    says: at => [
      `The herds near ${at} lie down and do not get up. The richest families are poor by summer`,
      `A trader brings one cheap cow to ${at}. By harvest there is not one left to milk`,
      `In the villages near ${at} the pits are dug with spades, because nothing is left to pull a plough`,
      `The byres around ${at} are quiet. Children ask where everybody is`,
      `Every animal with horns dies around ${at}. People pull the ploughs themselves`,
    ],
  },
  fire: {
    name: 'Wildfire',
    often: 0.1,
    risk: (m, i, w) => m.tinder[i] * clamp(1.2 - m.moist[i] * 1.5 + w.warm * 3),
    reach: [2, 5],
    harm: { people: 0.03, works: 0.25, harvest: 0.25, unrest: 0.03 },
    guard: 'a bare strip round the town',
    tale: 'fire',
    says: at => [
      `The hills burn round ${at}, and it is dark at noon`,
      `Deer run through the streets of ${at} ahead of the smoke`,
      `The wind turns, and the fire near ${at} turns with it. People stand in the river up to the neck and watch`,
      `Ash falls round ${at} like the first snow, and it is warm`,
      `Someone near ${at} burns a little rubbish in a dry wind. By evening it is visible from three countries`,
    ],
  },
  sand: {
    name: 'Sandstorm',
    often: 0.05,
    risk: (m, i) => clamp((0.24 - m.moist[i]) * 7) * clamp((m.temp[i] - 0.4) * 3),
    reach: [3, 7],
    harm: { people: 0.03, works: 0.15, harvest: 0.25, unrest: 0.02 },
    says: at => [
      `The desert gets up and walks through ${at}. When it has passed, the doors open inwards or not at all`,
    ],
  },
  poison: {
    name: 'Breath of the ground',
    often: 0.015,
    risk: (m, i) => clamp(m.fault[i] - 0.4) * river(m, i),
    reach: [1, 1],
    harm: { people: 0.5, works: 0, harvest: 0, unrest: 0.1 },
    says: at => [
      `A lake near ${at} turns over in the night. In the morning nobody in the valley wakes up, nor the birds`,
    ],
  },
  star: {
    name: NAME.fallingStar,
    often: 0.003,
    risk: () => 1,
    reach: [2, 5],
    harm: { people: 0.4, works: 0.6, harvest: 0.4, unrest: 0.2 },
    tale: 'star',
    says: at => [
      `A star comes down near ${at}. There is a second sun for a moment, and then a hole with a lake in it`,
      `The sky over ${at} opens with a noise that is heard for a week. The iron that lies in the hole is very good`,
    ],
  },
  tide: {
    name: 'Tide of two moons',
    often: 0.06,
    only: 'made',
    risk: (m, i, w) => (m.coast[i] ? flat(m, i) * clamp((heavensOf(w.cfg).moons.length - 1) * 0.5) : 0),
    reach: [2, 5],
    harm: { people: 0.12, works: 0.3, harvest: 0.4, unrest: 0.08 },
    guard: 'houses on legs',
    tale: 'flood',
    says: at => [
      `The moons stand in one line and pull together. The sea comes to ${at}, looks at the upper floors, and leaves in the morning`,
      `All the moons are full at once over ${at}. It is very beautiful, and nobody looks behind them, where the sea is`,
      `The tide at ${at} goes out until ships lie on their sides, and then remembers`,
      `The moons agree for one night. At ${at} the harbour is in the second street by morning, with boats in it`,
    ],
  },
  mana: {
    name: 'Magic coming loose',
    often: 0.07,
    only: 'magic',
    risk: (m, i) => clamp(((m.mana?.[i] ?? 0) - 0.4) * 1.8),
    reach: [2, 5],
    harm: { people: 0.15, works: 0.4, harvest: 0.2, unrest: 0.15 },
    guard: 'copper stakes in the ground',
    says: at => [
      `The magic in the ground at ${at} comes up all at once. For an hour everything that was ever said there is said again, aloud`,
      `A knot in the magic under ${at} bursts. The market lands upside down in a field, with the prices still on`,
      `For one night in ${at} wishes come true, all of them, everybody's, at the same time. It takes a year to clear up`,
      `At ${at} the magic slips. Shadows come loose and are found days later, some streets away`,
      `Something under ${at} is wound too tight and lets go. The clocks run backwards, and so do three streets`,
      `The copper at ${at} sings, then the glass, then the teeth. When it stops there is a hole where the well was`,
    ],
  },
  walkers: {
    name: 'Night of the dead',
    often: 0.03,
    only: 'magic',
    // They get up where the living are not at peace either.
    risk: (m, i, w) => clamp((m.mana?.[i] ?? 0) - 0.2) * clamp(0.2 + w.unrest[i]),
    reach: [2, 4],
    harm: { people: 0.06, works: 0.05, harvest: 0.05, unrest: 0.25 },
    guard: 'a second lock on the graveyard',
    says: at => [
      `The dead of ${at} get up one night and walk home. Most only stand in the kitchen. Some had been murdered, and go elsewhere`,
      `Something knocks at every door in ${at}, politely, from the inside of the graveyard wall outwards`,
    ],
  },
  still: {
    name: 'The hour that repeats',
    often: 0.015,
    only: 'magic',
    risk: (m, i) => clamp(((m.mana?.[i] ?? 0) - 0.3) * 1.4),
    reach: [1, 2],
    harm: { people: 0.02, works: 0, harvest: 0.3, unrest: 0.18 },
    says: at => [
      `${at} has the same afternoon for a year. Travellers wave from the hills. Those inside thought it was a long lunch`,
    ],
  },
};
