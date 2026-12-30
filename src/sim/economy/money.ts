// How a thing becomes money, spreads, and stops being money. Nobody decides most of this. A region that is tired of
// barter settles on whatever nearby lasts, divides, carries and is rare enough, or takes what its neighbours take.
import { cellsOf, C, P, V, ev, fresh, F } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { chance, hash01, type HasRng } from '../rng';
import { eraOf, has, TK } from '../tech';
import type { World } from '../types';
import { G, NG, type Good } from './goods';
import type { Market } from './market';
import { ratioFor, unitNames } from './names';
import { rulesOf, type Form } from './rules';
import type { Economy, Face, Issuer, Mark, Money, Shape } from './types';

/** Failed barter above this makes a region look for a money. Below a part of it, money is forgotten again. */
export const NEED = 0.28;
const STORY = 16;
export const tell = (c: Money, y: number, s: string) => {
  c.story.push([y, s]);
  if (c.story.length > STORY) c.story.splice(1, 1);
};
/** News about a money is as big as the crowd that uses it. */
export const weight = (w: World, c: Money) =>
  c.pop > w.stats.pop * 0.07 ? 2 : c.pop > w.stats.pop * 0.02 ? 1 : 0;
const rise = (a: number, b: number, x: number) => clamp((x - a) / (b - a));

/** How well a good would do as money in one region, from 0 to about 1. Every part is a plain reason. */
export function fitness(w: World, k: Market, e: Economy, r: number, g: number) {
  const q = k.goods[g];
  const p = k.places[r];
  const rare = rulesOf(w.cfg).scarcity;
  const writes = has(p.k0, p.k1, TK.writing);
  const rel = q.need === 'trust' ? 1 : e.rel[r * NG + g];
  const worth = q.worth * rel;
  // A dry store and a clerk make grain keep. A tally is only as good as memory and quiet streets.
  let keep = q.keep;
  if (g === G.grain && has(p.k0, p.k1, TK.irrigation) && writes) keep = Math.min(1, keep + 0.24);
  if (g === G.salt) keep = clamp(keep + 0.22 - 0.35 * w.m.moist[k.regions.heart[r]]);
  if (q.need === 'trust') keep *= (writes ? 1.15 : 0.8) * (0.4 + 0.6 * p.calm);
  let met = 0;
  for (let x = 1; x < k.near[r].length; x += 2) met += k.near[r][x];
  const alone = g === G.stone && met < 0.7;
  const carry = q.walks || alone ? 0.8 : worth / (worth + 1.6 + met * 0.7);
  // A purse in a poor village cannot use a thing worth a month of work.
  const purse = 9 + 240 * p.dev * p.dev + 5 * eraOf(p.k0, p.k1);
  const split = alone ? 0.6 : q.split;
  const change = (0.3 + 0.7 * split) / (1 + worth / (purse * (0.3 + 2 * split)));
  const scarce = rise(0.14 * rare, 0.6 * rare, rel) * (1 - 0.8 * rise(3.5, 7, rel));
  // Money has to start in many hands, so it helps when the thing is at home here.
  const o = r * NG + g;
  const home = q.need === 'trust' ? 0.8 : 0.4 + 0.6 * clamp(k.have[o] / (k.need[o] + 0.01));
  return {
    keep,
    split,
    same: q.same,
    carry,
    change,
    scarce,
    score: keep * keep * (0.35 + 0.65 * q.same) * carry * change * scarce * home,
  };
}
const usable = (q: Good, forms: Form[]) => q.money && forms.includes(q.metal ? 'weight' : 'goods');

