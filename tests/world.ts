// The small world that the tests share.
import { buildMap } from '../src/sim/terrain';
import { step } from '../src/sim/step';
import type { World } from '../src/sim/types';

export const cfg = { seed: 11, w: 100, h: 64, shape: 'continents' as const, land: 0.38 };
export const map = buildMap(cfg);
export const run = (w: World, n: number) => {
  for (let i = 0; i < n; i++) {
    step(w);
    w.out.length = 0;
  }
  return w;
};
export const sig = (w: World) => {
  let h = 0;
  for (const i of w.m.landCells) {
    h = (Math.imul(h, 31) + w.own[i] * 7 + w.cul[i] * 13 + w.rel[i] * 3 + Math.round(w.pop[i] * 1000)) | 0;
  }
  return `${h}/${w.rng}/${w.pol.length}/${w.wars.length}`;
};
