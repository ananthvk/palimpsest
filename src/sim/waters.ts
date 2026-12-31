// The water of a world, cut into pieces that people would give a name to: oceans, seas, gulfs, bays, straits, lakes and
// rivers. Everything is found from the shape of the coast. A piece is a deep place with all the water nearer to it than to
// the next deep place, and a strait is where two pieces touch and both shores are close.
import { dcos, dsin } from './dmath';
import { untouched } from './dig';
import { cellAt, type StaticMap } from './terrain';

const TAU = 6.283185307179586;

export type WaterKind = 'ocean' | 'sea' | 'gulf' | 'bay' | 'strait' | 'lake' | 'river';
/** A water whose name is known from a map: a place in it, or the mouth of a river. */
export interface KnownWater {
  name: string;
  at: readonly [number, number];
  /** More places in it, for an ocean that lies around others. */ more?: (readonly [number, number])[];
  river?: true;
}
export interface Water {
  id: number;
  kind: WaterKind;
  /** Its provinces. For a river from the mouth to the spring. */ cells: number[];
  /** Land that touches it, each province once. */ shore: number[];
  /** The place farthest from any land, or the narrowest of a strait, or the mouth. */ mid: number;
  /** The pieces a strait joins, or the water a river runs into. */ joins: number[];
}
const SHAPE = {
  /** Two deep places are one when the water between them is this deep, against the shallower of the two. */ one: 0.6,
  /** Pieces smaller than this belong to whatever they touch. */ least: 9,
  /** Part of all water from which a piece is an ocean. */ ocean: 0.08,
  /** A piece this small, or this shallow, is part of a larger one with a shore around it. */ bay: 14,
  gulf: 60,
  /** Closed water from this many provinces is a sea and not a lake. */ sea: 45,
  /** Farthest from land that the middle of a strait may be, and smallest water on both sides. */ narrow: 2.3,
  sides: 18,
};
const RIVERS = { most: 26, least: 6, flux: 14 };
const cache = new WeakMap<StaticMap, Water[]>();

