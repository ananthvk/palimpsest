// The first day of a world of fiction: who lives where, which realm holds what, and which towns stand. It runs once. After
// that everything here is ordinary, and can grow, split, fall and be forgotten like anything else.
import { openLetters } from '../letters';
import { index, learn } from '../core';
import { clamp, sq } from '../dmath';
import { addCity, blank, relOf, take } from '../realm';
import { TECHS } from '../tech';
import type { Culture, Gov, World } from '../types';
import type { StaticMap } from '../terrain';
import { packOf } from '.';
import { cellAt, onPlan } from './land';
import type { Pack, PackPeople, PackRealm } from './pack';
import { seatGods } from './gods';
import { openPaths } from './paths';
import { openShadow } from './shadow';
import { openStream } from './stream';

/** Everything the laws that belong to such a world keep. */
export interface FictionState {
  shadow?: import('./shadow').Shadow;
  paths?: import('./paths').Paths;
  stream?: import('./stream').Stream;
}
/** Country that nobody rules holds this share of the people it could feed. */
const EMPTY = 0.16;

/** The first peoples of a pack, with the provinces they start from. */
export function packPeoples(m: StaticMap, pack: Pack): Map<number, PackPeople> {
  const homes = new Map<number, PackPeople>();
  const taken = new Set<number>();
  for (const p of pack.peoples) {
    const at = cellAt(m, pack.land, p.at, taken);
    if (at < 0) continue;
    taken.add(at);
    homes.set(at, p);
  }
  return homes;
}
const WAYS = ['Northern', 'Southern', 'Eastern', 'Western', 'Young', 'Far', 'Lower', 'Upper', 'Other'];
/** The name of a people that has just come to be, after the one it comes from. */
export function packPeople(w: World, home: number, parents: number[]): PackPeople {
  const old = w.cultures[parents[0]];
  const dx = (home % w.m.w) - (old.home % w.m.w);
  const dy = Math.floor(home / w.m.w) - Math.floor(old.home / w.m.w);
  const side = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 0 : 1) : dx > 0 ? 2 : 3;
  const bare = (s: string) => s.replace(new RegExp(`^(${WAYS.join('|')}) `), '');
  const used = new Set(w.cultures.map(c => c?.name));
  const way = [WAYS[side], ...WAYS].find(x => !used.has(`${x} ${bare(old.name)}`)) ?? `Year ${w.year}`;
  return {
    name: `${way} ${bare(old.name)}`,
    adj: `${way} ${bare(old.adj)}`,
    at: [0, 0],
    speech: w.langs[old.lang].real ?? '',
  };
}
export const ritesOf = (w: World, c: Culture) => packOf(w.cfg)?.peoples.find(p => p.name === c.name);

const inUse = (w: World, name: string) =>
  w.cities.some(c => c && (c.name === name || c.past.some(p => p.name === name)));
const NEAR = 7;
/** What a new town is called: the nearest place of the pack that has no town yet, or nothing. */
export function packTown(w: World, i: number): string | undefined {
  const pack = packOf(w.cfg)!;
  const [x, y] = onPlan(pack.land, w.m, i);
  let best: string | undefined;
  let near = NEAR * NEAR;
  for (const c of pack.cities) {
    const d = sq(c.at[0] - x) + sq(c.at[1] - y);
    if (d < near && !inUse(w, c.name)) {
      near = d;
      best = c.name;
    }
  }
  return best;
}
/** What a new realm is called: the land it stands in, if nobody uses that name, or else its first town. */
export function packStem(w: World, i: number, city: string): string {
  const pack = packOf(w.cfg)!;
  const [x, y] = onPlan(pack.land, w.m, i);
  const taken = new Set(w.alive.map(id => w.pol[id].stem));
  const near = pack.lands
    .map(l => ({ name: l.name, d: sq(l.at[0] - x) + sq(l.at[1] - y) }))
    .filter(l => l.d < 144 && !taken.has(l.name))
    .sort((a, b) => a.d - b.d)[0];
  return near?.name ?? city;
}

/** The adjective of a realm of the pack. One named after a town or a land uses the plain name. */
export const packAdjective = (w: World, stem: string): string =>
  packOf(w.cfg)!.realms.find(r => r.stem === stem)?.adj ?? stem;

