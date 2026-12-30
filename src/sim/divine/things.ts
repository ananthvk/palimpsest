// What people live with, and end up talking to: a mountain that smokes, bees, a stone that fell from the sky. Each entry
// says where such a thing is found, how much it makes people think of it, and what a god that came out of it would be a
// god of. Which of them the world prays to follows from its land and its peoples. To add one, add an entry.
import { know } from '../core';
import { clamp } from '../dmath';
import { B } from '../kinds';
import { hash } from '../rng';
import { TK } from '../tech';
import type { Beast } from '../life';
import type { World } from '../types';
import type { AuthKey } from './authority';

interface Body {
  /** What people see coming. */ name: string;
  might: number;
  comes: (n: string, p: string, foe: string) => string[];
}
export interface Thing {
  /** What it is, for the page of a god: “a river”. WHAT is the creature, where the world has its own. */ name: string;
  auth: (w: World, i: number) => AuthKey[];
  /** How likely people who live here are to begin, from 0 to 1. */ pull: (w: World, i: number) => number;
  /** NAME is what they call it, TOWN the nearest town, WHAT the creature. */ first: string;
  /** The day it turns out to be a god. */ rises: string;
  /** In worlds with creatures of their own, only a creature like this will do. */ like?: (
    b: Beast,
  ) => boolean;
  /** Told when it is gone from the place it came from, and with it the god. */ gone?: [
    (w: World, i: number) => boolean,
    string,
  ];
  /** Set for what can leave its place and join an army. */ body?: Body;
}
const biome = (w: World, i: number, ...b: number[]) => b.includes(w.m.biome[i]);
const warm = (w: World, i: number) => clamp((w.m.temp[i] - 0.35) * 2);
const town = (w: World, i: number) => (w.city[i] ? w.cities[w.city[i]] : null);
const swarm = (name: string, sound: string): Body => ({
  name,
  might: 0.4,
  comes: (n, p, foe) => [
    `The air over the army of ${foe} begins to ${sound}. It is ${n}, and there is no part of it that one could hit. ${p} waits with its mouth shut`,
    `${foe} finds its tents, its bread and its horses covered with ${n}. ${p} has not even sent anybody yet`,
  ],
});
const pack = (name: string): Body => ({
  name,
  might: 0.5,
  comes: (n, p, foe) => [
    `Eyes are counted round the camp of ${foe}, and somebody stops at four hundred. ${n} has come to help ${p}`,
    `${n} runs beside the riders of ${p}, on both sides of the road, and does not get tired. The horses have decided not to look`,
  ],
});
export const THINGS = {
  mountain: {
    name: 'a mountain',
    auth: () => ['mountain', 'sky', 'memory'],
    pull: (w, i) => (biome(w, i, B.Mountain) && w.m.elev[i] > 0.6 ? 0.6 : 0),
    first: 'The mountain above TOWN is called NAME, and nobody climbs the last part of it',
    rises:
      'The mountain above TOWN says its own name. It is NAME, and it would like to discuss the last thousand years',
    gone: [(w, i) => !w.m.land[i] || w.m.elev[i] < 0.35, 'when its mountain was levelled'],
  },
  smoke: {
    name: 'a mountain that smokes',
    auth: () => ['fire', 'mountain', 'death'],
    pull: (w, i) => (w.m.elev[i] > 0.42 && w.m.fault[i] > 0.55 ? 0.8 : 0),
    first:
      'The mountain above TOWN clears its throat now and then. It is called NAME, and gets the first loaf of every baking, thrown from a distance',
    rises:
      'The mountain above TOWN stops smoking, and everybody looks up. Then it speaks. Its name is NAME, and it had only been waiting for somebody to finish',
    gone: [(w, i) => !w.m.land[i], 'when its fire met the sea'],
  },
  river: {
    name: 'a river',
    auth: () => ['river', 'harvest', 'trade'],
    pull: (w, i) => (w.m.flux[i] > 60 ? 0.35 + 0.4 * clamp(w.m.flux[i] / 300) : 0),
    first: 'The river at TOWN is called NAME, and is thanked in spring and begged in autumn',
    rises: 'The river at TOWN stands still for one day, and NAME walks out of it',
    gone: [(w, i) => !w.m.land[i] || w.m.flux[i] < 14, 'when its river was gone'],
  },
  spring: {
    name: 'a spring that is always warm',
    auth: () => ['hearth', 'river', 'sickness'],
    pull: (w, i) => (w.m.fault[i] > 0.35 && w.m.moist[i] > 0.35 && w.m.elev[i] < 0.55 ? 0.35 : 0),
    first:
      'There is a spring near TOWN that is warm in the middle of winter. People with bad knees call it NAME, and leave a pin',
    rises:
      'The warm spring near TOWN fills to the brim and does not run over. NAME looks out of it, and asks who has been leaving the pins',
    gone: [(w, i) => !w.m.land[i], 'when its spring went under the sea'],
  },
  grove: {
    name: 'an old wood',
    auth: (w, i) => ['forest', w.m.temp[i] < 0.4 ? 'frost' : 'memory', 'luck'],
    pull: (w, i) => (w.m.trees[i] > 0.72 && w.dev[i] < 0.35 ? 0.35 : 0),
    first: 'There is a wood near TOWN where nobody cuts. They call it NAME, and speak to it',
    rises: 'Every tree in the old wood near TOWN turns its leaves the same way, and NAME speaks out of them',
    gone: [
      (w, i) => !w.m.land[i] || w.m.trees[i] * (1 - 0.8 * w.dev[i]) < 0.12,
      'when the last of its wood was cut',
    ],
    body: {
      name: 'a wood that has got up',
      might: 0.5,
      comes: (n, p, foe) => [
        `The old wood is not where it was in the morning. ${n} has pulled up its roots, and all its trees with it, and is walking towards ${foe}`,
        `Scouts of ${foe} report a forest where the map of ${p} has a field. By the time the report is read it is closer`,
        `Birds without a nest circle over the army of ${p}. Under them walks ${n}, and behind ${n} walks every tree that could get loose. ${foe} has brought ladders, for a siege`,
        `${foe} sends for axes. ${n} has heard that word before, and comes to ${p}’s side of the field faster than a wood should`,
      ],
    },
  },
  sea: {
    name: 'a stretch of sea',
    auth: () => ['sea', 'storm', 'trade'],
    pull: (w, i) => (w.m.coast[i] && w.pop[i] > 3 ? 0.3 : 0),
    first:
      'Before the boats go out at TOWN, something is poured over the side for NAME, who is the sea, or lives in it',
    rises: 'The tide at TOWN goes out and waits. NAME has something to say, and has been practising',
    gone: [(w, i) => !!w.m.land[i] && !w.m.coast[i], 'when its sea dried up'],
  },
  fog: {
    name: 'the fog over a marsh',
    auth: () => ['night', 'sickness', 'dream'],
    pull: (w, i) => (biome(w, i, B.Marsh) ? 0.6 : 0),
    first:
      'The fog over the marsh near TOWN comes up to the last house, stops, and goes back. They call it NAME and leave the shutters open a finger wide, to be polite',
    rises:
      'The fog near TOWN does not stop at the last house. It comes in, sits down, and says that its name is NAME',
    gone: [(w, i) => !w.m.land[i], 'when its marsh became a bay'],
  },
  ice: {
    name: 'a wall of ice',
    auth: () => ['frost', 'memory', 'sky'],
    pull: (w, i) => (biome(w, i, B.Tundra, B.Ice) || w.m.temp[i] < 0.2 ? 0.55 : 0),
    first:
      'The ice near TOWN groans at night, and there are things in it that are not from now. It is called NAME, and nobody spits on it',
    rises:
      'The ice near TOWN opens along a straight line, and somebody very cold steps out. NAME asks which year it is, and is not pleased',
    gone: [(w, i) => !w.m.land[i] || w.m.temp[i] > 0.42, 'when its ice melted'],
  },
  dune: {
    name: 'a dune that sings',
    auth: () => ['sand', 'wind', 'dream'],
    pull: (w, i) => (biome(w, i, B.Desert) ? 0.5 : 0),
    first:
      'One dune near TOWN sings when the wind is right. Nobody camps on it. It is called NAME, and has never sung the same thing twice',
    rises:
      'The dune near TOWN sings with no wind at all, and this time there are words. NAME has been trying to say this for a while',
    gone: [(w, i) => !w.m.land[i], 'when the sea took its sand'],
  },
  cave: {
    name: 'a hole in a hill',
    auth: () => ['lore', 'night', 'hoard'],
    pull: (w, i) => (w.m.elev[i] > 0.3 && w.m.elev[i] < 0.6 ? 0.16 : 0),
    first:
      'There is a hole in the hill above TOWN, and whatever is shouted into it comes back with a word changed. They call it NAME, and ask it things',
    rises:
      'Somebody shouts a question into the hole above TOWN and gets an answer instead. NAME has heard every secret there for generations, and would like a chair',
    gone: [(w, i) => !w.m.land[i], 'when its hill went under the sea'],
  },
  stone: {
    name: 'a stone that fell from the sky',
    auth: () => ['sky', 'craft', 'luck'],
    pull: (w, i) => 0.06 + (w.woes?.worst.some(x => x.k === 'star' && x.c === i) ? 0.9 : 0),
    first:
      'There is a black stone near TOWN that is too heavy for its size, and warm. An old story says that it fell. They call it NAME, and marry in front of it',
    rises:
      'The black stone near TOWN is found standing on its other end. By evening NAME has explained where it is from. Nobody understands, but they are very moved',
    gone: [(w, i) => !w.m.land[i], 'when its stone went under the sea'],
  },
  bees: {
    name: 'WHAT',
    auth: () => ['swarm', 'harvest', 'law'],
    pull: (w, i) => 0.32 * clamp(w.m.fert[i] * 1.4) * (1 - w.m.trees[i] * 0.6) * warm(w, i),
    like: b => !b.sea && b.size < 0.35 && b.herd > 0.45 && b.temper < 0.55,
    first:
      'WHAT have lived in the wall of the oldest house in TOWN since before the house. The family tells them who was born and who died. They call them NAME, as if it were one person',
    rises:
      'WHAT leave the wall in TOWN, hang in the air in the shape of somebody sitting, and speak. It is one person after all, and its name is NAME',
    body: swarm('a great many small things that are one', 'hum'),
  },
  locusts: {
    name: 'WHAT',
    auth: () => ['swarm', 'sand', 'freedom'],
    pull: (w, i) => (biome(w, i, B.Steppe, B.Savanna, B.Desert) ? 0.3 * warm(w, i) : 0) * (1.6 - w.boon[i]),
    like: b => !b.sea && b.size < 0.35 && b.herd > 0.45 && b.temper >= 0.4,
    first:
      'Every few years WHAT come over TOWN like weather, and leave the houses. People have begun to put out a tenth of the field for NAME, with a sign',
    rises:
      'WHAT land near TOWN on everything at once, and eat nothing. They turn their heads. NAME would like to know who put up the signs',
    body: swarm('a cloud that eats', 'rustle'),
  },
  spider: {
    name: 'WHAT',
    auth: () => ['swarm', 'craft', 'luck'],
    pull: (w, i) => 0.14 * warm(w, i) * (town(w, i) ? 1.4 : 0.8),
    like: b => !b.sea && b.size < 0.3 && b.herd < 0.4,
    first:
      'Weavers in TOWN will not kill WHAT. The best pattern they have was copied from a corner of the workshop, and the corner is called NAME',
    rises:
      'Every thread in TOWN is pulled at once, gently. In the corner of the workshop NAME clears its throat, and mentions the matter of the pattern',
  },
  crows: {
    name: 'WHAT',
    auth: () => ['death', 'lore', 'wind'],
    pull: (w, i) => 0.1 + (w.occ[i] ? 0.35 : 0) + (w.battles.includes(i) ? 0.7 : 0),
    like: b => !b.sea && !!b.body.wings && b.size < 0.8,
    first:
      'WHAT come to TOWN before the messenger does, every time. Widows feed them. They are called NAME, all of them, and turn round when they are called',
    rises:
      'WHAT sit down on every roof in TOWN and one of them reads out the names of all the dead, correctly. It says to call it NAME, as before',
    body: swarm('a great many black wings', 'darken'),
  },
  snake: {
    name: 'WHAT',
    auth: () => ['sickness', 'lore', 'sand'],
    pull: (w, i) => 0.2 * warm(w, i) * (1 - w.dev[i]),
    like: b => !b.sea && b.body.legs === 0,
    first:
      'WHAT lie on the warm stones of the old well at TOWN. A child was bitten there, and woke up able to read. They leave milk for NAME since then',
    rises:
      'WHAT leave the well at TOWN by the front door. NAME says that the milk was very kind, and that it never drank any',
  },
  wolves: {
    name: 'WHAT',
    auth: () => ['beasts', 'moon', 'war'],
    pull: (w, i) => (biome(w, i, B.Forest, B.Taiga, B.Steppe, B.Tundra) ? 0.24 : 0.04) * (1 - 0.8 * w.dev[i]),
    like: b => !b.sea && b.diet === 'meat' && b.size > 0.4,
    first:
      'WHAT follow the flocks of TOWN at a fair distance and have never taken more than one in twenty. Shepherds call them NAME, and call it tax',
    rises:
      'WHAT walk into TOWN by the main street in the middle of the day, and sit down. The largest is NAME, and there has been a misunderstanding about the sheep',
    body: pack('a pack that does not get tired'),
  },
  herd: {
    name: 'WHAT',
    auth: () => ['beasts', 'wind', 'freedom'],
    pull: (w, i) => 0.42 * w.m.graze[i] * (1 - w.dev[i]),
    like: b => !b.sea && b.herd > 0.5 && b.size > 0.8,
    first:
      'WHAT go past TOWN twice a year, and it takes four days. Nobody speaks loudly while they do. All of them together are called NAME',
    rises:
      'WHAT stop near TOWN in the middle of the road, thousands of them, and turn to look. NAME has gone past here for a very long time, and has decided to stay',
    body: pack('a herd that does not stop'),
  },
  whale: {
    name: 'WHAT',
    auth: () => ['sea', 'memory', 'moon'],
    pull: (w, i) => (w.m.coast[i] ? 0.2 : 0),
    like: b => b.sea && b.size > 2,
    first:
      'One old WHAT comes into the bay at TOWN every autumn and looks at the houses. It has scars from hooks that nobody makes any more. They call it NAME',
    rises:
      'The old WHAT in the bay at TOWN lifts its head out of the water, and it takes a while. NAME remembers everybody who ever threw a hook, and is not angry, only thorough',
  },
  crossroads: {
    name: 'a crossroads',
    auth: () => ['trade', 'luck', 'freedom'],
    pull: (w, i) => 0.3 * clamp((town(w, i)?.trade ?? 0) / 25),
    first:
      'Where the roads meet outside TOWN there is a post with too many hats on it. Travellers leave them for NAME, and take the second best way',
    rises:
      'Four travellers meet at the crossroads outside TOWN, and there are five of them. The one with all the hats is NAME',
  },
  bell: {
    name: 'a bell',
    auth: () => ['law', 'wind', 'memory'],
    pull: (w, i) => (town(w, i) && know(w, i, TK.bronze) ? 0.12 : 0),
    first:
      'The great bell of TOWN rang by itself on the night of the fire. It has a name now, NAME, and is asked before anything is signed',
    rises:
      'The great bell of TOWN rings, and does not stop, and after an hour people notice that it is talking. NAME has opinions about most of what was signed',
  },
  furnace: {
    name: 'the oldest furnace in a town',
    auth: () => ['craft', 'fire', 'hearth'],
    pull: (w, i) => (town(w, i) && know(w, i, TK.iron) ? 0.12 : 0),
    first:
      'The oldest furnace in TOWN has not been out for generations, and nobody will be the one. The smiths call it NAME, and say good night to it',
    rises:
      'The oldest furnace in TOWN is found cold in the morning, and somebody very warm is sitting beside it. NAME says that it is nobody’s fault',
  },
} satisfies Record<string, Thing>;
export type ThingKey = keyof typeof THINGS;
export const THING_KEYS = Object.keys(THINGS) as ThingKey[];
export const thingOf = (was: string | undefined): Thing | undefined =>
  was && Object.hasOwn(THINGS, was) ? THINGS[was as ThingKey] : undefined;

