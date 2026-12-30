// Extra drawings on the map. Each system keeps its own file and adds one line to a list here.
import type { StaticMap } from '../sim/terrain';
import { highCities } from '../render/highmap';
/** What a layer gets each frame. X and Y turn map places into screen places. `now2` is false while looking at the past. */
export interface Scene {
  g: CanvasRenderingContext2D;
  m: StaticMap;
  cam: { x: number; y: number; z: number };
  W: number;
  H: number;
  X: (x: number) => number;
  Y: (y: number) => number;
  now: number;
  calm: boolean;
  dark: boolean;
  now2: boolean;
}
export type Layer = (s: Scene) => void;
/** Drawn on the land, under towns and names. */
export const UNDER: Layer[] = [];
/** Drawn over everything but the names' own page furniture. */
export const OVER: Layer[] = [highCities];
/** Something on the screen that can be pressed: where it was last drawn and what it is. Layers fill this as they draw. */
export interface Thing {
  x: number;
  y: number;
  r: number;
  name: string;
  lines: string[];
  go?: () => void;
}
export const things: Thing[] = [];
