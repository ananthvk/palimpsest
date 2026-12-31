// What a land remembers. The great blows and the miracles that really fell on a place are kept here in a few numbers, so
// that the stories people tell later can grow from them. No law reads this list, and it uses no dice.
import type { PowerKey } from './powers';
import type { World } from './types';

export type TaleKind =
  | PowerKey
  | 'drought'
  | 'plague'
  | 'quake'
  | 'volcano'
  | 'flood'
  | 'storm'
  | 'wave'
  | 'cold'
  | 'locusts'
  | 'fire'
  | 'star'
  /** Land that went under with a town on it, and land that came up. */
  | 'sunk'
  | 'risen';
export interface Tale {
  y: number;
  k: TaleKind;
  /** Where. */ c: number;
  /** Which god of the Pantheon did it, or 0 for the nameless one of the Sandbox. Absent when no one did. */ g?: number;
  /** The faith and the people of the place, then. */ r: number;
  p: number;
  /** The town it happened to, where that is not the nearest one. */ of?: number;
}
const MOST = 260;
export function remember(w: World, k: TaleKind, c: number, g?: number, of?: number) {
  if (c < 0 || !w.m.land[c]) return;
  const a = (w.tales ??= []);
  const last = a[a.length - 1];
  // A quake a god asked for is told once, with the god in it.
  if (last && last.y === w.year && last.c === c && last.k === k) {
    if (g !== undefined) last.g = g;
    return;
  }
  a.push({ y: w.year, k, c, r: w.rel[c], p: w.cul[c], ...(g === undefined ? {} : { g }), ...(of ? { of } : {}) });
  if (a.length <= MOST) return;
  // Droughts are forgotten first, then whatever is oldest.
  const small: TaleKind[] = ['drought', 'fire', 'storm', 'cold', 'locusts'];
  const dry = a.findIndex(t => small.includes(t.k) && t.g === undefined);
  a.splice(Math.max(0, dry), 1);
}
