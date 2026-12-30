// From ore to metal. A people can only melt what lies in its realm or comes along its roads, and only when its furnaces
// are hot enough and fed. Smiths then put one thing into another to see what happens. Most of it is slag. Some of it is
// better than anything before, and the realm next door notices on the field.
import { P, ev, know } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { personName } from '../language';
import { isReal } from '../real';
import { chance, hash01, pick, rint } from '../rng';
import { num } from '../rules';
import { TK } from '../tech';
import type { Culture, Polity, World } from '../types';
import { CHARCOAL, EARTH, KNOWN, blend, elements, hidden, type Metal } from './elements';
import { USES, type UseKey } from './uses';

/** Something that was melted together, fell from the sky or was left by a god. */
export interface Made extends Metal {
  /** Its number: 64 and up. */ id: number;
  y: number;
  /** Two parts and the share of the second. */ of?: [number, number, number];
  by: string;
  cul: number;
  /** Where the only lump of it lies, for what fell. */ cell?: number;
  how: 'melted' | 'fell' | 'left';
}
export interface Metals {
  made: Made[];
  /** By metal: who won it first, and when. */ first: Record<
    number,
    { cul: number; y: number; cell: number }
  >;
  /** How good arms are in the world, on average. */ mean: number;
}
/** What a people knows of metal. */
export interface Smithy {
  /** Metals it can make, and since when. */ knows: Record<number, number>;
  /** The best it has for each use. */ best: Partial<Record<UseKey, number>>;
  /** How good its arms are, 0 to about 1. */ arms: number;
}
const MADE = 64;
export const begin = (w: World): Metals => (w.metals ??= { made: [], first: {}, mean: 0.45 });
export const metalOf = (w: World, id: number): Metal =>
  id >= MADE ? w.metals!.made[id - MADE] : elements(w.m)[id];
const PLAIN = new Set([...EARTH.map(x => x.name), ...Object.values(KNOWN)]);
/** In a sentence. Names keep their capital, plain words do not. */
export const metalName = (w: World, id: number) => {
  const n = metalOf(w, id).name;
  return PLAIN.has(n) || / iron$/.test(n) ? n.toLowerCase() : n;
};
/** How hot the furnaces of a province get, in degrees. A realm that runs out of wood and coal gets colder iron. */
export function heatOf(w: World, i: number): number {
  const has = (t: number) => know(w, i, t);
  const top = has(TK.electric)
    ? 3400
    : has(TK.steam)
      ? 1900
      : has(TK.steel)
        ? 1650
        : has(TK.iron)
          ? 1330
          : has(TK.bronze)
            ? 1210
            : has(TK.pottery)
              ? 1160
              : 600;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  return top * (1 - 0.2 * (p?.dim ?? 0)) * num(w, 'metals.heat');
}
/** Which pure metals each realm can lay hands on: one bit each. Neighbours in trade count. */
function reach(w: World): Map<number, number> {
  const m = w.m;
  const all = elements(m);
  const by = new Map<number, number>();
  all.forEach((x, k) => x.res && by.set(x.res, 1 << k));
  const deep = hidden(m);
  const own = new Map<number, number>();
  for (const i of m.landCells) {
    const p = w.own[i];
    if (!p) continue;
    const bit = (by.get(w.res[i]) ?? 0) | (deep[i] ? 1 << deep[i] : 0);
    if (bit) own.set(p, (own.get(p) ?? 0) | bit);
  }
  const out = new Map(own);
  for (const r of w.routes) {
    const a = w.own[w.cities[r.a].cell];
    const b = w.own[w.cities[r.b].cell];
    if (!a || !b || a === b) continue;
    out.set(a, (out.get(a) ?? 0) | (own.get(b) ?? 0));
    out.set(b, (out.get(b) ?? 0) | (own.get(a) ?? 0));
  }
  return out;
}
/** Has a realm the parts of a metal? Alloys need both, and what fell has to lie inside the borders. */
function has(w: World, p: Polity, mask: number, id: number): boolean {
  if (id === 0) return true;
  if (id < MADE) return !!(mask & (1 << id));
  const x = w.metals!.made[id - MADE];
  if (x.cell !== undefined) return w.own[x.cell] === p.id;
  return has(w, p, mask, x.of![0]) && has(w, p, mask, x.of![1]);
}
const keyOf = (a: number, b: number) => (a < b ? `${a}+${b}` : `${b}+${a}`);

