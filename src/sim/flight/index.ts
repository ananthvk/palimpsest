// People who run. A town that is sacked, starved or burned loses more people by the road than by the sword. They walk to the
// town that seems best and may let them in, and live there beside the others. They bring what their hands know and what
// their priests say. Some go home, some are driven on, most are slowly forgotten to be from elsewhere, and a few never are.
import { apart } from '../around';
import { C, F, P, V, addCul, addRel, ev, fresh, know, learn, woven } from '../core';
import { clamp } from '../dmath';
import { chance, hash, pick } from '../rng';
import { thrive } from '../realm';
import { num } from '../rules';
import { PRE, TECHS } from '../tech';
import type { City, World, Polity } from '../types';
import { arrived, drivenOut, keepsKey, melted, sentBack, taught, turnedAway, wentHome } from './told';

export type Fate = 'melted' | 'home' | 'driven' | 'lost';
export interface Quarter {
  id: number;
  /** How many live there, in thousands, and how many came. */ n: number;
  came: number;
  cul: number;
  rel: number;
  from: number;
  to: number;
  y: number;
  /** Comes after "They left". */ why: string;
  /** What was known where they came from. */ k0: number;
  k1: number;
  /** How well they are liked, 0 to 1. */ liked: number;
  /** The quarter they were driven out of before this one. */ after?: number;
  /** How often that has happened to them. */ moves: number;
  /** What they have taught the town, and when. */ gave: [tech: number, y: number][];
  /** They still speak of the old town after everybody who saw it is dead. */ keeps?: number;
  end?: { y: number; how: Fate };
}
export interface Flight {
  next: number;
  /** Everybody who ran, in thousands, and those who died on the way. */ ran: number;
  died: number;
  all: Quarter[];
  /** When each town was last left by many. */ left: Record<number, number>;
}
const LAW = {
  /** Fewest who make a quarter of their own, in thousands. */ few: 0.4,
  /** Years before the same town empties again. */ calm: 15,
  /** How far they get, in provinces. */ reach: 26,
  /** The share who do not arrive, at least and for each province of road. */ road: 0.03,
  mile: 0.008,
  /** Chances in a year. */ teach: 0.05,
  home: 0.06,
  melt: 0.015,
  drive: 0.05,
  /** Years after which nobody goes home, and after which the old town is only a story. */ young: 40,
  story: 90,
  /** Ended quarters that are remembered. */ kept: 240,
};
const live = (q: Quarter) => !q.end;
/** The quarters in a town that are still quarters, the largest first. */
export const quartersIn = (w: World, city: number): Quarter[] =>
  (w.flight?.all ?? []).filter(q => live(q) && q.to === city).sort((a, b) => b.n - a.n || a.id - b.id);
/** What people there call it. */
export const quarterName = (w: World, q: Quarter): string => `Little ${w.cities[q.from].name}`;

/** Few of them get into the chronicle: the large ones, and one in four of the rest. */
const heard = (q: Quarter) => q.came > 6 || hash(q.id, q.from, 31) % 4 === 0;

/** The battles of this year by the province they touch. Drawn up once a year, because every town asks. */
const field = new Map<number, number>();
function drawField(w: World) {
  field.clear();
  for (let k = 0; k < w.clash.length; k += 3) {
    const cell = w.clash[k + 2];
    if (!field.has(cell)) field.set(cell, k);
    for (let d = 0; d < 8; d++) {
      const j = w.m.nb[cell * 8 + d];
      if (j >= 0 && !field.has(j)) field.set(j, k);
    }
  }
}
/** The two that fight here, if any do. */
const fightAt = (w: World, cell: number): [Polity, Polity] | null => {
  const k = field.get(cell);
  return k === undefined ? null : [w.pol[w.clash[k]], w.pol[w.clash[k + 1]]];
};
/** Comes after "They left". */
const fled = (w: World, a: Polity, b: Polity) =>
  fresh(w, [
    `when ${P(a)} and ${P(b)} met under its walls`,
    `before ${P(a)} and ${P(b)} had finished with each other`,
    `when the soldiers of ${P(a)} slept in their beds`,
    `because of the war between ${P(a)} and ${P(b)}, in which nobody had asked them`,
    `when ${P(b)} camped on the young wheat`,
    `on the night that ${P(a)} brought up the ladders`,
    `after ${P(b)} had taken the horses, the grain and the bell`,
  ]);
