// Places that matter in war. A pass, a ford, a neck of land or the narrow end of a strait is worth more than the grass on
// it, because everyone has to go through. Realms put forts there and on borders they are afraid of, and an army has to
// take the fort before it can go on.
import { apart } from './around';
import { P, cellsOf, ev, fresh, index, know, woven } from './core';
import { walled } from './small-told';
import { clamp } from './dmath';
import { nearCity } from './land';
import { chance, hash } from './rng';
import { ownName } from './naming';
import { TK } from './tech';
import type { StaticMap } from './terrain';
import type { Polity, World } from './types';

export type Choke = '' | 'pass' | 'ford' | 'neck' | 'strait';
export type FortKind = 'camp' | 'fort' | 'castle' | 'star' | 'base';
export interface Fort {
  id: number;
  name: string;
  cell: number;
  y: number;
  by: number;
  /** Who holds it now. */ own: number;
  kind: FortKind;
  at: Choke;
  /** Times it was taken, and times it held. */ fell: number;
  held: number;
  gone?: number;
  /** Part of a long wall, by number. */ wall?: number;
}
export const FORTS = {
  gap: 9,
  /** Provinces to each fort a realm can keep. */ each: 16,
  hold: { camp: 0.25, fort: 0.45, castle: 0.75, star: 0.95, base: 1 } as Record<FortKind, number>,
  wall: 5,
};
export const FORT_NAME: Record<FortKind, string> = {
  camp: 'A palisade',
  fort: 'A fort',
  castle: 'A castle',
  star: 'A star fort',
  base: 'A military base',
};
export const CHOKE_NAME: Record<Choke, string> = {
  '': 'a frontier',
  pass: 'a mountain pass',
  ford: 'a river crossing',
  neck: 'a neck of land',
  strait: 'a strait',
};

const known = new WeakMap<StaticMap, Uint8Array>();
const KIND: Choke[] = ['', 'pass', 'ford', 'neck', 'strait'];
const RING = [0, 1, 2, 4, 7, 6, 5, 3];
/** Where everyone has to go through. Worked out once for a map, from its shape alone. */
export function chokes(m: StaticMap): Uint8Array {
  const old = known.get(m);
  if (old) return old;
  const out = new Uint8Array(m.n);
  for (const i of m.landCells) {
    const ring = around(m, i);
    const ways = (ok: (j: number) => boolean) => {
      let n = 0;
      for (let k = 0; k < ring.length; k++) {
        if (ok(ring[k]) && !ok(ring[(k + ring.length - 1) % ring.length])) n++;
      }
      return n;
    };
    const land = (j: number) => j >= 0 && !!m.land[j];
    const easy = (j: number) => land(j) && m.rough[j] < m.rough[i] + 0.5;
    if (m.coast[i] && ways(land) >= 2) out[i] = 3;
    else if (m.rough[i] > 1.7 && ways(easy) >= 2) out[i] = 1;
    else if (m.coast[i] && narrows(m, i)) out[i] = 4;
    else if (m.flux[i] > 90 && m.rough[i] < 1.8) out[i] = 2;
  }
  known.set(m, out);
  return out;
}
/** The eight neighbours in the order one meets them walking round. */
function around(m: StaticMap, i: number): number[] {
  const all = Array.from({ length: 8 }, (_, d) => m.nb[i * 8 + d]);
  return RING.map(d => all[d]);
}
/** Is there other land just across the water? */
function narrows(m: StaticMap, i: number): boolean {
  const x = i % m.w;
  const y = (i - x) / m.w;
  for (const [dx, dy] of [
    [3, 0],
    [0, 3],
    [2, 2],
    [2, -2],
  ]) {
    const a = at(m, x + dx, y + dy);
    const b = at(m, x + (dx ? 1 : 0), y + Math.sign(dy));
    if (a >= 0 && b >= 0 && m.land[a] && !m.land[b]) return true;
  }
  return false;
}
const at = (m: StaticMap, x: number, y: number) => (y < 0 || y >= m.h || x >= m.w ? -1 : y * m.w + x);
export const chokeAt = (m: StaticMap, i: number): Choke => KIND[chokes(m)[i]];

