// What the game hands to whoever draws it. These are plain facts. The pictures made from them are in render/ and ui/, and
// nothing in here or in sim/ knows about those.
import type { Look } from '../sim/race';
import type { Outfit } from './ways/wear';

/** Someone who can be drawn standing. */
export interface Sitting {
  look: Look;
  /** Metres. */ tall: number;
  fem: boolean;
  seed: number;
  outfit?: Outfit;
  digs?: boolean;
  /** Where on its people's scale of skin this one falls, from 0 to 1. Left out, anywhere. */ tone?: number;
}
/** Which land belongs to what, for colouring the map. */
export interface Overlay {
  of: Uint16Array;
  list: { id: number; name: string; color: number }[];
}
/** A town, as far as a drawing of it from outside needs. */
export interface CityView {
  seed: number;
  biome: number;
  sea: boolean;
  river: boolean;
  hills: boolean;
  pop: number;
  style: number;
  /** What it is built of now and in which style. */ look?: import('./looks').Look | null;
  era: number;
  walls: boolean;
  sail: number;
  color: number;
  faith: number;
  cap: boolean;
  siege: boolean;
  plague: boolean;
  dead: boolean;
  /** Dead, and under the sea. */ sunk?: boolean;
  golden: boolean;
  wonders: { kind: string; gone: boolean }[];
}
/** What a map drawing says when it is pointed at. */
export interface Told {
  name?: string;
  lines: string[];
}
