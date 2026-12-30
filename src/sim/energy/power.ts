// What people burn. Warmth, bread, iron and engines all take energy, and energy is never made, only moved from somewhere.
// Woods grow back slowly. Coal and oil do not grow back at all. What goes up the chimney stays in the air for a long time.
import { P, ev, fresh, know } from '../core';
import { clamp } from '../dmath';
import { R } from '../kinds';
import { nearCity } from '../land';
import { foes } from '../realm';
import { chance, hash01 } from '../rng';
import { num } from '../rules';
import { exhaust, goodName } from '../seams';
import { TK, has } from '../tech';
import type { Polity, World } from '../types';

export const SOURCES = ['wood', 'streams', 'coal', 'oil', 'sun', 'atoms', 'mana'] as const;
export type Source = (typeof SOURCES)[number];
export interface Energy {
  /** What stands of the woods, against what could. */ wood: Float32Array;
  /** What is left of each field of coal or oil, against what was there. */ left: Float32Array;
  /** Smoke in the air, and how much warmer it makes the world. */ smoke: number;
  heat: number;
  /** The last count: what was needed, and what each source gave. */ need: number;
  by: number[];
  /** The same every so many years: year, need, then the sources. */ log: number[][];
  told?: Record<string, number>;
}
/** How a realm keeps its fires going. */
export interface Hearth {
  need: number;
  /** The part that nobody could find, 0 to 1. */ short: number;
  /** Who sells it the rest. */ from: number;
  bought: number;
  spare: number;
}
const EVERY = 5;
/** What a full field holds, in the yearly needs of a thousand people. */
const FIELD: Partial<Record<R, number>> = { [R.Coal]: 700000, [R.Oil]: 800000 };
/** Most that one field gives in a year. */
const PUMP: Partial<Record<R, number>> = { [R.Coal]: 2200, [R.Oil]: 3400 };
export const sizeOf = (w: World, i: number) =>
  (FIELD[w.res[i] as R] ?? 0) * (0.4 + 1.4 * hash01(w.cfg.seed, i, 77)) * num(w, 'energy.fields');

