// What the panels and the map show about money and what people owe each other. Everything is read off the world.
import { MATTERS } from '../sim/words/groups';
import { P, cellsOf, index, upper } from '../sim/core';
import { NG, goodsOf } from '../sim/economy/goods';
import { breadIn } from '../sim/economy/market';
import { SHAPE_WHY, coinOf } from '../sim/economy/mint';
import { issuer, madeOf } from '../sim/economy/money';
import { regionsOf } from '../sim/economy/regions';
import { WAYS, wayOf } from '../sim/economy/dues';
import type { Face, Mark, Money, Shape } from '../sim/economy/types';
import type { Form } from '../sim/economy/rules';
import type { World } from '../sim/types';

export interface CoinD {
  id: number;
  name: string;
  unit: string;
  form: Form;
  shape: Shape;
  mark: Mark;
  color: number;
  cul: number;
  who: number;
  by: Money['by'];
  /** A number that keeps its picture the same. */ seed: number;
  face: (Face & { color: number }) | null;
  god: { name: string; color: number } | null;
}
export interface MoneyD extends CoinD {
  born: number;
  died: number;
  made: string;
  issuer: string;
  sub: string;
  ratio: number;
  gloss: string;
  fine: number;
  level: number;
  backed: boolean;
  /** Days of ordinary work one unit pays for today. */ days: number;
  pop: number;
  peak: number;
  shapeWhy: string;
  lands: string[];
  after: { id: number; name: string } | null;
  over: { id: number; name: string } | null;
  hist: [number, number, number, number][];
  story: [number, string][];
  faces: (CoinD & { y: number })[];
}
export interface MarketD {
  money: MoneyD | null;
  want: number;
  /** Goods that are dear or cheap here, with their price against the usual one. */ dear: [string, number][];
  cheap: [string, number][];
  bread: number;
  /** How many regions trade, for the share. */ last: { y: number; name: string }[];
}
export interface DuesD {
  name: string;
  note: string;
  since: number;
  why: string;
  land: string;
  work: string;
  past: { y: number; name: string; why: string }[];
  own: MoneyD | null;
  /** Other moneys used in its markets. */ also: CoinD[];
}
export interface MoneyMapD {
  /** The money used at each place, 0 for none. */ of: Uint16Array;
  list: { id: number; name: string; color: number }[];
}
const LAND = {
  kin: 'Families and clans',
  chiefs: 'Chiefs',
  crown: 'The crown',
  farmers: 'Those who farm it',
  lords: 'Lords, in return for service',
  owners: 'Whoever bought it',
  companies: 'Companies',
  state: MATTERS.state,
  machines: 'Machines, on paper',
};
const WORK = {
  kin: 'Relatives, for each other',
  tribute: 'Villages, with a part sent away',
  forced: 'People who were given no choice',
  tenants: 'Tenants, for a share',
  bound: 'People bound to the land',
  free: 'Free farmers and craftsmen',
  hired: 'People paid by the day',
  assigned: 'People told where to go',
  idle: 'Hardly anyone. Machines do it',
};

function coin(w: World, c: Money, face?: Face): CoinD {
  const f = face ?? c.faces[c.faces.length - 1];
  const faith =
    c.by === 'faith' ? w.religions[c.who] : c.by === 'realm' ? w.religions[w.pol[c.who].rel] : null;
  return {
    id: c.id,
    name: c.name,
    unit: c.unit,
    form: c.form,
    shape: c.shape,
    mark: c.mark,
    color: c.color,
    cul: c.cul,
    who: c.who,
    by: c.by,
    seed: w.cfg.seed * 31 + c.id,
    face: f ? { ...f, color: c.by === 'realm' ? w.pol[c.who].color : c.color } : null,
    god: faith ? { name: faith.god || faith.name, color: faith.color } : null,
  };
}
const link = (w: World, id: number) => (w.econ!.all[id] ? { id, name: w.econ!.all[id].name } : null);
function full(w: World, c: Money): MoneyD {
  const e = w.econ!;
  const R = regionsOf(w.m);
  const lands = new Set<string>();
  for (let r = 0; r < R.n; r++) {
    const own = w.own[R.heart[r]];
    if (e.use[r] === c.id && own) lands.add(P(w.pol[own]));
  }
  return {
    ...coin(w, c),
    born: c.born,
    died: c.died,
    made: madeOf({ goods: goodsOf(w.m) }, c),
    issuer: issuer(w, c),
    sub: c.sub,
    ratio: c.ratio,
    gloss: c.gloss,
    fine: c.fine,
    level: c.level,
    backed: c.backed,
    days: c.worth / Math.max(0.01, c.level),
    pop: c.pop,
    peak: c.peak,
    shapeWhy: SHAPE_WHY[c.shape] ?? '',
    lands: [...lands].slice(0, 8),
    after: link(w, c.after),
    over: link(w, c.over),
    hist: c.hist,
    story: c.story.map(([y, s]) => [y, upper(s)]),
    faces: c.mark === 'ruler' ? c.faces.map(f => ({ ...coin(w, c, f), y: f.y })) : [],
  };
}
/** One money and its whole life. */
export const moneyPage = (w: World, id: number): MoneyD | null => {
  const c = w.econ?.all[id];
  return c ? full(w, c) : null;
};
/** All moneys ever, the living ones first and the most used first. */
export const moneys = (w: World): (CoinD & { born: number; died: number; pop: number; made: string })[] =>
  (w.econ?.all ?? [])
    .filter(Boolean)
    .map(c => ({
      ...coin(w, c),
      born: c.born,
      died: c.died,
      pop: c.died ? c.peak : c.pop,
      made: madeOf({ goods: goodsOf(w.m) }, c),
    }))
    .sort((a, b) => +!!a.died - +!!b.died || b.pop - a.pop)
    .slice(0, 160);

