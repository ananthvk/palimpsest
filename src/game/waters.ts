// What the waters of a world are called. A sea has no name of its own: every people on its shore has one for it, made in
// its own tongue from what it sees when it stands there. So two shores call the same water two things, and the map shows
// the name that most people use. On the real Earth, and in worlds from books, the known names stand.
import { PHRASE } from '../sim/words/phrases';
import { heads } from '../sim/amounts';
import { apart, eastOf } from '../sim/around';
import { C, P, V } from '../sim/core';
import { packOf } from '../sim/fiction';
import { cap } from '../sim/language';
import { bend, compound, IDEAS, say, type Idea } from '../sim/naming';
import { mapX, mapY } from '../sim/earth';
import { isReal } from '../sim/real';
import { EARTH_WATERS } from '../sim/real/waters';
import { hash, hash01 } from '../sim/rng';
import { R } from '../sim/kinds';
import type { StaticMap } from '../sim/terrain';
import { bedOf, SILT } from '../sim/rivers/silt';
import { springOf, standing } from '../sim/rivers/water';
import type { World } from '../sim/types';
import { waters, type KnownWater, type Water, type WaterKind } from '../sim/waters';

export interface WaterName {
  id: number;
  name: string;
}
export interface WaterD {
  id: number;
  name: string;
  kind: string;
  facts: string[];
  /** Who calls it what, those with most people on the shore first. */ called: {
    who: string;
    name: string;
    means: string;
    why: string;
  }[];
  towns: { cell: number; name: string; pop: number }[];
  realms: string[];
  near: string[];
}
const WORD: Record<WaterKind, string> = {
  ocean: 'Ocean',
  sea: 'Sea',
  gulf: 'Gulf',
  bay: 'Bay',
  strait: 'Strait',
  lake: 'Lake',
  river: 'River',
};
/** "Sea of Tor" for what is named after somebody or somewhere, "Tor Sea" for what is named after how it looks. */
const dressed = (kind: WaterKind, name: string, of: boolean) =>
  kind === 'river' || kind === 'lake'
    ? kind === 'river'
      ? `River ${name}`
      : `Lake ${name}`
    : of || kind === 'gulf' || kind === 'bay' || kind === 'strait'
      ? `${WORD[kind]} of ${name}`
      : `${name} ${WORD[kind]}`;

const tag = (id: number, name: string) => `[[f${id}|${name}]]`;
interface Called {
  cul: number;
  people: number;
  name: string;
  means: string;
  why: string;
}
interface Reason {
  weight: number;
  stem: string;
  means: string;
  why: string;
  of?: boolean;
  /** Set when it is a plain word. A people does not call two waters by the same one. */ idea?: Idea;
}
/** Dead, in thousands, after which a people names a river for what it takes. */
const SORROW = 300;
/** Which peoples live on a shore, the most numerous first. */
function shorePeoples(w: World, q: Water): [cul: number, people: number][] {
  const by = new Map<number, number>();
  let all = 0;
  for (const i of q.shore) {
    if (w.pop[i] < 0.3 || !w.cultures[w.cul[i]]) continue;
    by.set(w.cul[i], (by.get(w.cul[i]) ?? 0) + w.pop[i]);
    all += w.pop[i];
  }
  return [...by].filter(([, n]) => n > all * 0.07).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
}
const mean = (m: StaticMap, cells: number[], a: Float32Array) =>
  cells.reduce((s, i) => s + a[i], 0) / Math.max(1, cells.length);