/** What a class of state is called here, where the pack has its own words for it. */
export function packForm(w: World, gov: Gov, stem: string, adj: string, n: number): string | undefined {
  const forms = packOf(w.cfg)?.forms?.[gov];
  return forms?.[n % forms.length].replace('{stem}', stem).replace('{adj}', adj);
}
/** Everybody knows what the age of the pack knows. */
function schooling(w: World, from: number) {
  for (const t of TECHS) {
    if (t.off || t.era > from || t.mana) continue;
    // Also inland: nobody there needs a compass, but everybody has read about it.
    for (const i of w.m.landCells) learn(w, i, t.id);
    w.firsts[t.key] = 1;
  }
}
/** Which realm holds each province: the one whose circle it lies deepest in. */
function claims(m: StaticMap, pack: Pack): Map<number, number> {
  const out = new Map<number, number>();
  for (const i of m.landCells) {
    const [x, y] = onPlan(pack.land, m, i);
    let best = 1;
    pack.realms.forEach((r, k) => {
      for (const [cx, cy, far] of r.holds) {
        const d = (sq(cx - x) + sq(cy - y)) / (far * far);
        if (d < best) {
          best = d;
          out.set(i, k);
        }
      }
    });
  }
  return out;
}
function town(w: World, i: number, by: number, name: string, pop: number) {
  const c = addCity(w, i, by);
  c.name = name;
  c.gloss = '';
  c.pop = c.peak = pop;
  w.dev[i] = clamp(0.25 + pop / 120);
  return c;
}
/** Founds one realm of the pack where it stands on the first day. */
function founding(w: World, r: PackRealm, cul: number, cells: number[], cap: number): number {
  for (const i of cells) {
    w.cul[i] = cul;
    w.rel[i] = w.rel[w.cultures[cul].home];
    w.asab[i] = 0.4;
  }
  const p = blank(w, cul, w.rel[cap], cap, r.gov, r.stem, 0, r.how);
  p.name = r.name;
  p.adj = r.adj;
  p.color = r.color;
  p.legit = 0.8;
  p.gold = 40;
  if (r.ruler) {
    p.ruler.name = r.ruler.name;
    p.ruler.fem = !!r.ruler.fem;
    p.ruler.born = w.year - r.ruler.age;
    // Whoever sat there long enough to be known has somebody to leave it to.
    p.ruler.kids = Math.max(p.ruler.kids, 2);
    w.dyn[p.dyn].name = `House of ${r.ruler.house ?? r.ruler.name}`;
  }
  take(w, p, cap);
  w.dist[cap] = 0;
  for (const i of cells) if (i !== cap) take(w, p, i, cap);
  for (const i of cells) {
    w.dist[i] =
      Math.abs((i % w.m.w) - (cap % w.m.w)) + Math.abs(Math.floor(i / w.m.w) - Math.floor(cap / w.m.w));
    w.core[i] = p.id;
    w.coreT[i] = 120;
    w.ctl[i] = 0.8;
  }
  p.cells = cells.length;
  return p.id;
}
/** Lays out the first day. Called once, when the peoples are in place and before the first year. */
export function settle(w: World) {
  const pack = packOf(w.cfg);
  if (!pack) return;
  const m = w.m;
  schooling(w, w.cfg.age?.from ?? 0);
  const claim = claims(m, pack);
  const cells: number[][] = pack.realms.map(() => []);
  for (const i of m.landCells) {
    const k = claim.get(i);
    if (k !== undefined) cells[k].push(i);
    w.pop[i] = w.food[i] * (k === undefined ? EMPTY : (pack.realms[k].full ?? 0.8));
  }
  const byName = new Map(w.cultures.filter(c => c).map(c => [c.name, c.id]));
  const byStem = new Map<string, number>();
  const seats = new Set<number>();
  pack.realms.forEach((r, k) => {
    const cap = cellAt(m, pack.land, r.seat.at, seats);
    const cul = byName.get(r.people);
    if (cap < 0 || !cul) return;
    seats.add(cap);
    for (const list of cells) if (list.includes(cap)) list.splice(list.indexOf(cap), 1);
    byStem.set(r.stem, founding(w, r, cul, [cap, ...cells[k]], cap));
    town(w, cap, byStem.get(r.stem)!, r.seat.name, r.seat.pop ?? 6 + Math.sqrt(cells[k].length) * 3);
  });
  for (const c of pack.cities) {
    const at = c.pop ? cellAt(m, pack.land, c.at, seats) : -1;
    if (at < 0) continue;
    seats.add(at);
    town(w, at, w.own[at], c.name, c.pop!);
  }
  for (const r of pack.realms) {
    const lord = r.under && byStem.get(r.under);
    const p = w.pol[byStem.get(r.stem) ?? 0];
    if (!lord || !p) continue;
    p.over = lord;
    p.bond = 'vassal';
  }
  for (const [a, b, how] of pack.feelings ?? []) {
    const [x, y] = [byStem.get(a), byStem.get(b)];
    if (!x || !y) continue;
    relOf(w.pol[x], y).op = relOf(w.pol[y], x).op = how;
    if (how > 0.55) relOf(w.pol[x], y).ally = relOf(w.pol[y], x).ally = true;
  }
  w.firsts.state = 1;
  w.era = { name: pack.about.name, from: 1, kind: 'many' };
  index(w);
  w.fiction = {};
  openLetters(w);
  seatGods(w, pack, f => cellAt(m, pack.land, f.at, new Set()));
  // Nobody saw the first day being laid out.
  w.out.length = 0;
  if (pack.shadow) w.fiction.shadow = openShadow(w, pack.shadow);
  if (pack.paths) w.fiction.paths = openPaths(w, pack.paths);
  if (pack.stream) w.fiction.stream = openStream(w, pack);
}
