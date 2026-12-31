// Houses of trade. A family in a rich port or a crossroads puts a cousin in every town along the road, and money begins to
// move without anybody carrying it. When a king has none left, he comes to them. They live well from that until one king
// too many does not pay, and then everybody who had a paper with their name on it finds out what it is worth.
import { P, V, ev as record, know, woven } from '../core';
import { clamp } from '../dmath';
import { heirTo, manner, note, person, type Person } from '../nobles';
import { thrive } from '../realm';
import { enthrone } from '../rise';
import { chance, hash, pick, rint, wpick } from '../rng';
import { num } from '../rules';
import { TK } from '../tech';
import type { City, Ev, EvKind, Polity, World } from '../types';
import { boughtCrown, broke, crazed, founded, lent, refused, seizedHouse } from './told';

export interface Loan {
  pol: number;
  y: number;
  sum: number;
  /** What was agreed for each year, as a share of it. */ rate: number;
  /** Years without a payment. */ late: number;
}
export interface House {
  id: number;
  name: string;
  /** What it deals in besides money. */ deals: string;
  y: number;
  seat: number;
  head: Person;
  cul: number;
  gold: number;
  /** The most it ever had. */ most: number;
  /** Towns with an office, the seat among them. */ offices: number[];
  loans: Loan[];
  /** How sure people are that its paper is worth something, 0 to 1. Most of what it lends is not its own. */ trust: number;
  past: { name: string; to: number }[];
  log: [number, string][];
  end?: { y: number; how: string };
}
export interface Traders {
  next: number;
  all: House[];
}
const LAW = {
  /** Most at one time, and how much trade a town needs for one to begin. */ most: 12,
  market: 9,
  begins: 0.05,
  /** What an office brings in a year from a large market, and what a fortune costs to keep. */ profit: 0.05,
  keep: 0.05,
  /** Chance of a new office in a year, and the most of them. */ grows: 0.12,
  offices: 14,
  /** A loan: how much of its gold, how many years of the king's income, and what it costs. */ risk: 0.35,
  years: 2.5,
  rate: 0.09,
  back: 0.07,
  /** Trust that comes back in a year, what a king who does not pay takes, and below what people come for their money. */
  heals: 0.02,
  shock: 0.3,
  fear: 0.42,
  run: 0.16,
  /** What an office does for a market. */ helps: 0.004,
  /** What is left of trade in the towns of a house that fails. */ crash: 0.78,
  kept: 90,
};
export const houses = (w: World): House[] => (w.traders?.all ?? []).filter(h => !h.end);
export const owes = (w: World, pol: number): { h: House; loan: Loan }[] =>
  houses(w).flatMap(h => h.loans.filter(l => l.pol === pol).map(loan => ({ h, loan })));
/** A sentence never begins with a small letter, and names of houses do not either. */
const ev = (w: World, kind: EvKind, level: Ev['i'], says: string, cell: number) =>
  record(w, kind, level as 0 | 1 | 2 | 3, says, cell);
const write = (w: World, h: House, s: string) => note(h.log, [w.year, s.replace(/^the /, 'The ')], 24);
const seatOf = (w: World, h: House): City => w.cities[h.seat];
const realmOf = (w: World, c: City): Polity | null => (w.own[c.cell] ? w.pol[w.own[c.cell]] : null);
const DEALS = ['wool', 'salt', 'grain', 'copper', 'cloth', 'timber', 'wine', 'wax', 'pepper', 'hides', 'paper', 'glass'];
const STYLE = [' and Daughters', ' and Sons', ' and Cousins', ' and Nephews', ' and Partners', ' Brothers', ' Sisters', ' and Widow'];