/** Every piece of water that is large enough for a name. */
export function waters(m: StaticMap): Water[] {
  let all = cache.get(m);
  if (!all) cache.set(m, (all = [...open(m), ...inOrder(m, rivers(m))].map((q, id) => ({ ...q, id }))));
  return all;
}
/** Every neighbour of a province and how far away it is, a straight step or a slanted one. */
const each = (m: StaticMap, i: number, f: (j: number, far: number) => void) => {
  for (let d = 0; d < 8; d++) {
    const j = m.nb[i * 8 + d];
    if (j >= 0) f(j, i % m.w === j % m.w || Math.floor(i / m.w) === Math.floor(j / m.w) ? 1 : 1.41);
  }
};
/** How far each water province is from land, nearest first. */
function depths(m: StaticMap): { far: Float32Array; order: number[] } {
  const far = new Float32Array(m.n).fill(Infinity);
  let edge: number[] = [];
  const order: number[] = [];
  for (let i = 0; i < m.n; i++) {
    if (m.land[i]) far[i] = 0;
  }
  for (const i of m.landCells) {
    each(m, i, (j, s) => {
      if (!m.land[j] && s < far[j]) {
        if (far[j] === Infinity) edge.push(j);
        far[j] = s;
      }
    });
  }
  while (edge.length) {
    const next: number[] = [];
    for (const i of edge) {
      each(m, i, (j, s) => {
        if (far[i] + s < far[j] - 1e-6) {
          far[j] = far[i] + s;
          next.push(j);
        }
      });
    }
    edge = next;
  }
  for (let i = 0; i < m.n; i++) if (!m.land[i]) order.push(i);
  order.sort((a, b) => far[b] - far[a] || a - b);
  return { far, order };
}
type Found = Omit<Water, 'id'>;
function open(m: StaticMap): Found[] {
  const { far, order } = depths(m);
  const up = new Int32Array(m.n).fill(-1);
  const top = (i: number): number => {
    let r = i;
    while (up[r] !== r) r = up[r];
    up[i] = r;
    return r;
  };
  const size = new Map<number, number>();
  const gates: { a: number; b: number; at: number }[] = [];
  // Deep places first. Where two of them meet, they become one or stay neighbours for good.
  for (const i of order) {
    const near = new Set<number>();
    each(m, i, j => {
      if (up[j] >= 0) near.add(top(j));
    });
    const by = [...near].sort((a, b) => far[b] - far[a] || a - b);
    up[i] = by[0] ?? i;
    size.set(up[i], (size.get(up[i]) ?? 0) + 1);
    for (const q of by.slice(1)) {
      const p = top(i);
      if (p === q) continue;
      if (far[i] >= SHAPE.one * far[q] || size.get(q)! < SHAPE.least) {
        up[q] = p;
        size.set(p, size.get(p)! + size.get(q)!);
      } else gates.push({ a: p, b: q, at: i });
    }
  }
  const pieces = new Map<number, number[]>();
  for (const i of order) pieces.set(top(i), [...(pieces.get(top(i)) ?? []), i]);
  const roots = [...pieces.keys()].filter(r => pieces.get(r)!.length >= 3);
  for (const arm of arms(
    m,
    roots.map(r => pieces.get(r)!),
    order.length,
  )) {
    const r = arm.reduce((a, b) => (far[b] > far[a] ? b : a));
    const from = top(r);
    const gone = new Set(arm);
    const rest = pieces.get(from)!.filter(i => !gone.has(i));
    pieces.set(from, rest);
    // The arm gets a root of its own, so that whoever asks finds it.
    for (const i of rest) up[i] = from;
    for (const i of arm) up[i] = r;
    pieces.set(r, arm);
    roots.push(r);
  }
  const touches = new Map<number, Set<number>>();
  for (const r of roots) {
    const s = new Set<number>();
    for (const i of pieces.get(r)!) {
      each(m, i, j => {
        if (!m.land[j] && top(j) !== r) s.add(top(j));
      });
    }
    touches.set(r, s);
  }
  const out: Found[] = [];
  const place = new Map<number, number>();
  for (const r of roots) {
    const cells = pieces.get(r)!;
    const next = [...touches.get(r)!];
    const larger = next.some(q => (pieces.get(q)?.length ?? 0) > cells.length * 1.5);
    const edge =
      cells.some(i => !m.round && (i % m.w === 0 || i % m.w === m.w - 1)) ||
      cells.some(i => i < m.w || i >= m.n - m.w);
    const kind: WaterKind =
      cells.length > order.length * SHAPE.ocean && edge
        ? 'ocean'
        : !next.length && !edge
          ? cells.length < SHAPE.sea
            ? 'lake'
            : 'sea'
          : larger && cells.length < SHAPE.bay
            ? 'bay'
            : larger && cells.length < SHAPE.gulf
              ? 'gulf'
              : 'sea';
    place.set(r, out.length);
    out.push({ kind, cells, shore: shoreOf(m, cells), mid: r, joins: [] });
  }
  const had = new Set<string>();
  for (const g of gates.sort((a, b) => far[b.at] - far[a.at])) {
    const [a, b] = [top(g.a), top(g.b)];
    const key = `${Math.min(a, b)}|${Math.max(a, b)}`;
    if (a === b || had.has(key)) continue;
    had.add(key);
    // The widest place where two seas meet decides whether that is a strait or open water.
    if (far[g.at] > SHAPE.narrow) continue;
    if (Math.min(pieces.get(a)!.length, pieces.get(b)!.length) < SHAPE.sides) continue;
    const cells = around(m, g.at);
    const shore = shoreOf(m, cells);
    if (shore.length < 3) continue;
    out.push({ kind: 'strait', cells, shore, mid: g.at, joins: [place.get(a)!, place.get(b)!] });
  }
  return out;
}
const ARM = { rays: 16, reach: 7, held: 0.6, least: 4, wide: 220 };
/** Parts of the open water that land holds from most sides: what a sailor would call a gulf before knowing the ocean. */
function arms(m: StaticMap, open: number[][], all: number): number[][] {
  const out: number[][] = [];
  for (const cells of open) {
    if (cells.length < Math.min(ARM.wide, all * SHAPE.ocean)) continue;
    const held = new Set(cells.filter(i => heldBy(m, i) >= ARM.held));
    for (const s of held) {
      const part = [s];
      held.delete(s);
      for (const i of part) {
        each(m, i, (j, straight) => {
          if (straight === 1 && held.delete(j)) part.push(j);
        });
      }
      // Half the ocean is not an arm of itself.
      if (part.length >= ARM.least && part.length < cells.length / 2) out.push(part);
    }
  }
  return out;
}
/** Part of the directions in which there is land not far away. */
function heldBy(m: StaticMap, i: number): number {
  let n = 0;
  for (let k = 0; k < ARM.rays; k++) {
    const [dx, dy] = [dcos((k * TAU) / ARM.rays), dsin((k * TAU) / ARM.rays)];
    for (let t = 1; t <= ARM.reach; t++) {
      const j = cellAt(m, m.sx[i] + dx * t, m.sy[i] + dy * t);
      if (j < 0) break;
      if (m.land[j]) {
        n++;
        break;
      }
    }
  }
  return n / ARM.rays;
}
/** The water within a step or two of a place. */
function around(m: StaticMap, at: number): number[] {
  const out = new Set([at]);
  for (let k = 0; k < 2; k++) for (const i of [...out]) each(m, i, j => !m.land[j] && out.add(j));
  return [...out];
}
function shoreOf(m: StaticMap, cells: number[]): number[] {
  const out = new Set<number>();
  for (const i of cells) each(m, i, j => m.land[j] && out.add(j));
  return [...out];
}
/** The great rivers, each up the branch with the most water. */
function rivers(m: StaticMap): Found[] {
  const feeds = new Map<number, number[]>();
  for (const i of m.landCells) {
    const to = m.down[i];
    if (to >= 0) feeds.set(to, [...(feeds.get(to) ?? []), i]);
  }
  const mouths = m.landCells.filter(i => m.flux[i] >= RIVERS.flux && (m.down[i] < 0 || !m.land[m.down[i]]));
  const out: Found[] = [];
  for (const mouth of [...mouths].sort((a, b) => m.flux[b] - m.flux[a] || a - b)) {
    if (out.length >= RIVERS.most) break;
    const cells = [mouth];
    for (;;) {
      const next = (feeds.get(cells[cells.length - 1]) ?? [])
        .filter(j => m.flux[j] >= 4)
        .sort((a, b) => m.flux[b] - m.flux[a] || a - b)[0];
      if (next === undefined || cells.includes(next)) break;
      cells.push(next);
    }
    if (cells.length >= RIVERS.least) out.push({ kind: 'river', cells, shore: cells, mid: mouth, joins: [] });
  }
  return out;
}
/** When a river has left its bed, every river keeps the place in the list that it had, and with it its name and page. */
function inOrder(m: StaticMap, now: Found[]): Found[] {
  const first = untouched(m);
  if (first === m) return now;
  const left = [...now];
  const same = waters(first).flatMap(q => {
    if (q.kind !== 'river') return [];
    const had = new Set(q.cells);
    const shared = left.map(r => r.cells.filter(i => had.has(i)).length);
    const most = Math.max(0, ...shared);
    return most ? left.splice(shared.indexOf(most), 1) : [];
  });
  return [...same, ...left];
}
/** Which piece each water province belongs to, or -1. A strait counts before the seas it joins. */
const owners = new WeakMap<StaticMap, Int16Array>();
export function waterAt(m: StaticMap, i: number): Water | undefined {
  let a = owners.get(m);
  const all = waters(m);
  if (!a) {
    a = new Int16Array(m.n).fill(-1);
    for (const q of all) if (q.kind !== 'river') for (const c of q.cells) a[c] = q.id;
    owners.set(m, a);
  }
  return a[i] >= 0 ? all[a[i]] : undefined;
}
