// Soldiers for hire. When a war ends and the treasury is empty, an army is sent home without its pay. Some of it stays
// together under a captain and fights for whoever pays. A company makes a weak realm strong for a while. Unpaid, it changes
// sides, takes its wages out of a town, or finds out that it is stronger than the crown it guards.
import { apart } from '../around';
import { P, V, ev as record, know, scar, woven } from '../core';
import { clamp } from '../dmath';
import { manner, note, person, type Person } from '../nobles';
import { closeReign, crown, foes, monarchic, newDyn, newRuler, rename } from '../realm';
import { chance, hash, pick, rint, wpick } from '../rng';
import { num } from '../rules';
import { TK } from '../tech';
import type { City, Ev, EvKind, Polity, World } from '../types';
import { bloodless, formed, hired, mutiny, newCaptain, paidWithTown, putDown, seized, settled, turned } from './told';

export interface Company {
  id: number;
  name: string;
  y: number;
  captain: Person;
  cul: number;
  /** Under arms, in the unit of the armies of realms. */ men: number;
  most: number;
  gold: number;
  /** Where the tents stand. */ cell: number;
  /** Whose army it was, and in which war. */ from: number;
  war: string;
  /** Whom it serves, since when and against whom. */ serves?: { pol: number; y: number; foe: number; owed: number };
  /** The last year it was paid by anybody. */ paid: number;
  /** Contracts it has kept, and those it has broken. */ kept: number;
  broke: number;
  past: { name: string; to: number }[];
  log: [number, string][];
  end?: { y: number; how: string };
}
export interface Companies {
  next: number;
  all: Company[];
  /** Wars that were running last year. */ open: number[];
}
const LAW = {
  /** Most at one time, and the chance that a war leaves one behind. */ most: 14,
  left: 0.3,
  /** Years a war must have lasted. */ long: 3,
  /** How much of the army stays together. */ share: 0.12,
  /** How far they walk for work, in provinces. */ reach: 34,
  /** What they cost, as a share of the income, for a company as large as the army of the realm. */ price: 0.55,
  /** The most they add to an army. */ help: 0.55,
  /** What is left of a company after a year without work. */ idle: 0.93,
  /** Years without pay before they stop asking. */ patience: 3,
  /** Ended companies that are remembered. */ kept: 120,
};
export const companies = (w: World): Company[] => (w.companies?.all ?? []).filter(c => !c.end);
export const hiredBy = (w: World, pol: number): Company[] => companies(w).filter(c => c.serves?.pol === pol);
/** What hired soldiers add to the strength of a realm. */
export function hiredSwords(w: World, p: Polity): number {
  if (!w.companies) return 0;
  let men = 0;
  for (const c of w.companies.all) {
    if (!c.end && c.serves?.pol === p.id) men += c.men * (0.8 + 0.6 * c.captain.mart);
  }
  return Math.min(LAW.help, men / (p.man + 1)) * num(w, 'companies.worth');
}
const FIRST = ['Unpaid', 'Muddy', 'Lame', 'Red', 'Hungry', 'Broken', 'Long', 'Late', 'Cold', 'Patient', 'Left', 'Crooked', 'Third', 'Loud', 'Salt', 'Wet'];
const LAST = ['Company', 'Spears', 'Boots', 'Banner', 'Crows', 'Drums', 'Kettle', 'Hands', 'Hounds', 'Road', 'Nails'];
const LATER = ['Company', 'Muskets', 'Boots', 'Powder', 'Drums', 'Kettle', 'Buttons', 'Regiment', 'Coats'];
function named(w: World, cell: number): string {
  const nouns = know(w, cell, TK.gunpowder) ? LATER : LAST;
  for (let k = 0; k < 6; k++) {
    const name = `${pick(w, FIRST)} ${pick(w, nouns)}`;
    if (!w.companies!.all.some(c => c.name === name)) return name;
  }
  return `Company of ${person(w, w.cul[cell]).name}`;
}
const write = (w: World, c: Company, s: string) => note(c.log, [w.year, s], 24);
const the = (c: Company) => `the ${c.name}`;
/** A sentence that begins with a company begins with a capital. */
const ev = (w: World, kind: EvKind, level: Ev['i'], says: string, cell: number) =>
  record(w, kind, level as 0 | 1 | 2 | 3, says.replace(/(^|\. )the /g, '$1The '), cell);
