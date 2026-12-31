// The names on the water. The simulation knows which waters there are and what they are called. This asks for them once a
// century and works out where on the map the names go.
import type { waterMap } from '../../game/waters';
import { fitLabels, type Label } from '../../render/overlay';
import { E } from '../engine';

type Waters = ReturnType<typeof waterMap>;
let asked = '';
let known: Waters | null = null;
let labels: Label[] = [];

/** A river bends too much for one long name, so its name stands beside its straightest stretch. */
const STRETCH = 9;
function straightest(cells: number[]): number[] {
  const m = E.m!;
  if (cells.length <= STRETCH) return cells;
  let best = cells;
  let far = -1;
  for (let k = 0; k + STRETCH <= cells.length; k++) {
    const part = cells.slice(k, k + STRETCH);
    const [a, b] = [part[0], part[STRETCH - 1]];
    // Names read from left to right, so a stretch that runs across is worth more than one that runs down.
    const reach = Math.abs(m.sx[a] - m.sx[b]) + 0.5 * Math.abs(m.sy[a] - m.sy[b]);
    if (reach > far) [best, far] = [part, reach];
  }
  return best;
}
/** Waters are the ground of the map, so their names stay smaller than those of realms. */
const LARGEST = 25;
/** How much room the name of a river has above its water, in provinces. */
const RIVER_ROOM = 1.5;
function placed(d: Waters): Label[] {
  const m = E.m!;
  const name = new Map(d.names.map(n => [n.id + 1, n.name]));
  const of = (id: number) => name.get(id) ?? '';
  const sea = Array.from({ length: m.n }, (_, i) => i).filter(i => !m.land[i]);
  const run = new Uint16Array(m.n);
  const banks: number[] = [];
  for (const [id, cells] of Object.entries(d.along)) {
    for (const i of straightest(cells)) {
      run[i] = +id + 1;
      banks.push(i);
    }
  }
  const rivers = fitLabels(m, run, of, 4, banks).map(l => ({ ...l, h: RIVER_ROOM, len: l.len * 1.2, n: 1 }));
  return [...fitLabels(m, d.of, of, 3, sea), ...rivers].map(l => ({ ...l, most: LARGEST }));
}
/** Asks for the names when the world or the century is another one. */
export function askWaters(done: () => void) {
  const key = `${E.mapVer}|${Math.floor(E.f!.year / 100)}`;
  if (key === asked) return;
  asked = key;
  void E.ask<Waters>('waters', 0).then(d => {
    if (key !== asked || !E.m) return;
    known = d;
    labels = d ? placed(d) : [];
    done();
  });
}
export const waterLabels = () => labels;
/** Which water a province of the sea belongs to. */
export const waterOf = (cell: number): number | undefined => {
  const id = known?.of[cell];
  return id ? id - 1 : undefined;
};
