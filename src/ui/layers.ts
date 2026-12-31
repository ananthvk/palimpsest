// Extra drawings on the map. Each system keeps its own file and adds one line to a list here.
import type { StaticMap } from '../sim/terrain';
import { highCities } from '../render/highmap';
import { graticule } from '../render/graticule';
import { sites } from '../render/sites';
import { wagons } from '../render/wagons';
import { stains } from '../render/stains';
import { flows } from '../render/flows';
import type { Sel } from './engine';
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
/** Drawn on the land, under towns and names. Redrawn as the map moves by itself, which it never does in the simple look. */
export const UNDER: Layer[] = [stains, flows, wagons];
/** Drawn over everything but the names' own page furniture. Redrawn when the world or the view changes, or a city sways. */
export const OVER: Layer[] = [graticule, highCities, sites];
/**
 * Something on the screen that can be pressed: where it was last drawn and what it is. Layers fill the list as they draw.
 * Pressing opens a small card. Lines may hold links such as [[p12|Kingdom of Vel]] and are asked for only when shown.
 */
export interface Thing {
  x: number;
  y: number;
  r: number;
  name: string;
  lines: string[] | (() => string[]);
  go?: () => void;
  /** The same for as long as it is the same thing, so that a card can follow it. Without one, the name is used. */
  id?: string;
  /** Where it is on the map. Things that have a place can be followed with the camera. */ at?: [
    number,
    number,
  ];
  /** A question for the simulation, see game/movers.ts. The answer adds lines, and may give it a name of its own. */
  ask?: [string, number];
  /** The page this belongs to, and the words on the button. */ page?: { say: string; sel: Sel };
  /** A press opens that page at once, without a card first. */ straight?: boolean;
}
/** What came back from the simulation about one thing. */
export const things: Thing[] = [];