/** What a province needs in a year: cooking, warmth, and whatever its people have learned to do with fire. */
export function needOf(w: World, i: number) {
  const works =
    (know(w, i, TK.iron) ? 0.1 : 0) +
    (know(w, i, TK.steam) ? 0.9 : 0) +
    (know(w, i, TK.electric) ? 1.6 : 0) +
    (know(w, i, TK.computers) ? 1.4 : 0);
  return (
    w.pop[i] *
    (0.12 + Math.max(0, 0.55 - w.m.temp[i] - w.warm) * 0.6 + works * w.dev[i]) *
    num(w, 'energy.need')
  );
}
export function begin(w: World): Energy {
  return {
    wood: new Float32Array(w.m.n).fill(1),
    left: new Float32Array(w.m.n).fill(1),
    smoke: 0,
    heat: 0,
    need: 0,
    by: SOURCES.map(() => 0),
    log: [],
  };
}
export function power(w: World) {
  const e = (w.energy ??= begin(w));
  e.heat = num(w, 'energy.warming') * 0.16 * (1 - 1 / (1 + e.smoke / 800000));
  w.warm += e.heat;
  if (w.year % EVERY !== 2) return;
  const m = w.m;
  const got = SOURCES.map(() => 0);
  const books = new Map<number, Hearth & { mines: number[] }>();
  let need = 0;
  let smoke = 0;
  for (const i of m.landCells) {
    let n = needOf(w, i);
    need += n;
    // Woods, brush and dung first, wherever there are any. A wood that is left alone is back in two lifetimes.
    const trees = 15 + m.trees[i] * 170;
    const wood = e.wood[i];
    const cut = Math.min(n * 0.9, trees * wood * 0.12);
    e.wood[i] = clamp(
      wood + EVERY * (0.011 * (0.12 + wood) * (1 - wood) * 1.6) - (EVERY * cut * 0.11) / trees,
      0.02,
      1,
    );
    n -= cut;
    got[0] += cut;
    smoke += cut * 0.12;
    if (m.flux[i] > 14 && know(w, i, TK.wheel)) {
      const mill = Math.min(n * 0.4, 1 + m.flux[i] * 0.03 * (know(w, i, TK.electric) ? 3 : 1));
      n -= mill;
      got[1] += mill;
    }
    const mana = (m.mana?.[i] ?? 0) * (1 - (w.magic?.spent?.[i] ?? 0));
    if (mana > 0.2 && w.magic) {
      const drawn = n * Math.min(0.5, mana * 0.4);
      n -= drawn;
      got[6] += drawn;
    }
    const o = w.own[i];
    if (!o) continue;
    let b = books.get(o);
    if (!b) books.set(o, (b = { need: 0, short: 0, from: 0, bought: 0, spare: 0, mines: [] }));
    b.need += n;
    if (PUMP[w.res[i] as R] && e.left[i] > 0 && know(w, i, w.res[i] === R.Coal ? TK.steam : TK.electric)) {
      b.mines.push(i);
    }
  }
  for (const [id, b] of books) smoke += dig(w, e, w.pol[id], b, got);
  for (const [id, b] of books) buy(w, w.pol[id], b, books);
  for (const [id, b] of books) feel(w, e, w.pol[id], b);
  e.need = need;
  e.by = got;
  e.smoke = e.smoke * 0.985 + smoke * EVERY * 0.06;
  if (w.year % 25 === 2) e.log.push([w.year, need, ...got].map(x => Math.round(x)));
}
/** A realm digs what it needs from what it has. Later ages can do without digging. */
function dig(w: World, e: Energy, p: Polity, b: Hearth & { mines: number[] }, got: number[]): number {
  let need = b.need;
  const take = (k: number, most: number) => {
    const x = Math.min(need, most);
    need -= x;
    got[k] += x;
    return x;
  };
  if (has(p.k0, p.k1, TK.fusion)) take(5, b.need);
  if (has(p.k0, p.k1, TK.atom)) take(5, b.need * 0.4);
  if (has(p.k0, p.k1, TK.computers)) take(4, b.need * (has(p.k0, p.k1, TK.orbit) ? 0.8 : 0.35));
  let smoke = 0;
  for (const i of b.mines) {
    const r = w.res[i] as R;
    const most = PUMP[r]! * (0.4 + w.dev[i]);
    const x = take(r === R.Coal ? 2 : 3, most);
    b.spare += most - x;
    smoke += x * (r === R.Coal ? 1 : 0.75);
    e.left[i] -= (x * EVERY) / sizeOf(w, i);
    if (e.left[i] <= 0) {
      e.left[i] = 0;
      exhaust(w, i, r);
    }
  }
  b.short = b.need > 0 ? need / b.need : 0;
  return smoke;
}
/** Whoever has none buys from whoever has more, if they are on speaking terms. */
function buy(w: World, p: Polity, b: Hearth, books: Map<number, Hearth>) {
  if (b.short < 0.05 || !has(p.k0, p.k1, TK.steam)) return;
  let best = 0;
  let love = -0.5;
  for (const [q, r] of p.relto) {
    const o = books.get(q);
    if (!o || o.spare < 1 || foes(w, p.id, q) || r.op < love) continue;
    best = q;
    love = r.op;
  }
  const o = books.get(best);
  if (!o) return;
  const x = Math.min(o.spare, b.short * b.need);
  o.spare -= x;
  b.short -= x / b.need;
  b.from = best;
  b.bought = x / b.need;
  const cost = Math.min(Math.max(0, p.gold) * 0.2, x * 0.002);
  p.gold -= cost;
  w.pol[best].gold += cost;
}
/** A realm that built its life on fire and has nothing to burn. */
function feel(w: World, e: Energy, p: Polity, b: Hearth) {
  p.hearth = { need: b.need, short: b.short, from: b.from, bought: b.bought, spare: b.spare };
  if (p.died || !has(p.k0, p.k1, TK.steam)) return;
  const lack = Math.max(0, b.short - 0.25);
  p.dim = lack;
  if (lack < 0.3 || p.cells < 25) return;
  const told = (e.told ??= {});
  if (w.year - (told[p.id] ?? -200) < 90 || !chance(w, 0.12)) return;
  told[p.id] = w.year;
  const what = goodName(w, has(p.k0, p.k1, TK.electric) ? R.Oil : R.Coal);
  ev(
    w,
    'trade',
    p.cells > 90 ? 2 : 1,
    fresh(w, [
      `The furnaces of ${P(p)} go out one after another. There is not enough ${what}, and nobody will sell it more`,
      `${P(p)} puts out every second lamp to save ${what}. People learn to know their neighbours by their footsteps`,
      `A cold winter in ${nearCity(w, p.cap)}. Bridges, fences and one opera house of ${P(p)} are burned for warmth`,
    ]),
    p.cap,
  );
}
/** Dark mills make a country poorer. Read when provinces grow. */
export const dimmed = (w: World, i: number) => (w.own[i] ? (w.pol[w.own[i]].dim ?? 0) : 0);
