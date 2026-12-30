// The first ships to go all the way round, or to the edge. The way they take is a real one over open water.
import { chance, rint, wpick } from '../rng';
import { shorter } from '../around';
import { P, V, ev, know } from '../core';
import { TK } from '../tech';
import { person } from '../nobles';
import { sailRange } from '../realm';
import { clamp, sq } from '../dmath';
import { note } from '../nobles';
import { carrierOf } from './pictures';
import { thoughtOf } from './questions';
import type { Culture, Polity, World } from '../types';

export interface Trip {
  who: string;
  cul: number;
  pol: number;
  port: number;
  y: number;
  due: number;
  ships: number;
  /** Provinces of open water, there and back. */ far: number;
  /** Every few provinces of the way, for the map on its page. */ way: number[];
}
/** What the great voyage is worth as proof. Its own people know at once. The rest hear of it in time. */
export function learnedOf(w: World, c: Culture): number {
  const s = w.thought?.sailed;
  if (!s) return 0;
  return s.cul === c.id ? 6 : clamp((w.year - s.back) / 60) * 2;
}
const frozen = (w: World, i: number) => w.m.temp[i] + w.warm < 0.13;

/** The shortest way over water from a port back to itself from the other side, or to the edge of a flat world. */
function route(w: World, port: number): number[] | null {
  const m = w.m;
  const from = new Int32Array(m.n).fill(-2);
  /** How far east each province lies when nobody jumps back at the seam. */
  const x = new Int32Array(m.n);
  const back = (i: number) => {
    const out: number[] = [];
    for (let k = i; k >= 0; k = from[k]) out.push(k);
    return out;
  };
  const queue = [port];
  from[port] = -1;
  x[port] = port % m.w;
  for (let h = 0; h < queue.length; h++) {
    const i = queue[h];
    const col = i % m.w;
    if (!m.round && (col === 0 || col === m.w - 1)) return back(i).reverse();
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j < 0 || m.land[j] || frozen(w, j)) continue;
      const at = x[i] + shorter(m, (j % m.w) - col);
      if (from[j] === -2) {
        from[j] = i;
        x[j] = at;
        queue.push(j);
      } else if (m.round && Math.abs(at - x[j]) > m.w / 2) {
        return [...back(i).reverse(), ...back(j)];
      }
    }
  }
  return null;
}
function setOut(w: World) {
  const t = thoughtOf(w);
  const town = wpick(
    w,
    w.cities.filter(
      c => c && !c.dead && w.own[c.cell] && w.m.coast[c.cell] && know(w, c.cell, TK.ocean) && c.pop > 8,
    ),
    c => Math.sqrt(c.pop) * (0.15 + sq(w.cultures[w.cul[c.cell]].tr[5])),
  );
  if (!town) return;
  const way = route(w, town.cell);
  if (!way) return;
  const p = w.pol[w.own[town.cell]];
  const who = person(w, w.cul[town.cell]).name;
  const far = way.length * (w.m.round ? 1 : 2);
  const ships = 3 + rint(w, 4);
  t.trip = {
    who,
    cul: w.cul[town.cell],
    pol: p.id,
    port: town.cell,
    y: w.year,
    due: w.year + 1 + Math.round(far / 90),
    ships,
    far,
    way: way.filter((_, k) => k % 4 === 0 || k === way.length - 1),
  };
  ev(
    w,
    'tech',
    1,
    `${who} leaves ${V(town)} with ${ships} ships, and will not turn round until there is a reason to. ${P(p)} pays for the biscuits`,
    town.cell,
  );
}
function comeHome(w: World, q: Trip) {
  const t = thoughtOf(w);
  t.trip = undefined;
  const town = w.cities[w.city[q.port]];
  const at = town ? V(town) : 'a harbour that is no longer there';
  const reach = sailRange(w.k0[q.port], w.k1[q.port]);
  // Far is dangerous. Better hulls make it less so.
  if (chance(w, clamp(q.far / (q.far + reach * 6), 0.15, 0.85))) {
    t.lost = (t.lost ?? 0) + 1;
    const s = `The ships of ${q.who} are ${w.year - q.y} years out of ${at}, and the families stop coming down to the harbour`;
    note(t.log, { k: 'shape', y: w.year, c: q.cul, s }, 90);
    ev(w, 'tech', 1, s, q.port);
    return;
  }
  t.sailed = { ...q, back: w.year };
  const left = 1 + rint(w, Math.max(1, q.ships - 2));
  const ships = left > 1 ? `${left} ships come` : 'One ship comes';
  const s = w.m.round
    ? `${ships} into ${at} from the wrong side. ${q.who} set out ${w.year - q.y} years ago in the other direction and never turned round. The world is a ball`
    : `${ships} back to ${at}, and ${q.who} asks for a chair. They have seen the sea pour off the edge of the world, and heard nothing hit the ground`;
  note(t.log, { k: 'shape', y: w.year, c: q.cul, s }, 90);
  ev(w, 'tech', 3, s, q.port);
  const p = w.pol[q.pol];
  if (!p.died) p.legit = clamp(p.legit + 0.12);
}
/** Someone who can fly looks over the edge of a flat world. */
function lookUnder(w: World) {
  const t = thoughtOf(w);
  const c = carrierOf(w);
  if (!c || t.under || w.year % 5) return;
  const p = w.alive.map(i => w.pol[i]).find(q => know(w, q.cap, TK.flight));
  if (!p || !chance(w, 0.08)) return;
  t.under = w.year;
  const who = person(w, p.cul).name;
  const s = `${who} of ${P(p)} flies over the edge and looks underneath. The world is ${c.say}. The report is one page long, and is asked for twice`;
  note(t.log, { k: 'shape', y: w.year, c: p.cul, s }, 90);
  ev(w, 'tech', 3, s, p.cap);
}
export function voyages(w: World) {
  const t = w.thought;
  if (t?.trip) {
    if (w.year >= t.trip.due) comeHome(w, t.trip);
  } else if (!t?.sailed && w.year % 4 === 0 && w.firsts.ocean && chance(w, 0.09)) setOut(w);
  if (!w.m.round) lookUnder(w);
}
export type { Polity };