function begin(w: World) {
  const s = w.traders!;
  if (houses(w).length >= LAW.most || !chance(w, num(w, 'traders.begin') * 0.5)) return;
  const taken = new Set(houses(w).map(h => h.seat));
  const towns = w.cities.filter(
    c => c && !c.dead && c.trade > LAW.market && !taken.has(c.id) && know(w, c.cell, TK.coinage) && know(w, c.cell, TK.writing),
  );
  const c = wpick(w, towns, t => t.trade / (1 + t.trade / 60));
  if (!c || !chance(w, LAW.begins * Math.min(4, towns.length))) return;
  const cul = w.cul[c.cell];
  const head = person(w, cul, 30 + rint(w, 20));
  const h: House = {
    id: s.next++,
    name: head.name + pick(w, STYLE),
    deals: pick(w, DEALS),
    y: w.year,
    seat: c.id,
    head,
    cul,
    gold: 6,
    most: 6,
    offices: [c.id],
    loans: [],
    trust: 0.8,
    past: [],
    log: [],
  };
  s.all.push(h);
  write(w, h, `Began in ${V(c)}, with ${h.deals}`);
  ev(w, 'trade', 0, woven(w, ...founded(h.name, head.name, V(c), h.deals)), c.cell);
}
/** A cousin is sent along the road. */
function open(w: World, h: House) {
  if (h.offices.length >= LAW.offices || h.gold < 5 * h.offices.length || !chance(w, LAW.grows)) return;
  const near: City[] = [];
  for (const r of w.routes) {
    const [a, b] = [h.offices.includes(r.a), h.offices.includes(r.b)];
    if (a === b) continue;
    const t = w.cities[a ? r.b : r.a];
    if (!t.dead && t.trade > 2) near.push(t);
  }
  const t = wpick(w, near, c => c.trade / (1 + c.trade / 40));
  if (!t) return;
  h.offices.push(t.id);
  h.gold -= 2;
  if (h.offices.length % 4 === 0) write(w, h, `Opened an office in ${V(t)}, its ${h.offices.length}th`);
}
/** Kings ask when they are at war, or when the chest is empty. */
function lend(w: World, h: House) {
  if (h.gold < 12 || h.loans.length >= 5) return;
  const asks: Polity[] = [];
  for (const id of new Set(h.offices.map(k => w.own[w.cities[k].cell]))) {
    const p = id ? w.pol[id] : null;
    if (!p || p.died || p.income < 0.8 || h.loans.some(l => l.pol === id)) continue;
    if (p.gold < p.income * (p.wars ? 6 * p.ruler.amb : 1.5 * p.ruler.amb) && owes(w, id).length < 3) asks.push(p);
  }
  const p = wpick(w, asks, q => q.income * (0.3 + q.legit));
  if (!p || !chance(w, 0.5)) return;
  const sum = Math.min(h.gold * LAW.risk, p.income * LAW.years);
  if (sum < 1) return;
  h.gold -= sum;
  p.gold += sum;
  h.loans.push({ pol: p.id, y: w.year, sum, rate: LAW.rate * num(w, 'traders.rate'), late: 0 });
  write(w, h, `Lent money to ${p.ruler.name} of ${P(p)}${p.wars ? ', for a war' : ''}`);
  const big = p.cells > 120 && sum > p.income;
  if (big || hash(h.id, w.year, 3) % 7 === 0) {
    ev(w, 'trade', big ? 1 : 0, woven(w, ...lent(h.name, p.ruler.name, P(p), p.wars > 0)), p.cap);
  }
}
/** What people say about lending for gain is a rule of some faiths. */
const frowns = (w: World, p: Polity) => {
  const teach = w.religions[p.rel].teach ?? [];
  return teach.includes('nointerest') || teach.includes('jubilee') ? 1 : 0;
};
function drop(w: World, h: House, l: Loan) {
  h.loans.splice(h.loans.indexOf(l), 1);
  // A small loan that is lost is a pity. A large one is what everybody talks about.
  h.trust = clamp(h.trust - LAW.shock * (0.25 + clamp((3 * l.sum) / (h.gold + 1))));
}
function collect(w: World, h: House) {
  for (const l of [...h.loans]) {
    const p = w.pol[l.pol];
    if (p.died) {
      drop(w, h, l);
      write(w, h, `Lost what it had lent to ${P(p)}, which is not there any more`);
      continue;
    }
    const due = l.sum * (l.rate + LAW.back);
    if (p.gold > due * 1.5) {
      p.gold -= due;
      h.gold += due;
      l.sum *= 1 - LAW.back;
      l.late = 0;
      if (l.sum < 0.6) {
        h.loans.splice(h.loans.indexOf(l), 1);
        write(w, h, `${P(p)} paid back the last of it`);
      }
      continue;
    }
    l.late++;
    l.sum *= 1 + l.rate * 0.5;
    // Some would rather be hated by one banker than by everybody who pays taxes.
    const nerve = 0.05 * l.late * (1.3 - p.ruler.dipl) * (1 + frowns(w, p)) * num(w, 'traders.refuse');
    if (l.late < 3 || !chance(w, nerve)) continue;
    drop(w, h, l);
    p.legit = clamp(p.legit - 0.04, 0.02, 1);
    write(w, h, `${p.ruler.name} of ${P(p)} will not pay, now or later`);
    const big = p.cells > 120;
    if (big || hash(h.id, w.year, 4) % 3 === 0) {
      ev(w, 'trade', big ? 1 : 0, woven(w, ...refused(h.name, p.ruler.name, P(p), frowns(w, p) > 0)), p.cap);
    }
  }
}
function finish(w: World, h: House, how: string) {
  h.end = { y: w.year, how };
  h.loans = [];
  write(w, h, how);
}
/** The doors stay shut one morning, in every town at once. */
function fail(w: World, h: House) {
  const towns = h.offices.map(k => w.cities[k]).filter(c => !c.dead);
  for (const c of towns) {
    c.trade *= 1 - (1 - LAW.crash) * num(w, 'traders.crash');
    w.unrest[c.cell] = clamp(w.unrest[c.cell] + 0.12);
  }
  // Whoever trusted them has less now, and the next one falls more easily.
  for (const o of houses(w)) {
    if (o !== h && o.offices.some(k => h.offices.includes(k))) {
      o.gold *= 0.75;
      o.trust = clamp(o.trust - 0.15);
    }
  }
  const seat = seatOf(w, h);
  finish(w, h, `Failed, with offices in ${towns.length === 1 ? 'one town' : `${towns.length} towns`}`);
  const level = towns.length > 9 ? 2 : towns.length > 4 ? 1 : 0;
  ev(w, 'trade', level, woven(w, ...broke(h.name, h.head.name, V(seat), towns.length)), seat.cell);
}
/** Money that has nothing to do finds something to do. */
function venture(w: World, h: House) {
  if (h.gold < 60 || !chance(w, 0.035 * num(w, 'traders.craze'))) return;
  const seat = seatOf(w, h);
  if (chance(w, 0.35 + 0.45 * h.head.wile)) {
    h.gold *= 1.25;
    write(w, h, `Bought ${h.deals} before everybody else did, and sold it to everybody else`);
    return;
  }
  h.gold *= 0.55;
  h.trust = clamp(h.trust - 0.28);
  seat.trade *= 0.9;
  write(w, h, `Bought ${h.deals} at a price that nobody has paid since`);
  if (h.offices.length > 5 && hash(h.id, w.year, 6) % 2 === 0) {
    ev(w, 'trade', 0, woven(w, ...crazed(h.name, V(seat), h.deals)), seat.cell);
  }
}
/** A ruler who owes much and prays loudly has an idea. */
function robbed(w: World, h: House): boolean {
  const seat = seatOf(w, h);
  const p = realmOf(w, seat);
  if (!p || h.gold < p.income * 1.5) return false;
  const debt = h.loans.some(l => l.pol === p.id) ? 2 : 1;
  const want = 0.003 * debt * (p.gold < 0 ? 3 : 0.6) * (1.4 - p.ruler.dipl) * (1 + frowns(w, p));
  if (!chance(w, want * num(w, 'traders.seized'))) return false;
  p.gold += h.gold * 0.6;
  for (const k of h.offices) thrive(w.cities[k], -0.1);
  finish(w, h, `Everything it had was taken by ${p.ruler.name} of ${P(p)}`);
  ev(w, 'trade', p.cells > 40 ? 2 : 1, woven(w, ...seizedHouse(h.name, h.head.name, p.ruler.name, P(p))), seat.cell);
  return true;
}
/** A small state in the debt of a rich family is a kind of property. */
function rules(w: World, h: House): boolean {
  const seat = seatOf(w, h);
  const p = realmOf(w, seat);
  if (!p || p.over || p.cells > 45 || h.gold < p.income * 6 || h.gold < 30 || h.head.amb < 0.5) return false;
  if (!chance(w, 0.02 * num(w, 'traders.throne'))) return false;
  const old = p.ruler.name;
  p.gold += h.gold * 0.5;
  enthrone(w, p, h.head, `bought out by ${h.name}`, 0.5);
  finish(w, h, `Its head became the ruler of ${P(p)}, and there was no time left for ${h.deals}`);
  ev(w, 'ruler', 2, woven(w, ...boughtCrown(h.name, h.head.name, old, P(p), h.deals)), p.cap);
  return true;
}
function age(w: World, h: House) {
  if (!chance(w, w.year - h.head.born > 62 ? 0.11 : 0.012)) return;
  h.past.push({ name: h.head.name, to: w.year });
  if (h.past.length > 12) h.past.shift();
  h.head = heirTo(w, h.head, h.cul, 24 + rint(w, 20));
  // The grandchildren of whoever made it like horses.
  if (h.past.length > 2 && h.head.wile < 0.35) {
    h.gold *= 0.6;
    write(w, h, `${h.head.name}, ${manner(h.head)}, inherited it, and has a taste for horses`);
  } else write(w, h, `${h.head.name}, ${manner(h.head)}, took over`);
}
/** One year in the books of a house. */
function trade(w: World, h: House) {
  h.offices = h.offices.filter(k => !w.cities[k].dead);
  if (!h.offices.length) {
    finish(w, h, 'There was no town left with an office in it');
    return;
  }
  if (!h.offices.includes(h.seat)) h.seat = h.offices[0];
  age(w, h);
  let made = 0;
  const wit = 0.7 + 0.6 * h.head.wile;
  for (const k of h.offices) {
    const c = w.cities[k];
    made += (LAW.profit * c.trade * wit) / (1 + c.trade / 60);
    thrive(c, LAW.helps * num(w, 'traders.helps'));
  }
  h.gold += made - h.gold * LAW.keep - 0.05 * h.offices.length;
  h.most = Math.max(h.most, h.gold);
  collect(w, h);
  const late = h.loans.filter(l => l.late > 2).length;
  const war = h.offices.filter(k => w.occ[w.cities[k].cell]).length / h.offices.length;
  h.trust = clamp(h.trust + LAW.heals * wit - 0.02 * late - 0.08 * war);
  if (h.gold < 0 || (h.trust < LAW.fear && chance(w, LAW.run * num(w, 'traders.run')))) {
    fail(w, h);
    return;
  }
  if (robbed(w, h) || rules(w, h)) return;
  venture(w, h);
  open(w, h);
  lend(w, h);
}
/** The law: who has the money, who borrows it and what becomes of both. */
export function traders(w: World) {
  const s = (w.traders ??= { next: 1, all: [] });
  begin(w);
  for (const h of houses(w)) if (!h.end) trade(w, h);
  const ended = s.all.filter(h => h.end);
  if (ended.length <= LAW.kept) return;
  const gone = new Set(ended.sort((a, b) => a.most - b.most || a.id - b.id).slice(0, 15));
  s.all = s.all.filter(h => !gone.has(h));
}
