// Bridges. People build one where enough goods have to cross a river, out of what they have and know. It wears out, floods
// take it, armies break it behind them, and somebody builds the next one if there is still a reason to cross.
import { P, ev } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { chance } from '../rng';
import { num } from '../rules';
import type { Polity, World } from '../types';
import { bridgeKind, possible, type BridgeKey } from './bridge-kinds';
import { bridgeAged, bridgeBroken, bridgeBuilt, bridgeDry, bridgeTaken } from './told';
import { RIVER, crossing } from './water';

export type Fall = 'flood' | 'war' | 'age' | 'dry';
export interface Bridge {
  cell: number;
  kind: BridgeKey;
  /** The year it was built. */ y: number;
  /** The realm that paid for it, or 0 when the people of the place did. */ by: number;
  /** The last year goods went over it. */ used: number;
  /** 0 new, 1 falling down. */ worn: number;
  /** When it fell, while nothing stands there. */ fell?: number;
  how?: Fall;
  /** Those that stood here before: which, from when, until when, and what became of them. */
  past: [kind: BridgeKey, from: number, to: number, how: Fall | 'better'][];
}
const CARE = {
  /** Goods that must want to cross before a bridge pays: for a small river, and for each hundred of water. */ least: 1.2,
  wide: 3,
  /** Chance a year that somebody begins, for each time over that it would pay. */ begin: 0.05,
  /** The part of a year's income that one unit of cost is, and the least it is. */ share: 0.25,
  /** Years without goods after which nobody mends it, and until a fallen one is forgotten. */ idle: 25,
  forgotten: 150,
  /** Most bridges the world remembers. The least used are forgotten first. */ most: 160,
  /** Bridges before the last one that are remembered. */ past: 8,
  /** Chance that a battle beside a bridge breaks it. */ battle: 0.12,
};

/** Goods that cross each river, by the province where they do. */
export function crossings(w: World): Map<number, number> {
  const use = new Map<number, number>();
  for (const r of w.routes) {
    for (let k = 1; k < r.path.length; k++) {
      const at = crossing(w.m, r.path[k - 1], r.path[k]);
      if (at >= 0) use.set(at, (use.get(at) ?? 0) + r.v);
    }
  }
  return use;
}
const realmAt = (w: World, i: number): Polity | null => (w.own[i] ? w.pol[w.own[i]] : null);
const priceOf = (p: Polity, k: BridgeKey, water: number) =>
  bridgeKind(k).cost * (0.5 + water / 100) * Math.max(1, p.income * CARE.share);

export function bridges(w: World) {
  const all = (w.bridges ??= {});
  const use = crossings(w);
  for (const [cell, goods] of use) {
    const b = all[cell];
    if (b && !b.fell) b.used = w.year;
    consider(w, cell, goods, b);
  }
  for (const key of Object.keys(all)) age(w, all[+key]);
  const fights = new Set(w.battles);
  for (const cell of fights) {
    const b = all[cell];
    if (b && !b.fell && chance(w, CARE.battle)) {
      fall(w, b, 'war');
      ev(w, 'war', 0, bridgeBroken(w, nearCity(w, cell), b), cell);
    }
  }
  forget(w, all, use);
}
/** Somebody looks at the river, at the queue in front of it, and at the money there is. */
function consider(w: World, cell: number, goods: number, b: Bridge | undefined) {
  const water = w.m.flux[cell];
  const pays = (goods * num(w, 'bridges.eager')) / (CARE.least + (CARE.wide * water) / 100);
  if (pays < 1 || !chance(w, CARE.begin * Math.min(4, pays))) return;
  const p = realmAt(w, cell);
  const free = (k: BridgeKey) => bridgeKind(k).cost === 0;
  const kind = possible(w, cell).find(k => free(k) || (p && p.gold > priceOf(p, k, water) * 1.5));
  if (!kind) return;
  const old = b && !b.fell ? b : undefined;
  // What stands is pulled down only for something much better, or when it is nearly gone.
  if (
    old &&
    (kind === old.kind || bridgeKind(kind).worth < bridgeKind(old.kind).worth + (old.worn > 0.6 ? 0.1 : 0.9))
  )
    {return;}
  const paid = p && !free(kind) ? p : null;
  if (paid) paid.gold -= priceOf(paid, kind, water);
  const past = b?.past ?? [];
  if (old) past.push([old.kind, old.y, w.year, 'better']);
  const next: Bridge = {
    cell,
    kind,
    y: w.year,
    by: paid?.id ?? 0,
    used: w.year,
    worn: 0,
    past: past.slice(-CARE.past),
  };
  w.bridges![cell] = next;
  if (free(kind) && past.length) return;
  const great = water > 90 && bridgeKind(kind).worth >= 3;
  ev(
    w,
    'trade',
    great ? 2 : bridgeKind(kind).cost > 1 ? 1 : 0,
    bridgeBuilt(w, nearCity(w, cell), paid && P(paid), next, b),
    cell,
  );
}
/** Time, and whether anybody still cares. */
function age(w: World, b: Bridge) {
  if (b.fell) return;
  if (w.m.flux[b.cell] < RIVER.ford) {
    fall(w, b, 'dry');
    if (bridgeKind(b.kind).cost > 1) ev(w, 'nature', 1, bridgeDry(w, nearCity(w, b.cell), b), b.cell);
    return;
  }
  const p = realmAt(w, b.cell);
  const kept =
    w.year - b.used < CARE.idle && w.pop[b.cell] > 0.5 && (!p || p.gold > 0 || bridgeKind(b.kind).cost === 0);
  // Mending never makes an old bridge new.
  b.worn = clamp(b.worn + (kept ? 0.3 : 1) / bridgeKind(b.kind).lasts);
  if (b.worn < 1) return;
  fall(w, b, 'age');
  ev(w, 'trade', bridgeKind(b.kind).cost > 1 ? 1 : 0, bridgeAged(w, nearCity(w, b.cell), b), b.cell);
}
function fall(w: World, b: Bridge, how: Fall) {
  b.fell = w.year;
  b.how = how;
  b.past = [...b.past, [b.kind, b.y, w.year, how] as Bridge['past'][0]].slice(-CARE.past);
}
/** High water at a bridge. `force` is 0 for wet feet and 1 for the worst that a river can do. */
export function flooded(w: World, cell: number, force: number): boolean {
  const b = w.bridges?.[cell];
  if (!b || b.fell || !chance(w, clamp(force * 1.3) * (1 - bridgeKind(b.kind).holds))) return false;
  fall(w, b, 'flood');
  ev(w, 'nature', bridgeKind(b.kind).cost > 1 ? 1 : 0, bridgeTaken(w, nearCity(w, cell), b), cell);
  return true;
}
/** Places where a bridge was once are kept for a while, because people go on calling them that. */
function forget(w: World, all: Record<number, Bridge>, use: Map<number, number>) {
  for (const key of Object.keys(all)) {
    const b = all[+key];
    if (b.fell && w.year - b.fell > CARE.forgotten && !use.has(b.cell)) delete all[+key];
  }
  const left = Object.values(all);
  if (left.length <= CARE.most) return;
  left.sort((a, b) => a.used - b.used || a.cell - b.cell);
  for (const b of left.slice(0, left.length - CARE.most)) delete all[b.cell];
}
