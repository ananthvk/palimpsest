// What an army is made of. A world with one kind of power has one kind of army. Where there is mana, or gods, or the dead
// can be had, a realm fields whatever its people can do, and some of it is good against some of the rest: priests against
// the dead, the dead against those who can be frightened. To add a kind of troops, add an entry.
import { clamp } from './dmath';
import { skillsOf } from './magic';
import { champion } from './divine/field';
import { risen } from './souls/binders';
import { sworn } from './spirits';
import { TK, has } from './tech';
import type { Polity, World } from './types';

interface Troop {
  name: string;
  /** What share of an army they are, against 1 for everybody else. */ many: (w: World, p: Polity) => number;
  /** What one of them is worth. */ worth: number;
  /** What it is good against, and by how much. */ beats: Partial<Record<TroopKey, number>>;
}
export type TroopKey =
  'common' | 'riders' | 'guns' | 'mages' | 'priests' | 'dead' | 'spirits' | 'half' | 'strange' | 'engines';
export const TROOPS: Record<TroopKey, Troop> = {
  common: { name: 'soldiers on foot', many: () => 1, worth: 1, beats: {} },
  riders: {
    name: 'riders',
    many: (w, p) =>
      has(p.k0, p.k1, TK.riding) && !has(p.k0, p.k1, TK.railways) ? 0.12 + 0.35 * w.m.graze[p.cap] : 0,
    worth: 1,
    beats: { mages: 0.25 },
  },
  guns: {
    name: 'gunners',
    many: (w, p) => (has(p.k0, p.k1, TK.gunpowder) ? 0.2 : 0),
    worth: 1,
    beats: { riders: 0.25, strange: 0.2 },
  },
  mages: {
    name: 'mages',
    many: (w, p) =>
      w.m.mana ? Math.min(0.3, 0.5 * Math.max(0, ...skillsOf(w, p.cul).map(s => (s.a.lost ? 0 : s.v)))) : 0,
    worth: 1,
    beats: { common: 0.15, spirits: 0.3, engines: 0.2 },
  },
  priests: {
    name: 'priests whose god answers',
    many: (w, p) => {
      const g = w.pan?.free ? w.pan.of[p.rel] : 0;
      return g && !w.pan!.gods[g - 1].fell ? 0.06 + 0.12 * (w.religions[p.rel]?.zeal ?? 0) : 0;
    },
    worth: 1,
    beats: { dead: 0.8, mages: 0.15 },
  },
  dead: {
    name: 'the dead',
    many: (w, p) => 0.8 * risen(w, p),
    worth: 1.2,
    beats: { common: 0.3, riders: 0.4 },
  },
  spirits: {
    name: 'people with a spirit beside them',
    many: (w, p) => 0.5 * sworn(w, p),
    worth: 1.7,
    beats: { dead: 0.3, guns: 0.2, half: 0.15 },
  },
  half: {
    name: 'half a god',
    many: (w, p) => 0.3 * champion(w, p),
    worth: 3,
    beats: { common: 0.3, dead: 0.2 },
  },
  strange: {
    name: 'fighters of a kind of their own',
    many: (w, p) => (w.m.nat && (w.cultures[p.cul].kind ?? 0) > 0 ? 0.35 : 0),
    worth: 1,
    beats: { riders: 0.15 },
  },
  engines: {
    name: 'machines in armour',
    many: (w, p) => (has(p.k0, p.k1, TK.flight) ? 0.35 : 0),
    worth: 1,
    beats: { common: 0.2, strange: 0.2, spirits: 0.15 },
  },
};
const KEYS = Object.keys(TROOPS) as TroopKey[];
export type Host = Partial<Record<TroopKey, number>>;
const made = new WeakMap<World, { y: number; by: Map<number, Host> }>();
/** The shares of an army, adding up to one. Read off the world, once a year for each realm. */
export function hostOf(w: World, p: Polity): Host {
  let year = made.get(w);
  if (year?.y !== w.year) made.set(w, (year = { y: w.year, by: new Map() }));
  const old = year.by.get(p.id);
  if (old) return old;
  const h: Host = {};
  let all = 0;
  for (const k of KEYS) {
    const n = TROOPS[k].many(w, p);
    if (n > 0.005) all += h[k] = n;
  }
  for (const k of KEYS) if (h[k]) h[k]! /= all;
  year.by.set(p.id, h);
  return h;
}
/** How an army of `a` fares against one of `d` because of what the two are made of, around 1. */
export function madeFor(w: World, a: Polity, d: Polity): number {
  const [x, y] = [hostOf(w, a), hostOf(w, d)];
  const side = (m: Host, o: Host) => {
    let s = 0;
    for (const k of KEYS) {
      if (!m[k]) continue;
      let good = TROOPS[k].worth;
      for (const [q, by] of Object.entries(TROOPS[k].beats)) {
        good += by * Math.min(1, 2 * (o[q as TroopKey] ?? 0));
      }
      s += m[k]! * good;
    }
    return s;
  };
  return clamp(side(x, y) / side(y, x), 0.4, 2.5);
}