/** Only those that a realm would notice are worth more than a small line. */
const loud = (c: Company): 0 | 1 => (c.men > 25 ? 1 : 0);

/** An army that is sent home without its wages. */
function born(w: World, p: Polity, war: string) {
  if (p.died || !know(w, p.cap, TK.coinage) || know(w, p.cap, TK.atom)) return;
  const poor = clamp(1 - p.gold / (p.income * 4 + 1));
  if (!chance(w, LAW.left * poor * num(w, 'companies.begin'))) return;
  const s = w.companies!;
  const men = p.man * LAW.share * (0.5 + rint(w, 100) / 100);
  if (men < 0.3) return;
  const c: Company = {
    id: s.next++,
    name: named(w, p.cap),
    y: w.year,
    captain: person(w, p.cul, 26 + rint(w, 16)),
    cul: p.cul,
    men,
    most: men,
    gold: 0,
    cell: p.cap,
    from: p.id,
    war,
    paid: w.year,
    kept: 0,
    broke: 0,
    past: [],
    log: [],
  };
  c.captain.mart = clamp(c.captain.mart + 0.25);
  s.all.push(c);
  write(w, c, `Formed out of the army of ${P(p)} after ${war}`);
  ev(w, 'war', loud(c), woven(w, ...formed(the(c), c.captain.name, manner(c.captain), P(p), war)), c.cell);
}
/** What a realm of this size pays them for a year. */
const fee = (w: World, c: Company, p: Polity) =>
  p.income * LAW.price * clamp(c.men / (p.man + 1), 0.02, 0.8) * num(w, 'companies.price');