/** What the creature is called where the world has only ordinary ones. */
const ORDINARY: Partial<Record<ThingKey, string>> = {
  bees: 'the bees',
  locusts: 'the locusts',
  spider: 'spiders',
  crows: 'the crows',
  snake: 'snakes',
  wolves: 'the wolves',
  herd: 'the wild cattle',
  whale: 'whale',
};
/** Which creature it is here, or nothing where there is no such creature. Worlds with their own animals use those. */
export function creature(w: World, k: ThingKey, i: number): string | null {
  const t: Thing = THINGS[k];
  if (!t.like) return '';
  const own = w.m.nat?.beasts;
  if (!own || w.cfg.nature !== 'wild') return ORDINARY[k] ?? '';
  const here = own.filter(
    b =>
      !b.died &&
      !b.monster &&
      b.folk === undefined &&
      t.like!(b) &&
      (b.sea || b.biomes.includes(w.m.biome[i])),
  );
  if (!here.length) return null;
  const b = here[hash(w.cfg.seed, i, k.length) % here.length];
  const n = b.name.toLowerCase();
  return k === 'whale' ? n : `the ${/[sx]$/.test(n) ? n : `${n}s`}`;
}
/** Fills one of the lines above. */
export function lineOf(t: string, name: string, at: string, what = '') {
  const s = t.replaceAll('NAME', name).replaceAll('TOWN', at).replaceAll('WHAT', what);
  return s[0].toUpperCase() + s.slice(1);
}
