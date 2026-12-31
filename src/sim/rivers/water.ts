// What a river is to somebody who wants to go somewhere: a road for whoever has a boat, and a ditch for whoever has not.
// Everything here is read off the map and the canals. Nothing here changes the world.
import { bank, type StaticMap } from '../terrain';
import { clamp } from '../dmath';
import { know } from '../core';
import { TK } from '../tech';
import type { World } from '../types';
import { frozen } from './seasons';

export const RIVER = {
  /** Water that carries a loaded boat, and water that has to be waded, bridged or gone round. */ boat: 14,
  ford: 12,
  /** From here on nobody wades. There is a ferry, and it waits for the wind. */ broad: 60,
  /** A step down of more than this is a waterfall, and boats are carried round it. */ falls: 0.06,
};

/** The river runs from one of these provinces into the other. */
export const along = (m: StaticMap, i: number, j: number) => m.down[i] === j || m.down[j] === i;
/** A boat can go from one of these provinces to the other on the river, up or down. */
export function rides(m: StaticMap, i: number, j: number): boolean {
  if (!m.land[i] || !m.land[j] || !along(m, i, j)) return false;
  const [from, to] = m.down[i] === j ? [i, j] : [j, i];
  return m.flux[from] >= RIVER.boat && m.elev[from] - m.elev[to] < RIVER.falls;
}
/** The last province of a river that boats can leave for the sea. */
export const opens = (m: StaticMap, i: number, sea: number) => m.down[i] === sea && m.flux[i] >= RIVER.boat;

/** Every step that a canal makes possible, both ways, as one number for each pair of neighbours. */
export function canalSteps(w: World): Set<number> {
  const steps = new Set<number>();
  for (const c of w.canals ?? []) {
    if (c.gone) continue;
    for (let k = 1; k < c.cells.length; k++) {
      steps.add(c.cells[k - 1] * w.m.n + c.cells[k]);
      steps.add(c.cells[k] * w.m.n + c.cells[k - 1]);
    }
  }
  return steps;
}
/** Whether a load can go from one province to the next without being put on a cart. */
export const floats = (m: StaticMap, dug: Set<number>, i: number, j: number) =>
  rides(m, i, j) || (dug.size > 0 && dug.has(i * m.n + j));

/** The province whose river has to be crossed on the way from one province to the next, or -1. */
export function crossing(m: StaticMap, i: number, j: number): number {
  if (!m.land[i] || !m.land[j] || m.flux[j] < RIVER.ford || along(m, i, j)) return -1;
  return j;
}
/** A slanted step that slips between two provinces of one river without touching either. `d` is the direction of the step. */
export function slips(m: StaticMap, i: number, d: number): boolean {
  if (!(d & 1)) return false;
  const [a, b] = [m.nb[i * 8 + d - 1], m.nb[i * 8 + ((d + 1) & 7)]];
  if (a < 0 || b < 0 || !m.land[a] || !m.land[b]) return false;
  return (m.down[a] === b && m.flux[a] >= RIVER.ford) || (m.down[b] === a && m.flux[b] >= RIVER.ford);
}
/** A bridge that one can walk over today. */
export const standing = (w: World, cell: number) => {
  const b = w.bridges?.[cell];
  return b && !b.fell ? b : undefined;
};
/** What is left of the trouble of a river when there is a bridge: whoever holds the other end can still shut it. */
const BRIDGED = 0.35;
/** How much a river helps whoever stands behind it. A bridge takes most of that away, and so does ice. */
export function guarded(w: World, from: number, to: number): number {
  const plain = bank(w.m, from, to);
  if (plain === 1) return 1;
  const ice = frozen(w, to) / 12;
  return 1 + (plain - 1) * (standing(w, to) ? BRIDGED : 1 - 0.5 * ice);
}
/** Days lost at a river, in provinces of good road: next to none on a bridge, some at a ford, more where there is a ferry. */
export function wading(w: World, cell: number): number {
  const wide = clamp((w.m.flux[cell] - RIVER.ford) / (RIVER.broad - RIVER.ford));
  if (standing(w, cell)) return 0.05;
  const boats = know(w, cell, TK.boats) ? 0.6 : 1;
  return 0.35 + 1.1 * wide * boats;
}
/** The spring that a river comes from: always up the branch with the most water. It stays when the lower river moves. */
export function springOf(m: StaticMap, cell: number): number {
  let at = cell;
  for (let k = 0; k < m.n; k++) {
    let next = -1;
    for (let d = 0; d < 8; d++) {
      const j = m.nb[at * 8 + d];
      if (j < 0 || !m.land[j] || m.down[j] !== at || m.flux[j] < 4) continue;
      if (next < 0 || m.flux[j] > m.flux[next] || (m.flux[j] === m.flux[next] && j < next)) next = j;
    }
    if (next < 0) return at;
    at = next;
  }
  return at;
}
/** Whether an army at one of these places can be fed by boat from the other: one river, or two that meet. */
export function ferried(w: World, from: number, to: number): boolean {
  const m = w.m;
  const course = (cell: number) => {
    const out = [cell];
    for (let i = cell; out.length < 80;) {
      const j = m.down[i];
      if (j < 0 || !rides(m, i, j)) break;
      out.push(j);
      i = j;
    }
    return out;
  };
  const a = course(from);
  const b = new Set(course(to));
  return a.length + b.size > 2 && a.some(i => b.has(i));
}
