// Houses and great buildings of the slanted view, put together from the parts of a style: its roof, its doors, its towers
// and what it puts on its walls. The parts are listed in sim/building/shapes.ts.
import type { Look } from '../../game/looks';
import type { Pt } from '../../game/plan';
import type { Genes } from '../../sim/building/shapes';
import { STUFF } from '../../sim/building/stuff';
import {
  block,
  cone,
  dome,
  drum,
  faces,
  grow,
  onion,
  sides,
  square,
  wallOf,
  type Pen,
  type Side,
} from './blocks';
import { shapeOf, trace } from './roofs';
import { up } from './tilt';
import { css, grain, hex, mix, rgb, shade, type RGB } from './tint';

type Roof = Genes['roof'];
const framed = (l: Look) => !!STUFF[l.stuff]?.frame;
const LEAF = hex('#7f9c5a');
const ink = (q: Pen, c: string, w: number) => {
  q.g.strokeStyle = c;
  q.g.lineWidth = Math.max(0.03, w / q.z);
};
/** What a roof is covered with, by the walls below it and the colour the style likes. */
export function cover(l: Look, clay: RGB): RGB {
  // Where two peoples built together, the roof came from the second one.
  const hue = rgb(l.second ?? l.hue);
  switch (l.stuff) {
    case 'hide':
    case 'mud':
      return shade(rgb(l.wall), 0.12);
    case 'reed':
      return hex('#c2a75c');
    case 'wood':
      return mix(hex('#8a7048'), hue, 0.22);
    case 'living':
      return LEAF;
    case 'crystal':
      return shade(rgb(l.wall), 0.25);
    case 'glass':
      return mix(hex('#aebfc4'), hue, 0.42);
    case 'concrete':
      return mix(hex('#c9c7be'), hue, 0.38);
    case 'pressed':
      return mix(hex('#a98a5e'), hue, 0.4);
    case 'printed':
      return mix(hex('#d9bd94'), hue, 0.3);
    default:
      return mix(clay, hue, 0.45);
  }
}
/** Common houses keep to roofs that keep the rain out. The rest is for those who want to be looked at. */
export function plainRoof(l: Look, dry: boolean, r: number): Roof {
  const g = l.genes.roof;
  // Steel does not care what is on top of it, so the old roof comes back only where people want to be seen with it.
  if (framed(l)) return r < 0.12 + l.dress * 0.6 ? g : l.era >= 9 && r > 0.72 ? 'garden' : 'flat';
  if (l.stuff === 'crystal') return 'shard';
  if (l.stuff === 'living') return 'garden';
  if (l.stuff === 'reed' || l.stuff === 'hide') return 'cone';
  if (['flat', 'steep', 'gable', 'curled', 'cone'].includes(g) && r < 0.85) return g;
  if (r > 0.82 - l.dress * 0.4) return g;
  return dry ? 'flat' : 'gable';
}
const line = (p: Pt[]) => {
  const f = shapeOf({ p, tall: 1, c: 0 });
  return { f, v: [-f.u[1], f.u[0]] as Pt };
};
/** Puts a roof of any kind on four walls. `h` is where the walls end. Says how high the top is. */
export function crownOf(q: Pen, p: Pt[], h: number, kind: Roof, c: RGB, walls: RGB): number {
  const { f, v } = line(p);
  const w = Math.max(0.3, f.wide / 2);
  switch (kind) {
    case 'flat': {
      block(q, p, h, h + 0.16, walls, shade(walls, -0.1));
      const inner = grow(p, 0.86);
      trace(
        q.g,
        inner.map(x => up(x, h + 0.08)),
      );
      q.g.fillStyle = css(shade(c, 0.1));
      q.g.fill();
      return h + 0.16;
    }
    case 'dome':
    case 'onion': {
      const r = Math.min(w, f.long / 2) * 0.82;
      block(q, p, h, h + 0.12, walls);
      drum(q, f.m, r, h + 0.1, h + 0.1 + r * 0.35, shade(walls, 0.05));
      if (kind === 'dome') dome(q, f.m, r, h + 0.1 + r * 0.35, c);
      else onion(q, f.m, r * 0.85, h + 0.1 + r * 0.35, c);
      return h + r * 1.6;
    }
    case 'cone': {
      const r = Math.min(w, f.long / 2) * 1.12;
      cone(q, f.m, r, h, r * 1.35, c);
      return h + r * 1.35;
    }
    case 'steps': {
      let y = h;
      for (let k = 1; k < 4; k++) {
        const s = grow(p, 1 - k * 0.22);
        block(q, s, y, y + 0.42, k & 1 ? walls : shade(walls, -0.06));
        y += 0.42;
      }
      return y;
    }
    case 'garden': {
      block(q, p, h, h + 0.14, walls, LEAF);
      const n = 3 + Math.round(f.size / 3);
      for (let k = 0; k < Math.min(9, n); k++) {
        const a = grain(f.m[0] * 3 + k, 2) - 0.5;
        const b = grain(f.m[1] * 3 + k, 5) - 0.5;
        const m: Pt = [
          f.m[0] + f.u[0] * a * f.long * 0.7 + v[0] * b * f.wide * 0.7,
          f.m[1] + f.u[1] * a * f.long * 0.7 + v[1] * b * f.wide * 0.7,
        ];
        const [x, y] = up(m, h + 0.25);
        q.g.beginPath();
        q.g.arc(x, y, 0.2 + 0.2 * grain(k, f.m[0]), 0, 7);
        q.g.fillStyle = css(shade(LEAF, (grain(k, 3) - 0.6) * 0.5));
        q.g.fill();
      }
      return h + 0.5;
    }
    case 'shard': {
      const high = w * 1.7;
      const t: Pt = [f.m[0] + f.u[0] * f.long * 0.12, f.m[1] + f.u[1] * f.long * 0.12];
      faces(
        q,
        p.map((a, i) => ({ p: [a, p[(i + 1) % p.length], t], h: [h, h, h + high] })),
        c,
      );
      return h + high;
    }
    default:
      return pitched(q, p, h, kind, c, walls);
  }
}
/** Roofs with a ridge: plain, steep, or wide with corners that turn up. */
function pitched(q: Pen, p: Pt[], h: number, kind: Roof, c: RGB, walls: RGB): number {
  const { f } = line(p);
  const w = f.wide / 2;
  if (p.length !== 4 || kind === 'curled') {
    const high = w * (kind === 'steep' ? 1.5 : kind === 'curled' ? 0.95 : 0.75);
    const wide = kind === 'curled' ? 1.26 : 1.08;
    const [a, b] = f.ridge;
    const edge = grow(p, wide, f.m);
    const top = (x: Pt): Pt => {
      const da = (x[0] - a[0]) ** 2 + (x[1] - a[1]) ** 2;
      const db = (x[0] - b[0]) ** 2 + (x[1] - b[1]) ** 2;
      return da < db ? a : b;
    };
    const lift = kind === 'curled' ? h + 0.1 * w : h - 0.04;
    faces(
      q,
      edge.map((x, i) => {
        const y = edge[(i + 1) % edge.length];
        const [s, t] = [top(x), top(y)];
        return s === t
          ? { p: [x, y, s], h: [lift, lift, h + high] }
          : { p: [x, y, t, s], h: [lift, lift, h + high, h + high] };
      }),
      c,
    );
    if (kind === 'curled' && f.size > 7) {
      const m = grow(p, 0.5, f.m);
      block(q, m, h + high * 0.6, h + high + 0.5, walls, null);
      return pitched(q, grow(p, 0.56, f.m), h + high + 0.45, 'curled', c, walls);
    }
    return h + high;
  }
  // A plain ridge from gable to gable.
  let k = 0;
  let long = 0;
  for (let i = 0; i < 4; i++) {
    const d = Math.hypot(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1]);
    if (d > long) {
      long = d;
      k = i;
    }
  }
  const c4 = [0, 1, 2, 3].map(i => p[(k + i) % 4]);
  const half = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const r1 = half(c4[1], c4[2]);
  const r2 = half(c4[3], c4[0]);
  const high = w * (kind === 'steep' ? 1.75 : 0.95);
  const o = h - 0.03;
  for (const s of sides(p)) {
    for (const [a, b, r] of [
      [c4[1], c4[2], r1],
      [c4[3], c4[0], r2],
    ]) {
      if ((s.a !== a || s.b !== b) && (s.a !== b || s.b !== a)) continue;
      trace(q.g, [up(a, h), up(b, h), up(r, h + high)]);
      q.g.fillStyle = css(wallOf(walls, s));
      q.g.fill();
    }
  }
  faces(
    q,
    [
      { p: [c4[0], c4[1], r1, r2], h: [o, o, h + high, h + high] },
      { p: [c4[2], c4[3], r2, r1], h: [o, o, h + high, h + high] },
    ],
    c,
  );
  return h + high;
}
/** One opening in a wall. x runs along the wall, both in units. */
function hole(q: Pen, s: Side, x: number, w: number, y0: number, y1: number, kind: Genes['door'], c: string) {
  const at = (t: number, h: number): Pt => {
    const k = t / s.long;
    return up([s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k], h);
  };
  const { g } = q;
  const spring = kind === 'beam' || kind === 'slant' ? y1 : y1 - Math.min(w * 0.6, (y1 - y0) * 0.5);
  const lean = kind === 'slant' ? w * 0.14 : kind === 'horseshoe' ? -w * 0.12 : 0;
  g.beginPath();
  g.moveTo(...at(x - w / 2, y0));
  g.lineTo(...at(x - w / 2 + lean, spring));
  const top = at(x, y1 + (kind === 'pointed' ? w * 0.25 : 0));
  if (kind === 'beam' || kind === 'slant') g.lineTo(...at(x + w / 2 - lean, y1));
  else if (kind === 'pointed') {
    g.quadraticCurveTo(...at(x - w / 2, y1), ...top);
    g.quadraticCurveTo(...at(x + w / 2, y1), ...at(x + w / 2, spring));
  } else {
    const k = kind === 'horseshoe' ? 0.75 : 0.5;
    g.bezierCurveTo(...at(x - w * k, y1), ...at(x - w * 0.2, y1 + 0.02), ...top);
    g.bezierCurveTo(...at(x + w * 0.2, y1 + 0.02), ...at(x + w * k, y1), ...at(x + w / 2 - lean, spring));
  }
  g.lineTo(...at(x + w / 2, y0));
  g.closePath();
  g.fillStyle = c;
  g.fill();
}
/** Doors, windows, beams and what is painted or carved between them. */
export function dressed(q: Pen, p: Pt[], h: number, l: Look, r: number, great = false) {
  if (q.z < 5) return;
  const { g } = q;
  const wall = rgb(l.wall);
  const hue = rgb(l.hue);
  const kind = l.genes.door;
  const all = sides(p);
  all.forEach((s, n) => {
    const line = (y: number) => {
      g.moveTo(...up(s.a, y));
      g.lineTo(...up(s.b, y));
    };
    const at = (t: number, y: number) =>
      up([s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t], y);
    if (framed(l)) {
      // Floors of windows.
      g.beginPath();
      for (let y = 0.45; y < h - 0.1; y += 0.42) line(y);
      ink(q, l.stuff === 'glass' ? 'rgba(235,246,250,.55)' : 'rgba(40,56,66,.62)', 0.17 * q.z);
      g.stroke();
      g.beginPath();
      const k = Math.max(2, Math.round(s.long / 0.45));
      for (let i = 1; i < k; i++) {
        g.moveTo(...at(i / k, 0.1));
        g.lineTo(...at(i / k, h - 0.05));
      }
      ink(q, css(wallOf(wall, s)), 0.1 * q.z);
      g.stroke();
      if (l.genes.trim !== 'plain' && r < l.dress) trim(q, s, h, l.genes.trim, hue, at);
      return;
    }
    if (l.stuff === 'wood' && q.z > 7) {
      g.beginPath();
      line(0.05);
      line(h - 0.05);
      const k = Math.max(1, Math.round(s.long / 0.9));
      for (let i = 0; i <= k; i++) {
        g.moveTo(...at(i / k, 0));
        g.lineTo(...at(i / k, h));
      }
      ink(q, css(shade(wall, -0.5), 0.8), 0.07 * q.z);
      g.stroke();
    } else if ((l.stuff === 'brick' || l.stuff === 'stone' || l.stuff === 'coral') && q.z > 9) {
      g.beginPath();
      for (let y = 0.16; y < h; y += 0.16) line(y);
      ink(q, css(shade(wall, -0.3), 0.35), 0.5);
      g.stroke();
    }
    if (l.genes.trim !== 'plain' && (great ? l.dress > 0.1 : r < 0.1 + l.dress)) {
      trim(q, s, h, l.genes.trim, l.second && n % 2 ? rgb(l.second) : hue, at);
    }
    // From the Renaissance on, floors are marked on the outside by whoever can pay a mason.
    if (l.era >= 5 && l.dress > 0.35 && q.z > 7) {
      g.beginPath();
      for (let y = 0.85; y < h - 0.3; y += 0.85) line(y);
      ink(q, css(shade(wall, 0.4), 0.9), 0.06 * q.z);
      g.stroke();
    }
    const dark = css(shade(wall, -0.72));
    // Glass was dear for a long time. Old houses look out through a slit.
    const pane = 0.14 + 0.02 * Math.min(7, l.era);
    const k = Math.max(1, Math.floor(s.long / (great ? 1 : l.era < 2 ? 1.5 : l.era < 5 ? 0.95 : 0.75)));
    const floors = Math.max(1, Math.floor(h / 0.85));
    for (let fl = 0; fl < floors; fl++) {
      for (let i = 0; i < k; i++) {
        const x = ((i + 0.5) / k) * s.long;
        const door = !fl && i === k >> 1 && n === 0;
        const y = fl * (h / floors);
        if (l.genes.plan === 'court' && !fl && !door && !great) continue;
        if (door) hole(q, s, x, 0.4, 0, Math.min(h * 0.72, 0.72), kind, css(shade(hue, -0.35)));
        else hole(q, s, x, pane, y + 0.34, y + 0.4 + pane * 1.25, kind, dark);
      }
    }
  });
}
/** What a style puts on its walls, in a band under the roof. */
function trim(q: Pen, s: Side, h: number, kind: Genes['trim'], hue: RGB, at: (t: number, y: number) => Pt) {
  const { g } = q;
  const b = Math.min(0.2, h * 0.16);
  const top = h - 0.04;
  g.fillStyle = css(s.lit ? hue : shade(hue, -0.25), kind === 'bands' || kind === 'tiles' ? 0.95 : 0.7);
  trace(g, [at(0, top - b), at(1, top - b), at(1, top), at(0, top)]);
  g.fill();
  if (kind === 'bands') {
    trace(g, [at(0, top - b * 2.6), at(1, top - b * 2.6), at(1, top - b * 1.9), at(0, top - b * 1.9)]);
    g.fill();
    return;
  }
  if (q.z < 9) return;
  const n = Math.max(3, Math.round(s.long / (b * 1.5)));
  ink(q, 'rgba(252,244,222,.9)', 0.9);
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n;
    const d = 0.5 / n;
    const [lo, mid, hi] = [top - b, top - b / 2, top];
    if (kind === 'stars' || kind === 'tiles') {
      g.moveTo(...at(x - d, mid));
      g.lineTo(...at(x, hi));
      g.lineTo(...at(x + d, mid));
      g.lineTo(...at(x, lo));
      g.closePath();
    } else if (kind === 'knots') {
      g.moveTo(...at(x - d, lo));
      g.quadraticCurveTo(...at(x, hi + b), ...at(x + d, lo));
      g.moveTo(...at(x - d, hi));
      g.quadraticCurveTo(...at(x, lo - b), ...at(x + d, hi));
    } else if (kind === 'leaves') {
      g.moveTo(...at(x - d, lo));
      g.quadraticCurveTo(...at(x - d, hi), ...at(x + d, hi));
      g.quadraticCurveTo(...at(x + d * 0.6, lo), ...at(x - d, lo));
    } else if (kind === 'letters') {
      const r = grain(i, s.long * 10);
      g.moveTo(...at(x - d * 0.5, lo + b * 0.2));
      g.lineTo(...at(x - d * 0.5 + d * r, hi - b * 0.2));
      if (r > 0.4) g.lineTo(...at(x + d * 0.6, lo + b * 0.4));
    } else {
      const [cx, cy] = at(x, mid);
      g.moveTo(cx + b * 0.3, cy);
      g.arc(cx, cy, b * 0.3, 0, 7);
      if (kind === 'beasts') {
        g.moveTo(...at(x + d * 0.5, mid));
        g.lineTo(...at(x + d, hi));
      }
    }
  }
  g.stroke();
}
/** The tower a style likes, for a corner of something important. */
export function towerOf(q: Pen, m: Pt, r: number, h: number, l: Look, c: RGB) {
  const wall = rgb(l.wall);
  const lid = (p: Pt[], y: number, k = l.genes.roof) =>
    crownOf(q, p, y, k === 'garden' ? 'dome' : k, c, wall);
  switch (l.genes.tower) {
    case 'none':
      return;
    case 'needle': {
      drum(q, m, r * 0.5, 0, h * 1.25, wall, r * 0.38);
      drum(q, m, r * 0.72, h * 1.05, h * 1.05 + 0.14, rgb(l.hue));
      drum(q, m, r * 0.34, h * 1.19, h * 1.42, wall);
      cone(q, m, r * 0.42, h * 1.42, r * 1.3, c);
      return;
    }
    case 'storeys': {
      let y = 0;
      const n = Math.max(2, Math.round(h / 1.3));
      for (let k = 0; k < n; k++) {
        const s = square(m, r * (1 - k * 0.13));
        block(q, s, y, y + h / n, wall, null);
        dressed(q, s, h / n, l, 0);
        const e = grow(s, 1.45);
        faces(
          q,
          e.map((a, i) => ({ p: [a, e[(i + 1) % 4], m], h: [y + h / n, y + h / n, y + h / n + r * 0.9] })),
          c,
        );
        y += h / n;
      }
      return;
    }
    case 'spire': {
      const s = square(m, r * 0.8);
      block(q, s, 0, h, wall);
      faces(
        q,
        s.map((a, i) => ({ p: [a, s[(i + 1) % 4], m], h: [h, h, h + r * 4] })),
        c,
      );
      return;
    }
    case 'stub':
      drum(q, m, r * 1.15, 0, h * 0.8, wall, r * 1.02);
      drum(q, m, r * 1.2, h * 0.8, h * 0.8 + 0.28, shade(wall, 0.06));
      return;
    case 'horns':
      for (const k of [-1, 1]) {
        cone(
          q,
          [m[0] + k * r * 0.7, m[1] - k * r * 0.7],
          r * 0.6,
          0,
          h * 1.5,
          k < 0 ? wall : shade(wall, -0.08),
        );
      }
      return;
    default: {
      const s = square(m, r * 0.85);
      block(q, s, 0, h, wall);
      lid(s, h);
    }
  }
}
