// Everything about a world that can be asked for. Each setting is optional: left out, the world is as it always was, bit
// for bit. planet.ts turns the settings into causes, and the rest of the simulation only ever sees the causes.
import type { MapConfig } from './terrain';

/** Lowest, highest, and what our own world has. The builder adds the words, in ui/builder/groups.ts. */
type Range = readonly [min: number, max: number, usual: number];
export const DIALS = {
  // The planet
  /** 0 as chance has it, 1 round, 2 flat. See around.ts. */ form: [0, 2, 0],
  mass: [0.1, 6, 1],
  air: [0.1, 6, 1],
  oxygen: [8, 40, 21],
  warmth: [-25, 25, 0],
  tilt: [0, 90, 23],
  day: [4, 400, 24],
  year: [60, 1500, 365],
  moons: [0, 6, 1],
  suns: [1, 3, 1],
  star: [0, 4, 2],
  shield: [0, 2, 1],
  // The land
  continents: [1, 12, 6],
  islands: [0, 3, 1],
  mountains: [0, 3, 1],
  rough: [0, 3, 1],
  rivers: [0, 3, 1],
  rain: [0, 3, 1],
  desert: [0, 3, 1],
  ice: [0, 3, 1],
  coast: [0, 3, 1],
  sea: [-120, 80, 0],
  // The ground
  copper: [0, 5, 1],
  iron: [0, 5, 1],
  gold: [0, 5, 1],
  silver: [0, 5, 1],
  gems: [0, 5, 1],
  stone: [0, 5, 1],
  salt: [0, 5, 1],
  coal: [0, 5, 1],
  oil: [0, 5, 1],
  soil: [0.2, 2, 1],
  mana: [0, 3, 0],
  // What lives there
  abundance: [0.2, 3, 1],
  wildness: [0, 3, 1],
  monsters: [0, 3, 0],
  mounts: [0, 4, 1],
  plants: [0.3, 3, 1],
  beasts: [0.3, 2, 1],
  thinkers: [1, 5, 1],
  // The first peoples
  peoples: [0.2, 3, 1],
  spread: [0, 1, 1],
  start: [0, 3, 1],
  temper: [0, 2, 1],
  wits: [0, 2, 1],
  life: [0.4, 6, 1],
  births: [0.4, 2.5, 1],
  // Fate
  disasters: [0, 5, 1],
  plague: [0, 5, 1],
  volcanoes: [0, 8, 1],
  luck: [0, 2.5, 1],
  heights: [0, 5, 1],
  /** What was here before: 0 nothing. See after/ashes.ts. */ ashes: [0, 3, 0],
  /** On the Earth with real names, how far history leans to what happened. See real/index.ts. */ lean: [
    0, 3, 1,
  ],
  // How people are ruled
  reform: [0, 4, 1],
  bite: [0, 3, 1],
  /** How much gods matter: 0 is belief and nothing more. See divine/index.ts for what is usual. */ gods: [
    0, 2, 1,
  ],
} as const satisfies Record<string, Range>;
export type Dial = keyof typeof DIALS;
export type Make = Partial<Record<Dial, number>> & {
  /** Strength of each of the seven laws at year one, 0 to 6. Absent means natural. See laws.ts. */ laws?: number[];
};
export const DIAL_KEYS = Object.keys(DIALS) as Dial[];

/** A setting, or what is usual when nobody touched it. */
export const dial = (c: MapConfig, k: Dial): number => c.make?.[k] ?? DIALS[k][2];
/** True when any of these was set by hand. */
export const asked = (c: MapConfig, ...ks: Dial[]) => !!c.make && ks.some(k => c.make![k] !== undefined);

/** Reads settings from a link or a pasted text. Whatever is not a setting, or not a number, is left behind. */
export function cleanMake(x: unknown): Make | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const from = x as Record<string, unknown>;
  const out: Make = {};
  for (const k of DIAL_KEYS) {
    const v = from[k];
    const [lo, hi] = DIALS[k];
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(hi, Math.max(lo, v));
  }
  const l = from.laws;
  if (Array.isArray(l) && l.length === 7 && l.every(v => Number.isInteger(v) && v >= 0 && v <= 6)) {
    out.laws = [...l];
  }
  return Object.keys(out).length ? out : undefined;
}
/** The same text for the same settings, whatever order they were set in. */
export const makeKey = (m?: Make) =>
  m ? `${DIAL_KEYS.map(k => m[k] ?? '').join()}${m.laws ? `|${m.laws.join('')}` : ''}` : '';