/** Why many would leave a town this year, and how large a part of them. */
function reason(w: World, c: City): { why: string; share: number; by?: number } | null {
  const i = c.cell;
  const last = c.scars?.[c.scars.length - 1];
  if (last && last[0] === w.year && last[1] >= 0.2) return { why: last[2], share: 0.08 + 0.25 * last[1] };
  const armies = w.clash.length ? fightAt(w, i) : null;
  if (armies && chance(w, 0.12)) return { why: fled(w, ...armies), share: 0.08 };
  if (w.boon[i] < 0.72 && (c.civic?.grain ?? 1) <= 0.25 && chance(w, 0.12)) return { why: fresh(w, ['when the bread ran out', 'after a winter on acorns and bark', 'when the seed corn had been eaten', 'because the harvest had failed and the next one was a year away']), share: 0.07 };
  if (w.plag[i] > 0 && chance(w, 0.03)) return { why: fresh(w, ['when the sickness came', 'before the gates were shut against the sickness', 'when every third door had a mark on it']), share: 0.08 };
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  if (!p || p.rel === w.rel[i] || p.ruler.piety < 0.6 || !chance(w, 0.006)) return null;
  const creed = w.religions[p.rel];
  if (creed.folk || creed.toler > 0.4) return null;
  return { why: `because ${p.ruler.name} of ${P(p)} wanted everybody to follow ${F(creed)}`, share: 0.15, by: p.id };
}
const enemies = (w: World, a: number, b: number) =>
  w.active.some(k => {
    const { a: one, d: two } = w.wars[k];
    return (one.includes(a) && two.includes(b)) || (one.includes(b) && two.includes(a));
  });
