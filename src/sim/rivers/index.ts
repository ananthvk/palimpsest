// Rivers as people live with them: roads for boats, ditches to be bridged, and now and then the end of everything. Four
// laws. `seasons` shuts roads for a part of the year, `bridges` crosses rivers, `waterways` puts goods on them and digs
// canals, and `rivers` lets them bury their beds, burst and move.
import { ev, V, know } from '../core';
import { clamp } from '../dmath';
import { CALAMITIES } from '../calamity/kinds';
import { blow } from '../calamity';
import { isOn, num } from '../rules';
import { TK } from '../tech';
import type { Route, World } from '../types';
import { bridges } from './bridges';
import { canals } from './canals';
import { frozen, shutHere } from './seasons';
import { silt } from './silt';
import { newPort } from './told';
import { canalSteps, crossing, floats, opens, rides, standing } from './water';

export { bridges };
const LOSS = {
  /** Part of a year's trade lost at one ford, and what a broad river adds to it. */ ford: 0.025,
  broad: 0.045,
  fords: 0.18,
  /** Part lost when the worst stretch is shut all year, or the river is frozen all year. */ shut: 0.5,
  ice: 0.25,
  most: 0.4,
};
/** What part of its trade a route loses on the way, and what part of the way it floats. Reckoned anew each year. */
function reckon(w: World, r: Route, dug: Set<number>) {
  const m = w.m;
  let afloat = 0;
  let fords = 0;
  let shut = 0;
  let ice = 0;
  for (let k = 1; k < r.path.length; k++) {
    const [i, j] = [r.path[k - 1], r.path[k]];
    if (!m.land[i] || !m.land[j]) continue;
    if (dug.size + m.flux[j] > 0 && floats(m, dug, i, j) && isOn(w, 'waterways')) {
      afloat++;
      ice = Math.max(ice, frozen(w, j));
      continue;
    }
    shut = Math.max(shut, shutHere(w, j));
    const at = isOn(w, 'bridges') ? crossing(m, i, j) : -1;
    if (at >= 0 && !standing(w, at)) fords += LOSS.ford + LOSS.broad * clamp((m.flux[at] - 12) / 60);
  }
  r.afloat = afloat / Math.max(1, r.path.length - 1);
  r.slow = Math.min(
    LOSS.most,
    Math.min(LOSS.fords, fords) + (LOSS.shut * shut) / 12 + (LOSS.ice * ice * r.afloat) / 12,
  );
}
/** Every route finds out what this year is like. */
export function passage(w: World) {
  const dug = canalSteps(w);
  for (const r of w.routes) reckon(w, r, dug);
}
/** What arrives of the trade of a route, against what set out: less for bad roads, more for what a boat can carry. */
export const arrives = (w: World, r: Route) =>
  (1 - (r.slow ?? 0)) * (1 + num(w, 'waterways.gain') * (r.afloat ?? 0));

export function waterways(w: World) {
  canals(w);
  harbours(w);
}
const PORT = {
  /** Part of a load that stays in a town where it changes from one boat, ship or cart to another. */ share: 0.012,
  /** The same where boats only tie up for the night. */ night: 0.003,
  /** Loads a year that make a port of a town. */ known: 9,
};
/** Towns where loads change hands grow rich: at a river mouth, at the end of a canal, where the boats have to stop. */
function harbours(w: World) {
  const m = w.m;
  const dug = canalSteps(w);
  const ports = (w.ports ??= {});
  const handled = new Map<number, number>();
  for (const r of w.routes) {
    const mode = (k: number) => {
      const [i, j] = [r.path[k], r.path[k + 1]];
      return !m.land[i] || !m.land[j] ? 'sea' : floats(m, dug, i, j) ? 'river' : 'road';
    };
    for (let k = 1; k + 1 < r.path.length; k++) {
      const town = w.city[r.path[k]];
      if (!town) continue;
      const [a, b] = [mode(k - 1), mode(k)];
      if (a !== 'river' && b !== 'river') continue;
      w.cities[town].trade += r.v * (a === b ? PORT.night : PORT.share);
      if (a !== b) handled.set(town, (handled.get(town) ?? 0) + r.v);
    }
  }
  for (const [town, loads] of handled) {
    if (loads < PORT.known || ports[town]) continue;
    ports[town] = w.year;
    const c = w.cities[town];
    const mouth =
      m.coast[c.cell] > 0 &&
      Array.from({ length: 8 }, (_, d) => m.nb[c.cell * 8 + d]).some(
        j => j >= 0 && !m.land[j] && opens(m, c.cell, j),
      );
    ev(w, 'trade', 1, newPort(w, V(c), mouth), c.cell);
  }
  for (const key of Object.keys(ports)) if (w.cities[+key].dead) delete ports[+key];
}
/** A river that has been held up too long comes down. */
export function rivers(w: World) {
  silt(w, (cell, height) =>
    blow(
      w,
      'flood',
      CALAMITIES.flood,
      cell,
      2.5 + Math.round(4 * Math.min(1.3, height)) / 2,
      1 + 1.6 * height,
    ),
  );
}
/** Whether a load can leave a province by boat on a river. */
export const byRiver = (w: World, i: number): boolean =>
  know(w, i, TK.boats) && w.m.down[i] >= 0 && rides(w.m, i, w.m.down[i]);
