import type { CityView } from './game/shapes';
import type { Wonder } from './sim/wonders';
import type { MapConfig, StaticMap } from './sim/terrain';
import type { Act, PowerKey } from './sim/powers';
import type { Ev, Gov, Reign } from './sim/types';
import type { Game, Prophecy } from './game/prophecy';
import type { Glimpse, Ripple } from './game/ripple';
import type { Creed } from './game/creed';
import type { Lore } from './game/lore';
import type { Pan } from './sim/pantheon';
import type { Frozen } from './sim/snapshot';

/** `gods` is the Pantheon sandbox: every power free, among gods who live by their own. */
export type Mode = 'sandbox' | 'oracle' | 'pantheon' | 'gods';
/** Ways to play in which every power is free and time can be turned back. */
export const unbound = (m: Mode | undefined) => m === 'sandbox' || m === 'gods';
/** A page the player marked, to find it again. */
export interface Star {
  /** The kind of page, and which one. */ k: string;
  id: number;
  name: string;
  /** The year it was marked. */ y: number;
}
export interface Save {
  v: 1;
  cfg: MapConfig;
  acts: Act[];
  year: number;
  mode: Mode;
  name?: string;
  when?: number;
  hard?: number;
  /** Rival gods play with bred minds. */ wise?: boolean;
  /** Among the gods: the player pays for miracles like any god does. */ fair?: boolean;
  pick?: [number, string];
  game?: Game;
  trial?: import('./ui/Trial').Trial;
  stars?: Star[];
}
export interface Layers {
  own: Uint16Array;
  cul: Uint16Array;
  rel: Uint16Array;
  pop: Uint8Array;
  tech: Uint8Array;
}
export interface Live extends Layers {
  occ: Uint16Array;
  cul2: Uint16Array;
  mix: Uint8Array;
  rel2: Uint16Array;
  rmix: Uint8Array;
  unrest: Uint8Array;
  dev: Uint8Array;
  plag: Uint8Array;
  traffic: Uint8Array;
  /** 0 rested, up to 200 worn, 255 failed. */ soil: Uint8Array;
  /** What each province holds now. */ res: Uint8Array;
}
export interface PolV {
  id: number;
  name: string;
  adj: string;
  stem: string;
  color: number;
  cul: number;
  rel: number;
  cap: number;
  born: number;
  died: number;
  gov: Gov;
  /** What its form of rule is called, and who decides. */ form: string;
  who: import('./sim/axes').Who | '';
  over: number;
  bond: string;
  cells: number;
  pop: number;
  mil: number;
  peak: number;
  parent: number;
  wars: number;
  ruler: string;
  unrest: number;
  asab: number;
  /** It has a banner. */ flag: boolean;
  gold: number;
  legit: number;
  end: string;
  golden: number;
}
export interface CulV {
  id: number;
  name: string;
  adj: string;
  color: number;
  parents: number[];
  born: number;
  died: number;
  pop: number;
  cells: number;
  lang: number;
  root: number;
  how: string;
  home: number;
  still: number;
  why: string;
  /** World firsts, and since when every one has been theirs. */ made: number;
  lead: number;
  kind?: number;
  scr?: import('./sim/letters').Script;
}
export interface RelV {
  id: number;
  name: string;
  color: number;
  parents: number[];
  born: number;
  died: number;
  pop: number;
  cells: number;
  folk: boolean;
  founder: string;
  holy: number;
  how: string;
  god: string;
}
export interface CityV {
  /** Not on the ground: how it stands, how many levels it has, and whether its doors are shut. */
  high?: { kind: import('./sim/heights').HighKind; deep: number; shut: boolean };
  id: number;
  name: string;
  cell: number;
  pop: number;
  founded: number;
  /** The year the sea came in over it, while it lies there. */ sunk?: number;
  dead: number;
  /** What pulls its carts where magic does: made creatures, or nothing at all. */ hauls?: 'golem' | 'air';
  cap: boolean;
  wonders: Wonder[];
  past: { name: string; y: number }[];
  gloss: string;
}
export interface WarV {
  id: number;
  name: string;
  a: number[];
  d: number[];
  from: number;
}
export interface Stats {
  pop: number;
  techs: number;
  wars: number;
  dead: number;
  states: number;
  warm: number;
}
export interface Rec {
  year: number;
  l: Layers;
  cities: Uint8Array;
  pols: Float32Array;
}
export interface Frame {
  t: 'frame';
  year: number;
  live: Live;
  pols: PolV[];
  culs: CulV[];
  rels: RelV[];
  cities: CityV[];
  wars: WarV[];
  /** `a` and `b` are the towns at its ends. `fly`: both know how to fly. `lifted`: by magic rather than engines. */
  /** `afloat`: the part of the way that goes by river or canal. */
  routes: {
    path: number[];
    sea: boolean;
    afloat: number;
    v: number;
    a: number;
    b: number;
    fly: boolean;
    lifted: boolean;
  }[];
  /** Realms that can send things up, with their cities in orbit. */ space?: {
    pol: number;
    cities: number;
  }[];
  battles: number[];
  clash: number[];
  laws: number[];
  rules?: Record<string, number>;
  /** How this game bends the laws for the sake of play, in words. See bends.ts. */ bend?: string;
  /** Laws as the teller of the history has them now, and its mood. */ telling?: {
    laws: Record<string, number>;
    mood?: string;
    since: number;
  };
  /** What lies in the ground and has no name yet, because nobody has had a use for it. */ nameless: number[];
  cheats?: boolean;
  ev: Ev[];
  recs: Rec[];
  stats: Stats;
  era: string;
  game: Game | null;
  pan: Pan | null;
  cards: PeopleCard[];
  running: number;
  /** Which request to run this answers, so an answer to an older one is not taken for news. */
  ran: number;
  lairs?: import('./sim/beasts').Lair[];
  /** Names of the machines that think. */ minds?: string[];
  /** Poisoned ground: a province and how bad it is out of 100, in turn. */ foul?: number[];
  /** Roads that feed armies: from, to, how well out of 100, and 1 if cut. */ lines?: number[];
  /** Camps, forts and the like. */ sites?: import('./game/sites').Site[];
  homes?: import('./sim/late').Home[];
  /** Roads nobody keeps up any more. */ roads?: import('./sim/types').Road[];
}
export type ToWorker =
  | {
      t: 'new';
      save: Save;
      port?: MessagePort;
      /** Wake this kept world instead of making a new one. */ wake?: string;
    }
  | { t: 'sleep'; id: string }
  | { t: 'run'; speed: number; n?: number }
  | { t: 'act'; k: PowerKey; c: number; a?: number; b?: number }
  /** Turns the world back. `again` lets a ruler wake up in it who knows what came after. */
  | { t: 'branch'; year: number; luck?: number; again?: { pol: number; ends: number; how: string } }
  | { t: 'pact'; c: number }
  | { t: 'live'; c: number; s: string; grown: boolean }
  | { t: 'turn'; id: number; yes: boolean }
  /** Turns to somebody who is already there, see followSomebody in sim/lives. */
  | { t: 'follow'; who: string }
  | { t: 'gift'; id: number; key: string }
  | { t: 'move'; id: number; key: string }
  | { t: 'marks'; list: Star[] }
  | { t: 'heaven'; c: number; a: number; b: number; s?: string }
  | { t: 'stars'; id: number; pol: number }
  | {
      t: 'ask';
      id: number;
      /** One of the built-in kinds in sim.worker.ts, or a name in game/answers.ts. */ kind: string;
      ref: number;
      /** The year to answer in, when it is not today. */ at?: number;
      /** The large events of late. The page keeps the chronicle, so it sends along what an answer about news needs. */ evs?: Ev[];
    }
  | { t: 'speak'; ids: number[] }
  | { t: 'boon'; key: string }
  | { t: 'endless' }
  | { t: 'law'; c: number }
  | { t: 'rule'; path: string; v: number }
  | { t: 'cheat' }
  /** One push on the ground, and the end of a stroke. */
  | { t: 'dig'; c: number; wide: number; up: boolean }
  | { t: 'lay' }
  | { t: 'choose'; cul: number; name: string }
  | { t: 'redeal' }
  | { t: 'save' };
