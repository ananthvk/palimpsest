// A city from above, grown from its own history. Quarters are laid one after another outward from the first market, so the
// town of year 400 is always inside the town of year 900. Roads leave towards the real cities it trades with, the sea and
// the river lie where they lie on the map, and walls stand around whatever the city was when they were built.
import { hash } from '../sim/rng';

import type { BuildIn } from './looks';
export interface PlanIn {
  seed: number;
  name: string;
  founded: number;
  now: number;
  dead: number;
  /** It lies under the sea. */ sunk?: boolean;
  pop: number;
  /** When it grew, to what size, with what tools, and whether they could build walls: [year, thousands, era, 1 or 0]. */ rings: [
    number,
    number,
    number,
    number,
  ][];
  /** [year, share destroyed, how] */ scars?: [number, number, string][];
  sea: number | null;
  river: [number, number, number] | null;
  roads: { ang: number; name: string; id: number; sea: boolean }[];
  cap: boolean;
  faith: number;
  faithName: string;
  sail: boolean;
  dry: boolean;
  wonders: { name: string; kind: string; y: number; gone: number }[];
  over: PlanIn | null;
  /** What it was built of, and in which styles. */ build?: BuildIn | null;
  /** Statues out in the open, with the year each was set up. */ statues?: {
    y: number;
    shown: import('./art').Shown;
  }[];
  /** How wooded the country is, 0 to 1. */ green?: number;
  /** Which of the local fruits grow in rows. */ orchards?: boolean;
}
export type Pt = [number, number];
export type Use =
  | 'market'
  | 'palace'
  | 'temple'
  | 'wonder'
  | 'harbour'
  | 'rich'
  | 'homes'
  | 'crafts'
  | 'outskirts'
  | 'works'
  | 'station'
  | 'towers'
  | 'park'
  | 'fields';
export interface House {
  p: Pt[];
  tall: number;
  c: number;
  /** Pulled down in this year, when the railway came through. */ cut?: number;
}
export interface Ward {
  i: number;
  p: Pt;
  poly: Pt[];
  use: Use;
  y: number;
  ring: number;
  era: number;
  houses: House[];
  trees: Pt[];
  /** Lots nobody built on: gardens. */ plots: Pt[][];
  /** Fields that are a wood, or trees in rows. */ wild?: 'wood' | 'orchard';
  wonder?: PlanIn['wonders'][0];
}
export interface Wall {
  lines: Pt[][];
  gates: { p: Pt; a: number }[];
  y: number;
  upto: number;
}
/** A corner of the street net and where one can walk from it. */
export interface Corner {
  p: Pt;
  to: {
    k: number;
    len: number;
    /** The younger of the two quarters beside it: the street exists when that one does. */ ward: number;
    /** The older of the two. */ old: number;
    main: boolean;
    bridge: boolean;
  }[];
}
export interface Plan {
  in: PlanIn;
  net: Corner[];
  rail: { p: Pt[]; y: number } | null;
  wards: Ward[];
  walls: Wall[];
  streets: { p: Pt[]; to: string; id: number; from: number }[];
  bridges: { p: Pt; a: number; n: number; l: number }[];
  river: Pt[] | null;
  rw: number;
  shore: Pt[] | null;
  piers: { p: Pt; a: number; n: number; l: number }[];
  r: number;
  size: (y: number) => number;
}
const GAP = 10;
const wardsFor = (pop: number) => Math.max(4, Math.min(120, Math.round(3 + 2.35 * Math.sqrt(pop))));
const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
export const len = (a: Pt) => Math.hypot(a[0], a[1]);
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const at = (a: number, r: number): Pt => [Math.cos(a) * r, Math.sin(a) * r];
export const area = (p: Pt[]) => {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
};
export const middle = (p: Pt[]): Pt => {
  let x = 0;
  let y = 0;
  for (const q of p) {
    x += q[0];
    y += q[1];
  }
  return [x / p.length, y / p.length];
};
/** The part of a shape where dot(p, n) <= d. */
export function cut(p: Pt[], n: Pt, d: number): Pt[] {
  const o: Pt[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    const u = dot(a, n) - d;
    const v = dot(b, n) - d;
    if (u <= 0) o.push(a);
    if ((u < 0 && v > 0) || (u > 0 && v < 0)) {
      const t = u / (u - v);
      o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return o;
}
/** Pulls every side inward, by its own amount. */
export function inset(p: Pt[], by: (i: number) => number): Pt[] {
  const s = area(p) > 0 ? 1 : -1;
  let o = p;
  for (let i = 0; i < p.length && o.length > 2; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    const l = len(sub(b, a));
    if (l < 1e-4) continue;
    const n: Pt = [((b[1] - a[1]) / l) * s, (-(b[0] - a[0]) / l) * s];
    o = cut(o, n, dot(a, n) - by(i));
  }
  return o;
}
export function near(p: Pt, l: Pt[]): number {
  let b = 1e9;
  for (let i = 1; i < l.length; i++) {
    const a = l[i - 1];
    const d = sub(l[i], a);
    const t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1)));
    b = Math.min(b, len(sub(p, [a[0] + d[0] * t, a[1] + d[1] * t])));
  }
  return b;
}
export const inside = (p: Pt, s: Pt[]) => {
  let k = false;
  for (let i = 0, j = s.length - 1; i < s.length; j = i++) {
    if (
      s[i][1] > p[1] !== s[j][1] > p[1] &&
      p[0] < ((s[j][0] - s[i][0]) * (p[1] - s[i][1])) / (s[j][1] - s[i][1]) + s[i][0]
    ) {
      k = !k;
    }
  }
  return k;
};

