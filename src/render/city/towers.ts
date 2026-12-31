// Tall buildings on a frame of steel. They come out of the same style as the houses at their feet: the towers a people
// always built give the outline, their roofs the top, their patterns the front. How much of it shows is the fashion of the
// time, from bare slabs to fronts without an empty hand's breadth.
import type { Look } from '../../game/looks';
import type { Pt } from '../../game/plan';
import type { Genes } from '../../sim/building/shapes';
import { block, cone, drum, faces, grow, sides, wallOf, type Pen, type Side } from './blocks';
import { shapeOf } from './roofs';
import { crownOf } from './roofing';
import { up } from './tilt';
import { css, grain, hex, mix, rgb, shade, type RGB } from './tint';

const LEAF = hex('#7f9c5a');
/** The least room between two lines of a front, in pixels. Anything closer turns grey. */
const FINEST = 2.4;
const FLOOR = 0.42;

type Front = 'ribbons' | 'piers' | 'grid';
const frontOf = (l: Look): Front => {
  if (l.stuff === 'printed' || l.dress < 0.35) return 'ribbons';
  return l.dress > 0.65 ? 'piers' : 'grid';
};
/** Floors and windows on one side of a tall building, and over them what the style likes to put on walls. */
function front(q: Pen, s: Side, h0: number, h1: number, l: Look, salt: number) {
  const { g } = q;
  const wall = wallOf(rgb(l.wall), s);
  const at = (t: number, y: number): Pt =>
    up([s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t], y);
  const strokes = (c: string, wide: number, path: () => void) => {
    g.beginPath();
    path();
    g.strokeStyle = c;
    g.lineWidth = wide;
    g.stroke();
  };
  const across = (y: number) => {
    g.moveTo(...at(0, y));
    g.lineTo(...at(1, y));
  };
  const floor = Math.max(FLOOR, FINEST / q.z);
  const bay = Math.max(0.45, FINEST / q.z);
  const kind = frontOf(l);
  const glass = l.stuff === 'glass';
  const pane = glass
    ? css(shade(wall, 0.45), 0.6)
    : css(shade(wall, -0.55), Math.min(0.75, 0.3 + q.z * 0.05));
  strokes(pane, floor * (glass ? 0.35 : 0.46), () => {
    for (let y = h0 + floor * 0.8; y < h1 - 0.1; y += floor) across(y);
  });
  if (kind !== 'ribbons') {
    const bays = Math.max(2, Math.round(s.long / bay));
    strokes(css(kind === 'piers' ? shade(wall, 0.12) : wall), bay * (kind === 'piers' ? 0.42 : 0.24), () => {
      for (let i = 0; i <= bays; i++) {
        g.moveTo(...at(i / bays, h0));
        g.lineTo(...at(i / bays, h1));
      }
    });
  }
  // A foot of two floors has no room for pictures.
  if (l.dress > 0.2 && h1 - h0 > 1.6) pattern(q, s, h0, h1, l, salt, at, strokes);
}
type At = (t: number, y: number) => Pt;
type Strokes = (c: string, wide: number, path: () => void) => void;
/** What a people carves over its doors, at the size of a street. */
function pattern(q: Pen, s: Side, h0: number, h1: number, l: Look, salt: number, at: At, strokes: Strokes) {
  const { g } = q;
  const hue = rgb(l.second && salt % 2 ? l.second : l.hue);
  const c = css(s.lit ? hue : shade(hue, -0.25), 0.5 + l.dress * 0.45);
  const wide = Math.max(0.07, 1.1 / q.z);
  const high = Math.max(1.3, s.long * 0.9);
  const steps = Math.max(1, Math.round((h1 - h0) / high));
  const step = (h1 - h0) / steps;
  const band = (y: number, t: number, colour = c) => {
    g.beginPath();
    for (const p of [at(0, y), at(1, y), at(1, y + t), at(0, y + t)]) g.lineTo(...p);
    g.closePath();
    g.fillStyle = colour;
    g.fill();
  };
  switch (l.genes.trim) {
    case 'stars':
    case 'knots':
      // Beams that cross, straight for one people and woven for another.
      return strokes(c, wide * 1.4, () => {
        const bend = l.genes.trim === 'knots';
        for (let k = 0; k < steps; k++) {
          const [lo, hi] = [h0 + k * step, h0 + (k + 1) * step];
          for (const [a, b] of [
            [0, 1],
            [1, 0],
          ]) {
            g.moveTo(...at(a, lo));
            if (bend) g.bezierCurveTo(...at(a, hi), ...at(b, lo), ...at(b, hi));
            else g.lineTo(...at(b, hi));
          }
        }
      });
    case 'bands':
      for (let k = 0; k < steps * 2; k++) band(h0 + ((k + 0.5) * step) / 2, FLOOR * 0.55);
      return;
    case 'leaves':
      for (let k = 0; k < steps * 2; k++) {
        band(h0 + ((k + 0.5) * step) / 2, FLOOR * 0.5, css(shade(LEAF, grain(k, salt) * 0.3 - 0.2), 0.95));
      }
      return;
    case 'tiles':
      for (let k = 0; k < steps * 3; k++) {
        for (let i = k % 2; i < 4; i += 2) {
          const y = h0 + (k * step) / 3;
          g.beginPath();
          for (const p of [
            at(i / 4, y),
            at((i + 1) / 4, y),
            at((i + 1) / 4, y + step / 3),
            at(i / 4, y + step / 3),
          ]) {
            g.lineTo(...p);
          }
          g.closePath();
          g.fillStyle = css(s.lit ? hue : shade(hue, -0.25), 0.2 + l.dress * 0.35);
          g.fill();
        }
      }
      return;
    case 'letters':
      // A name down the corner, readable from the next town.
      return strokes(c, wide * 2, () => {
        for (let y = h0 + 0.3; y < h1 - 0.3; y += 0.5) {
          const t = grain(y * 10, salt);
          g.moveTo(...at(0.1, y));
          g.lineTo(...at(0.16 + t * 0.14, y + 0.25));
        }
      });
    case 'faces':
    case 'beasts': {
      const r = Math.min(0.5, s.long * 0.28);
      const [x, y] = at(0.5, h1 - r * 1.8);
      return strokes(c, wide * 1.6, () => {
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, 7);
        if (l.genes.trim === 'faces') {
          for (const k of [-0.4, 0.4]) {
            g.moveTo(x + k * r, y - r * 0.35);
            g.lineTo(x + k * r, y);
          }
          g.moveTo(x - r * 0.4, y + r * 0.45);
          g.lineTo(x + r * 0.4, y + r * 0.45);
        }
        g.moveTo(...at(0, h1 - r * 3.4));
        g.lineTo(...at(1, h1 - r * 3.4));
      });
    }
    default:
  }
}
interface Part {
  p: Pt[];
  h0: number;
  h1: number;
}
/** The storeys of a tower from the ground up, by the kind of tower that the style always built. */
function outline(p: Pt[], high: number, kind: Genes['tower']): Part[] {
  const part = (k: number, from: number, to: number): Part => ({
    p: grow(p, k),
    h0: from * high,
    h1: to * high,
  });
  switch (kind) {
    case 'square':
      return [part(1, 0, 0.45), part(0.8, 0.45, 0.78), part(0.58, 0.78, 1.05)];
    case 'needle':
      return [part(1, 0, 0.14), part(0.52, 0.14, 1.3)];
    case 'spire':
      return [part(1, 0, 0.3), part(0.84, 0.3, 0.6), part(0.66, 0.6, 0.88), part(0.46, 0.88, 1.12)];
    default:
      return [part(1, 0, 0.9)];
  }
}
const middleOf = (p: Pt[]) => shapeOf({ p, tall: 1, c: 0 });

