// A world pack: everything the game needs to open one of its worlds of fiction. A pack is data and nothing else. It says how
// the land lies, who lives there and how things stand on the first day. After that the laws of the simulation decide.
import type { KnownWater } from '../waters';
import type { MapConfig } from '../terrain';
import type { Gov } from '../types';

/** A place on the plan of a pack, east and then south. */
export type Point = readonly [x: number, y: number];
export type Line = Point[];
/** Reads "3,4 5,6" as places. Plans are written this way so that they can be read and corrected by hand. */
export const line = (text: string): Line =>
  text
    .trim()
    .split(/\s+/)
    .map(p => {
      const [x, y] = p.split(',').map(Number);
      return [x, y] as const;
    });

export interface Ridge {
  along: Line;
  /** How far its feet reach to each side, and how high it stands, where 1 is the highest there is. */
  wide: number;
  high: number;
}
/** The lie of the land, written down from what is known of it: what is north of what, and which river ends where. */
export interface LandPlan {
  width: number;
  height: number;
  /** Outlines of dry land, and of the waters inside it. */
  lands: Line[];
  waters: Line[];
  ridges: Ridge[];
  /** Each from its source to its mouth. */
  rivers: Line[];
  /** What the weather is like in places: warmth and rain, both from 0 to 1. */
  climate: (readonly [x: number, y: number, warm: number, wet: number])[];
  woods: Line[];
  marshes: Line[];
  wastes: Line[];
  /** Goods that are known to lie somewhere: the number of the good, and where. */
  goods?: (readonly [good: number, x: number, y: number])[];
}

/** One of the thinking kinds, as a change to a kind that fantasy worlds already have. */
export interface PackKind {
  /** The kind in fantasy.ts it is built on. */ like: string;
  one: string;
  many: string;
  /** One line about them. */ way: string;
  homes?: number[];
  life?: number;
  breed?: number;
  might?: number;
  tall?: number;
}
export interface PackPeople {
  name: string;
  adj: string;
  /** Which of the kinds. */ kind?: number;
  at: Point;
  /** A key of `speech`, or of the lists of real first names. */ speech: string;
  /** What their old rites are called, and who they are for. */ rites?: string;
  god?: string;
}
export interface PackRealm {
  stem: string;
  name: string;
  adj: string;
  /** The name of its people. */ people: string;
  gov: Gov;
  color: number;
  seat: { name: string; at: Point; pop?: number };
  /** Who sits there on the first day. Left out where the works do not say. */
  ruler?: { name: string; fem?: boolean; age: number; house?: string };
  /** The country it holds, as circles: a place and how far from it. */
  holds: (readonly [x: number, y: number, far: number])[];
  /** The realm it answers to. */ under?: string;
  /** People for each province, against what the land could feed. */ full?: number;
  how: string;
}
export interface PackCity {
  name: string;
  at: Point;
  /** Thousands who live there on the first day. Without it, the name waits for a town. */ pop?: number;
}
export interface PackFaith {
  name: string;
  god: string;
  kind: string;
  color: number;
  /** Where its head sits. */ at: Point;
  /** What the god is god of: keys of AUTHORITIES in divine/authority.ts. */ auth: string[];
  /** Its step in heaven on the first day, by its place in RANKS. */ rank: number;
  /** Another name it goes by. */ title?: string;
  /** Nebula or other company of gods it belongs to. */ among?: string;
  how: string;
  /** The realms that keep it, with the share of their people who do. */
  kept: Record<string, number>;
}
export interface Speech {
  men: string;
  women: string;
  /** What ends the name of a town nobody has named, with | between the choices. */ town: string;
  /** What such a name can begin with, besides the name of its founder. */ land?: string;
}
/** What the pages about this world say. All of it is written for the game. */
export interface About {
  name: string;
  /** Whose work it comes from. */ from: string;
  note: string;
  /** Sections of the page about the world: a heading, and rows of a name and a line. */
  pages: { name: string; rows: (readonly [name: string, says: string])[] }[];
}
export interface Pack {
  about: About;
  /** What the first year is called, as a word before the number it adds to. */ calendar: {
    era: string;
    first: number;
  };
  /** Set where the peoples are real ones. Nothing is made up about them then. */ living?: true;
  /** Settings that every world of this pack has. */ setup: Partial<MapConfig>;
  /** How much the fields give, where 1 is usual. Less makes an empty country. */ plenty?: number;
  /** Names for classes of state, with {stem} and {adj} where the name goes. */
  forms?: Partial<Record<Gov, string[]>>;
  land: LandPlan;
  /** What its seas and rivers are called, each with a place in it. For a river that is where it ends. */
  waters?: KnownWater[];
  kinds?: PackKind[];
  /** How each kind feels about each other one, from -1 to 1. */ tastes?: number[][];
  /** Which kinds can have children together. */ halves?: [number, number][];
  speech?: Record<string, Speech>;
  peoples: PackPeople[];
  realms: PackRealm[];
  cities: PackCity[];
  faiths?: PackFaith[];
  /** How many gods there is room for, if not the usual number, and what their four steps are called. */ sky?: number;
  ranks?: string[];
  /** Names of lands that a new realm may take, and where they are. */ lands: PackCity[];
  /** What the made up beasts and goods of a world with mana are called here. An empty name leaves the beast out. */
  beasts?: Record<string, string>;
  matter?: Record<number, { name: string; color?: number; says: string; glow?: number }>;
  /** What the sky is called, for the page about the world. */ world: string;
  moons?: string[];
  /** Who thinks well or badly of whom on the first day: two realms and how much, from -1 to 1. */
  feelings?: (readonly [string, string, number])[];
  /** Numbers that the laws belonging to this world alone begin with. */
  shadow?: import('./shadow').Darkness;
  paths?: import('./paths').Ways;
  stream?: import('./stream').Broadcast;
}