const SIDES: [Idea, string][] = [
  ['sunrise', PHRASE.sunrise],
  ['south', PHRASE.south],
  ['sunset', PHRASE.sunset],
  ['north', PHRASE.north],
];
/** Everything a people could name this water after, given what is really there. */
function reasons(w: World, q: Water, cul: number, others: number[]): Reason[] {
  const m = w.m;
  const L = w.langs;
  const folk = w.cultures[cul];
  const lang = folk.lang;
  const out: Reason[] = [];
  const looks = (x: Idea, weight: number, why: string) =>
    out.push({ weight, stem: say(L, lang, x), means: `${x} ${WORD[q.kind].toLowerCase()}`, why, idea: x });
  const temp = mean(m, q.cells, m.temp);
  if (temp < 0.2) looks('ice', 1.5, 'it freezes in winter');
  else if (temp < 0.32) looks('winter', 1, 'the cold comes from there');
  if (q.kind === 'river') {
    if (mean(m, q.cells, m.trees) > 0.5) looks('forest', 1, 'it runs through woods for most of its way');
    if (mean(m, q.cells, m.moist) < 0.3) looks('mother', 1.5, 'nothing grows there but on its banks');
    if (mean(m, q.cells, m.fert) > 0.6) looks('grain', 1, 'the fields along it feed everybody');
    if (Math.max(...q.cells.map(i => m.elev[i])) > 0.55) looks('white', 1, 'it comes down from the snow');
    if (q.cells.length > 20) looks('long', 1, `it is ${q.cells.length} days long`);
    const dead = w.toll?.[springOf(m, q.mid)]?.[1] ?? 0;
    if (dead > SORROW) {
      looks(
        'hungry',
        1 + Math.min(2, dead / (SORROW * 4)),
        `it has drowned ${heads(dead)} people, and they remember most of them`,
      );
    }
    looks(hash01(w.cfg.seed, q.id, 5) < 0.5 ? 'red' : 'black', 0.5, 'of its colour after rain');
  } else {
    if (q.shore.some(i => w.res[i] === R.Fish)) looks('fish', 1, 'they live from it');
    if (q.shore.some(i => w.res[i] === R.Salt)) looks('salt', 1, 'they make salt on its shore');
    if (q.kind === 'strait') looks('bridge', 1.2, 'one can see the other side');
    if (q.kind === 'ocean') {
      looks('great', 1, 'nobody has seen the end of it');
      looks('beyond', 0.8, 'of what may be on the other side');
    }
    if (mean(m, q.cells, m.moist) > 0.6) looks('storm', 0.8, 'the bad weather comes from there');
    const home = m.landCells.length ? folk.home : q.mid;
    const [dx, dy] = [eastOf(m, q.mid, home), m.sy[q.mid] - m.sy[home]];
    const [x, where] = SIDES[Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3];
    looks(x, 1.1, `it lies ${where}, seen from the land they come from`);
  }
  const isles = q.kind !== 'river' && q.shore.filter(i => m.massSize[m.mass[i]] < 40).length;
  if (isles && isles > q.shore.length * 0.35) {
    looks('island', 1.2, 'there are more islands in it than anybody has counted');
  }
  // The oldest and largest town of theirs on the shore.
  const town = w.cities
    .filter(c => c && !c.dead && !c.high && w.cul[c.cell] === cul && c.peak > 8 && q.shore.includes(c.cell))
    .sort((a, b) => a.founded - b.founded)[0];
  if (town) {
    out.push({
      weight: q.kind === 'ocean' ? 0.4 : 1.6,
      stem: town.name,
      means: '',
      why: `after ${V(town)}, which has stood on it since ${town.founded}`,
      of: true,
    });
  }
  for (const b of w.lairs ?? []) {
    if (!b.sea || b.gone || !q.cells.includes(b.cell)) continue;
    out.push({
      weight: 1.5,
      stem: b.name.split(' ')[0],
      means: `${WORD[q.kind].toLowerCase()} of ${b.name}`,
      why: 'and nobody says it aloud at sea',
      of: true,
    });
  }
  for (const id of others.slice(0, 2)) {
    const them = w.cultures[id];
    out.push({
      weight: 0.9,
      stem: bend(L, lang, them.name),
      means: `${WORD[q.kind].toLowerCase()} of the ${them.name}`,
      why: `the ${C(them)} live on the other side`,
      of: true,
    });
  }
  return out;
}
/** What one people calls it, given the words it has already used for other waters. */
function nameBy(
  w: World,
  q: Water,
  cul: number,
  people: number,
  others: number[],
  used: Set<string>,
): Called {
  const best = reasons(w, q, cul, others)
    .filter(r => !used.has(r.stem))
    .map((r, k) => ({ r, v: r.weight * (0.4 + hash01(hash(w.cfg.seed, q.id, 9), cul, k)) }))
    .sort((a, b) => b.v - a.v)[0]?.r;
  const r = best ?? lastResort(w, q, cul);
  used.add(r.stem);
  return { cul, people, name: dressed(q.kind, cap(r.stem), !!r.of), means: r.means, why: r.why };
}
/** When every word is taken, two words together: the other water and this one. */
function lastResort(w: World, q: Water, cul: number): Reason {
  const [L, lang] = [w.langs, w.cultures[cul].lang];
  const x: Idea = q.cells.length > 60 ? 'great' : 'water';
  const y: Idea = IDEAS[hash(w.cfg.seed, q.id, cul) % IDEAS.length];
  return {
    weight: 1,
    stem: compound(L, lang, say(L, lang, y), say(L, lang, x)),
    means: `${y} and ${x}`,
    why: 'of a tale that nobody can tell any more',
  };
}
/** Every name each water has, the one most people use first. The greatest waters are named first. */
function called(w: World): Map<number, Called[]> {
  const used = new Map<number, Set<string>>();
  const out = new Map<number, Called[]>();
  for (const q of waters(w.m)) {
    const there = shorePeoples(w, q).slice(0, 5);
    const names = there.map(([cul, n]) => {
      const mine = used.get(cul) ?? new Set<string>();
      used.set(cul, mine);
      return nameBy(
        w,
        q,
        cul,
        n,
        there.map(x => x[0]).filter(x => x !== cul),
        mine,
      );
    });
    out.set(q.id, names);
  }
  return out;
}
/** A map with known names is cut by those names, not by the shape of the shore. */
interface Charted {
  waters: Water[];
  names: Map<number, string>;
}
const charts = new WeakMap<StaticMap, Charted>();
/** How far a sea reaches from the place it was given, in parts of the width of the world. An ocean takes what is left. */
const REACH = { sea: 0.045, narrow: 0.016, near: 0.03 };
const kindOf = (name: string): WaterKind =>
  /Ocean|Belegaer/.test(name)
    ? 'ocean'
    : /Gulf/.test(name)
      ? 'gulf'
      : /Bay|Bight/.test(name)
        ? 'bay'
        : /Strait|Channel/.test(name)
          ? 'strait'
          : /Lake/.test(name)
            ? 'lake'
            : 'sea';
