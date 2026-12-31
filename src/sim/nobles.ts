// What the four parts of intrigue share: the people who do it, the numbers that tune it, and how a wrong is remembered.
import { clamp } from './dmath';
import { gauss, rint, type HasRng } from './rng';
import { personName } from './language';
import { relOf } from './realm';
import type { Polity, World } from './types';

/** Every number that sets how much goes on behind the throne. Rates are per look at a court, not per year. */
export const INTRIGUE = {
  /** Realms smaller than this have no court to speak of. */ least: 12,
  /** Years between two looks at the same court. */ beat: 3,
  /** Most parties at one court. */ parties: 6,
  /** How often something happens at a court. */ stir: 0.3,
  /** How readily an unhappy party starts to plot. */ plot: 1,
  /** How often a plot to rebel on angry land becomes a rebellion at once. */ rise: 0.35,
  /** How often a feud draws blood. */ blood: 0.05,
  /** How often frightened realms bind themselves together. */ bloc: 0.16,
  /** How often a member of a bloc comes when called. */ oath: 0.42,
  /** Most members that join one war. */ called: 2,
  /** How often a realm sends spies, and how often they do something. */ spy: 0.12,
  job: 0.3,
  /** How often a caught spy is caught because of poor work. */ caught: 0.2,
  /** How often the head of a faith does something large. */ see: 0.24,
};

/** Someone with a name and a nature who is not a ruler, or not yet. */
export interface Person {
  name: string;
  fem: boolean;
  born: number;
  cul: number;
  amb: number;
  wile: number;
  loyal: number;
  mart: number;
}
export function person(w: World, cul: number, age = 28 + rint(w, 26)): Person {
  const c = w.cultures[cul];
  const fem = c.descent === 0 ? rint(w, 8) === 0 : c.descent === 1 ? rint(w, 8) > 0 : rint(w, 2) === 0;
  const roll = (mean: number) => clamp(mean + gauss(w) * 0.2, 0.02, 1);
  return {
    name: personName(w, w.langs, c.lang, fem),
    fem,
    born: w.year - age,
    cul,
    amb: roll(0.5),
    wile: roll(0.5),
    loyal: roll(0.35 + c.tr[3] * 0.4),
    mart: roll(0.25 + c.tr[0] * 0.5),
  };
}
/** The two things people would say first about someone. */
export function manner(p: Person): string {
  const says: [number, string][] = [
    [p.amb - 0.5, 'hungry for more'],
    [0.5 - p.amb, 'content with little'],
    [p.wile - 0.5, 'hard to read'],
    [0.5 - p.wile, 'easily fooled'],
    [p.loyal - 0.5, 'true to an oath'],
    [0.5 - p.loyal, 'loyal while it pays'],
    [p.mart - 0.6, 'happiest in armour'],
  ];
  says.sort((a, b) => b[0] - a[0]);
  return `${says[0][1]}, ${says[1][1]}`;
}
/** Chance of dying this year, by age, in a people that lives as long as this one does. */
export function mortal(w: World, p: Person): number {
  const span = w.m.nat ? w.m.nat.folk[w.cultures[p.cul].kind ?? 0].life : 1;
  const age = (w.year - p.born) / span;
  return age < 45 ? 0.008 : age < 60 ? 0.02 : age < 72 ? 0.06 : age < 80 ? 0.16 : age < 90 ? 0.35 : 0.6;
}

/** Something one realm holds against another. It really happened, in that year. */
export interface Grief {
  y: number;
  s: string;
  /** Whose fault it really was, when they blame the wrong realm. */ truly?: number;
}
/** `a` will not forget what `b` did. `hurt` is how much colder it makes them. */
export function wrong(w: World, a: Polity, b: Polity, s: string, hurt: number, truly?: number) {
  if (a.died || b.died || a === b) return;
  const r = relOf(a, b.id);
  const past = (r.past ??= []);
  const same = past.findIndex(x => x.s === s);
  if (same >= 0) past.splice(same, 1);
  past.push({ y: w.year, s, ...(truly ? { truly } : {}) });
  if (past.length > 6) past.shift();
  r.gr = clamp(r.gr + hurt);
  r.op = clamp(r.op - hurt, -1, 1);
}
/** A record kept short, newest last. */
export function note<T>(list: T[], x: T, most = 14) {
  list.push(x);
  if (list.length > most) list.splice(0, list.length - most);
}
/** How loudly a thing at court is told: nobody abroad cares what happens in a small one. */
export const loud = (p: Polity, big = 2) => (p.cells > 300 ? big : p.cells > 130 ? Math.min(1, big) : 0);
export const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
export type { HasRng };
/** A party as it is named in a sentence. */
export const kinName = (p: { kind: string; name: string }) =>
  p.kind === 'house' || p.kind === 'pretender' ? `the ${p.name}` : p.name;
/** Whoever comes after somebody. Sons are named after grandfathers, but not after the one just buried. */
export function heirTo(w: World, old: { name: string }, cul: number, age: number): Person {
  let next = person(w, cul, age);
  for (let k = 0; k < 4 && next.name === old.name; k++) next = person(w, cul, age);
  return next;
}