/** The reasons people would give, strongest first. Only what the numbers say. */
function because(f: ReturnType<typeof fitness>, q: Good): string {
  const why: [number, string][] = [
    [
      f.keep,
      q.need === 'trust'
        ? 'everyone remembers who owes what'
        : several(q)
          ? 'they do not spoil'
          : 'it does not spoil',
    ],
    [f.split, several(q) ? 'they can be counted out in small lots' : 'it can be divided'],
    [f.same, 'one piece is as good as another'],
    [
      f.carry * (q.walks ? 0.9 : 1),
      q.need === 'trust'
        ? 'a promise weighs nothing'
        : q.walks
          ? 'they walk to market by themselves'
          : 'a small load is worth a long journey',
    ],
  ];
  why.sort((a, b) => b[0] - a[0]);
  return `${why[0][1]} and ${why[1][1]}`;
}
export function blank(
  w: World,
  e: Economy,
  o: Partial<Money> & { cul: number; good: number; form: Form; home: number },
  good: Good | null,
): Money {
  const g: HasRng = e;
  const id = e.all.length;
  const struck = o.form !== 'goods' && o.form !== 'weight';
  const c: Money = {
    id,
    name: '',
    ...unitNames(w, g, o.cul, good, struck),
    ratio: ratioFor(w, g, o.cul),
    small: -1,
    backed: false,
    by: 'custom' as Issuer,
    who: 0,
    shape: 'round' as Shape,
    mark: 'letters' as Mark,
    color: good?.color ?? 0x9ab0a8,
    born: w.year,
    died: 0,
    after: e.use[o.home],
    over: 0,
    lost: {},
    fine: 1,
    level: 1,
    heat: 0,
    was: o.good >= 0 && good?.need !== 'trust' ? Math.max(0.1, e.rel[o.home * NG + o.good]) : 1,
    worth: [0.5, 1, 2, 3, 6][Math.floor(hash01(w.cfg.seed, id, 9) * 5)],
    boom: 0,
    peg: 0,
    with: [],
    n: 0,
    pop: 0,
    peak: 0,
    hist: [],
    story: [],
    faces: [],
    ...o,
  };
  e.all.push(c);
  return c;
}
export function take(w: World, e: Economy, k: Market, r: number, id: number) {
  const old = e.use[r];
  if (old === id) return;
  if (old && id) e.all[old].lost[id] = (e.all[old].lost[id] ?? 0) + 1;
  e.use[r] = id;
  e.log.push(w.year, r, id);
}
/** The good in a sentence, in the plural where it has one. */
export const plural = (q: Good) =>
  q.need !== 'trust' ? q.name : q.name.startsWith('fav') ? 'favours owed' : 'notched tallies';
export const several = (q: Good) => /[^s]s$/.test(plural(q)) || q.key === 'herd';
const placeName = (w: World, k: Market, r: number) => nearCity(w, k.regions.heart[r]);

/** A region that nobody has given a money finds one. */
function settleOn(w: World, e: Economy, k: Market, r: number) {
  const forms = rulesOf(w.cfg).forms;
  let best = -1;
  let top = 0.045;
  for (let g = 0; g < NG; g++) {
    if (!usable(k.goods[g], forms)) continue;
    const s = fitness(w, k, e, r, g).score * (0.85 + 0.3 * hash01(w.cfg.seed, r, g));
    if (s > top) {
      top = s;
      best = g;
    }
  }
  if (best < 0) return;
  const q = k.goods[best];
  const heart = k.regions.heart[r];
  const cul = w.cul[heart];
  const c = blank(w, e, { cul, good: best, form: q.metal ? 'weight' : 'goods', home: r, shape: q.shape }, q);
  const people = w.cultures[cul];
  c.name = `${people.adj} ${plural(q).replace('notched ', '').replace(' owed', '')}`;
  const f = fitness(w, k, e, r, best);
  const why = because(f, q);
  tell(
    c,
    w.year,
    `People around ${placeName(w, k, r)} begin to count everything in ${plural(q)}, because ${why}`,
  );
  take(w, e, k, r, c.id);
  const isFirst = !e.first[q.key];
  if (isFirst) e.first[q.key] = w.year;
  if (!e.first.money) {
    e.first.money = w.year;
    ev(
      w,
      'trade',
      2,
      `Around ${placeName(w, k, r)} the ${C(people)} stop swapping one thing for another. Everything now has a price in ${plural(q)}, because ${why}`,
      heart,
    );
  } else if (isFirst) {
    ev(
      w,
      'trade',
      1,
      `The ${C(people)} around ${placeName(w, k, r)} begin to pay with ${plural(q)}, because ${why}`,
      heart,
    );
  }
}
/** The substance and its nature in a word, for text. */
export const madeOf = (k: { goods: Good[] }, c: Money) => (c.good >= 0 ? plural(k.goods[c.good]) : '');