function chart(w: World): Charted {
  const had = charts.get(w.m);
  if (had) return had;
  const m = w.m;
  const pack = packOf(w.cfg);
  const all: KnownWater[] = pack ? (pack.waters ?? []) : EARTH_WATERS;
  const place = ([x, y]: readonly [number, number]) => {
    const [px, py] = pack ? [x / pack.land.width, y / pack.land.height] : [mapX(x), mapY(y)];
    return Math.max(0, Math.min(m.h - 1, Math.floor(py * m.h))) * m.w + (Math.floor(px * m.w + m.w) % m.w);
  };
  const names = new Map<number, string>();
  const out: Water[] = [];
  const add = (name: string, kind: WaterKind, cells: number[], shore: number[], mid: number) => {
    names.set(out.length, name);
    out.push({ id: out.length, kind, cells, shore, mid, joins: [] });
  };
  // Every name spreads over the water from where it stands, step by step, until it meets another or has gone far enough.
  const of = new Int16Array(m.n).fill(-1);
  const seas = all.filter(q => !q.river);
  let front: number[] = [];
  seas.forEach((q, k) => {
    for (const at of [q.at, ...(q.more ?? [])]) {
      const cell = nearest(m, place(at), i => !m.land[i] && of[i] < 0);
      if (cell < 0) continue;
      of[cell] = k;
      front.push(cell);
    }
  });
  const far = seas.map(q => {
    const kind = kindOf(q.name);
    return kind === 'ocean' ? m.n : (kind === 'strait' ? REACH.narrow : REACH.sea) * m.w;
  });
  for (let steps = 1; front.length; steps++) {
    const next: number[] = [];
    for (const i of front) {
      if (steps > far[of[i]]) continue;
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j < 0 || m.land[j] || of[j] >= 0) continue;
        of[j] = of[i];
        next.push(j);
      }
    }
    front = next;
  }
  seas.forEach((q, k) => {
    const cells: number[] = [];
    const shore = new Set<number>();
    for (let i = 0; i < m.n; i++) {
      if (of[i] !== k) continue;
      cells.push(i);
      for (let d = 0; d < 8; d++) {
        if (m.nb[i * 8 + d] >= 0 && m.land[m.nb[i * 8 + d]]) shore.add(m.nb[i * 8 + d]);
      }
    }
    if (cells.length) add(q.name, kindOf(q.name), cells, [...shore], place(q.at));
  });
  const runs = waters(m).filter(q => q.kind === 'river');
  for (const q of all.filter(x => x.river)) {
    const at = place(q.at);
    const steps = (r: Water) => Math.min(...r.cells.slice(0, 5).map(i => apart(m, i, at)));
    const best = runs
      .filter(r => ![...out].some(o => o.cells === r.cells))
      .sort((a, b) => steps(a) - steps(b))[0];
    if (best && steps(best) <= (REACH.near * m.w) ** 2) {
      add(q.name, 'river', best.cells, best.shore, best.mid);
    }
  }
  const done = { waters: out, names };
  charts.set(m, done);
  return done;
}
/** The nearest province to a place that will do, no more than a few steps away. */
function nearest(m: StaticMap, from: number, ok: (i: number) => boolean): number {
  const seen = new Set([from]);
  let front = [from];
  for (let steps = 0; steps < 5; steps++) {
    const hit = front.find(ok);
    if (hit !== undefined) return hit;
    const next: number[] = [];
    for (const i of front) {
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j >= 0 && !seen.has(j)) {
          seen.add(j);
          next.push(j);
        }
      }
    }
    front = next;
  }
  return -1;
}
/** Whether the names come from a map or a book and not from the peoples on the shore. */
const isCharted = (w: World) => isReal(w) || !!packOf(w.cfg)?.waters;
const watersOf = (w: World): Water[] => (isCharted(w) ? chart(w).waters : waters(w.m));
/** The names for the map, one for each water that has one. A water with nobody on its shore has none yet. */
export function waterNames(w: World): WaterName[] {
  if (isCharted(w)) return [...chart(w).names].map(([id, name]) => ({ id, name }));
  const used = new Set<string>();
  const by = called(w);
  return waters(w.m).flatMap(q => {
    const name = by.get(q.id)?.find(c => !used.has(c.name))?.name;
    if (!name) return [];
    used.add(name);
    return [{ id: q.id, name }];
  });
}
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
/** What a river has done to the people beside it, and they to it. */
function moods(w: World, q: Water): string[] {
  const out: string[] = [];
  const [floods, dead] = w.toll?.[springOf(w.m, q.mid)] ?? [0, 0];
  if (floods) {
    out.push(`It has flooded ${times(floods)}${dead >= 1 ? ` and drowned ${heads(dead)} people` : ''}`);
  }
  const cells = new Set(q.cells);
  const moves = (w.courses ?? []).filter(c => cells.has(c[0]));
  if (moves.length) {
    out.push(
      moves.length === 1
        ? `It has left its bed once, in ${moves[0][2]}`
        : `It has left its bed ${times(moves.length)}, the last time in ${moves[moves.length - 1][2]}`,
    );
  }
  const high = q.cells.filter(i => bedOf(w, i) >= SILT.spoken).length;
  if (high) {
    out.push(
      `For ${high === 1 ? 'one province' : `${high} provinces`} it runs higher than the fields, between dikes`,
    );
  }
  const bridged = q.cells.filter(i => standing(w, i)).length;
  if (bridged) out.push(`${bridged === 1 ? 'One bridge crosses' : `${bridged} bridges cross`} it`);
  return out;
}
const SIZE: [number, string][] = [
  [1500, 'It would take a season to cross'],
  [400, 'It takes weeks to cross'],
  [80, 'It takes days to cross'],
  [20, 'It can be crossed in a day or two'],
  [0, 'One can row across it'],
];
/** The page of one water. */
export function waterPage(w: World, id: number): WaterD | null {
  const m = w.m;
  const q = watersOf(w)[id];
  if (!q) return null;
  const names = new Map(waterNames(w).map(n => [n.id, n.name]));
  const fixed = isCharted(w);
  const river = q.kind === 'river';
  const shore = new Set(q.shore);
  const towns = w.cities
    .filter(c => c && !c.dead && !c.high && shore.has(c.cell))
    .sort((a, b) => b.pop - a.pop);
  const realms = new Map<number, number>();
  for (const i of q.shore) if (w.own[i]) realms.set(w.own[i], (realms.get(w.own[i]) ?? 0) + 1);
  const cells = new Set(q.cells);
  const lanes = w.routes.filter(r => (river || r.sea) && r.path.some(i => cells.has(i)));
  const temp = mean(m, q.cells, m.temp);
  const live = q.shore.reduce((s, i) => s + w.pop[i], 0);
  const facts = [
    river
      ? `It is ${q.cells.length} provinces long, from the hills to the ${m.down[q.mid] >= 0 ? 'sea' : 'edge of the world'}`
      : SIZE.find(([n]) => q.cells.length >= n)![1],
    live < 1
      ? 'Nobody lives on its shore'
      : `${heads(live)} people live ${river ? 'along it' : 'on its shore'}`,
    ...(lanes.length
      ? [`${lanes.length} ${lanes.length === 1 ? 'trade route crosses' : 'trade routes cross'} it`]
      : []),
    ...(temp < 0.2 ? ['It freezes over in winter'] : []),
  ];
  if (river) facts.push(...moods(w, q));
  for (const b of w.lairs ?? []) if (cells.has(b.cell)) facts.push(`${b.name} lives in it`);
  const touching = watersOf(w).filter(
    o =>
      o.id !== id &&
      (q.joins.includes(o.id) ||
        o.joins.includes(id) ||
        (o.kind === 'river' && !river && cells.has(m.down[o.mid])) ||
        (river && o.kind !== 'river' && o.cells.includes(m.down[q.mid]))),
  );
  return {
    id,
    name: names.get(id) ?? `A ${WORD[q.kind].toLowerCase()} without a name`.replace('A ocean', 'An ocean'),
    kind: WORD[q.kind],
    facts,
    called: fixed
      ? []
      : (called(w).get(id) ?? []).map(c => ({
          who: `the ${C(w.cultures[c.cul])}`,
          name: c.name,
          means: c.means,
          why: c.why,
        })),
    towns: towns.slice(0, 8).map(c => ({ cell: c.cell, name: V(c), pop: c.pop })),
    realms: [...realms]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([p]) => P(w.pol[p])),
    near: touching
      .filter(o => names.has(o.id))
      .slice(0, 8)
      .map(o => tag(o.id, names.get(o.id)!)),
  };
}
/** What the map needs: the names, and which water each province belongs to, one more than its number. */
export function waterMap(w: World): { names: WaterName[]; of: Uint16Array; along: Record<number, number[]> } {
  const names = waterNames(w);
  const of = new Uint16Array(w.m.n);
  const along: Record<number, number[]> = {};
  for (const q of watersOf(w)) {
    if (q.kind === 'river') along[q.id] = q.cells;
    else for (const i of q.cells) of[i] = q.id + 1;
  }
  return { names, of, along };
}
/** The waters that a province lies on. */
export function watersBy(w: World, cell: number): string[] {
  const names = new Map(waterNames(w).map(n => [n.id, n.name]));
  return watersOf(w)
    .filter(q => names.has(q.id) && q.shore.includes(cell))
    .map(q => tag(q.id, names.get(q.id)!));
}
