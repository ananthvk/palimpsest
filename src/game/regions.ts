// The regions of a large realm, told for its page: who would rather leave, and what they say about it.
import { P, V } from '../sim/core';
import { reasonOf } from '../sim/regions';
import type { World } from '../sim/types';

export interface RegionD {
  name: string;
  /** Share of the realm's provinces, and how far it is from leaving, both from 0 to 1. */ part: number;
  pull: number;
  free: boolean;
  why: string;
}
export function realmRegions(w: World, id: number): RegionD[] | null {
  const p = w.pol[id];
  if (!p || p.died || !p.regions?.length) return null;
  return p.regions
    .map(r => ({
      name: V(w.cities[r.city]),
      part: r.look.cells / p.cells,
      pull: Math.min(1, r.pull),
      free: r.free > 0.4,
      why: r.pull > 0.3 ? reasonOf(r.why, P(p), r.city) : '',
    }))
    .sort((a, b) => b.pull - a.pull);
}
