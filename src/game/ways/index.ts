// How a people lives: what it wears, eats and sleeps under. Asked for by the page of a people, and by the page of a realm
// for the people who rule it.
import { clamp } from '../../sim/dmath';
import type { World } from '../../sim/types';
import { lookOf } from './look';
import type { Look } from '../../sim/race';
import { homeOf, type Home } from './home';
import { livedIn } from './land';
import { tableOf, type Table } from './table';
import { wearOf, type Wear } from './wear';

export interface WaysD {
  id: number;
  name: string;
  wear: Wear;
  table: Table;
  home: Home;
  look: Look;
  tall: number;
  digs: boolean;
  /** Where their skin falls on the scale of their kind. */ tone: number;
  /** For the ground behind them: warmth, wet and how much of it is wood, high or by the water. */ land: {
    warm: number;
    wet: number;
    trees: number;
    high: number;
    coast: number;
    biome: number;
  };
}
export function waysOf(w: World, id: number): WaysD | null {
  const l = livedIn(w, id);
  if (!l) return null;
  return {
    id,
    name: l.c.name,
    wear: wearOf(l),
    table: tableOf(l),
    home: homeOf(l),
    look: lookOf(l.folk),
    tall: l.folk?.tall ?? 1.75,
    digs: !!l.folk?.digs,
    // Strong sun darkens a people over the ages. Other kinds have reasons of their own.
    tone:
      !l.folk?.race || l.folk.race.key === 'human'
        ? clamp((l.warm - 0.25) * 1.5 + (l.own(31) - 0.5) * 0.4)
        : l.own(31),
    land: {
      warm: l.warm,
      wet: l.wet,
      trees: l.trees,
      high: l.high,
      coast: l.coast,
      biome: l.lands.indexOf(Math.max(...l.lands)),
    },
  };
}
