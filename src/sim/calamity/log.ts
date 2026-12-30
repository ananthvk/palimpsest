// The worst that ever happened, kept for the page about it.
import type { World } from '../types';

export interface Blow {
  y: number;
  /** Which calamity, a key of CALAMITIES or of the world's own. */ k: string;
  c: number;
  /** Thousands who died. */ dead: number;
  at: string;
}
export interface Woes {
  worst: Blow[];
  /** How often each kind has struck where people lived. */ count: Record<string, number>;
  ships: number;
  /** Kinds of animals that are gone, with the year and the reason. */ gone: {
    beast: number;
    y: number;
    why: string;
  }[];
}
export const logOf = (w: World): Woes => (w.woes ??= { worst: [], count: {}, ships: 0, gone: [] });
const MOST = 60;
export function record(w: World, b: Blow) {
  const l = logOf(w);
  l.count[b.k] = (l.count[b.k] ?? 0) + 1;
  l.worst.push(b);
  if (l.worst.length <= MOST) return;
  let least = 0;
  l.worst.forEach((x, i) => {
    if (x.dead < l.worst[least].dead) least = i;
  });
  l.worst.splice(least, 1);
}