/** How far people believe in a money, wherever it came from. */
export function trust(w: World, k: Market, e: Economy, c: Money, r: number): number {
  const pace = Math.max(0, c.heat);
  const calm = 1 / (1 + 7 * pace * (c.form === 'note' ? 1.2 : 1));
  if (c.form === 'goods' || c.form === 'weight') {
    return clamp(fitness(w, k, e, r, c.good).score * 5, 0.03, 0.85) * calm;
  }
  const issuer = c.by === 'realm' ? (w.pol[c.who].died ? 0.72 : 0.75 + 0.3 * w.pol[c.who].legit) : 0.95;
  const eased = c.form === 'coin' ? 1 : c.form === 'note' ? 1.12 : 1.3;
  // A handy coin beats a sack of anything, and a thin one beats nothing.
  return (0.25 + 0.95 * c.fine) * issuer * eased * calm;
}
/** Everyone looks at what their neighbours take, what their ruler takes, and what is in their own purse. */
export function spread(w: World, e: Economy, k: Market) {
  const need = NEED * rulesOf(w.cfg).patience;
  const next = e.use.slice();
  for (let r = 0; r < k.regions.n; r++) {
    const p = k.places[r];
    const now = e.use[r];
    if (p.pop < 1) {
      next[r] = 0;
      continue;
    }
    const pull = new Map<number, number>();
    const add = (id: number, x: number) => id && !e.all[id].died && pull.set(id, (pull.get(id) ?? 0) + x);
    let met = 0;
    const l = k.near[r];
    for (let x = 0; x < l.length; x += 2) {
      met += l[x + 1];
      add(e.use[l[x]], l[x + 1] * Math.sqrt(k.places[l[x]].pop / (p.pop + 5)));
    }
    const own = p.owner ? w.pol[p.owner] : null;
    const cur = own?.econ?.cur ?? 0;
    const law = cur ? (0.8 + met) * (0.4 + own!.legit) * 1.25 * w.ctl[k.regions.heart[r]] : 0;
    if (cur && e.want[r] > need * 0.3) add(cur, law);
    if (now) add(now, 0.55 + 0.75 * met);
    let best = 0;
    let top = 0;
    let here = 0;
    for (const [id, x] of pull) {
      const s = x * trust(w, k, e, e.all[id], r);
      if (id === now) here = s;
      if (s > top) {
        top = s;
        best = id;
      }
    }
    if (now && e.want[r] < need * 0.35 && chance(e, 0.3)) next[r] = 0;
    else if (!now && e.want[r] < need * 0.75 && best !== cur) next[r] = 0;
    else if (best !== now && top > 0.12 && top > here * 1.2 && chance(e, 0.55)) next[r] = best;
  }
  for (let r = 0; r < k.regions.n; r++) if (next[r] !== e.use[r]) take(w, e, k, r, next[r]);
  for (let r = 0; r < k.regions.n; r++) {
    if (!e.use[r] && e.want[r] > need && chance(e, 0.3)) settleOn(w, e, k, r);
  }
}
/** Goods used as money can stop being fit for it: too many of them, or too few. */
export function doubts(w: World, e: Economy, k: Market) {
  for (let r = 0; r < k.regions.n; r++) {
    const c = e.all[e.use[r]];
    if (!c || (c.form !== 'goods' && c.form !== 'weight') || !chance(e, 0.12)) continue;
    const f = fitness(w, k, e, r, c.good);
    if (f.score > 0.022) continue;
    const q = k.goods[c.good];
    const many = f.scarce < 0.25 && e.rel[r * NG + c.good] < 1;
    take(w, e, k, r, 0);
    if (c.story.length && w.year - c.story[c.story.length - 1][0] < 40) continue;
    const s = many
      ? `So ${several(q) ? 'many' : 'much'} ${plural(q)} ${several(q) ? 'reach' : 'reaches'} ${placeName(w, k, r)} that ${several(q) ? 'they buy' : 'it buys'} next to nothing. Traders there stop taking ${several(q) ? 'them' : 'it'}`
      : `Around ${placeName(w, k, r)} hardly anyone can find ${plural(q)} any more, so prices are named in something else`;
    tell(c, w.year, s);
    ev(w, 'trade', weight(w, c) > 1 ? 1 : 0, s, k.regions.heart[r]);
  }
}
/** Counts who uses what, and buries what nobody uses. */
export function tally(w: World, e: Economy, k: Market) {
  for (const c of e.all) if (c && !c.died) c.n = c.pop = 0;
  for (let r = 0; r < k.regions.n; r++) {
    const c = e.all[e.use[r]];
    if (!c) continue;
    c.n++;
    c.pop += k.places[r].pop;
  }
  for (const c of e.all) {
    if (!c || c.died) continue;
    c.peak = Math.max(c.peak, c.pop);
    if (c.n || w.year - c.born < 25) continue;
    bury(w, e, c);
  }
}
export function bury(w: World, e: Economy, c: Money, why = '') {
  c.died = w.year;
  let most = 0;
  for (const id in c.lost) {
    if (c.lost[id] > most) {
      most = c.lost[id];
      c.over = +id;
    }
  }
  const o = e.all[c.over];
  const s =
    why ||
    (o
      ? `The last market to take it goes over to the ${o.name}`
      : 'Nobody takes it any more, and nothing has replaced it');
  tell(c, w.year, s);
  if (!why && c.peak > w.stats.pop * 0.06) {
    ev(
      w,
      'trade',
      1,
      o
        ? fresh(w, [
            `The last ${c.name} is taken in payment. From now on it is the ${o.name} or nothing`,
            `Nobody takes the ${c.name} any more. The ${o.name} has replaced it after ${w.year - c.born} years`,
            `Children play with the ${c.name}. Their parents are paid in the ${o.name}`,
          ])
        : `The ${c.name} is forgotten. People go back to swapping`,
      -1,
    );
  }
  for (const id of w.alive) if (w.pol[id].econ?.cur === c.id) w.pol[id].econ!.cur = 0;
}
/** Who speaks for it, as a link. */
export function issuer(w: World, c: Money): string {
  if (c.by === 'realm') return P(w.pol[c.who]);
  if (c.by === 'faith') return F(w.religions[c.who]);
  if (c.by === 'guild') return `the merchants of ${V(w.cities[c.who])}`;
  return `the ${C(w.cultures[c.cul])}`;
}
/** Whose face is on it now. */
export function strikeFace(w: World, c: Money) {
  if (c.by !== 'realm') return;
  const p = w.pol[c.who];
  if (p.died) return;
  const f: Face = {
    y: w.year,
    name: p.ruler.name,
    house: w.dyn[p.ruler.dyn]?.name ?? '',
    fem: p.ruler.fem,
    age: w.year - p.ruler.born,
    gov: p.gov,
    era: eraOf(p.k0, p.k1),
    fine: Math.round(c.fine * 100) / 100,
  };
  const l = c.faces[c.faces.length - 1];
  if (l && l.name === f.name && l.house === f.house && Math.abs(l.fine - f.fine) < 0.08) return;
  c.faces.push(f);
  if (c.faces.length > 9) c.faces.splice(1, 1);
}
/** Anger in the markets of a money, spread over the land of one realm. */
export function anger(w: World, k: Market, e: Economy, c: Money, pol: number, by: number) {
  for (const i of cellsOf(pol)) {
    if (e.use[k.regions.of[i]] === c.id) w.unrest[i] = clamp(w.unrest[i] + by);
  }
}
