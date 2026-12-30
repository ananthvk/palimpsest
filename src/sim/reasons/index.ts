// Why things happen. When something large happens, the numbers that decided it are still there. They are read off, turned
// into shares, and kept with the event. Nothing here changes a world: it only looks.
//
// A sum (such as unrest) is shared out by its parts. A product of chances is shared out by the logarithm of each factor
// against its usual value, so a factor that doubled the odds weighs the same wherever it stands in the product.
import { know } from '../core';
import { dlog } from '../dmath';
import { edge } from '../metals';
import { champion } from '../divine/field';
import { aid } from '../fiction/aid';
import { fretOf } from '../economy';
import { langDist } from '../language';
import { has, TECHS, TK } from '../tech';
import type { City, Culture, Ev, Polity, Rel, World } from '../types';

export type CauseKey =
  // Why people would rather not belong to a realm.
  | 'distance'
  | 'doubt'
  | 'war'
  | 'debt'
  | 'rot'
  | 'size'
  | 'dues'
  | 'foreign'
  | 'faith'
  | 'madness'
  | 'plague'
  | 'unrest'
  // Why one side won.
  | 'numbers'
  | 'spirit'
  | 'general'
  | 'purse'
  | 'weary'
  | 'arms'
  | 'learning'
  | 'champion'
  | 'helpers'
  | 'allies'
  // Why a war began.
  | 'stronger'
  | 'ambition'
  | 'warlike'
  | 'great'
  | 'lost'
  | 'goods'
  | 'grudge'
  | 'border'
  | 'tongue'
  // Why a sickness broke out here.
  | 'crowd'
  | 'trade'
  | 'filth'
  | 'nodoctor'
  // Why somebody thought of it here.
  | 'curious'
  | 'letters'
  | 'schools'
  | 'scholars'
  | 'need'
  | 'place'
  | 'peace'
  | 'minds';
/** One cause: what it was, its share of the whole in percent, and a name if it needs one. */
export type Cause = [key: CauseKey, share: number, name?: string];
export interface Why {
  /** The realm it is about, and the one against it. */ of?: number;
  by?: number;
  list: Cause[];
}
type Term = [key: CauseKey, weight: number, name?: string];

