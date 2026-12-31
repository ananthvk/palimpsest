// How a great faith breaks. It is spread over realms that do not love each other, and one day one of them has had enough of
// a holy place in somebody else's country. Where the faith is very large, those around it who live further from the holy
// place than from the new teacher go along.
import { F, P, ev, holder, know, the } from './core';
import { apart } from './around';
import { foundFaith } from './land';
import { L } from './laws';
import { chance, pick } from './rng';
import { TK } from './tech';
import { quarrel } from './teachings';
import type { Polity, Religion, World } from './types';

const SPLIT = {
  /** Smaller realms do not found churches. */ realm: 12,
  /** Chance at each turn, more for each realm that shares the faith, and more where everybody can print a pamphlet. */
  chance: 0.05,
  each: 0.012,
  print: 0.12,
  /** The part of mankind from which on whole regions leave together, and how readily a neighbour joins. */
  vast: 0.25,
  along: 0.65,
};
/** Asks one faith whether it still holds together. `rivals` is how many great faiths there are. */
export function splits(w: World, r: Religion, rivals: number) {
  const realms = w.alive.map(id => w.pol[id]).filter(p => p.rel === r.id && p.cells > SPLIT.realm);
  const holyIn = holder(w, r.holy);
  const tired = realms.filter(p => p.id !== holyIn && p.cul !== r.cul);
  const print = know(w, r.holy, TK.printing) ? SPLIT.print : 0;
  const odds = (w.laws[L.faith] * (SPLIT.chance + SPLIT.each * realms.length + print)) / (1 + rivals * rivals * 0.02);
  if (!tired.length || !chance(w, odds)) return;
  const first = pick(w, tired);
  const vast = r.pop > SPLIT.vast * w.stats.pop;
  const nearer = (p: Polity) => apart(w.m, p.cap, first.cap) < apart(w.m, p.cap, r.holy);
  const others = vast ? tired.filter(p => p !== first && nearer(p) && chance(w, SPLIT.along)) : [];
  const x = foundFaith(w, first.cap, [r], 'schism');
  const gone = new Set([first, ...others].map(p => p.id));
  for (const i of w.m.landCells) {
    if (w.rel[i] !== r.id) continue;
    if (gone.has(holder(w, i)) ? !chance(w, 0.8) : w.cul[i] !== first.cul || !chance(w, 0.35)) continue;
    w.rel[i] = x.id;
    w.rel2[i] = r.id;
    w.rmix[i] = 0.25;
  }
  for (const id of gone) w.pol[id].rel = x.id;
  x.how = `Broke from ${the(r.name)} under ${x.founder}`;
  const over = quarrel(r, x);
  const along =
    others.length > 1 ? `. ${others.length} realms go along, all of them further from the old holy place than from the new one`
    : others.length ? `. ${P(others[0])} goes along`
    : '';
  ev(
    w,
    'faith',
    others.length > 1 ? 3 : 2,
    `${x.founder} of ${P(first)} breaks with ${F(r)} and founds ${F(x)}${along}${over ? `. The old books say: “${over[0]}”. The new one says: “${over[1]}”` : ''}`,
    first.cap,
  );
}
