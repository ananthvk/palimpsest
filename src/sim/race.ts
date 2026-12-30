// What makes one thinking kind differ from another. A race is a record of numbers and words that hangs on a Folk. The
// laws read the numbers, the chronicle reads the words, and render/kinds.ts draws the look. Fantasy and creature worlds
// have races. Earth and the older worlds have none, and nothing here touches them.
import { clamp } from './dmath';
import { B } from './kinds';
import type { Body, Folk } from './life';
import type { Nature } from './nature';
import type { StaticMap } from './terrain';
import type { World } from './types';

/** The knobs of this system, in one place. */
export const RACES = {
  /** How many kinds a fantasy world draws, and a creature world. */ fantasy: [6, 11],
  creatures: [4, 8],
  /** Food at home, and food away from it, against 1. */ home: 1.3,
  away: 0.74,
  /** How much a kind's taste for another counts between realms, and under its rule. */ taste: 0.45,
  resent: 0.09,
  /** What one battle adds to a grudge, and how much of it a kind of human lifespan forgets each year. */ hurt: 0.004,
  forget: 0.005,
  /** Share of a province that ruling strangers fill with their own in a decade, at full dislike. */ settlers: 0.22,
  /** Chance in a decade that a kind without fields works them out for itself. */ fields: 0.06,
  /** Share of a village that runs when a kind it fears takes it, and is not back by spring. */ flight: 0.1,
  /** Chances in a decade that a half kind, a split, or a clever beast appears where it could. */ half: 0.3,
  split: 0.05,
  uplift: 0.012,
  /** What blood drinkers can live on with nobody near, how much a full country adds, how many neighbours (in thousands)
   *  half fill them, and what they take from those neighbours in a year. */ thirst: 0.3,
  feast: 2.1,
  herd: 30,
  bite: 0.0015,
  /** Chance in a year that a monster with a mind takes a weak throne. */ throne: 0.012,
};

/** What a kind would like its rulers to be, each from 0 to 1. For whoever decides governments. */
export interface Lean {
  /** One house, by birth. */ crown: number;
  /** Many who argue. */ council: number;
  /** The old. */ elder: number;
  /** Whoever wins. */ sword: number;
  /** Whoever the gods speak to. */ faith: number;
  /** One mind in many bodies. */ swarm: number;
  /** Nobody. */ none: number;
}
/** How they live together. Each line is a row picked from mindset.ts, and each row has numbers behind it. */
export interface Mind {
  /** What one of them is: a body, a hive, a thousand small bodies. */ unit: Unit;
  one: string;
  leader: string;
  family: string;
  war: string;
  city: string;
  keys: { leader: string; family: string; war: string; city: string };
}
export type Unit =
  'person' | 'herd' | 'pack' | 'flock' | 'hive' | 'swarm' | 'web' | 'grove' | 'stone' | 'school' | 'jelly';
export type Ear =
  'round' | 'point' | 'long' | 'cat' | 'wolf' | 'fox' | 'rabbit' | 'bear' | 'mouse' | 'fin' | 'none';
export type Snout = 'none' | 'cat' | 'dog' | 'beak' | 'lizard' | 'mouse' | 'flat' | 'bull' | 'frog';
/** What a kind looks like. `person` stands on two legs. The others are drawn from a body or from a plan of their own. */
export interface Look {
  form: 'person' | 'beast' | 'swarm' | 'web' | 'grove' | 'stone' | 'jelly' | 'tentacle';
  body?: Body;
  skin: number[];
  hair: number[];
  hide: 'skin' | 'fur' | 'scales' | 'feathers' | 'bone' | 'stone' | 'crystal';
  ear: Ear;
  snout: Snout;
  horns: '' | 'stub' | 'curl' | 'tall' | 'antler';
  tusk: number;
  beard: number;
  wings: '' | 'bat' | 'bird' | 'fly';
  tail: number;
  crest: number;
  /** Broad above 1, slight below. */ bulk: number;
  eye: number;
  glow: number;
  legs?: 'fish' | 'snake' | 'horse' | 'goat' | 'spider' | 'smoke';
  /** Long teeth, from 0 to 1. */ fang?: number;
}
/** Words that replace human ones in a line about this kind. A missing word means that the human one fits. */
export interface Words {
  young?: string;
  one?: string;
  elder?: string;
  hands?: string;
  greets?: string;
  nest?: string;
  food?: string;
  wedding?: string;
  siblings?: string;
  deaths?: string[];
}
export interface Race {
  key: string;
  /** Heads that a good field feeds, against 1. */ dens: number;
  /** In battle, going forward and standing still, for the same number of mouths. */ might: number;
  guard: number;
  /** New ideas, and borrowed ones. */ craft: number;
  learn: number;
  /** What mana does for them. Below zero it makes them ill. */ magic: number;
  /** How little the cold matters, from 0 to 1. */ hardy: number;
  /** What bad ground still gives them, as if it were this good. */ barren: number;
  /** Food at the water's edge, against 1. */ shore: number;
  /** Civil wars when a ruler dies, reach of orders, and how readily they gather in towns, all against 1. */ feud: number;
  order: number;
  town: number;
  /** The dead get up again. */ risen?: boolean;
  /** They live on their neighbours, so they do well where others are many, and those they bite may join them. */ drinks?: boolean;
  /** Taste for each other kind, from -1 to 1, by number. */ like: number[];
  /** Which kinds they can have children with. */ mix: boolean[];
  lean: Lean;
  mind: Mind;
  look: Look;
  words: Words;
  /** What they eat, as a plain phrase. */ eats: string;
  /** Not there at the start. How this kind can come to be. */ later?: Later;
}
export type Later =
  { how: 'half'; of: [number, number] } | { how: 'split'; of: number } | { how: 'beast'; beast: number };

