// The shapes of the news: who can print what, and where it is read.
import type { City, Polity, World } from '../../sim/types';

export type Medium = 'crier' | 'wall' | 'sheet' | 'paper' | 'net';
/** One piece of news, told twice: as those who rule want it told, and as it is. */
export interface Item {
  key: string;
  head: string;
  /** What the paper says. */ says: string;
  /** What really is the case. The same as `says` when nobody bent it. */ truth: string;
  bent: boolean;
  /** Where in the world, or -1. */ at: number;
}
export interface GazetteD {
  town: string;
  y: number;
  medium: Medium;
  name: string;
  /** Under the name: who pays for it. */ motto: string;
  /** 0 when only the ruler speaks, 1 when anybody may. */ free: number;
  why: string;
  items: Item[];
  /** Small notices, all read off the town. */ notices: string[];
  prices: [string, string][];
}
/** What a writer of news in one town knows. */
export interface Desk {
  w: World;
  c: City;
  p: Polity;
  /** Name of the ruler. */ ruler: string;
  free: number;
  medium: Medium;
}
export interface Story {
  /** How large the news is, 0 for none. */ size: (d: Desk) => number;
  head: (d: Desk) => [loyal: string[], plain: string[]];
  /** Loyal and plain. Both are about the same facts. */ body: (d: Desk) => [loyal: string[], plain: string[]];
  at?: (d: Desk) => number;
}
