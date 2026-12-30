// How the faiths of the Earth begin, spread out and branch, in the mode with real names. Each may begin near its true
// homeland once people there can write and the faiths it grew from exist. After that it lives by the same laws as any
// faith. All are given the same numbers, because the game has no business ranking them.
import { chance } from '../rng';
import { F, P, V, addRel, cellsOf, ev, holder, ink, know } from '../core';
import { L } from '../laws';
import { TK } from '../tech';
import type { Works } from '../teachings';
import type { Religion, World } from '../types';
import { branchName, dawning, kmApart, placeAt } from '.';
import { FAITHS, PLAIN, type RealFaith } from './faiths';

/** Set how readily the faiths of the Earth begin, take hold and branch. */
const BELIEF = {
  begin: 0.025,
  reach: 520,
  court: 0.02,
  courtShare: 0.05,
  branch: 0.012,
  branchAge: 120,
  branchSize: 45,
};
/** What keeping any of these faiths does for a people. The same for each. */
const WORKS: Works = {
  food: 0,
  births: 0,
  health: 0.04,
  trade: 0.02,
  war: 0,
  learning: 0.04,
  calm: 0.06,
  works: 0.03,
};
function found(w: World, cell: number, name: string, faith: RealFaith, parent?: Religion): Religion {
  const id = w.religions.length;
  const r: Religion = {
    id,
    name,
    real: faith.name,
    outreach: faith.outreach,
    parents: parent ? [parent.id] : [],
    born: w.year,
    died: 0,
    founder: '',
    holy: parent ? parent.holy : cell,
    color: ink(w, id * 1.7, 0.5, 0.48),
    folk: false,
    god: faith.god,
    kind: faith.kind,
    zeal: 0.72,
    toler: 0.5,
    milit: 0.3,
    hier: 0.45,
    tenets: faith.tenets,
    works: WORKS,
    pop: 0,
    cells: 0,
    peak: 0,
    how: parent ? `A branch of ${parent.name}` : `Began in year ${w.year}`,
    cul: w.cul[cell],
  };
  w.religions.push(r);
  return r;
}
function begin(w: World, cell: number, faith: RealFaith) {
  const r = found(w, cell, faith.name, faith);
  const here = placeAt(w.m, cell);
  for (const i of w.m.landCells) {
    const km = kmApart(placeAt(w.m, i), here);
    if (km < BELIEF.reach && w.pop[i] > 0.3) addRel(w, i, r.id, 0.95 * (1 - (0.6 * km) / BELIEF.reach));
  }
  w.rel2[cell] = w.rel[cell];
  w.rel[cell] = r.id;
  w.rmix[cell] = 0.2;
  const town = w.cities[w.city[cell]];
  ev(w, 'faith', 3, `${F(r)} begins in ${V(town)}`, cell);
}
/** A faith kept in rival realms branches, sooner or later, along their borders. */
function branch(w: World, r: Religion) {
  const homes = w.alive.map(p => w.pol[p]).filter(p => p.rel === r.id && p.cells > 12);
  const holy = holder(w, r.holy);
  const away = homes.filter(p => p.id !== holy && p.cul !== r.cul);
  if (!away.length) return;
  const often = BELIEF.branch + 0.008 * homes.length + (know(w, r.holy, TK.printing) ? 0.05 : 0);
  if (!chance(w, w.laws[L.faith] * often)) return;
  const p = away[w.year % away.length];
  const faith = FAITHS.find(f => f.name === r.real)!;
  const x = found(w, p.cap, branchName(w, r, w.cultures[p.cul].adj), faith, r);
  for (const i of w.m.landCells) {
    const here = holder(w, i) === p.id ? 0.8 : w.cul[i] === p.cul ? 0.35 : 0;
    if (w.rel[i] !== r.id || !chance(w, here)) continue;
    w.rel[i] = x.id;
    w.rel2[i] = r.id;
    w.rmix[i] = 0.25;
  }
  p.rel = x.id;
  ev(w, 'faith', 2, `The faithful of ${P(p)} follow their own branch of ${F(r)}, ${F(x)}`, p.cap);
}
/** Now and then a ruler of the old rites takes up a faith that some of their people already keep, and backs it. */
function courts(w: World) {
  for (const id of w.alive) {
    const p = w.pol[id];
    if ((w.year + id) % 7 || !w.religions[p.rel].folk) continue;
    const share = new Map<number, number>();
    let all = 0;
    for (const i of cellsOf(id)) {
      all += w.pop[i];
      if (w.religions[w.rel[i]].real) share.set(w.rel[i], (share.get(w.rel[i]) ?? 0) + w.pop[i]);
      else if (w.rel2[i] && w.religions[w.rel2[i]].real) {
        share.set(w.rel2[i], (share.get(w.rel2[i]) ?? 0) + w.pop[i] * w.rmix[i]);
      }
    }
    const [faith, kept] = [...share].sort((a, b) => b[1] - a[1])[0] ?? [0, 0];
    if (
      !faith ||
      kept < all * BELIEF.courtShare ||
      !chance(w, BELIEF.court * 7 * (w.religions[faith].outreach ?? 1))
    ) {
      continue;
    }
    p.rel = faith;
    ev(
      w,
      'faith',
      p.cells > 60 ? 2 : 1,
      `${p.ruler.name} of ${P(p)} embraces ${F(w.religions[faith])}`,
      p.cap,
    );
  }
}
/** One year of belief on the Earth with real names. */
export function realBelief(w: World) {
  for (const { faith, cell } of dawning(w)) {
    if (know(w, cell, TK.writing) && chance(w, w.laws[L.faith] * BELIEF.begin)) begin(w, cell, faith);
  }
  courts(w);
  const living = w.religions.filter(r => r?.real && !r.died);
  const r = living[w.year % Math.max(1, living.length)];
  if (r && r.cells > BELIEF.branchSize && w.year - r.born > BELIEF.branchAge) branch(w, r);
}
/** False for a line that would make something up about a faith that real people hold. */
export function fair(w: World, line: string): boolean {
  const tags = line.match(/\[\[r\d+/g);
  if (!tags?.some(t => w.religions[+t.slice(3)]?.real)) return true;
  return PLAIN.some(p => p.test(line));
}