const LEAST = 0.02;
/** The same numbers laid out for the loops that visit every cell every year. Built once for each nature. */
export interface Tables {
  n: number;
  folk: Folk[];
  races: Race[];
  /** Yield by kind and country. */ home: number[][];
  coast: number[];
  barren: number[][];
  hardy: number[];
  magic: number[];
  dens: number[];
  /** How much one head counts for: a giant is worth several goblins. */ weight: number[];
  might: number[];
  guard: number[];
  pace: number[];
}
const built = new WeakMap<Nature, Tables | { n: 0 }>();
export function tables(m: StaticMap): Tables | null {
  const nat = m.nat;
  if (!nat) return null;
  let t = built.get(nat);
  if (!t) {
    t = nat.folk[0].race ? lay(nat) : { n: 0 };
    built.set(nat, t);
  }
  return t.n ? (t as Tables) : null;
}
function lay(nat: Nature): Tables {
  const folk = nat.folk;
  const races = folk.map(f => f.race!);
  const country = Array.from({ length: 14 }, (_, b) => b);
  return {
    n: folk.length,
    folk,
    races,
    home: folk.map((f, k) =>
      country.map(b => races[k].dens * (!f.fit.length ? 1 : f.fit.includes(b) ? RACES.home : RACES.away)),
    ),
    coast: races.map(r => r.shore),
    barren: folk.map((f, k) => country.map(b => (f.fit.includes(b) ? races[k].barren : 0))),
    hardy: races.map(r => r.hardy),
    magic: races.map(r => r.magic),
    dens: races.map(r => r.dens),
    weight: races.map(r => 1 / Math.max(LEAST, r.dens)),
    might: races.map(r => r.might),
    guard: races.map(r => r.guard),
    pace: folk.map(f => f.life),
  };
}
export const kindOf = (w: World, cul: number) => w.cultures[cul]?.kind ?? 0;
export const raceOf = (w: World, cul: number) => w.m.nat?.folk[kindOf(w, cul)]?.race;
export const folkOf = (w: World, cul: number) => w.m.nat?.folk[kindOf(w, cul)];
/** How long a life is against a human one, for worlds with races. Elsewhere 1. */
export const paceOf = (w: World, cul: number) => tables(w.m)?.pace[kindOf(w, cul)] ?? 1;
/** How one kind feels about another today: its taste, less what it has not forgiven. */
export function regard(w: World, t: Tables, a: number, b: number): number {
  if (a === b) return 0;
  const g = w.kinds?.grudge[a * t.n + b] ?? 0;
  return clamp(t.races[a].like[b] - g, -1, 1);
}
/** How willingly people of two kinds share a street, from about 0 to 1. */
export const mingle = (w: World, t: Tables, a: number, b: number) =>
  a === b ? 1 : clamp(0.3 + 0.5 * regard(w, t, a, b), 0.04, 0.8);

/** Where a kind is at home, for naming it after its country. */
export const GROUND: Record<number, string> = {
  [B.Tundra]: 'snow',
  [B.Taiga]: 'pine',
  [B.Forest]: 'wood',
  [B.Grass]: 'meadow',
  [B.Steppe]: 'plains',
  [B.Desert]: 'sand',
  [B.Savanna]: 'sun',
  [B.Jungle]: 'vine',
  [B.Mountain]: 'hill',
  [B.Marsh]: 'marsh',
  [B.Mediterranean]: 'thorn',
};
export const noLean = (): Lean => ({ crown: 0, council: 0, elder: 0, sword: 0, faith: 0, swarm: 0, none: 0 });
