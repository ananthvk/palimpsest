// What art can be made of and on. Each kind waits for something: clay, a loom, a hot furnace, or ground that hums. To
// give the world another kind of art, add it here, and say in render/art/ how its surface looks.
import { know } from '../core';
import { clamp } from '../dmath';
import { B } from '../kinds';
import { TK } from '../tech';
import type { World } from '../types';

export type Surface =
  | 'rock'
  | 'statue'
  | 'relief'
  | 'paint'
  | 'cloth'
  | 'tiles'
  | 'glass'
  | 'pot'
  | 'sand'
  | 'skin'
  | 'print'
  | 'photo'
  | 'screen'
  | 'light';
export interface Medium {
  /** "a statue of carved wood" */ name: string;
  surface: Surface;
  tech?: string;
  /** How likely a province is to take it up, 0 to 1. */ here: (w: World, i: number) => number;
  /** Years before weather and mice have it. */ lasts: number;
  /** Rises with the skill it takes and the price of the stuff. */ worth: number;
  /** Can be carried off. */ moves?: boolean;
  /** What it is made of, when that is one thing: a colour, or the best metal its people have. */ stuff?:
    number | 'metal';
}
const mana = (w: World, i: number) => clamp(w.m.mana?.[i] ?? 0);
export const MEDIA = {
  rock: {
    name: 'a painting on a rock wall',
    surface: 'rock',
    here: (w, i) => clamp(w.m.rough[i] - 0.5),
    lasts: 6000,
    worth: 0.15,
  },
  sand: {
    name: 'a picture of coloured sand',
    surface: 'sand',
    here: (w, i) => (w.m.biome[i] === B.Desert ? 0.7 : 0.05),
    lasts: 1,
    worth: 0.3,
  },
  skin: { name: 'a picture on living skin', surface: 'skin', here: () => 0.2, lasts: 45, worth: 0.2 },
  clay: {
    name: 'a figure of baked clay',
    surface: 'statue',
    tech: 'pottery',
    here: (w, i) => 0.3 + 0.4 * clamp(w.m.moist[i]),
    lasts: 900,
    worth: 0.2,
    moves: true,
    stuff: 0xb8714a,
  },
  pot: {
    name: 'a painted vessel',
    surface: 'pot',
    tech: 'pottery',
    here: () => 0.5,
    lasts: 700,
    worth: 0.25,
    moves: true,
  },
  wood: {
    name: 'a statue of carved wood',
    surface: 'statue',
    here: (w, i) => clamp(w.m.trees[i] * 1.2),
    lasts: 260,
    worth: 0.3,
    moves: true,
    stuff: 0x8a6238,
  },
  weaving: {
    name: 'a woven hanging',
    surface: 'cloth',
    tech: 'herding',
    here: (w, i) => 0.25 + 0.6 * clamp(w.m.graze[i]),
    lasts: 320,
    worth: 0.45,
    moves: true,
  },
  relief: {
    name: 'a carved wall',
    surface: 'relief',
    tech: 'masonry',
    here: (w, i) => 0.3 + 0.5 * clamp(w.m.rough[i] - 0.7),
    lasts: 2600,
    worth: 0.5,
    stuff: 0xcfc4a8,
  },
  stone: {
    name: 'a statue of stone',
    surface: 'statue',
    tech: 'masonry',
    here: (w, i) => 0.35 + 0.5 * clamp(w.m.rough[i] - 0.7),
    lasts: 2400,
    worth: 0.6,
    moves: true,
    stuff: 0xe2dccb,
  },
  metal: {
    name: 'a cast statue',
    surface: 'statue',
    tech: 'bronze',
    here: (w, i) => (w.cultures[w.cul[i]]?.metal?.best.statue ? 0.75 : 0),
    lasts: 3500,
    worth: 0.75,
    moves: true,
    stuff: 'metal',
  },
  fresco: {
    name: 'a painted wall',
    surface: 'paint',
    tech: 'masonry',
    here: () => 0.5,
    lasts: 800,
    worth: 0.5,
  },
  tiles: {
    name: 'a picture of small stones',
    surface: 'tiles',
    tech: 'math',
    here: (w, i) => 0.25 + 0.4 * clamp(w.m.temp[i]),
    lasts: 1800,
    worth: 0.6,
  },
  glass: {
    name: 'a coloured window',
    surface: 'glass',
    tech: 'castles',
    here: () => 0.45,
    lasts: 700,
    worth: 0.7,
  },
  ink: {
    name: 'a drawing in ink',
    surface: 'print',
    tech: 'writing',
    here: () => 0.4,
    lasts: 420,
    worth: 0.4,
    moves: true,
  },
  panel: {
    name: 'a painting',
    surface: 'paint',
    tech: 'universities',
    here: () => 1,
    lasts: 900,
    worth: 0.8,
    moves: true,
  },
  photo: {
    name: 'a photograph',
    surface: 'photo',
    tech: 'telegraph',
    here: () => 0.7,
    lasts: 200,
    worth: 0.35,
    moves: true,
  },
  screen: {
    name: 'a picture on a screen',
    surface: 'screen',
    tech: 'computers',
    here: () => 0.8,
    lasts: 60,
    worth: 0.4,
  },
  light: {
    name: 'a picture of standing light',
    surface: 'light',
    here: (w, i) => clamp(mana(w, i) * 1.5 - 0.5),
    lasts: 1200,
    worth: 0.85,
  },
} satisfies Record<string, Medium>;
export type MediumKey = keyof typeof MEDIA;
export const can = (w: World, i: number, k: MediumKey) => {
  const m: Medium = MEDIA[k];
  return (!m.tech || know(w, i, TK[m.tech])) && m.here(w, i) > 0.02;
};
