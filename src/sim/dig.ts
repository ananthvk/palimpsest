// Ground that a hand has moved. The world remembers every push as a place, a size and a strength, and the map is laid again
// from the first heights with all of them on it. Shores, winds, rain, rivers and soils then follow by themselves, and so
// does what happens to the people who stood there.
import { column, shorter } from './around';
import { P, V, cellsOf, ev, fresh, index, setFood } from './core';
import { clamp } from './dmath';
import { nearCity } from './land';
import { Noise } from './noise';
import { end, moveCapital } from './realm';
import { hash } from './rng';
import { remember } from './tales';
import { S, rechannelled, reshaped, type Course, type StaticMap } from './terrain';
import { comesBack, goesUnder, tradeLost } from './drowned';
import { isOn } from './rules';
import type { City, World } from './types';

/** A push: the province in the middle, how many provinces wide, and how often. Below zero it went down. */
export type Push = [cell: number, wide: number, times: number];
export const DIG = {
  /** What one push does to the height in the middle. The sea is at 0 and the highest peaks are at 1. */ step: 0.13,
  most: 1.15,
  deepest: -1,
  widest: 14,
  /** The share of people who get away when their land goes under, if there is land next to it. */ flee: 0.6,
};
const FIRST = new WeakMap<StaticMap, StaticMap>();
const LATEST = new WeakMap<StaticMap, [string, StaticMap][]>();
/** The map before anybody touched it. */
export const untouched = (m: StaticMap) => FIRST.get(m) ?? m;

/** What was done to the ground of a map, so that one that is right already is never laid again. */
const DONE = new WeakMap<StaticMap, string>();
/** Maps kept for each world. Rewinding and the worlds that look ahead ask for them again. */
const KEPT = 6;