export function metals(w: World) {
  begin(w);
  if (chance(w, 0.0012 * num(w, 'metals.sky') * (w.m.nat ? 1.6 : 1))) starfall(w);
  if (w.year % 5) return;
  const near = reach(w);
  const seen = new Set<number>();
  // The largest realm of a people is where its best smiths go.
  const all = w.alive.map(id => w.pol[id]).sort((a, b) => b.cells - a.cells || a.id - b.id);
  let sum = 0;
  let n = 0;
  for (const p of all) {
    const c = w.cultures[p.cul];
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    const s = (c.metal ??= { knows: {}, best: {}, arms: 0 });
    const mask = near.get(p.id) ?? 0;
    const heat = heatOf(w, p.cap);
    smelt(w, p, c, s, mask, heat);
    melt(w, p, c, s, mask, heat);
    choose(w, p, s, mask);
    sum += s.arms;
    n++;
  }
  if (n) w.metals!.mean = sum / n;
  if (w.year % 10 === 0) teach(w);
}
function smelt(w: World, p: Polity, c: Culture, s: Smithy, mask: number, heat: number) {
  elements(w.m).forEach((x, id) => {
    if (!id || s.knows[id] || !(mask & (1 << id)) || heat < x.smelt || !chance(w, 0.12)) return;
    s.knows[id] = w.year;
    if (w.metals!.first[id]) return;
    w.metals!.first[id] = { cul: c.id, y: w.year, cell: p.cap };
    const nature =
      x.hard < 2.2
        ? 'It can be bent by hand'
        : x.hard > 6
          ? 'It scratches everything it meets'
          : x.rust < 0.05
            ? 'It does not rust, and people start to like it for that'
            : x.rust > 0.6
              ? 'It is red with rust by the next rain, and still worth it'
              : x.mana > 0.4
                ? 'It hums in the hand'
                : 'It takes the shape of whatever it is poured into';
    ev(
      w,
      'tech',
      w.year > 40 ? 1 : 0,
      `${P(p)} is the first to win ${metalName(w, id)} from its ore, at ${x.smelt} degrees. ${nature}`,
      p.cap,
    );
  });
}
/** Somebody puts one thing into another. */
function melt(w: World, p: Polity, c: Culture, s: Smithy, mask: number, heat: number) {
  if (!chance(w, 0.055 * num(w, 'metals.wits') * (0.5 + c.tr[4]))) return;
  const own = Object.keys(s.knows)
    .map(Number)
    .filter(id => has(w, p, mask, id));
  if (!own.length) return;
  const a = pick(w, own);
  const b = chance(w, 0.35) ? 0 : pick(w, own);
  const M = w.metals!;
  if (a === b || a === 0) return;
  // Not more than three things in one pot.
  const parts = (id: number): number[] => {
    const of = id >= MADE ? M.made[id - MADE].of : undefined;
    return of ? [...parts(of[0]), ...parts(of[1])] : [id];
  };
  const pot = [...parts(a), ...parts(b)];
  if (pot.length > 3 || new Set(pot).size < pot.length) return;
  // Charcoal only goes into metals that are hungry for it, which are the ones that also rust.
  if (!b && (metalOf(w, a).rust < 0.35 || metalOf(w, a).melt < 900)) return;
  const known = M.made.find(x => x.of && keyOf(x.of[0], x.of[1]) === keyOf(a, b));
  if (known) {
    if (heat >= known.melt) s.knows[known.id] ??= w.year;
    return;
  }
  if (M.made.length > 60) return;
  const x = metalOf(w, a);
  const y = b ? metalOf(w, b) : CHARCOAL;
  const share = b ? pick(w, [0.1, 0.25, 0.45]) : 0.012;
  const lucky = hash01(w.cfg.seed, a * 131 + b, 919);
  const ring = w.m.nat?.mana && lucky > 0.75 ? (lucky - 0.75) * 3 : 0;
  const made = blend(x, y, share, ring);
  if (heat < made.melt) return;
  // Kept only if it is better at something than what went into it.
  const good = (Object.keys(USES) as UseKey[]).filter(
    u => USES[u].fit(made) > Math.max(USES[u].least, USES[u].fit(x) + 0.05, b ? USES[u].fit(y) + 0.05 : 0),
  );
  if (!good.length) return;
  const by = isReal(w) ? '' : personName(w, w.langs, c.lang, chance(w, 0.5));
  const earthly = KNOWN[[x.name, y.name].sort().join('+')];
  const id = MADE + M.made.length;
  M.made.push({
    ...made,
    id,
    name: earthly ?? (by ? `${by}’s metal` : `${x.name} and ${metalName(w, b)}`),
    y: w.year,
    of: [a, b, share],
    by,
    cul: c.id,
    how: 'melted',
  });
  s.knows[id] = w.year;
  M.first[id] = { cul: c.id, y: w.year, cell: p.cap };
  const u = good[0];
  const top = bestIn(w, u, id);
  ev(
    w,
    'tech',
    top && (u === 'blade' || u === 'charm' || !!earthly) ? 1 : 0,
    `${by ? `${by}, a smith of ${P(p)},` : P(p)} melts ${b ? metalName(w, b) : 'a pinch of charcoal'} into ${metalName(w, a)}. The result makes ${top ? `the best ${USES[u].name} there are` : `better ${USES[u].name}`}, and is called ${metalName(w, id)}`,
    p.cap,
  );
}
const bestIn = (w: World, u: UseKey, id: number) => {
  const v = USES[u].fit(metalOf(w, id));
  return !w.cultures.some(
    c => c?.metal && !c.died && c.metal.best[u] && USES[u].fit(metalOf(w, c.metal.best[u]!)) >= v,
  );
};
/** Works out what a people makes its things from, out of what it knows and can get. */
function choose(w: World, p: Polity, s: Smithy, mask: number) {
  const can = Object.keys(s.knows)
    .map(Number)
    .filter(id => id && has(w, p, mask, id));
  s.best = {};
  for (const u of Object.keys(USES) as UseKey[]) {
    let v = USES[u].least;
    for (const id of can) {
      const f = USES[u].fit(metalOf(w, id));
      if (f > v) {
        v = f;
        s.best[u] = id;
      }
    }
  }
  const fit = (u: 'blade' | 'armour') => (s.best[u] ? USES[u].fit(metalOf(w, s.best[u]!)) : 0.15);
  s.arms = 0.55 * fit('blade') + 0.45 * fit('armour');
}
/** Smiths talk, marry and are carried off. */
function teach(w: World) {
  for (const r of w.routes) {
    if ((r.a + r.b + w.year / 10) % 3) continue;
    const a = w.cultures[w.cul[w.cities[r.a].cell]]?.metal;
    const b = w.cultures[w.cul[w.cities[r.b].cell]]?.metal;
    if (!a || !b || a === b) continue;
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      for (const id in x.knows) if (!y.knows[id] && chance(w, 0.05)) y.knows[id] = w.year;
    }
  }
}
/** What better arms are worth on the field, against the usual ones of the time. */
export const edge = (w: World, cul: number) => {
  const s = w.cultures[cul]?.metal;
  return s && w.metals ? clamp(1 + (s.arms - w.metals.mean) * 0.7 * num(w, 'metals.arms'), 0.8, 1.25) : 1;
};
/** Adds a metal of which there is one lump in the world. */
function lump(w: World, x: Metal, cell: number, how: Made['how']) {
  const M = begin(w);
  const id = MADE + M.made.length;
  M.made.push({ ...x, id, y: w.year, by: '', cul: w.cul[cell], cell, how });
  M.first[id] = { cul: w.cul[cell], y: w.year, cell };
  const c = w.cultures[w.cul[cell]];
  if (c) (c.metal ??= { knows: {}, best: {}, arms: 0 }).knows[id] = w.year;
  return id;
}
/** A stone falls. What is in it was not made here. */
export function starfall(w: World, at?: number) {
  const M = begin(w);
  if (M.made.filter(x => x.how === 'fell').length > 4) return;
  const cells = Array.from(w.m.landCells).filter(i => w.own[i]);
  if (!cells.length) return;
  const cell = at ?? pick(w, cells);
  const n = M.made.filter(x => x.how === 'fell').length;
  const mana = w.m.nat?.mana ? 0.4 + rint(w, 50) / 100 : 0;
  const x: Metal = {
    ...elements(w.m)[Math.min(2, elements(w.m).length - 1)],
    name: ['Star iron', 'Night iron', 'Fallen iron', 'Far iron', 'Cold iron'][n],
    color: 0x55606f,
    hard: 6.4 + rint(w, 15) / 10,
    tough: 0.85,
    rust: 0.05,
    rare: 0.6,
    res: 0,
    mana,
  };
  lump(w, x, cell, 'fell');
  const o = w.own[cell];
  ev(
    w,
    'nature',
    1,
    `A star falls near ${nearCity(w, cell)}. It is still warm in the morning, and made of a metal that nobody here has melted before.${o ? ` Whoever holds ${P(w.pol[o])} holds all of it` : ''}`,
    cell,
  );
}
/** What is left of a god is not flesh. */
export function remains(w: World, cell: number, name: string) {
  if (begin(w).made.filter(x => x.how === 'left').length > 11) return;
  const g = rint(w, 100) / 100;
  lump(
    w,
    {
      name: `Bone of ${name}`,
      color: 0xe9d9a0,
      res: 0,
      hard: 8 + g * 1.6,
      tough: 0.95,
      heavy: 3 + g * 5,
      melt: 1500 + Math.round(g * 900),
      smelt: 1300,
      rust: 0,
      rare: 0.95,
      grain: 1.3,
      wire: 0.5,
      shine: 1,
      mana: w.m.nat?.mana ? 0.6 : 0,
      holy: 1,
    },
    cell,
    'left',
  );
}