const kindFor = (w: World, i: number): FortKind | null =>
  know(w, i, TK.flight)
    ? 'base'
    : know(w, i, TK.gunpowder)
      ? 'star'
      : know(w, i, TK.castles)
        ? 'castle'
        : know(w, i, TK.masonry)
          ? 'fort'
          : know(w, i, TK.bronze)
            ? 'camp'
            : null;

function build(w: World, p: Polity) {
  const mine = w.forts!.filter(f => !f.gone && f.own === p.id);
  if (mine.length >= 1 + p.cells / FORTS.each || p.gold < p.income * 0.6) return;
  const cs = cellsOf(p.id);
  const m = w.m;
  const key = chokes(m);
  let best = -1;
  let v = 0.62;
  for (let k = 0; k < 14; k++) {
    const i = cs[Math.floor((k * 7919 + w.year * 31 + p.id * 13) % cs.length)];
    let foe = 0;
    for (let d = 0; d < 8; d++) {
      const o = w.own[m.nb[i * 8 + d]];
      if (!o || o === p.id) continue;
      const r = p.relto.get(o);
      foe = Math.max(foe, clamp(0.35 + (r?.gr ?? 0) - (r?.ally ? 0.4 : 0) - 0.3 * (r?.op ?? 0)));
    }
    const near = key[i] === 4 ? Math.max(foe, 0.45) : foe;
    const worth = near * (key[i] ? 1.5 : 0.85) + (p.wars ? 0.1 : 0);
    if (near > 0 && worth > v && !w.forts!.some(f => !f.gone && apart(m, f.cell, i) < FORTS.gap)) {
      v = worth;
      best = i;
    }
  }
  if (best < 0) return;
  const kind = kindFor(w, best);
  if (!kind) return;
  p.gold -= p.income * 0.4;
  const c = w.cultures[p.cul];
  const f: Fort = {
    id: ++w.fortId!,
    name: fortName(w, c.lang, p.ruler.name),
    cell: best,
    y: w.year,
    by: p.id,
    own: p.id,
    kind,
    at: chokeAt(m, best),
    fell: 0,
    held: 0,
  };
  w.forts!.push(f);
  if (f.at) {
    ev(
      w,
      'war',
      0,
      fresh(w, [
        `${P(p)} builds ${f.name} on ${CHOKE_NAME[f.at]} near ${nearCity(w, best)}. There is no other way through`,
        `${p.ruler.name} of ${P(p)} looks at the map for a long time, and then builds ${f.name} on ${CHOKE_NAME[f.at]} near ${nearCity(w, best)}`,
      ]),
      best,
    );
  }
  longWall(w, p);
}
/** In worlds of fiction a word for a country cannot be made from the name of a king, so the fort keeps the name as it is. */
function fortName(w: World, lang: number, king: string): string {
  if (!w.cfg.fiction) return ownName(w, lang, king);
  const ways = [`Fort ${king}`, `${king}’s Hold`, `${king}’s Watch`];
  return ways[hash(w.fortId!, w.cfg.seed) % ways.length];
}
/** Enough forts along one border get joined up. */
function longWall(w: World, p: Polity) {
  const loose = w.forts!.filter(
    f => !f.gone && f.own === p.id && !f.wall && (f.kind === 'fort' || f.kind === 'castle'),
  );
  for (const s of loose) {
    const chain = [s];
    for (const f of loose) {
      if (!chain.includes(f) && chain.some(q => apart(w.m, q.cell, f.cell) < 40)) chain.push(f);
    }
    if (chain.length < FORTS.wall) continue;
    const id = ++w.fortId!;
    for (const f of chain) f.wall = id;
    ev(
      w,
      'war',
      2,
      woven(
        w,
        ...walled(
          P(p),
          nearCity(w, chain[0].cell),
          nearCity(w, chain[chain.length - 1].cell),
          w.year - Math.min(...chain.map(f => f.y)),
        ),
      ),
      s.cell,
    );
    return;
  }
}
/** What a fort adds to those who defend this province or the one beside it. Guns make old walls cheap. */
export function holdAt(w: World, i: number, guns: boolean): number {
  if (!w.forts?.length) return 1;
  const at = standing(w);
  let s = strength(at.get(i), guns, 1);
  for (let d = 0; d < 8; d++) s = Math.max(s, strength(at.get(w.m.nb[i * 8 + d]), guns, 0.55));
  return s;
}
function strength(f: Fort | undefined, guns: boolean, near: number): number {
  if (!f) return 1;
  const old = guns && (f.kind === 'fort' || f.kind === 'castle' || f.kind === 'camp') ? 0.35 : 1;
  return 1 + FORTS.hold[f.kind] * old * (f.at ? 1.4 : 1) * near * (f.wall ? 1.25 : 1);
}
let seen: { w: World; y: number; at: Map<number, Fort> } | null = null;
/** Forts by province, worked out once a year. */
function standing(w: World): Map<number, Fort> {
  if (seen?.w !== w || seen.y !== w.year) {
    seen = { w, y: w.year, at: new Map(w.forts!.filter(f => !f.gone).map(f => [f.cell, f])) };
  }
  return seen.at;
}
/** After a battle on its ground. */
export function tried(w: World, i: number, taken: boolean, by: Polity) {
  const f = w.forts?.length ? standing(w).get(i) : undefined;
  if (!f) return;
  if (!taken) {
    f.held++;
    return;
  }
  f.fell++;
  f.own = by.id;
  if (f.at && f.held > 5) {
    ev(
      w,
      'war',
      f.held > 14 ? 2 : 1,
      woven(
        w,
        [
          `${f.name}, on ${CHOKE_NAME[f.at]} near ${nearCity(w, i)}, falls to ${P(by)}`,
          `${P(by)} takes ${f.name}, which nobody takes, on ${CHOKE_NAME[f.at]} near ${nearCity(w, i)}`,
          `Somebody opens ${f.name} from inside. ${P(by)} walks in over ${CHOKE_NAME[f.at]} near ${nearCity(w, i)}`,
          `The last water in ${f.name} is gone, and so ${P(by)} has ${CHOKE_NAME[f.at]} near ${nearCity(w, i)}`,
        ],
        [`. It had held ${f.held} times before`, `. ${f.held} armies had given up in front of it`, `. It was the attack number ${f.held + 1}`],
        ['. The road is open', '. Behind it there is nothing but fields', '', '. The gate is carried home as a table'],
      ),
      i,
    );
  }
  f.held = 0;
}
export function forts(w: World) {
  w.forts ??= [];
  w.fortId ??= 0;
  index(w);
  for (const id of w.alive) {
    const p = w.pol[id];
    if (p.cells > 7 && (w.year + id) % 6 === 0 && chance(w, 0.55)) build(w, p);
  }
  for (const f of w.forts) {
    if (f.gone) continue;
    const o = w.own[f.cell];
    if (o && !w.occ[f.cell]) f.own = o;
    if ((w.year + f.id) % 20) continue;
    const p = o ? w.pol[o] : null;
    const edge = [0, 1, 2, 3, 4, 5, 6, 7].some(d => {
      const j = w.m.nb[f.cell * 8 + d];
      return j < 0 || w.own[j] !== o;
    });
    // A fort in the middle of a country guards nothing. It is kept for a while out of habit.
    if (!p || (!edge && !f.at && chance(w, 0.4))) {
      f.gone = w.year;
      continue;
    }
    const now = kindFor(w, f.cell);
    if (now && FORTS.hold[now] > FORTS.hold[f.kind] && p.gold > p.income && chance(w, 0.3)) f.kind = now;
  }
  if (w.forts.length > 500) w.forts = w.forts.filter(f => !f.gone || f.wall);
}