/** One tall building. `r` is its own number from 0 to 1, `roof` the colour of what covers it. */
export function tower(q: Pen, p: Pt[], high: number, l: Look, roof: RGB, r: number) {
  const wall = shade(rgb(l.wall), (r - 0.5) * 0.18);
  const mine: Look = { ...l, wall: (wall[0] << 16) | (wall[1] << 8) | wall[2] };
  const salt = Math.floor(r * 97);
  // Not every builder wants to be noticed.
  const kind = r > 0.84 ? 'none' : l.genes.tower;
  const crowned = r < 0.4 + l.dress * 0.5;
  const top = crowned ? l.genes.roof : 'flat';
  const raise = (x: Part) => {
    block(q, x.p, x.h0, x.h1, wall, shade(wall, 0.1));
    if (q.z >= 2.2) for (const s of sides(x.p)) front(q, s, x.h0, x.h1, mine, salt);
  };
  if (kind === 'stub') return roundTower(q, p, high, mine, roof, crowned);
  if (kind === 'horns') return twins(q, p, high, roof, top, wall, raise);
  if (kind === 'storeys') return eaves(q, p, high, roof, wall, raise);
  const parts = outline(p, high, kind);
  parts.forEach(raise);
  const last = parts[parts.length - 1];
  const end = crownOf(q, last.p, last.h1, top, roof, wall);
  if (kind === 'spire' || kind === 'needle') {
    cone(q, middleOf(last.p).m, 0.16, end - 0.1, high * 0.22, shade(roof, -0.2));
  }
}
function roundTower(q: Pen, p: Pt[], high: number, l: Look, roof: RGB, crowned: boolean) {
  const f = middleOf(p);
  const r = Math.min(f.wide, f.long) * 0.52;
  const wall = rgb(l.wall);
  const hue = rgb(l.second ?? l.hue);
  const floor = Math.max(FLOOR * 2, 5 / q.z);
  drum(q, f.m, r, 0, high, wall, r * 0.94);
  q.g.save();
  q.g.lineCap = 'butt';
  for (let y = floor; y < high - 0.1; y += floor) {
    const [x, y0] = up(f.m, y);
    q.g.beginPath();
    q.g.ellipse(x, y0, r * 0.97, r * 0.54, 0, 0.05, Math.PI - 0.05);
    q.g.lineWidth = floor * 0.36;
    const coloured = l.dress > 0.3 && Math.round(y / floor) % 4 === 0;
    q.g.strokeStyle = coloured ? css(hue, 0.85) : css(shade(wall, l.stuff === 'glass' ? 0.4 : -0.5), 0.6);
    q.g.stroke();
  }
  q.g.restore();
  const lid = middleOf(p).m;
  const k = r / 1.42;
  const around: Pt[] = [
    [lid[0] - k, lid[1] - k],
    [lid[0] + k, lid[1] - k],
    [lid[0] + k, lid[1] + k],
    [lid[0] - k, lid[1] + k],
  ];
  if (crowned && l.genes.roof !== 'flat') crownOf(q, around, high, l.genes.roof, roof, wall);
  else drum(q, f.m, r * 0.7, high, high + 0.35, shade(wall, -0.1));
}
/** Two towers on one foot. */
function twins(
  q: Pen,
  p: Pt[],
  high: number,
  roof: RGB,
  top: Genes['roof'],
  wall: RGB,
  raise: (x: Part) => void,
) {
  const f = middleOf(p);
  const off = f.long * 0.27;
  raise({ p, h0: 0, h1: high * 0.18 });
  const spots = [-1, 1]
    .map((k): Pt => [f.m[0] + f.u[0] * off * k, f.m[1] + f.u[1] * off * k])
    .sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  spots.forEach((m, k) => {
    const half = Math.min(f.long * 0.2, f.wide * 0.38);
    const v: Pt = [-f.u[1], f.u[0]];
    const shaft = (
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as Pt[]
    ).map(([a, b]): Pt => [m[0] + (f.u[0] * a + v[0] * b) * half, m[1] + (f.u[1] * a + v[1] * b) * half]);
    const h1 = high * (k ? 1.12 : 1.2);
    raise({ p: shaft, h0: high * 0.18, h1 });
    crownOf(q, shaft, h1, top, roof, wall);
  });
}
/** Many roofs, one above the other, as if houses had been stacked. */
function eaves(q: Pen, p: Pt[], high: number, roof: RGB, wall: RGB, raise: (x: Part) => void) {
  const n = Math.max(2, Math.min(7, Math.round(high / 2.2)));
  const each = high / n;
  for (let k = 0; k < n; k++) {
    const body = grow(p, 0.94 - k * 0.07);
    raise({ p: body, h0: k * each, h1: (k + 1) * each });
    if (k === n - 1) {
      crownOf(q, body, high, 'curled', roof, wall);
      continue;
    }
    const rim = grow(body, 1.24);
    const lid = (k + 1) * each;
    faces(
      q,
      rim.map((a, i) => {
        const j = (i + 1) % rim.length;
        return { p: [a, rim[j], body[j], body[i]], h: [lid - 0.22, lid - 0.22, lid + 0.18, lid + 0.18] };
      }),
      mix(roof, wall, 0.1),
    );
  }
}