export type FromWorker =
  | { t: 'map'; m: StaticMap }
  /** The same world with its ground moved. */
  | { t: 'ground'; m: StaticMap }
  | Frame
  | { t: 'reply'; id: number; data: unknown }
  | { t: 'progress'; year: number; to: number; what: string }
  | { t: 'acted'; free?: boolean; err: string; k: string }
  | { t: 'fate'; p: Prophecy; ok: boolean }
  | { t: 'cut'; year: number }
  | { t: 'save'; save: Save }
  /** The state of this year is being written. Everything up to it has been sent. */
  | { t: 'sleeping'; year: number; save: Save }
  | { t: 'slept'; ok: boolean };
export type ToOracle =
  | { t: 'cfg'; cfg: MapConfig }
  | { t: 'cast'; key: string; f: Frozen; ps: Prophecy[]; runs: number; salt: number }
  | { t: 'shade'; f: Frozen; r: Ripple };
export type FromOracle =
  | { t: 'odds'; key: string; odds: number[]; runs: number }
  | { t: 'shades'; id: number; without: Glimpse[]; with: Glimpse[] };
export interface PeopleCard {
  id: number;
  name: string;
  pop: number;
  home: number;
  traits: string[];
  realms: number;
  color: number;
  god: string;
}
/** What became of a realm in each future that was looked at. */
export interface StarsD {
  year: number;
  runs: number;
  cells: number[];
  heirs: { id: number; name: string; n: number }[];
}
export interface RecordD {
  t: string;
  s: string;
}
export interface HouseD {
  id: number;
  name: string;
  people: string;
  from: number;
  to: number;
  rulers: number;
  years: number;
  best: string;
  seats: { pol: number; name: string; from: number; to: number; color: number; lane: number }[];
  lanes: number;
}
export interface PolityD {
  era: number;
  /** Cities in orbit. */ sky: number;
  seat: { id: number; name: string; view: CityView } | null;
  v: PolV;
  how: string;
  reigns: Reign[];
  dyns: Record<number, string>;
  ruler: {
    name: string;
    fem: boolean;
    title: string;
    age: number;
    from: number;
    traits: [string, number][];
    vice?: string;
    virtue?: string;
    mad: boolean;
    blessed: boolean;
    dyn: string;
    deeds: string[];
  };
  rels: { id: number; name: string; op: number; ally: boolean; tie: boolean; gr: number; color: number }[];
  vassals: { id: number; name: string }[];
  wars: string[];
  goods: string[];
  techs: string[];
  lacks: string[];
  rot: number;
  ncul: { id: number; name: string; share: number }[];
  nrel: { id: number; name: string; share: number }[];
  income: number;
  asab: number;
  exhaust: number;
}
export interface CultureD {
  v: CulV;
  traits: [string, number][];
  descent: string;
  words: [string, string][];
  kin: { id: number; name: string; color: number; words: string[] }[];
  realms: { id: number; name: string }[];
  kids: { id: number; name: string }[];
  names: string[];
  lore: Lore;
  script: { by: number; byName: string; readers: { id: number; name: string }[]; kept: boolean } | null;
}
export interface ReligionD {
  v: RelV;
  kind: string;
  tenets: string[];
  /** What it is, in plain words. Only for the faiths of the Earth. */ about: string;
  bars: [string, number][];
  realms: { id: number; name: string }[];
  kids: { id: number; name: string }[];
  city: string;
  creed: Creed | null;
}
export interface CityD {
  v: CityV;
  cul: number;
  over: { id: number; name: string; dead: number } | null;
  above: { id: number; name: string } | null;
  buried: string[];
  builders: { id: number; name: string } | null;
  readable: boolean;
  soil: number;
  view: CityView;
  plan: import('./game/plan').PlanIn;
  owner: number;
  ownerName: string;
  wonders: (Wonder & { relName: string })[];
  trade: number;
  partners: string[];
  known: { name: string; what: string; y: number }[];
}
export interface CellD {
  i: number;
  biome: string;
  res: string;
  pop: number;
  cap: number;
  own: number;
  ownName: string;
  cul: { id: number; name: string; share: number }[];
  rel: { id: number; name: string; share: number }[];
  city: number;
  cityName: string;
  near: string;
  unrest: number;
  why: string[];
  techs: number;
  era: string;
  cohesion: number;
  ctl: number;
  core: string;
  river: boolean;
  plague: boolean;
  of: number;
  /** 0 to 1, or 2 when the land has failed. */ worn: number;
  /** Poison in the ground, 0 to 1. */ foul: number;
  ruins: { id: number; name: string; dead: number }[];
  /** An old road through here. */ road: {
    a: { id: number; name: string };
    b: { id: number; name: string };
    born: number;
    idle: number;
  } | null;
}
