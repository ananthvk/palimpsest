// Canals. Where many loads are taken off one boat, carted over a low piece of land and put on another, somebody asks what
// it would cost to dig. A canal is kept open by whoever uses it, and silts up when nobody does.
import { P, V, ev, know } from '../core';
import { nearCity } from '../land';
import { foes } from '../realm';
import { chance, rint } from '../rng';
import { num } from '../rules';
import { TK } from '../tech';
import type { Polity, Route, World } from '../types';
import { canalDug, canalLost } from './told';
import { canalSteps, floats, opens } from './water';

export interface Canal {
  /** From water to water, the ends included. */ cells: number[];
  y: number;
  by: number;
  /** The last year something floated on it. */ used: number;
  /** It joins the sea on both sides, so that ships need not go round. */ ships: boolean;
  gone?: number;
}
const DIG = {
  /** Provinces that can be dug with spades, with sums and locks, and with engines. */ spades: 2,
  locks: 6,
  engines: 9,
  /** The most that the ground may rise on the way, without locks, with them and with engines. */ flat: 0.07,
  steps: 0.16,
  cuts: 0.28,
  /** Hills are not dug through at any price. */ rough: 2.9,
  /** Goods that must go that way, for each province to dig. */ pays: 1.6,
  /** Cost for each province, in parts of a year's income, and the least. */ share: 0.45,
  least: 8,
  begin: 0.12,
  /** Years without a boat until it is a ditch with reeds in it. */ idle: 90,
  most: 60,
  /** Routes looked at in a year. */ looks: 4,
  /** The part of the way that the digger must hold. The rest is dug by leave of neighbours it is at peace with. */ holds: 0.5,
};
/** Goods between two steps of the map, whichever way they go. */
const pair = (w: World, i: number, j: number) => Math.min(i, j) * w.m.n + Math.max(i, j);

/** How far somebody who knows this much can dig, and how much the ground may rise. */
function reach(w: World, i: number): [far: number, rise: number] | null {
  if (!know(w, i, TK.irrigation) || !know(w, i, TK.masonry)) return null;
  if (know(w, i, TK.steam)) return [DIG.engines, DIG.cuts];
  if (know(w, i, TK.castles) || know(w, i, TK.compass)) return [DIG.locks, DIG.steps];
  return [DIG.spades, DIG.flat];
}
/** Pieces of a route that go by cart from one water to another. The ends of each are on the water. */
function portages(w: World, r: Route, dug: Set<number>): number[][] {
  const m = w.m;
  const wet = (k: number) => {
    const [i, j] = [r.path[k], r.path[k + 1]];
    return !m.land[i] || !m.land[j] || floats(m, dug, i, j);
  };
  const out: number[][] = [];
  let last = -1;
  for (let k = 0; k + 1 < r.path.length; k++) {
    if (!wet(k)) continue;
    if (last >= 0 && k > last) out.push(r.path.slice(last, k + 1));
    last = k + 1;
  }
  return out;
}
/** The realm that can dig through this piece of land: the one that holds most of it, if nobody on the way is its enemy. */
function digger(w: World, cells: number[]): Polity | null {
  const m = w.m;
  if (cells.some(i => !m.land[i] || !w.own[i] || m.rough[i] > DIG.rough)) return null;
  const held = new Map<number, number>();
  for (const i of cells) held.set(w.own[i], (held.get(w.own[i]) ?? 0) + 1);
  const [id, much] = [...held].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  if (much < cells.length * DIG.holds || [...held.keys()].some(q => foes(w, id, q))) return null;
  const p = w.pol[id];
  const can = reach(w, p.cap);
  if (!can || cells.length - 1 > can[0]) return null;
  const heights = cells.map(i => m.elev[i]);
  return Math.max(...heights) - Math.min(...heights) <= can[1] ? p : null;
}
export function canals(w: World) {
  upkeep(w, w.canals ?? []);
  const all = w.canals!;
  if (!w.routes.length || all.length >= DIG.most) return;
  for (let n = 0; n < DIG.looks; n++) if (look(w, all, w.routes[rint(w, w.routes.length)])) return;
}
/** One route is followed from end to end, by somebody with a stick and a notebook. */
function look(w: World, all: Canal[], r: Route): boolean {
  const dug = canalSteps(w);
  const gaps = portages(w, r, dug);
  if (!gaps.length) return false;
  const goods = new Map<number, number>();
  for (const q of w.routes) {
    for (let k = 1; k < q.path.length; k++) {
      const key = pair(w, q.path[k - 1], q.path[k]);
      goods.set(key, (goods.get(key) ?? 0) + q.v);
    }
  }
  for (const cells of gaps) {
    const p = digger(w, cells);
    if (!p) continue;
    const far = cells.length - 1;
    const least = Math.min(...cells.slice(1).map((c, k) => goods.get(pair(w, cells[k], c)) ?? 0));
    const price = far * Math.max(DIG.least, p.income * DIG.share);
    if (least * num(w, 'waterways.canals') < DIG.pays * far || p.gold < price * 1.3) continue;
    if (!chance(w, DIG.begin * (0.4 + p.ruler.stew + 0.5 * p.ruler.amb))) continue;
    p.gold -= price;
    const seaward = (c: number) => w.m.coast[c] > 0;
    const ships = seaward(cells[0]) && seaward(cells[far]);
    all.push({ cells, y: w.year, by: p.id, used: w.year, ships });
    p.ruler.deeds.push('had a canal dug');
    const [a, b] = [w.cities[r.a], w.cities[r.b]];
    ev(
      w,
      'trade',
      far > 2 || ships ? 2 : 1,
      canalDug(w, P(p), p.ruler.name, nearCity(w, cells[far >> 1]), V(a), V(b), far, ships),
      cells[far >> 1],
    );
    return true;
  }
  return false;
}
function upkeep(w: World, all: Canal[]) {
  const used = new Set<number>();
  for (const r of w.routes)
    {for (let k = 1; k < r.path.length; k++) used.add(pair(w, r.path[k - 1], r.path[k]));}
  for (const c of all) {
    if (c.gone) continue;
    if (c.cells.some((i, k) => k > 0 && used.has(pair(w, c.cells[k - 1], i)))) c.used = w.year;
    if (w.year - c.used < DIG.idle && reaches(w, c)) continue;
    c.gone = w.year;
    ev(w, 'trade', 0, canalLost(w, nearCity(w, c.cells[0]), w.year - c.y), c.cells[0]);
  }
  // Old ditches are forgotten in the end.
  w.canals = all.filter(c => !c.gone || w.year - c.gone < 400);
}
/** A canal needs water at both ends. When its river has gone elsewhere, it is a ditch. */
function reaches(w: World, c: Canal): boolean {
  const m = w.m;
  const wet = (i: number) =>
    m.flux[i] >= 14 ||
    m.coast[i] > 0 ||
    m.nb.slice(i * 8, i * 8 + 8).some(j => j >= 0 && opens(m, i, j)) ||
    (w.canals ?? []).some(o => o !== c && !o.gone && o.cells.includes(i));
  return c.cells.every(i => m.land[i]) && wet(c.cells[0]) && wet(c.cells[c.cells.length - 1]);
}