/** Where they would like to go: near, large, quiet, and full of people like themselves. The best first. */
function havens(w: World, c: City, cul: number, rel: number, from: number, not: number): City[] {
  const home = w.own[c.cell];
  const found: [City, number][] = [];
  for (const d of w.cities) {
    if (!d || d.dead || d === c || d.id === from || d.pop < 2) continue;
    const far = apart(w.m, d.cell, c.cell);
    if (far > LAW.reach * LAW.reach) continue;
    const own = w.own[d.cell];
    if (not && own === not) continue;
    if (w.plag[d.cell] > 0 || fightAt(w, d.cell) || (own && home && own !== home && enemies(w, own, home))) continue;
    // Nobody walks over the sea. Between harbours there are boats.
    if (w.m.mass[d.cell] !== w.m.mass[c.cell] && !(w.m.coast[d.cell] && w.m.coast[c.cell])) continue;
    const like = (w.cul[d.cell] === cul ? 1.8 : 1) * (w.rel[d.cell] === rel ? 1.4 : 1);
    found.push([d, (like * Math.sqrt(d.pop) * (1.2 - w.unrest[d.cell])) / (5 + Math.sqrt(far))]);
  }
  return found.sort((a, b) => b[1] - a[1] || a[0].id - b[0].id).slice(0, 3).map(q => q[0]);
}
interface Party {
  n: number;
  cul: number;
  rel: number;
  why: string;
  k0: number;
  k1: number;
  /** The town they call home, which is not where they set out if they were driven on. */ from: number;
  by?: number;
  old?: Quarter;
}
/** They set out. Returns the quarter they end up in, if any. */
function travel(w: World, c: City, x: Party): Quarter | null {
  const s = w.flight!;
  const doors = havens(w, c, x.cul, x.rel, x.from, x.by ?? 0);
  let to = doors[0];
  if (!to) return null;
  const strange = w.cul[to.cell] !== x.cul;
  const shut = strange && doors[1] && chance(w, 0.35 * (1 - w.cultures[w.cul[to.cell]].tr[2]) + 0.4 * w.unrest[to.cell]);
  if (shut) {
    if (x.n > 2) ev(w, 'city', 0, woven(w, ...turnedAway(V(to), V(c))), to.cell);
    to = doors[1];
  }
  const lost = x.n * Math.min(0.4, LAW.road + LAW.mile * Math.sqrt(apart(w.m, to.cell, c.cell)));
  const n = x.n - lost;
  s.ran += x.old ? 0 : x.n;
  s.died += lost;
  w.stats.dead += lost;
  const i = to.cell;
  const part = clamp(n / (w.pop[i] + n + 0.01), 0, 0.45);
  w.pop[i] += n;
  if (w.cul[i] !== x.cul) addCul(w, i, x.cul, part);
  if (w.rel[i] !== x.rel) addRel(w, i, x.rel, part);
  w.unrest[i] = clamp(w.unrest[i] + part * (w.cul[i] === x.cul ? 0.15 : 0.4));
  const mine = s.all.find(q => live(q) && q.to === to.id && q.from === x.from);
  if (mine) {
    mine.n += n;
    mine.came += n;
    return mine;
  }
  const q: Quarter = {
    id: s.next++,
    n,
    came: n,
    cul: x.cul,
    rel: x.rel,
    from: x.from,
    to: to.id,
    y: w.year,
    why: x.why,
    k0: x.k0,
    k1: x.k1,
    liked: w.cul[i] === x.cul ? 0.7 : 0.45,
    moves: x.old ? x.old.moves + 1 : 0,
    gave: [],
  };
  if (x.old) q.after = x.old.id;
  s.all.push(q);
  return q;
}
/** Those who got out of a town that is not there any more, and stand on the shore. Returns the town they end up in, or 0. */
export function runFrom(w: World, c: City, shore: number, ran: number, why: string): number {
  const s = (w.flight ??= { next: 1, ran: 0, died: 0, all: [], left: {} });
  const n = Math.min(ran, w.pop[shore] * 0.9);
  if (n < LAW.few) return 0;
  const from: City = { ...c, cell: shore };
  const cul = c.cul || w.cul[shore];
  const q = travel(w, from, { n, cul, rel: c.rel || w.rel[shore], why, k0: c.k0 ?? w.k0[shore], k1: c.k1 ?? w.k1[shore], from: c.id });
  if (!q) return 0;
  s.left[c.id] = w.year;
  w.pop[shore] -= n;
  return q.to;
}
function flee(w: World, c: City) {
  const s = w.flight!;
  if (w.year - (s.left[c.id] ?? -99) < LAW.calm) return;
  const r = reason(w, c);
  if (!r) return;
  const i = c.cell;
  const share = Math.min(0.5, r.share * num(w, 'flight.run'));
  const n = w.pop[i] * share;
  if (n < LAW.few) return;
  const cul = w.cul[i];
  // Whoever is not wanted for a faith is of the faith that is not wanted.
  const q = travel(w, c, { n, cul, rel: w.rel[i], why: r.why, k0: w.k0[i], k1: w.k1[i], from: c.id, by: r.by });
  if (!q) return;
  s.left[c.id] = w.year;
  w.pop[i] -= n;
  c.pop *= 1 - share * 0.7;
  if (q.y !== w.year) return;
  if (!heard(q)) return;
  const big = n > 60 ? 2 : n > 20 ? 1 : 0;
  ev(w, 'city', big, woven(w, ...arrived(Math.round(q.n * 10) * 100, V(c), V(w.cities[q.to]), r.why)), w.cities[q.to].cell);
}
/** Something they know and the town does not, if the town knows what it is built on. */
function lesson(w: World, q: Quarter, cell: number): number {
  const can: number[] = [];
  for (const t of TECHS) {
    const has = t.id < 32 ? (q.k0 >>> t.id) & 1 : (q.k1 >>> (t.id - 32)) & 1;
    if (has && !know(w, cell, t.id) && PRE[t.id].every(k => know(w, cell, k))) can.push(t.id);
  }
  return can.length ? pick(w, can) : -1;
}
function close(w: World, q: Quarter, how: Fate) {
  q.end = { y: w.year, how };
}
/** One year in a quarter. */
function dwell(w: World, q: Quarter) {
  const town = w.cities[q.to];
  const old = w.cities[q.from];
  if (town.dead) return close(w, q, 'lost');
  const i = town.cell;
  const age = w.year - q.y;
  const same = w.cul[i] === q.cul;
  const loud = q.came > 12 ? 1 : 0;
  const bias = w.cultures[w.cul[i]].tr[2] - 0.45;
  q.liked = clamp(q.liked + (same ? 0.012 : 0.003 + 0.01 * bias) - 0.03 * w.unrest[i] + (q.rel === w.rel[i] ? 0.002 : -0.002));
  if (chance(w, LAW.teach * num(w, 'flight.teach'))) {
    const t = lesson(w, q, i);
    if (t >= 0) {
      learn(w, i, t);
      q.gave.push([t, w.year]);
      q.liked = clamp(q.liked + 0.15);
      if (heard(q)) ev(w, 'tech', loud, woven(w, ...taught(quarterName(w, q), V(town), TECHS[t].name.toLowerCase())), i);
    }
  }
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const angry = q.liked < 0.25 && w.unrest[i] > 0.3 && !same;
  if (angry && age > 4 && p && chance(w, LAW.drive * (1.3 - p.ruler.dipl) * num(w, 'flight.drive'))) {
    const n = Math.min(q.n, w.pop[i] * 0.4);
    // The old town first, if it stands and does not want them to pray differently.
    if (!old.dead && w.cul[old.cell] === q.cul && apart(w.m, old.cell, i) < LAW.reach * LAW.reach) {
      w.pop[i] -= n;
      w.pop[old.cell] += n;
      close(w, q, 'home');
      if (heard(q)) ev(w, 'city', n > 10 ? 1 : 0, woven(w, ...sentBack(quarterName(w, q), V(town), V(old), age)), i);
      return;
    }
    const was = `when ${P(p)} drove them out of ${V(town)}`;
    const next = travel(w, town, { ...q, n, why: was, by: p.id, old: q });
    if (next) {
      w.pop[i] -= n;
      close(w, q, 'driven');
      ev(w, 'city', n > 20 ? 2 : n > 3 ? 1 : 0, woven(w, ...drivenOut(quarterName(w, q), V(town), V(w.cities[next.to]), next.moves)), i);
      return;
    }
  }
  const quiet = !old.dead && w.unrest[old.cell] < 0.3 && !fightAt(w, old.cell) && w.boon[old.cell] > 0.85;
  if (quiet && !q.moves && age > 5 && age < LAW.young && chance(w, LAW.home * (1.2 - q.liked) * num(w, 'flight.home'))) {
    const back = Math.min(q.n * (0.4 + 0.4 * (1 - q.liked)), w.pop[i] * 0.4);
    w.pop[i] -= back;
    w.pop[old.cell] += back;
    q.n -= back;
    if (back > 10 || hash(q.id, 13) % 8 === 0) ev(w, 'city', back > 10 ? 1 : 0, woven(w, ...wentHome(V(old), V(town), age)), old.cell);
    if (q.n < LAW.few) return close(w, q, 'home');
  }
  if (age > LAW.story && !q.keeps && !same && q.rel !== w.rel[i]) {
    q.keeps = w.year;
    if (heard(q)) ev(w, 'culture', loud, woven(w, ...keepsKey(quarterName(w, q), V(town), V(old), C(w.cultures[q.cul]))), i);
  }
  // Whoever has a language or a faith of their own stays a people apart for much longer.
  const apartness = (same ? 1 : 0.35) * (q.rel === w.rel[i] ? 1 : 0.5) * (q.keeps ? 0.4 : 1);
  if (age > 25 && chance(w, LAW.melt * apartness * (0.4 + q.liked))) {
    close(w, q, 'melted');
    if (q.keeps || hash(q.id, 7) % 20 === 0) ev(w, 'culture', 0, woven(w, ...melted(quarterName(w, q), V(town), V(old))), i);
    return;
  }
  // Somebody with a cousin in every harbour is good for trade.
  if (q.keeps) thrive(town, 0.004 * num(w, 'flight.trade'));
}
/** The law: who runs this year, and what becomes of those who ran before. */
export function flight(w: World) {
  const s = (w.flight ??= { next: 1, ran: 0, died: 0, all: [], left: {} });
  drawField(w);
  for (const q of [...s.all]) if (live(q)) dwell(w, q);
  for (const c of w.cities) if (c && !c.dead && c.pop > 3) flee(w, c);
  const over = s.all.length - s.all.filter(live).length - LAW.kept;
  if (over <= 0) return;
  // The smallest stories are forgotten first.
  const gone = s.all.filter(q => q.end).sort((a, b) => a.came - b.came || a.id - b.id).slice(0, over + 20);
  s.all = s.all.filter(q => !gone.includes(q));
}
