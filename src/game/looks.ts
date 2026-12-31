// What each quarter of a town looks like in a given year. Quarters built in stone keep the manner of their time. Quarters
// built in wood have been built again since, so they follow the fashion.
import type { Style } from '../sim/building';
import type { Genes } from '../sim/building/shapes';
import { STUFF } from '../sim/building/stuff';
import type { City, World } from '../sim/types';

export interface StyleIn {
  name: string;
  genes: Genes;
  hue: number;
  /** How much is put on the walls, 0 to 1. */ dress: number;
  /** The colour of the other people, in a style that two peoples made together. */ second?: number;
}
export interface BuildIn {
  /** year, style, material */ log: [number, number, string][];
  styles: Record<number, StyleIn>;
}
export interface Look extends StyleIn {
  stuff: string;
  /** The colour of the walls. */ wall: number;
  /** The age of the tools it was built with, 0 to 10. */ era: number;
}
/** The part of a style that a picture of it needs. */
export const styleIn = (w: World, s: Style): StyleIn => {
  const second = s.from?.length === 2 ? w.styles![s.from[1] - 1].hue : undefined;
  return { name: s.name, genes: s.genes, hue: s.hue, dress: s.dress, second };
};
export function buildIn(w: World, c: City): BuildIn | null {
  if (!c.built?.log.length) return null;
  const styles: BuildIn['styles'] = {};
  for (const [, id] of c.built.log) {
    styles[id] = styleIn(w, w.styles![id - 1]);
  }
  return { log: c.built.log, styles };
}
const PLAIN: Genes = { roof: 'gable', door: 'beam', tower: 'square', plan: 'row', trim: 'plain' };
const dice = (a: number, b: number) => {
  const s = Math.sin(a * 91.7 + b * 47.3) * 43758.5453;
  return s - Math.floor(s);
};
const GREAT = ['palace', 'temple', 'wonder', 'rich'];
const WEAK = ['hide', 'reed', 'mud', 'wood'];
/** People paint what they can. A frame of steel carries any colour, a mud wall mostly its own. */
export function painted(stuff: string, s: StyleIn): number {
  const share = STUFF[stuff].frame ? 0.14 + s.dress * 0.2 : s.dress * 0.1;
  const from = STUFF[stuff].color;
  const part = (shift: number) => {
    const [a, b] = [(from >> shift) & 255, (s.hue >> shift) & 255];
    return Math.round(a + (b - a) * share) << shift;
  };
  return part(16) | part(8) | part(0);
}
export function lookOf(
  b: BuildIn | null | undefined,
  q: { i: number; y: number; use: string },
  year: number,
  /** Which age it was in a year. */ ageOf: (year: number) => number = () => 4,
): Look {
  const log = (b?.log ?? []).filter((e, k) => !k || e[0] <= year);
  if (!log.length) {
    const plain = { name: '', genes: PLAIN, hue: 0xb5473a, dress: 0.2 };
    return { ...plain, stuff: 'wood', wall: STUFF.wood.color, era: ageOf(year) };
  }
  let now = log[0];
  log.forEach((e, k) => {
    if (!k) return;
    const gone = e[0] - Math.max(q.y, now[0]) > STUFF[now[2]].lasts * 0.8;
    if (e[0] <= q.y || dice(q.i, k) < (gone ? 0.85 : 0.35)) now = e;
  });
  const s = b!.styles[now[1]];
  // Not everybody moves into a glass house, even when the town is proud of them.
  const older = log.filter(e => e[2] !== 'glass').pop()?.[2] ?? 'concrete';
  const own = now[2] === 'glass' && q.use !== 'towers' && dice(q.i, 77) < 0.62 ? older : now[2];
  // Kings and gods can pay for stone when nobody else can.
  const stuff =
    GREAT.includes(q.use) && WEAK.includes(own) && log.some(e => !WEAK.includes(e[2])) ? 'stone' : own;
  return { ...s, stuff, wall: painted(stuff, s), era: ageOf(Math.max(q.y, now[0])) };
}
/** What most of a town looks like today. */
export function lookNow(w: World, c: City): Look | null {
  if (!c.built?.style) return null;
  const s = styleIn(w, w.styles![c.built.style - 1]);
  return {
    ...s,
    stuff: c.built.stuff,
    wall: painted(c.built.stuff, s),
    era: w.styles![c.built.style - 1].era,
  };
}