/** Keeps the parts that pushed towards what happened, as shares of the whole, the heaviest first. */
function shares(terms: Term[], of?: number, by?: number): Why | undefined {
  const up = terms.filter(t => t[1] > 0);
  const all = up.reduce((n, t) => n + t[1], 0);
  if (!all) return undefined;
  const list = up
    .map(([k, n, name]): Cause => {
      const share = Math.round((100 * n) / all);
      return name ? [k, share, name] : [k, share];
    })
    .filter(c => c[1] >= 5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  return { ...(of ? { of } : {}), ...(by ? { by } : {}), list };
}
/** Writes the causes into an event. Events that were not allowed to be told are null. */
export function because(e: Ev | null, why: Why | undefined) {
  if (e && why?.list.length) e.why = why;
}
/** How much a factor pushed, when `usual` is what it mostly is. */
const push = (factor: number, usual = 1) => dlog(Math.max(0.01, factor) / usual);

/** Why the people of some provinces would rather not belong to their realm. The terms are those of `realms` in realm.ts. */
export function grudges(w: World, p: Polity, cells: ArrayLike<number>): Why | undefined {
  const sum = new Map<CauseKey, number>();
  const add = (k: CauseKey, n: number) => sum.set(k, (sum.get(k) ?? 0) + n);
  const ours: Culture = w.cultures[p.cul];
  const creed = w.religions[p.rel];
  const nation = (has(p.k0, p.k1, TK.enlighten) ? 2.1 : 1) * (0.5 + 1.1 * p.rot);
  const others = new Map<string, number>();
  const creeds = new Map<string, number>();
  for (let n = 0; n < cells.length; n++) {
    const i = cells[n];
    add('distance', 0.42 * (1 - w.ctl[i]));
    add('doubt', 0.3 * (1 - p.legit));
    add('war', 0.24 * p.exhaust);
    add('debt', p.gold < 0 ? 0.12 : 0);
    add('rot', 0.34 * p.rot);
    add('dues', fretOf(p));
    if (w.cul[i] !== p.cul) {
      const c = w.cultures[w.cul[i]];
      add('foreign', (0.13 + 0.17 * langDist(w.langs, c.lang, ours.lang)) * nation);
      others.set(`[[c${c.id}|${c.adj}]]`, (others.get(`[[c${c.id}|${c.adj}]]`) ?? 0) + 1);
    }
    const r = w.religions[w.rel[i]];
    if (r.id !== p.rel && !(r.folk && creed.folk)) {
      add('faith', 0.24 * (1.15 - creed.toler));
      creeds.set(`[[r${r.id}|${r.name}]]`, (creeds.get(`[[r${r.id}|${r.name}]]`) ?? 0) + 1);
    }
    if (p.ruler.mad) add('madness', 0.08);
    if (w.plag[i]) add('plague', 0.1);
  }
  const most = (m: Map<string, number>) =>
    [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0];
  const named: Partial<Record<CauseKey, string | undefined>> = { foreign: most(others), faith: most(creeds) };
  return shares(
    [...sum].map(([k, n]): Term => [k, n, named[k]]),
    p.id,
  );
}
/** Why a whole empire comes apart. The factors are those of `rot` in realm.ts. */
export const decay = (p: Polity) =>
  shares(
    [
      ['rot', push(p.rot - 0.5, 0.05)],
      ['unrest', push(0.4 + 3 * p.unrest, 0.6)],
      ['doubt', push(1.5 - p.legit, 0.8)],
      ['war', push(1 + p.exhaust * 2)],
      ['size', push(Math.min(2.2, p.cells / 200), 0.35)],
    ],
    p.id,
  );
/** What the soldiers of a realm know, as in the count of its army in realm.ts. */
function skillAtArms(p: Polity): number {
  let v = 1;
  for (const t of TECHS) {
    if (t.mil && has(p.k0, p.k1, t.id)) v += t.mil * (t.needs && !((p.goods >> t.needs) & 1) ? 0.45 : 1);
  }
  return v;
}
/** Why one realm beat another. The factors are those of its army in realm.ts and of its battles in war.ts. */
export function strength(
  w: World,
  winner: Polity,
  loser: Polity,
  friends: number[],
  foes: number[],
): Why | undefined {
  const host = (side: number[], lead: Polity) => side.reduce((n, q) => n + w.pol[q].mil, 1) / (lead.mil + 1);
  const ratio = (f: (p: Polity) => number) => push(f(winner), Math.max(0.01, f(loser)));
  return shares(
    [
      ['numbers', ratio(p => p.man + 1)],
      ['allies', push(host(friends, winner), host(foes, loser))],
      ['learning', ratio(skillAtArms)],
      ['spirit', ratio(p => 0.35 + 1.35 * p.asab)],
      ['general', ratio(p => (0.65 + 0.7 * p.ruler.mart) * (p.ruler.great ? 1.55 : 1)), winner.ruler.name],
      ['purse', ratio(p => (p.gold < 0 ? 0.7 : 1))],
      ['weary', ratio(p => 1 - 0.45 * p.exhaust)],
      ['arms', ratio(p => edge(w, p.cul))],
      ['champion', ratio(p => 1 + champion(w, p))],
      ['helpers', ratio(p => 1 + aid(w, p))],
    ],
    winner.id,
    loser.id,
  );
}
/** Why a realm goes to war with a neighbour. The factors are those of `diplomacy` in war.ts. */
export function appetite(
  w: World,
  a: Polity,
  d: Polity,
  r: Rel,
  core: boolean,
  ratio: number,
): Why | undefined {
  const creed = w.religions[a.rel];
  const theirs = w.religions[d.rel];
  const far = langDist(w.langs, w.cultures[a.cul].lang, w.cultures[d.cul].lang);
  // Dislike is a sum inside the product, so its share is divided among its parts.
  const dislike = Math.max(0, push(0.35 - r.op, 0.35));
  const parts: Term[] = [
    ['grudge', r.gr],
    [
      'faith',
      a.rel === d.rel || (creed.folk && theirs.folk) ? 0 : 0.3 * (1.1 - creed.toler),
      `[[r${theirs.id}|${theirs.name}]]`,
    ],
    ['border', Math.min(0.35, r.border * 0.012)],
    ['tongue', 0.25 * Math.max(0, far - 0.5)],
  ];
  const all = parts.reduce((n, t) => n + t[1], 0) || 1;
  return shares(
    [
      ['stronger', push(Math.min(3, ratio))],
      ['ambition', push(0.25 + a.ruler.amb, 0.65), a.ruler.name],
      ['warlike', push((0.45 + w.cultures[a.cul].tr[0]) * (a.gov === 'horde' ? 2 : 1), 0.85)],
      ['madness', a.ruler.mad ? push(2) : 0],
      ['great', a.ruler.great ? push(5) : 0, a.ruler.name],
      ['lost', core ? push(0.9 + 0.6, 0.6) : 0],
      ['goods', d.goods & ~a.goods ? push(0.35 + 0.6, 0.6) : 0],
      ...parts.map(([k, n, name]): Term => [k, (dislike * n) / all, name]),
    ],
    a.id,
    d.id,
  );
}
/** Why a sickness broke out in this town and not in another. The factors are those of `disease` in land.ts. */
export function breeding(w: World, c: City): Why | undefined {
  const towns = w.cities.filter(q => q && !q.dead);
  const mean = (f: (q: City) => number) => towns.reduce((n, q) => n + f(q), 0) / Math.max(1, towns.length);
  const over = (f: (q: City) => number) => push(f(c), Math.max(0.01, mean(f)));
  return shares([
    ['crowd', over(q => q.pop)],
    ['trade', over(q => 1 + q.trade)],
    ['filth', over(q => 0.6 + (q.waste?.dirt ?? 0.4))],
    ['nodoctor', know(w, c.cell, TK.medicine) ? 0 : 0.4],
  ]);
}
/** Why a new idea came to these people. The factors are those of `invent` in land.ts. */
export function dawn(w: World, i: number, tech: number, learned: number): Why | undefined {
  const cu = w.cultures[w.cul[i]];
  const q = TECHS[tech];
  const knows = (t: string) => know(w, i, TK[t]);
  const realm = w.own[i] ? w.pol[w.own[i]] : null;
  const book =
    push((knows('writing') ? 1.4 : 1) * (knows('philosophy') ? 1.25 : 1) * (knows('printing') ? 1.5 : 1)) +
    push(knows('science') ? 1.7 : 1);
  let here = 0;
  if (q.where === 'coast' && w.m.coast[i]) here = push(1 + cu.tr[5]);
  if (q.where === 'river' && w.m.flux[i] > 12) here = push(2.5);
  if (q.where === 'horse') here = Math.max(0, push(0.25 + 2.6 * w.m.graze[i]));
  const ore = q.needs && (((realm?.goods ?? 0) >> q.needs) & 1 || w.res[i] === q.needs);
  return shares(
    [
      ['curious', push(0.4 + 1.2 * cu.tr[4], 0.85)],
      ['letters', book],
      ['schools', push(knows('universities') ? 1.5 : 1)],
      ['scholars', push(1 + 0.35 * learned)],
      ['minds', push(knows('minds') ? 1.8 : 1)],
      ['place', here + (ore ? push(1.7) : 0)],
      ['need', q.mil ? Math.max(0, push(0.6 + cu.tr[0], 0.9)) : 0],
      ['peace', Math.max(0, push(1 - 0.6 * w.unrest[i], 0.85))],
    ],
    realm?.id,
  );
}