const enemyOf = (w: World, p: Polity): Polity | null => {
  for (const id of w.active) {
    const W = w.wars[id];
    const side = W.a.includes(p.id) ? W.d : W.d.includes(p.id) ? W.a : null;
    const foe = side?.map(q => w.pol[q]).find(q => !q.died);
    if (foe) return foe;
  }
  return null;
};
function hire(w: World, c: Company, p: Polity, foe: Polity, how: 'new' | 'turned') {
  const old = c.serves ? w.pol[c.serves.pol] : null;
  c.serves = { pol: p.id, y: w.year, foe: foe.id, owed: 0 };
  c.paid = w.year;
  c.cell = p.cap;
  const first = fee(w, c, p);
  p.gold -= first;
  c.gold += first;
  if (how === 'turned' && old) {
    c.broke++;
    write(w, c, `Left ${P(old)} in the middle of a war and went over to ${P(p)}`);
    ev(w, 'war', Math.min(2, loud(c) + 1), woven(w, ...turned(the(c), c.captain.name, P(old), P(p))), old.cap);
  } else {
    write(w, c, `Hired by ${P(p)} against ${P(foe)}`);
    // Being hired is their daily bread. It is news when it changes the odds, and otherwise now and then.
    const weighs = c.men / (p.man + 1) > 0.25;
    if (weighs || hash(c.id, w.year, 9) % 4 === 0) ev(w, 'war', weighs && p.cells > 30 ? 1 : 0, woven(w, ...hired(the(c), c.captain.name, P(p), P(foe))), p.cap);
  }
}
/** Whoever is at war, has money and is close enough. Those who are losing pay best. */
function lookForWork(w: World, c: Company) {
  const found: [Polity, Polity, number][] = [];
  for (const id of w.alive) {
    const p = w.pol[id];
    if (p.died || !p.wars || p.cells < 4) continue;
    if (apart(w.m, p.cap, c.cell) > LAW.reach * LAW.reach) continue;
    if (p.gold < fee(w, c, p) * 2) continue;
    const foe = enemyOf(w, p);
    if (!foe) continue;
    found.push([p, foe, (foe.mil + 1) / (p.mil + 1) + (p.id === c.from ? -0.5 : 0) + 0.1]);
  }
  const best = wpick(w, found, q => Math.max(0.05, q[2]));
  if (best && chance(w, 0.6)) hire(w, c, best[0], best[1], 'new');
}
/** The largest town of a realm that is near them, for whatever they have in mind. */
function townNear(w: World, cell: number, pol: number): City | null {
  let best: City | null = null;
  let score = 0;
  for (const t of w.cities) {
    if (!t || t.dead || t.pop < 2 || (pol && w.own[t.cell] !== pol)) continue;
    const s = t.pop / (30 + apart(w.m, t.cell, cell));
    if (s > score) [best, score] = [t, s];
  }
  return best;
}
/** They take what they are owed, from people who do not owe it. */
function plunder(w: World, c: Company, t: City, owed: Polity | null) {
  const harm = clamp(0.12 + 0.05 * c.men, 0.12, 0.4);
  t.pop *= 1 - harm * 0.4;
  w.pop[t.cell] *= 1 - harm * 0.15;
  w.stats.dead += w.pop[t.cell] * harm * 0.15;
  w.dev[t.cell] *= 1 - harm * 0.5;
  w.unrest[t.cell] = clamp(w.unrest[t.cell] + 0.3);
  if (harm >= 0.2) scar(w, t, harm, `when ${the(c)} took its wages out of the town`);
  c.gold += t.pop * 0.2;
  c.cell = t.cell;
  c.paid = w.year;
  if (owed) owed.legit = clamp(owed.legit - 0.06, 0.02, 1);
  write(w, c, `${owed ? `Unpaid by ${P(owed)}, it` : 'It'} took ${V(t)} and emptied it`);
  ev(w, 'city', t.pop > 20 ? 2 : 1, woven(w, ...mutiny(the(c), V(t), owed ? P(owed) : '')), t.cell);
}
function finish(w: World, c: Company, how: string) {
  c.end = { y: w.year, how };
  c.serves = undefined;
  write(w, c, how);
}
/** The guard looks at the one it guards. */
function seize(w: World, c: Company, p: Polity) {
  const old = p.ruler;
  closeReign(w, p, `removed by ${c.captain.name}`);
  const dyn = newDyn(w, c.cul, p.id, c.captain.name);
  const r = newRuler(w, c.cul, dyn, w.year - c.captain.born);
  crown(w, p, {
    ...r,
    name: c.captain.name,
    fem: c.captain.fem,
    born: c.captain.born,
    amb: c.captain.amb,
    mart: Math.max(r.mart, c.captain.mart),
    dyn,
  });
  if (!monarchic(p.gov) && p.gov !== 'theocracy') {
    p.gov = 'kingdom';
    rename(w, p);
  }
  p.legit = 0.35;
  finish(w, c, `Its captain took the throne of ${P(p)}, and the company became the palace guard`);
  ev(w, 'ruler', p.cells > 40 ? 3 : 2, woven(w, ...seized(the(c), c.captain.name, old.name, P(p))), p.cap);
}
function unpaid(w: World, c: Company, p: Polity) {
  const s = c.serves!;
  s.owed++;
  const strong = c.men / (p.man + 1);
  if (strong > 0.16 && c.captain.amb > 0.55 && chance(w, 0.2 * strong * num(w, 'companies.throne'))) {
    seize(w, c, p);
    return;
  }
  const foe = w.pol[s.foe];
  if (foe && !foe.died && foes(w, p.id, foe.id) && foe.gold > fee(w, c, foe) * 2 && chance(w, 0.55 * (1.2 - c.captain.loyal))) {
    hire(w, c, foe, p, 'turned');
    return;
  }
  if (s.owed < LAW.patience) return;
  const t = townNear(w, c.cell, p.id);
  if (t && chance(w, 0.35)) plunder(w, c, t, p);
  else if (t && p.cells > 12 && chance(w, 0.5)) {
    // Land costs nothing if somebody else was living on it.
    c.cell = t.cell;
    finish(w, c, `${P(p)} could not pay, and gave them land round ${V(t)}`);
    ev(w, 'state', loud(c), woven(w, ...paidWithTown(the(c), P(p), V(t))), t.cell);
    return;
  }
  c.serves = undefined;
}
function serve(w: World, c: Company) {
  const s = c.serves!;
  const p = w.pol[s.pol];
  if (p.died) {
    c.serves = undefined;
    write(w, c, `There was no ${P(p)} left to send the bill to`);
    return;
  }
  const costs = fee(w, c, p);
  c.cell = p.cap;
  if (p.gold > costs) {
    p.gold -= costs;
    c.gold += costs;
    c.paid = w.year;
    s.owed = 0;
  } else {
    unpaid(w, c, p);
    if (c.end || c.serves !== s) return;
  }
  for (let k = 0; k < w.clash.length; k += 3) {
    if (w.clash[k] !== p.id && w.clash[k + 1] !== p.id) continue;
    c.cell = w.clash[k + 2];
    c.men *= 0.97 + 0.04 * c.captain.mart;
    break;
  }
  // Two companies on two sides know each other, and what a dead man earns.
  const other = w.companies!.all.find(q => !q.end && q.serves?.pol === s.foe && q.serves.foe === s.pol && q.id > c.id);
  if (other && chance(w, 0.08)) {
    write(w, c, `Met ${the(other)} on the field. Nobody was hurt`);
    write(w, other, `Met ${the(c)} on the field. Nobody was hurt`);
    ev(w, 'war', loud(c), woven(w, ...bloodless(the(c), the(other), P(p), P(w.pol[s.foe]))), c.cell);
  }
  if (!p.wars && w.year - s.y > 1) {
    c.kept++;
    c.serves = undefined;
    write(w, c, `Paid off by ${P(p)}`);
  }
}
/** Nobody wants them. They eat what is there, and are less every year. */
function idle(w: World, c: Company) {
  c.men *= LAW.idle;
  c.gold *= 0.8;
  lookForWork(w, c);
  if (c.serves || c.end) return;
  const o = w.own[c.cell];
  const without = w.year - c.paid;
  if (c.men < 0.25) {
    finish(w, c, 'There were too few left to call it a company');
    return;
  }
  if (without > LAW.patience && chance(w, 0.12)) {
    const t = townNear(w, c.cell, 0);
    if (t) plunder(w, c, t, null);
    return;
  }
  const p = o ? w.pol[o] : null;
  if (p && without > 2 && p.mil > 6 * c.men && chance(w, 0.1)) {
    finish(w, c, `Surrounded and broken up by ${P(p)}`);
    ev(w, 'war', loud(c), woven(w, ...putDown(the(c), c.captain.name, P(p))), c.cell);
    return;
  }
  if (without > 4 && chance(w, 0.08)) {
    const t = townNear(w, c.cell, 0);
    if (!t) return;
    finish(w, c, `Settled down round ${V(t)}`);
    ev(w, 'city', 0, woven(w, ...settled(the(c), V(t))), t.cell);
  }
}
function age(w: World, c: Company) {
  const years = w.year - c.captain.born;
  if (!chance(w, years > 60 ? 0.12 : c.serves ? 0.035 : 0.015)) return;
  c.past.push({ name: c.captain.name, to: w.year });
  const old = c.captain.name;
  c.captain = person(w, c.cul, 27 + rint(w, 15));
  c.captain.mart = clamp(c.captain.mart + 0.15);
  c.men *= 0.9;
  write(w, c, `${old} died, and ${c.captain.name} was chosen`);
  if (hash(c.id, w.year, 5) % 3 === 0) {
    ev(w, 'war', 0, woven(w, ...newCaptain(the(c), old, c.captain.name, manner(c.captain))), c.cell);
  }
}
/** The law: armies that nobody pays any more, and what they do about it. */
export function freeCompanies(w: World) {
  const s = (w.companies ??= { next: 1, all: [], open: [] });
  for (const id of s.open) {
    const W = w.wars[id];
    if (!W?.to || W.to - W.from < LAW.long) continue;
    for (const side of [W.a[0], W.d[0]]) {
      const p = w.pol[side];
      if (p && companies(w).length < LAW.most) born(w, p, `the ${W.name}`.replace(/^the the /i, 'the '));
    }
  }
  s.open = [...w.active];
  for (const c of companies(w)) {
    if (c.end) continue;
    age(w, c);
    if (c.serves) serve(w, c);
    else idle(w, c);
    c.most = Math.max(c.most, c.men);
  }
  const ended = s.all.filter(c => c.end);
  if (ended.length > LAW.kept) {
    const gone = new Set(ended.sort((a, b) => a.most - b.most || a.id - b.id).slice(0, 20));
    s.all = s.all.filter(c => !gone.has(c));
  }
}