/** The map of a world whose ground was pushed about, or whose rivers have left their beds. */
export function groundOf(m: StaticMap, pushes: Push[] | undefined, courses?: Course[]): StaticMap {
  const first = untouched(m);
  if (!pushes?.length && !courses?.length) return first;
  const dug = (pushes ?? []).join('|');
  const key = `${dug}/${(courses ?? []).join('|')}`;
  if (DONE.get(m) === key) return m;
  return kept(first, key, () => {
    if (!courses?.length) return pushed(first, pushes!);
    return rechannelled(pushes?.length ? groundOf(first, pushes) : first, courses);
  });
}
/** One of the last few maps, or a new one. The one asked for longest ago is forgotten. */
function kept(first: StaticMap, key: string, make: () => StaticMap): StaticMap {
  const made = (LATEST.get(first) ?? []).find(k => k[0] === key)?.[1] ?? make();
  FIRST.set(made, first);
  DONE.set(made, key);
  const others = (LATEST.get(first) ?? []).filter(k => k[0] !== key);
  LATEST.set(first, [[key, made] as [string, StaticMap], ...others].slice(0, KEPT));
  return made;
}
function pushed(first: StaticMap, pushes: Push[]): StaticMap {
  const hm = first.hm.slice();
  const rough = new Noise(first.cfg.seed + 707);
  for (const p of pushes) press(first, hm, rough, p);
  return reshaped(first, hm, hash(first.cfg.seed, pushes.length, 31));
}
/** One place pushed up or down. It is strongest in the middle, and never quite smooth, so that the shore looks grown. */
function press(m: StaticMap, hm: Float32Array, rough: Noise, [cell, wide, times]: Push) {
  const lie = { w: m.w, round: m.round };
  const cx = m.sx[cell];
  const cy = m.sy[cell];
  const reach = Math.ceil(wide * S);
  const x0 = Math.floor(cx * S);
  const y0 = Math.floor(cy * S);
  for (let y = Math.max(0, y0 - reach); y <= Math.min(m.hh - 1, y0 + reach); y++) {
    for (let dx = -reach; dx <= reach; dx++) {
      const x = column({ w: m.hw, round: m.round }, x0 + dx);
      if (x < 0 || x >= m.hw) continue;
      const px = (x + 0.5) / S;
      const py = (y + 0.5) / S;
      const ex = shorter(lie, px - cx);
      const ey = py - cy;
      const far = (ex * ex + ey * ey) / (wide * wide) + rough.fbm(px * 0.35, py * 0.35, 3) * 0.5;
      if (far >= 1) continue;
      const part = 1 - Math.max(0, far);
      const i = y * m.hw + x;
      hm[i] = clamp(hm[i] + DIG.step * times * part * (2 - part), DIG.deepest, DIG.most);
    }
  }
}
/** Takes a push down. Nothing moves before the ground settles, so a long stroke is laid only once. */
export function dig(w: World, cell: number, wide: number, up: boolean): string {
  if (!(cell >= 0 && cell < w.m.n)) return 'That is beyond the edge of the world.';
  const pushes = (w.dug ??= []);
  const size = clamp(Math.round(wide), 1, DIG.widest);
  const by = up ? 1 : -1;
  const last = pushes[pushes.length - 1];
  const again = last && last[0] === cell && last[1] === size && last[2] > 0 === up;
  if (again) last[2] += by;
  else pushes.push([cell, size, by]);
  return '';
}
/** The ground comes to rest: the map is laid again, and whoever stood on it finds out. */
export function settleGround(w: World) {
  const was = w.m;
  const now = groundOf(was, w.dug, w.courses);
  w.laid = w.dug?.map((p): Push => [...p]);
  if (now === was) return;
  w.m = now;
  const sunk: number[] = [];
  const risen: number[] = [];
  let up = -1;
  let down = -1;
  for (let i = 0; i < now.n; i++) {
    if (was.land[i] && !now.land[i]) sunk.push(i);
    else if (!was.land[i] && now.land[i]) risen.push(i);
    const by = now.elev[i] - was.elev[i];
    if (by > 0.05 && (up < 0 || by > now.elev[up] - was.elev[up])) up = i;
    if (by < -0.05 && (down < 0 || by < now.elev[down] - was.elev[down])) down = i;
  }
  if (risen.length) rise(w, was, risen);
  if (sunk.length) sink(w, was, sunk);
  cutRoads(w, was);
  move(w);
  index(w);
  for (const i of now.landCells) setFood(w, i);
  if (!sunk.length && !risen.length) tilt(w, up, down);
}
/** The nearest dry province, walking outward ring by ring. */
function ashore(m: StaticMap, from: number, has: (i: number) => boolean) {
  const seen = new Set([from]);
  let ring = [from];
  while (ring.length) {
    const next: number[] = [];
    for (const i of ring) {
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j < 0 || seen.has(j)) continue;
        if (has(j)) return j;
        seen.add(j);
        next.push(j);
      }
    }
    ring = next;
  }
  return -1;
}
/** New land. It has no people and no owner yet. Whoever lives closest will name it, and it knows what they know. */
function rise(w: World, was: StaticMap, cells: number[]) {
  const back: City[] = [];
  const drowned = new Map(w.cities.filter(c => c?.dead).map(c => [c.cell, c]));
  for (const i of cells) {
    const from = ashore(was, i, j => !!was.land[j]);
    if (from < 0) {
      // There was no dry land anywhere. Nobody lives here, but the arrays of a world have no holes.
      w.cul[i] ||= 1;
      w.rel[i] ||= 1;
      continue;
    }
    w.cul[i] ||= w.cul[from];
    w.rel[i] ||= w.rel[from];
    w.k0[i] = w.k0[from];
    w.k1[i] = w.k1[from];
    w.dx[i] = w.dx[from];
    w.dy[i] = w.dy[from];
    w.res[i] = w.m.res[i];
    w.boon[i] = 1;
    const town = drowned.get(i);
    if (!town) continue;
    w.ruin[i] = 1;
    back.push(town);
  }
  const at = cells[cells.length >> 1];
  const near = nearCity(w, at);
  ev(
    w,
    'god',
    cells.length > 3 ? 2 : 1,
    fresh(w, [
      `The sea off ${near} boils, and then there is a beach where there was none, covered in very surprised fish`,
      `Land comes up out of the water near ${near}, black and steaming. By evening the birds have divided it among themselves`,
      `Fishermen from ${near} run aground on a hill that was not there on the way out`,
    ]),
    at,
  );
  if (cells.length > 3) remember(w, 'risen', at, 0);
  for (const c of back.slice(0, 3)) {
    ev(
      w,
      'city',
      2,
      `The sea gives back ${V(c)}. The streets are full of weed, and the doors still open`,
      c.cell,
    );
  }
  for (const c of back) comesBack(w, c);
}
/** Land that goes under. Those next to dry ground run. The others do not get the chance. */
function sink(w: World, was: StaticMap, cells: number[]) {
  const m = w.m;
  let dead = 0;
  const towns: City[] = [];
  const left: { c: City; shore: number; ran: number; dead: number }[] = [];
  const losers = new Set<number>();
  const at = cells.reduce((a, i) => (w.pop[i] > w.pop[a] ? i : a), cells[0]);
  const near = nearCity(w, at);
  for (const i of cells) {
    let shore = -1;
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && m.land[j] && (shore < 0 || m.elev[j] > m.elev[shore])) shore = j;
    }
    const gone = w.city[i] ? w.cities[w.city[i]] : null;
    const all = w.pop[i];
    const run = shore >= 0 ? all * DIG.flee : 0;
    if (shore >= 0) {
      w.pop[shore] += run;
      w.unrest[shore] = clamp(w.unrest[shore] + 0.3);
    }
    dead += all - run;
    if (gone) {
      const drowned = gone.pop * 0.7;
      dead += drowned;
      gone.dead = w.year;
      left.push({ c: gone, shore, ran: Math.min(run, gone.pop * 0.3), dead: drowned });
      towns.push(gone);
    }
    if (w.own[i]) losers.add(w.own[i]);
    for (const f of [w.pop, w.cap, w.food, w.dev, w.unrest, w.ctl, w.plag, w.traffic]) f[i] = 0;
    for (const f of [w.own, w.occ, w.core, w.coreT, w.city]) f[i] = 0;
    // Whose land it was stays known. Homes and holy places do not stop having belonged to somebody.
    w.ruin[i] = 0;
  }
  towns.sort((a, b) => b.pop - a.pop);
  const many =
    dead >= 1000
      ? `${(dead / 1000).toFixed(1)} million people`
      : dead >= 1
        ? `${Math.round(dead)} thousand people`
        : 'A few families';
  const names = towns
    .slice(0, 3)
    .map(c => V(c))
    .join(', ');
  ev(
    w,
    'god',
    towns.length || dead > 20 ? 3 : 1,
    towns.length
      ? `The ground sinks and the sea comes in over ${names}${towns.length > 3 ? ` and ${towns.length - 3} other ${towns.length === 4 ? 'town' : 'towns'}` : ''}. ${many} are lost. At low tide you can hear the bells, or people say so`
      : fresh(w, [
          `The land near ${near} goes under in one night. ${many} go with it`,
          `Fields near ${near} are sea now. ${many} did not wake in time`,
        ]),
    at,
  );
  const shore = ashore(m, at, j => !!m.land[j]);
  if (shore >= 0 && !towns.length) remember(w, 'flood', shore, 0);
  index(w);
  if (isOn(w, 'drowned')) {
    left.sort((a, b) => b.dead - a.dead);
    // The rest of the coast hears about the largest. The others are named on its page.
    for (const [k, x] of left.entries()) {
      if (k < 3) goesUnder(w, x.c, x.shore >= 0 ? x.shore : shore, x.ran, x.dead);
      else x.c.sunk = { y: w.year, dead: x.dead };
    }
  }
  for (const id of losers) {
    const p = w.pol[id];
    if (p.died) continue;
    const left = cellsOf(p.id);
    if (!left.length) end(w, p, `Went under the sea with everything it owned`);
    else if (!m.land[p.cap]) {
      ev(
        w,
        'state',
        2,
        `${P(p)} has lost its capital to the sea and governs from whatever is still dry`,
        left[0],
      );
      moveCapital(w, p, left);
      index(w);
    }
  }
}
/** A road that ends in water is a pier. A sea lane that ends in a hill is not anything. */
function cutRoads(w: World, was: StaticMap) {
  const whole = (r: { path: number[] }) => r.path.every(i => was.land[i] === w.m.land[i]);
  const cut: [City, City][] = [];
  for (const r of w.routes) if (!whole(r)) cut.push([w.cities[r.a], w.cities[r.b]]);
  w.routes = w.routes.filter(whole);
  const alive = cut.filter(([a, b]) => a && b && !a.dead && !b.dead);
  if (alive.length && isOn(w, 'drowned')) tradeLost(w, alive);
  if (w.roads) w.roads = w.roads.filter(whole);
}
/** Beasts, forts and people with a page of their own go to the nearest place that suits them. */
function move(w: World) {
  const m = w.m;
  const [dry, wet] = [(i: number) => !!m.land[i], (i: number) => !m.land[i]];
  const shift = (x: { cell: number }, fits: (i: number) => boolean) => {
    if (fits(x.cell)) return;
    const to = ashore(m, x.cell, fits);
    if (to >= 0) x.cell = to;
  };
  for (const q of w.lairs ?? []) if (!q.gone) shift(q, q.sea ? wet : dry);
  for (const l of w.lives ?? []) if (!l.died) shift(l, dry);
  if (w.forts) w.forts = w.forts.filter(f => dry(f.cell));
  for (const s of w.shelters ?? []) shift(s, dry);
}
/** Hills that are higher or lower than yesterday, with everybody still on them. */
function tilt(w: World, up: number, down: number) {
  if (up >= 0 && w.m.land[up]) {
    const near = nearCity(w, up);
    ev(
      w,
      'god',
      1,
      fresh(w, [
        `The ground near ${near} stands up. Shepherds go to bed in a valley and wake with a view`,
        `There is a hill near ${near} that nobody remembers. The older people say so with some force`,
      ]),
      up,
    );
  } else if (down >= 0 && w.m.land[down]) {
    ev(
      w,
      'god',
      1,
      `The hills near ${nearCity(w, down)} are lower than they were. Everybody can feel it in their knees`,
      down,
    );
  }
}
