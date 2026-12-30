// The record of one kind of people: when it appeared, what it holds against whom, and what has thinned it.
import { regard, tables } from '../sim/race';
import { reason } from '../sim/peoples';
import type { World } from '../sim/types';

export interface KindredD {
  /** Year it appeared, 0 for always, -1 for not yet. */ rose: number;
  how: string;
  gone: number;
  peak: { pop: number; y: number };
  /** The other kinds alive today, from the best liked to the worst. */ others: {
    many: string;
    /** From -1 to 1. */ feels: number;
    why: string;
    y: number;
  }[];
  /** What brought it low, when it is far below its best. */ low: string;
}
export function kindred(w: World, k: number): KindredD | null {
  const t = tables(w.m);
  const K = w.kinds;
  if (!t || !K || !t.folk[k]) return null;
  const others = t.folk
    .map((f, b) => ({ f, b }))
    .filter(x => x.b !== k && K.rose[x.b] >= 0 && !K.gone[x.b])
    .map(({ f, b }) => {
      const why = K.why[k * t.n + b];
      return { many: f.many, feels: regard(w, t, k, b), why: why?.s ?? '', y: why?.y ?? 0 };
    })
    .sort((a, b) => b.feels - a.feels);
  return {
    rose: K.rose[k],
    how: K.how[k],
    gone: K.gone[k],
    peak: { pop: K.peak[k], y: K.peakY[k] },
    others,
    low: K.peak[k] > 100 && K.pop[k] < K.peak[k] * 0.4 ? reason(t, K, k) : '',
  };
}