/** What people in this city pay with, and what things cost. */
export function market(w: World, id: number): MarketD | null {
  const e = w.econ;
  const c = w.cities[id];
  if (!e || !c || c.dead) return null;
  const r = regionsOf(w.m).of[c.cell];
  const goods = goodsOf(w.m);
  const all = goods
    .map((g, i): [string, number] => [g.name, e.rel[r * NG + i]])
    .filter(([, v], i) => v > 0 && goods[i].need !== 'trust')
    .sort((a, b) => b[1] - a[1]);
  const last: MarketD['last'] = [];
  for (let i = 0; i < e.log.length; i += 3) {
    if (e.log[i + 1] === r && e.all[e.log[i + 2]]) last.push({ y: e.log[i], name: e.all[e.log[i + 2]].name });
  }
  return {
    money: e.use[r] ? full(w, e.all[e.use[r]]) : null,
    want: e.want[r],
    dear: all.filter(x => x[1] > 1.6).slice(0, 4),
    cheap: all
      .filter(x => x[1] < 0.7)
      .slice(-4)
      .reverse(),
    bread: breadIn(e, r),
    last: last.slice(-6),
  };
}
/** What is owed in a realm, to whom, and in what. */
export function duesOf(w: World, id: number): DuesD | null {
  const p = w.pol[id];
  if (!p?.econ || !w.econ) return null;
  index(w);
  const e = w.econ;
  const way = wayOf(p);
  const R = regionsOf(w.m);
  const own = coinOf(e, p);
  const others = new Map<number, number>();
  for (const i of cellsOf(id)) {
    const m = e.use[R.of[i]];
    if (m && m !== own?.id) others.set(m, (others.get(m) ?? 0) + 1);
  }
  return {
    name: way.name,
    note: way.note,
    since: p.econ.since,
    why: p.econ.why,
    land: LAND[way.land],
    work: WORK[way.work],
    past: p.econ.past.map(([y, k, why]) => ({ y, name: WAYS[k].name, why })).reverse(),
    own: own ? full(w, own) : null,
    also: [...others]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([m]) => coin(w, e.all[m])),
  };
}
/** Which money was used where in one year. */
export function moneyMap(w: World, year: number): MoneyMapD | null {
  const e = w.econ;
  if (!e) return null;
  const R = regionsOf(w.m);
  let use = e.use;
  if (year < w.year) {
    use = new Uint16Array(R.n);
    for (let i = 0; i < e.log.length && e.log[i] <= year; i += 3) use[e.log[i + 1]] = e.log[i + 2];
  }
  const of = new Uint16Array(w.m.n);
  for (const i of w.m.landCells) if (w.pop[i] > 0.05) of[i] = use[R.of[i]];
  const wide = new Map<number, number>();
  for (const v of of) wide.set(v, (wide.get(v) ?? 0) + 1);
  return {
    of,
    list: e.all
      .filter(c => c && wide.has(c.id))
      .sort((a, b) => wide.get(b.id)! - wide.get(a.id)!)
      .map(c => ({ id: c.id, name: c.name, color: tint(c) })),
  };
}
/** Coins of one metal share its colour, so on the map each money gets a tint of its own. */
function tint(c: Money): number {
  const h = (((c.id * 0.61803) % 1) + 1) % 1;
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    return Math.round(255 * (0.6 - 0.26 * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return (f(0) << 16) | (f(8) << 8) | f(4);
}
