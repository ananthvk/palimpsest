// What a life sees of the world in one year, and the words to tell it with. The world is only read here. Nothing in a
// followed life changes it, so a world with a life in it plays out like one without.
import { chance, hash, pick, rnd } from '../rng';
import { P, V } from '../core';
import { apart } from '../around';
import { paceOf } from '../race';
import { has, TECHS } from '../tech';
import type { City, Ev, Polity, War, World } from '../types';
import { CALLINGS } from './callings';
import type { Life, Person, Role } from './kinds';

/** One year as one person meets it. */
export interface Scene {
  w: World;
  l: Life;
  /** Age, as a human would count it. Long-lived kinds count slower. */ age: number;
  city: City | null;
  realm: Polity | null;
  wars: War[];
  foe: Polity | null;
  /** A fight within a day's walk. */ battle: boolean;
  plague: number;
  /** What the land usually gives against what it gave this year: above 1 is a bad year. */ hunger: number;
  /** What the chronicle has about places nearby this year. */ news: Ev[];
  /** Tools that reached the place this year. */ tools: string[];
}
const NEAR = 9;
/** The nearest living city, or nothing when it is far. */
export function townNear(w: World, cell: number, far = 60): City | null {
  let best: City | null = null;
  let d = far;
  for (const c of w.cities) {
    if (!c || c.dead) continue;
    const q = apart(w.m, c.cell, cell);
    if (q < d) {
      d = q;
      best = c;
    }
  }
  return best;
}
export function look(w: World, l: Life): Scene {
  const i = l.cell;
  const realm = w.own[i] ? w.pol[w.own[i]] : null;
  const wars = realm
    ? w.active.map(x => w.wars[x]).filter(x => x.a.includes(realm.id) || x.d.includes(realm.id))
    : [];
  const other = wars[0] ? (wars[0].a.includes(realm!.id) ? wars[0].d[0] : wars[0].a[0]) : 0;
  const news = w.out.filter(e => e.c >= 0 && e.i >= 1 && e.y === w.year && apart(w.m, e.c, i) <= NEAR);
  const tools = TECHS.filter(t => !t.off && has(w.k0[i], w.k1[i], t.id) && !has(l.k0, l.k1, t.id)).map(
    t => t.name,
  );
  return {
    w,
    l,
    age: (w.year - l.born) / paceOf(w, l.cul),
    city: townNear(w, i),
    realm,
    wars,
    foe: other ? w.pol[other] : null,
    battle: w.battles.some(b => apart(w.m, b, i) <= 4),
    plague: w.plag[i],
    hunger: l.fed / Math.max(0.01, w.food[i]),
    news,
    tools,
  };
}
export const ageOf = (x: Scene, p: Person) => (x.w.year - p.born) / paceOf(x.w, x.l.cul);
const living = (p: Person) => !p.died;
/** People of a role who are alive. */
export const kin = (x: Scene, ...roles: Role[]) =>
  x.l.people.filter(p => living(p) && roles.includes(p.role));
export const one = (x: Scene, ...roles: Role[]): Person | undefined => {
  const all = kin(x, ...roles);
  return all.length ? pick(x.l, all) : undefined;
};
export const since = (x: Scene, key: string) => x.w.year - (x.l.last[key] ?? -9999);
export const roll = (x: Scene, p: number) => chance(x.l, Math.min(1, p));
export const luck = (x: Scene) => rnd(x.l);

const their = (fem: boolean) => ({
  he: fem ? 'she' : 'he',
  him: fem ? 'her' : 'him',
  his: fem ? 'her' : 'his',
});
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/**
 * Fills in a line. {n} is the person, {he} {him} {his} the person's words, {t} the town, {r} the realm, {foe} the other
 * side, {work} the calling, {art} the magic, and {a}, {ahe}, {ahim}, {ahis} whoever else the line is about.
 */
export const fill = (x: Scene, line: string, about?: Person) => upper(words(x, line, about));
/** The same for a part of a sentence. */
export function words(x: Scene, line: string, about?: Person): string {
  const { l } = x;
  const own = their(l.fem);
  const others = about && their(about.fem);
  const rival = l.people.find(p => p.role === 'rival');
  const known: Record<string, string> = {
    n: l.name,
    ...own,
    t: x.city ? V(x.city) : 'the village',
    r: x.realm ? P(x.realm) : 'nobody',
    foe: x.foe ? P(x.foe) : 'the other side',
    work: l.title || (CALLINGS[l.calling] ? CALLINGS[l.calling].name : 'nobody in particular'),
    art: l.art ? (x.w.magic?.arts[l.art - 1]?.name ?? 'the old art') : 'the old art',
    rival: rival?.name ?? 'an old enemy',
    a: about?.name ?? 'someone',
    ahe: others?.he ?? 'they',
    ahim: others?.him ?? 'them',
    ahis: others?.his ?? 'their',
    asib: about ? (about.fem ? 'sister' : 'brother') : 'sibling',
    akid: about ? (about.fem ? 'daughter' : 'son') : 'child',
    asp: about ? (about.fem ? 'wife' : 'husband') : 'spouse',
  };
  return line.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const low = key.charAt(0).toLowerCase() + key.slice(1);
    const word = known[low];
    if (word === undefined) return whole;
    return low === key ? word : upper(word);
  });
}
/** Writes a line down. An everyday line is told once in a life. When all of them are used up, the day goes unrecorded. */
export function tell(x: Scene, q: number, lines: string | string[], about?: Person, big = false) {
  const all = typeof lines === 'string' ? [lines] : lines;
  const mark = (line: string) =>
    hash(line.length, line.charCodeAt(5) * 256 + line.charCodeAt(line.length - 3), 31);
  const left = all.filter(line => !x.l.told.includes(mark(line)));
  if (!left.length && !big) return;
  const line = pick(x.l, left.length ? left : all);
  x.l.told.push(mark(line));
  const s = fill(x, line, about);
  x.l.pages.push({ y: x.w.year, q, s, ...(big ? { big } : {}) });
}
export const joy = (x: Scene, by: number) => {
  x.l.joy = Math.max(0, Math.min(1, x.l.joy + by));
};
export const money = (x: Scene, by: number) => {
  x.l.money = Math.max(0, Math.min(1, x.l.money + by));
};
export const hurt = (x: Scene, by: number) => {
  x.l.health = Math.max(0, Math.min(1, x.l.health - by));
};