/** Does the line from a to b pass through this shape? */
export function crosses(a: Pt, b: Pt, s: Pt[]): boolean {
  const side = (u: Pt, v: Pt, p: Pt) => (v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0]);
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const d = s[(i + 1) % s.length];
    if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
  }
  return false;
}
export function plan(q: PlanIn): Plan {
  let h = q.seed | 0;
  const R = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r2 = (i: number, k: number) => (hash(q.seed, i, k) >>> 0) / 4294967296;
  // Sea and river first. Everything else has to live with them.
  const sd = q.sea === null ? null : at(q.sea, 1);
  const SD = 25;
  const wob = (u: number) =>
    Math.sin(u * 0.05 + (q.seed % 7)) * 3.2 + Math.sin(u * 0.13 + (q.seed % 5)) * 1.6;
  const wet = (p: Pt, m = 0) => !!sd && dot(p, sd) > SD + wob(p[0] * -sd[1] + p[1] * sd[0]) - m;
  const shore: Pt[] | null = sd
    ? Array.from({ length: 121 }, (_, i) => {
        const u = (i - 60) * 8;
        const v = SD + wob(u);
        return [sd[0] * v - sd[1] * u, sd[1] * v + sd[0] * u] as Pt;
      })
    : null;
  let river: Pt[] | null = null;
  const rw = q.river ? 3.4 + q.river[2] * 3.2 : 0;
  if (q.river) {
    const [a, b] = q.river;
    const side = at(
      (Math.atan2(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b)) || 0) +
        (Math.abs(Math.cos((a - b) / 2)) < 0.2 ? Math.PI / 2 : 0) +
        0.2,
      13,
    );
    const k: Pt[] = [
      at(a, 420),
      at(a, 210),
      at(a, 80),
      [at(a, 26)[0] + side[0] * 0.7, at(a, 26)[1] + side[1] * 0.7],
      side,
      [at(b, 26)[0] + side[0] * 0.7, at(b, 26)[1] + side[1] * 0.7],
      at(b, 80),
      at(b, 210),
      at(b, 420),
    ].map(
      (p, i) =>
        [
          p[0] + (r2(i, 1) - 0.5) * (i > 1 && i < 7 ? 9 : 40),
          p[1] + (r2(i, 2) - 0.5) * (i > 1 && i < 7 ? 9 : 40),
        ] as Pt,
    );
    river = [];
    for (let i = 0; i < k.length - 1; i++) {
      const p0 = k[Math.max(0, i - 1)];
      const p1 = k[i];
      const p2 = k[i + 1];
      const p3 = k[Math.min(k.length - 1, i + 2)];
      for (let s = 0; s < 10; s++) {
        const t = s / 10;
        const f = (n: 0 | 1) =>
          0.5 *
          (2 * p1[n] +
            (p2[n] - p0[n]) * t +
            (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * t * t +
            (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * t * t * t);
        river.push([f(0), f(1)]);
      }
    }
    river.push(k[k.length - 1]);
  }
  const rings = q.rings.length ? q.rings : ([[q.founded, q.pop, 0, 0]] as PlanIn['rings']);
  const counts = rings.map(r => wardsFor(r[1]));
  const N = counts[counts.length - 1];
  const ringOf = (i: number) => {
    const k = counts.findIndex(c => i < c);
    return k < 0 ? counts.length - 1 : k;
  };
  // Old quarters settle where they like. Planners, when they come, bring a ruler.
  const pts: Pt[] = [[0, 0]];
  const ang = river && q.river ? q.river[0] : (q.sea ?? r2(1, 9) * 3);
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  const pitch = GAP * 1.76;
  const used = new Set<string>();
  const total = N + 40 + Math.round(N * 0.9);
  for (let s = 1; pts.length < total && s < 2400; s++) {
    const era = rings[ringOf(pts.length)][2];
    const a = s * 2.39996 + (r2(s, 3) - 0.5) * 0.9;
    const r = GAP * Math.sqrt(s * (sd ? 0.62 : 1)) * (0.93 + r2(s, 4) * 0.14);
    let p = at(a, r);
    const old = era < 5 || r < GAP * 2.5;
    if (!old && pts.length < N + 10) {
      const u = Math.round((p[0] * ca + p[1] * sa) / pitch);
      const v = Math.round((-p[0] * sa + p[1] * ca) / pitch);
      const k = `${u},${v}`;
      if (used.has(k)) continue;
      used.add(k);
      p = [(u * ca - v * sa) * pitch, (u * sa + v * ca) * pitch];
    } else p = [p[0] + (r2(s, 5) - 0.5) * 6, p[1] + (r2(s, 6) - 0.5) * 6];
    if (wet(p, 5)) continue;
    if (river && near(p, river) < rw / 2 + 4) continue;
    if (pts.some(o => len(sub(o, p)) < (old ? 9.5 : 10.5))) continue;
    pts.push(p);
  }
  const cells = pts.map((p, i) => {
    const L = 60;
    let c: Pt[] = [
      [p[0] - L, p[1] - L],
      [p[0] + L, p[1] - L],
      [p[0] + L, p[1] + L],
      [p[0] - L, p[1] + L],
    ];
    for (let j = 0; j < pts.length; j++) {
      if (j === i) continue;
      const o = pts[j];
      const d = sub(o, p);
      const l = len(d);
      if (l > 85) continue;
      const n: Pt = [d[0] / l, d[1] / l];
      c = cut(c, n, dot(mid(p, o), n));
      if (c.length < 3) break;
    }
    return c;
  });
  // The edges between quarters are the streets.
  const K = (p: Pt) => `${Math.round(p[0] * 20)},${Math.round(p[1] * 20)}`;
  const nodes = new Map<string, { p: Pt; to: Map<string, number> }>();
  const sides = new Map<string, { a: Pt; b: Pt; w: number[] }>();
  cells.forEach((c, i) => {
    if (i >= N + 20) return;
    for (let k = 0; k < c.length; k++) {
      const a = c[k];
      const b = c[(k + 1) % c.length];
      const A = K(a);
      const B = K(b);
      if (A === B) continue;
      const e = A < B ? `${A}|${B}` : `${B}|${A}`;
      const s = sides.get(e);
      if (s) s.w.push(i);
      else sides.set(e, { a, b, w: [i] });
      for (const [X, x, Y] of [
        [A, a, B],
        [B, b, A],
      ] as [string, Pt, string][]) {
        if (!nodes.has(X)) nodes.set(X, { p: x, to: new Map() });
        nodes.get(X)!.to.set(Y, len(sub(a, b)));
      }
    }
  });
  // Nobody walks in the river. Streets that would run through water are dropped, and short straight crossings are
  // offered in their place. A crossing costs extra, so roads share bridges, as they do where stone is dear.
  const soaked = (p: Pt) => wet(p, 1) || (!!river && near(p, river) < rw / 2 + 0.7);
  const fords = new Set<string>();
  const link = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  for (const [k, n] of nodes) {
    for (const v of [...n.to.keys()]) {
      const o = nodes.get(v)!.p;
      for (let t = 0; t <= 4; t++) {
        if (soaked([n.p[0] + ((o[0] - n.p[0]) * t) / 4, n.p[1] + ((o[1] - n.p[1]) * t) / 4])) {
          n.to.delete(v);
          nodes.get(v)!.to.delete(k);
          break;
        }
      }
    }
  }
  for (const [k, n] of nodes) if (!n.to.size) nodes.delete(k);
  /** Which side of the river a point is on, and how far away. */
  const bank = (p: Pt): [number, number] => {
    let b = 1e9;
    let side = 1;
    for (let i = 1; i < river!.length; i++) {
      const a = river![i - 1];
      const d = sub(river![i], a);
      const t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1)));
      const g = len(sub(p, [a[0] + d[0] * t, a[1] + d[1] * t]));
      if (g < b) {
        b = g;
        side = d[0] * (p[1] - a[1]) - d[1] * (p[0] - a[0]) > 0 ? 1 : -1;
      }
    }
    return [side, b];
  };
  if (river) {
    const banks = [...nodes].map(([k, n]) => ({ k, p: n.p, b: bank(n.p) })).filter(n => n.b[1] < rw / 2 + 9);
    for (const a of banks) {
      if (a.b[0] < 0) continue;
      let best: (typeof banks)[0] | null = null;
      let bl = rw + 17;
      for (const b of banks) {
        const l = b.b[0] < 0 ? len(sub(a.p, b.p)) : 1e9;
        if (l < bl && !wet(mid(a.p, b.p), 1)) {
          bl = l;
          best = b;
        }
      }
      if (best) {
        nodes.get(a.k)!.to.set(best.k, bl + 26);
        nodes.get(best.k)!.to.set(a.k, bl + 26);
        fords.add(link(a.k, best.k));
      }
    }
  }
  const inCity = (n: number) => {
    let r = 0;
    for (let i = 0; i < n; i++) r = Math.max(r, len(pts[i]));
    return r;
  };
  const rad = inCity(N);
  const main = new Set<string>();
  const start = cells[0]
    .map(K)
    .filter(k => nodes.has(k))
    .reduce((a, b) => (a && nodes.get(a)!.to.size >= nodes.get(b)!.to.size ? a : b), '');
  const streets: Plan['streets'] = [];
  const path = (goal: Pt): string[] => {
    if (!start) return [];
    const D = new Map([[start, 0]]);
    const from = new Map<string, string>();
    const open = new Set([start]);
    let best = start;
    let bd = 1e9;
    while (open.size) {
      let u = '';
      let d = 1e9;
      for (const k of open) {
        const v = D.get(k)!;
        if (v < d) {
          d = v;
          u = k;
        }
      }
      open.delete(u);
      const n = nodes.get(u)!;
      const g = len(sub(n.p, goal));
      if (g < bd) {
        bd = g;
        best = u;
      }
      for (const [v, l] of n.to) {
        const nd =
          d +
          l * (main.has(u < v ? `${u}|${v}` : `${v}|${u}`) ? 0.6 : 1) +
          (wet(nodes.get(v)!.p, 1) ? 200 : 0);
        if (nd < (D.get(v) ?? 1e9)) {
          D.set(v, nd);
          from.set(v, u);
          open.add(v);
        }
      }
    }
    const o = [best];
    while (from.has(o[0])) o.unshift(from.get(o[0])!);
    return o;
  };
  const land = q.roads.filter(r => !r.sea && !(sd && Math.cos(r.ang - q.sea!) > 0.55));
  const outs =
    land.length >= 2
      ? land
      : [
          ...land,
          ...[0, 1, 2]
            .map(k => ({
              ang: (land[0]?.ang ?? (q.sea ?? 0) + Math.PI) + (k - 1) * 2.1 + 0.6,
              name: '',
              id: 0,
              sea: false,
            }))
            .filter(r => !(sd && Math.cos(r.ang - q.sea!) > 0.4))
            .slice(0, 2),
        ];
  for (const r of outs.slice(0, 7)) {
    const far = at(r.ang, rad + 14);
    const ks = path(far);
    for (let i = 1; i < ks.length; i++) {
      main.add(ks[i - 1] < ks[i] ? `${ks[i - 1]}|${ks[i]}` : `${ks[i]}|${ks[i - 1]}`);
    }
    const p = ks.map(k => nodes.get(k)!.p);
    if (!p.length) p.push([0, 0]);
    // Outside the town the road keeps to one bank and out of the sea.
    const side = river ? bank(p[p.length - 1])[0] : 1;
    for (const d of [18, 32, 48, 66, 90, 120, 160, 210, 270]) {
      let v = at(r.ang, rad + d);
      for (let k = 0; k < 60 && wet(v, 5); k++) v = [v[0] - sd![0] * 1.5, v[1] - sd![1] * 1.5];
      if (river) {
        const [s, g] = bank(v);
        const want = rw / 2 + 4.5;
        const off = s === side ? want - g : want + g;
        if (off > 0) {
          let a = river[0];
          let b = river[1];
          let l = 1e9;
          for (let i = 1; i < river.length; i++) {
            const m = len(sub(mid(river[i - 1], river[i]), v));
            if (m < l) {
              l = m;
              a = river[i - 1];
              b = river[i];
            }
          }
          const e = sub(b, a);
          const h = len(e) || 1;
          v = [v[0] - ((side * e[1]) / h) * off, v[1] + ((side * e[0]) / h) * off];
        }
      }
      p.push(v);
    }
    streets.push({ p, to: r.name, id: r.id, from: 0 });
  }
  const bridges: Plan['bridges'] = [];
  if (river) {
    for (const s of streets) {
      for (let i = 1; i < s.p.length; i++) {
        for (let j = 1; j < river.length; j++) {
          const a = s.p[i - 1];
          const b = s.p[i];
          const c = river[j - 1];
          const d = river[j];
          const x = sub(b, a);
          const y = sub(d, c);
          const z = x[0] * y[1] - x[1] * y[0];
          if (!z) continue;
          const w = sub(c, a);
          const t = (w[0] * y[1] - w[1] * y[0]) / z;
          const u = (w[0] * x[1] - w[1] * x[0]) / z;
          if (t < 0 || t > 1 || u < 0 || u > 1) continue;
          const p: Pt = [a[0] + x[0] * t, a[1] + x[1] * t];
          if (len(p) > rad + 90 || bridges.some(b => len(sub(b.p, p)) < 7)) continue;
          bridges.push({
            p,
            a: Math.atan2(x[1], x[0]),
            l: rw / Math.max(0.45, Math.abs(z) / (len(x) * len(y))) + 2.4,
            n: Math.max(0, Math.round((len(p) / GAP) ** 2 * 0.7)),
          });
        }
      }
    }
  }
  // Walls: the outline of the town as it was in the year they were raised. Nobody builds them once guns are good.
  const walls: Wall[] = [];
  let held = 0;
  counts.forEach((n, k) => {
    if (!rings[k][3] || rings[k][2] >= 6 || n < Math.max(9, held * 1.45)) return;
    held = n;
    const es = [...sides.values()].filter(
      s => s.w.length === 2 && s.w[0] < n !== s.w[1] < n && !wet(mid(s.a, s.b), 1),
    );
    const lines: Pt[][] = [];
    const left = new Set(es);
    for (const e of es) {
      if (!left.has(e)) continue;
      left.delete(e);
      const l = [e.a, e.b];
      for (let go = true; go;) {
        go = false;
        for (const f of left) {
          const s = K(l[0]);
          const t = K(l[l.length - 1]);
          const a = K(f.a);
          const b = K(f.b);
          if (a === t) l.push(f.b);
          else if (b === t) l.push(f.a);
          else if (a === s) l.unshift(f.b);
          else if (b === s) l.unshift(f.a);
          else continue;
          left.delete(f);
          go = true;
          break;
        }
      }
      const ends = (l: Pt[]) => {
        for (const e of [0, l.length - 1]) {
          const o = e ? e - 1 : 1;
          for (let t = 0; t < 30 && wet(l[e], 0) && l[o]; t++) {
            l[e] = [l[e][0] * 0.88 + l[o][0] * 0.12, l[e][1] * 0.88 + l[o][1] * 0.12];
          }
        }
        return l;
      };
      lines.push(ends(l.map(v => [...v] as Pt)));
    }
    const gates: Wall['gates'] = [];
    const on = new Set(lines.flat().map(K));
    for (const s of streets) {
      for (let i = 1; i < s.p.length; i++) {
        const x = s.p[i];
        if (
          on.has(K(x)) &&
          !(i + 1 < s.p.length && on.has(K(s.p[i + 1]))) &&
          !gates.some(g => len(sub(g.p, x)) < 6)
        ) {
          const nx = s.p[Math.min(i + 1, s.p.length - 1)];
          const d = sub(nx, s.p[i - 1]);
          gates.push({ p: x, a: Math.atan2(d[1], d[0]) });
        }
      }
    }
    if (walls.length) walls[walls.length - 1].upto = rings[k][0];
    walls.push({ lines, gates, y: rings[k][0], upto: 1e9 });
  });
  const walled = held || 0;
  const eraNow = rings[rings.length - 1][2];
  // Who lives where.
  const uses: Use[] = pts.map((p, i) => {
    if (i >= N) return 'fields';
    if (i === 0) return 'market';
    const era = rings[ringOf(i)][2];
    const x = r2(i, 20);
    if (sd && q.sail && dot(p, sd) > SD - 13) return 'harbour';
    if (i >= 14 && era >= 8 && x < 0.3) return 'towers';
    if (era >= 6 && x < 0.2) return 'works';
    if (era >= 4 && x > 0.94) return 'park';
    if (river && near(p, river) < rw / 2 + 9 && x < 0.45) return 'crafts';
    if (walled && i >= walled && era < 6) return 'outskirts';
    return 'homes';
  });
  const give = (use: Use, ok: (i: number) => boolean) => {
    for (let i = 1; i < N; i++) {
      if ((uses[i] === 'homes' || uses[i] === 'crafts') && ok(i)) {
        uses[i] = use;
        return i;
      }
    }
    return -1;
  };
  let seat = -1;
  if (q.cap) seat = give('palace', i => i > 1);
  if (q.faith >= 0) {
    give('temple', () => true);
    for (let k = 1; k < N / 30; k++) give('temple', i => i > k * 28);
  }
  const special = new Map<number, PlanIn['wonders'][0]>();
  q.wonders.slice(0, 8).forEach((o, k) => {
    const i =
      o.kind === 'harbour' && sd
        ? (pts
            .map((p, i) => [i, dot(p, sd)] as Pt)
            .filter(x => x[0] < N && !special.has(x[0]) && x[0] > 0)
            .sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1)
        : give('wonder', i => i > 1 + k);
    if (i > 0) {
      uses[i] = 'wonder';
      special.set(i, o);
    }
  });
  // Railways stop at the edge of the old town, where land is cheap.
  let halt = -1;
  if (eraNow >= 6) {
    halt = give('station', i => i > N * 0.45 && (!river || near(pts[i], river) > rw / 2 + 9));
    if (halt < 0) halt = give('station', i => i > 3);
  }
  if (seat > 0) {
    for (let i = 1; i < N; i++) if (uses[i] === 'homes' && len(sub(pts[i], pts[seat])) < 19) uses[i] = 'rich';
  }
  if (eraNow >= 8) {
    for (let i = 1; i < 14; i++) if (uses[i] === 'homes' && r2(i, 30) < 0.35) uses[i] = 'towers';
  }
  const mainAt = (a: Pt, b: Pt) => {
    const A = K(a);
    const B = K(b);
    return main.has(A < B ? `${A}|${B}` : `${B}|${A}`);
  };
  const wards: Ward[] = pts.map((p, i) => {
    const ring = ringOf(i);
    const use = uses[i];
    const era = i < N ? rings[ring][2] : eraNow;
    const poly = cells[i];
    const W: Ward = {
      i,
      p,
      poly,
      use,
      y: i < N ? rings[ring][0] : 0,
      ring,
      era,
      houses: [],
      trees: [],
      plots: [],
      wonder: special.get(i),
    };
    if (poly.length < 3) return W;
    const c = poly;
    const grid = era >= 5;
    const body = inset(c, k => (mainAt(c[k], c[(k + 1) % c.length]) ? 1.5 : 0.75));
    if (body.length < 3) return W;
    h = hash(q.seed, i, 77);
    const dry = (s: Pt[]) => s.every(x => !wet(x, 1.2) && (!river || near(x, river) > rw / 2 + 0.7));
    const split = (s: Pt[], min: number, gap: number, wild: number, out: Pt[][]) => {
      const A = Math.abs(area(s));
      if (s.length < 3 || A < 0.7) return;
      if (A < min * (0.75 + R() * 0.7)) {
        out.push(s);
        return;
      }
      let a = s[0];
      let b = s[1];
      let l = 0;
      for (let k = 0; k < s.length; k++) {
        const x = s[k];
        const y = s[(k + 1) % s.length];
        const d = len(sub(y, x));
        if (d > l) {
          l = d;
          a = x;
          b = y;
        }
      }
      const t = 0.5 + (R() - 0.5) * wild;
      const d = sub(b, a);
      const g = (R() - 0.5) * wild * 0.5;
      let n: Pt = [d[0] / l + (g * d[1]) / l, d[1] / l - (g * d[0]) / l];
      if (grid) {
        const u = Math.abs(n[0] * ca + n[1] * sa) > 0.7 ? 1 : 0;
        n = u ? [ca, sa] : [-sa, ca];
        if (dot(n, d) < 0) n = [-n[0], -n[1]];
      }
      const at2: Pt = [a[0] + d[0] * t, a[1] + d[1] * t];
      const D = dot(at2, n);
      const hg = A > min * 5 ? gap : gap * 0.22;
      split(cut(s, n, D - hg), min, gap, wild, out);
      split(cut(s, [-n[0], -n[1]], -D - hg), min, gap, wild, out);
    };
    const lots = (min: number, gap: number, keep: number, tall = 1, wild = 0.4) => {
      const o: Pt[][] = [];
      split(body, min, gap, grid ? 0.12 : wild, o);
      for (const s of o) {
        if (R() > keep || !dry(s)) {
          if (R() < 0.35 && dry(s)) W.trees.push(middle(s));
          if (dry(s)) W.plots.push(s);
          continue;
        }
        W.houses.push({ p: s, tall: tall * (0.7 + R() * 0.6), c: Math.floor(R() * 4) });
      }
    };
    const thin = Math.max(0.55, 0.98 - i / Math.max(60, N * 1.6));
    const scatter = (n: number) => {
      for (let k = 0, z = 0; k < n && z < 80; z++) {
        const x = c[Math.floor(R() * c.length)];
        const y = c[Math.floor(R() * c.length)];
        const t = R();
        const u = R();
        const e: Pt = [
          p[0] + (x[0] * t + y[0] * (1 - t) - p[0]) * u * 0.9,
          p[1] + (x[1] * t + y[1] * (1 - t) - p[1]) * u * 0.9,
        ];
        if (dry([e])) {
          W.trees.push(e);
          k++;
        }
      }
    };
    const block = (sx: number, sy: number, tall: number, col: number, turn = ang) => {
      const u: Pt = [Math.cos(turn), Math.sin(turn)];
      const m = middle(body);
      const s: Pt[] = (
        [
          [-sx, -sy],
          [sx, -sy],
          [sx, sy],
          [-sx, sy],
        ] as Pt[]
      ).map(([x, y]) => [m[0] + x * u[0] - y * u[1], m[1] + x * u[1] + y * u[0]]);
      W.houses.push({ p: s, tall, c: col });
    };
    switch (use) {
      case 'market':
        if (N > 6) {
          const o: Pt[][] = [];
          split(
            inset(body, () => 2.2),
            1.1,
            0.5,
            0.2,
            o,
          );
          for (const s of o) {
            if (R() < 0.4 && dry(s)) {
              W.houses.push({ p: inset(s, () => 0.12), tall: 0.25, c: 4 + Math.floor(R() * 3) });
            }
          }
        }
        break;
      case 'palace':
        block(4.6, 3.4, 2.6, 8);
        block(2.2, 1.7, 3.6, 9);
        scatter(7);
        break;
      case 'temple':
        block(4.2, 2.4, 2.8, 7, ang + (r2(i, 8) - 0.5) * (grid ? 0 : 0.8));
        lots(9, 0.6, 0);
        scatter(5);
        break;
      case 'wonder':
        if (W.wonder!.kind === 'garden') scatter(26);
        else if (W.wonder!.kind === 'harbour') block(1.7, 1.7, 5, 9);
        else {
          block(5.2, 3.6, 3.4, 9);
          block(3, 1.9, 4.6, 7);
          scatter(4);
        }
        break;
      case 'harbour':
        lots(7, 0.6, 0.92, 1.1, 0.2);
        break;
      case 'rich':
        lots(6.5, 0.9, 0.72, 1.5, 0.35);
        scatter(8);
        break;
      case 'works':
        lots(15, 1, 0.9, 1.4, 0.15);
        break;
      case 'station':
        block(5.4, 1.7, 1.8, 3, Math.atan2(p[1], p[0]));
        lots(8, 0.8, 0);
        break;
      case 'towers':
        lots(9, 1.5, 0.85, 6, 0.1);
        scatter(3);
        break;
      case 'park':
        scatter(22);
        break;
      case 'crafts':
        lots(3.4, 0.7, 0.93, 1, 0.45);
        break;
      case 'outskirts':
        lots(3, 0.95, 0.5, 0.8, 0.55);
        scatter(3);
        break;
      case 'fields': {
        const kind = r2(i, 60);
        const woods = q.green ?? 0.15;
        if (kind < woods * 0.6) {
          W.wild = 'wood';
          scatter(26 + Math.round(R() * 16));
          break;
        }
        if (q.orchards && kind > 0.86) {
          // Trees in rows, square to the nearest lane.
          W.wild = 'orchard';
          const u = at(Math.atan2(c[1][1] - c[0][1], c[1][0] - c[0][0]), 1);
          const land = inset(c, () => 1.2);
          for (let x = -9; x <= 9; x++) {
            for (let y = -9; y <= 9; y++) {
              const t: Pt = [
                p[0] + (x * u[0] - y * u[1]) * 2.1 + (R() - 0.5) * 0.3,
                p[1] + (x * u[1] + y * u[0]) * 2.1 + (R() - 0.5) * 0.3,
              ];
              if (inside(t, land) && dry([t])) W.trees.push(t);
            }
          }
          break;
        }
        const o: Pt[][] = [];
        split(
          inset(c, () => 0.5),
          26,
          0.35,
          0.3,
          o,
        );
        for (const s of o) if (dry(s) && R() < 0.72) W.houses.push({ p: s, tall: 0, c: Math.floor(R() * 4) });
        if (R() < 0.45 + woods) scatter(3 + Math.round(woods * 9));
        break;
      }
      default:
        lots(era >= 7 ? 5 : 2.8, 0.7, thin, 1, 0.4);
        if (i > N * 0.6) scatter(2);
    }
    if (use !== 'fields') W.trees = W.trees.filter(t => !W.houses.some(o => inside(t, o.p)));
    return W;
  });
  // Bridges need a road to them, and the railway needs a straight line. Houses in the way go.
  const clear = (a: Pt, b: Pt, by: number, cutIn?: number) => {
    for (const w of wards) {
      if (near(w.p, [a, b]) > 22) continue;
      const hit = (o: House) =>
        near(middle(o.p), [a, b]) < by + 0.5 || o.p.some(v => near(v, [a, b]) < by) || crosses(a, b, o.p);
      if (cutIn === undefined) w.houses = w.houses.filter(o => w.use === 'fields' || !hit(o));
      else if (w.i < N && w.i !== halt) for (const o of w.houses) if (hit(o)) o.cut = cutIn;
      w.trees = w.trees.filter(t => near(t, [a, b]) > by + 0.4);
    }
  };
  for (const s of streets) {
    for (let i = 1; i < s.p.length; i++) {
      if (fords.has(link(K(s.p[i - 1]), K(s.p[i])))) clear(s.p[i - 1], s.p[i], 1.25);
      else if (i > 1 && len(s.p[i]) > rad) {
        for (const w of wards) {
          if (w.trees.length) w.trees = w.trees.filter(t => near(t, [s.p[i - 1], s.p[i]]) > 1.6);
        }
      }
    }
  }
  let rail: Plan['rail'] = null;
  if (halt >= 0) {
    const a = pts[halt];
    const way = Math.atan2(a[1], a[0]);
    const out: Pt = at(way, rad + 260);
    const back = sub(a, at(way, 5));
    rail = { p: [back, a, out], y: rings.find(r => r[2] >= 6)?.[0] ?? q.now };
    clear(back, at(way, rad + 6), 0.9, rail.y);
  }
  // The street net, numbered, for whoever walks it.
  const keys = [...nodes.keys()];
  const num = new Map(keys.map((k, i) => [k, i]));
  const net: Corner[] = keys.map(k => {
    const n = nodes.get(k)!;
    const to: Corner['to'] = [];
    for (const v of n.to.keys()) {
      const e = link(k, v);
      const bridge = fords.has(e);
      if (bridge && !main.has(e)) continue;
      const w = sides.get(e)?.w ?? [0];
      const o = nodes.get(v)!.p;
      to.push({
        k: num.get(v)!,
        len: len(sub(o, n.p)),
        ward: bridge ? 0 : Math.max(...w),
        old: Math.min(...w),
        main: main.has(e),
        bridge,
      });
    }
    return { p: n.p, to };
  });
  const piers: Plan['piers'] = [];
  if (sd && q.sail) {
    wards.forEach(w => {
      if (w.use !== 'harbour' && !(w.use === 'wonder' && w.wonder?.kind === 'harbour')) return;
      const u = w.p[0] * -sd[1] + w.p[1] * sd[0];
      for (const o of [-4, 4]) {
        const v = SD + wob(u + o) - 1;
        piers.push({
          p: [sd[0] * v - sd[1] * (u + o), sd[1] * v + sd[0] * (u + o)],
          a: q.sea!,
          n: w.i,
          l: 6 + r2(w.i, 40 + o) * 7,
        });
      }
    });
  }
  const size = (y: number) => {
    if (y < q.founded) return 0;
    let k = 0;
    while (k + 1 < rings.length && rings[k + 1][0] <= y) k++;
    const n = counts[k];
    const nx = rings[k + 1];
    return Math.round(
      nx ? n + ((counts[k + 1] - n) * (y - rings[k][0])) / Math.max(1, nx[0] - rings[k][0]) : n,
    );
  };
  return { in: q, net, rail, wards, walls, streets, bridges, river, rw, shore, piers, r: rad, size };
}
/** How many of its quarters still have people in them. */
export const alive = (q: PlanIn) => (q.dead ? 0 : wardsFor(q.pop));
