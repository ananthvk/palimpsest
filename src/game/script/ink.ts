// Turns strokes into one filled outline, as the tool would leave them.
import type { Rules } from '../../sim/surfaces';
import { closed, lengthOf, trace } from './bend';
import type { Pt, Stroke } from './pictures';

const TURN = Math.PI * 2;
/** Collects closed shapes. Every piece winds the same way, or they would cut holes in each other. */
class Outline {
  d = '';
  poly(p: Pt[]) {
    let area = 0;
    p.forEach(([x, y], i) => {
      const [u, v] = p[(i + 1) % p.length];
      area += x * v - u * y;
    });
    const q = area < 0 ? [...p].reverse() : p;
    this.d += `M${q.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join('L')}Z`;
  }
  dot(x: number, y: number, r: number, sides = 10, rx = r) {
    this.poly(
      Array.from({ length: sides }, (_, i) => {
        const a = (i / sides) * TURN;
        return [x + Math.cos(a) * rx, y + Math.sin(a) * r] as Pt;
      }),
    );
  }
  /** A straight piece whose half width goes from p to q. */
  bar([x, y]: Pt, [u, v]: Pt, p: number, q: number) {
    const n = Math.hypot(u - x, v - y) || 1e-6;
    const [nx, ny] = [-(v - y) / n, (u - x) / n];
    this.poly([
      [x + nx * p, y + ny * p],
      [x - nx * p, y - ny * p],
      [u - nx * q, v - ny * q],
      [u + nx * q, v + ny * q],
    ]);
  }
}
/** A dent pressed in clay: a broad head and a tail that fades. */
function wedge(o: Outline, a: Pt, b: Pt) {
  const [x, y] = a;
  const [u, v] = b;
  const n = Math.hypot(u - x, v - y) || 1e-6;
  const [nx, ny] = [-(v - y) / n, (u - x) / n];
  const k = Math.min(0.13, 0.07 + n * 0.07);
  const back = 0.04;
  o.poly([
    [x + nx * k - (u - x) * back, y + ny * k - (v - y) * back],
    [x - nx * k - (u - x) * back, y - ny * k - (v - y) * back],
    [u, v],
  ]);
  o.bar(a, b, 0.03, 0.022);
}
/** A nib held at one angle: thin one way and broad the other. */
function nib(o: Outline, p: Pt[], r: Rules) {
  const k = r.weight * 1.15;
  const thin = 1 - r.contrast;
  const [dx, dy] = [k * 0.8, -k * 0.6];
  for (let i = 1; i < p.length; i++) {
    const [x, y] = p[i - 1];
    const [u, v] = p[i];
    o.poly([
      [x - dx, y - dy],
      [x + dx, y + dy],
      [u + dx, v + dy],
      [u - dx, v - dy],
    ]);
    o.bar(p[i - 1], p[i], k * thin * 0.7, k * thin * 0.7);
  }
}
/** A line whose width is asked for at each point along it. */
function line(o: Outline, p: Pt[], width: (along: number) => number, blunt = false) {
  const n = p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0) || 1;
  let at = 0;
  for (let i = 1; i < p.length; i++) {
    const step = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const [a, b] = [width(at / n), width((at + step) / n)];
    o.bar(p[i - 1], p[i], a, b);
    if (!blunt || i > 1) o.dot(p[i - 1][0], p[i - 1][1], a, 8);
    at += step;
    if (!blunt && i === p.length - 1) o.dot(p[i][0], p[i][1], b, 8);
  }
}
/** The small cross cut a mason ends a stroke with, so that the edge does not crumble. */
function foot(o: Outline, end: Pt, from: Pt, size: number, w: number) {
  const n = Math.hypot(end[0] - from[0], end[1] - from[1]) || 1e-6;
  const [ux, uy] = [(end[0] - from[0]) / n, (end[1] - from[1]) / n];
  // Feet stand level on uprights and slopes, and upright on level strokes.
  const [fx, fy] = Math.abs(uy) > 0.4 ? [1, 0] : [0, 1];
  const [bx, by] = [end[0] - ux * size * 0.9, end[1] - uy * size * 0.9];
  o.poly([
    [end[0] - fx * size, end[1] - fy * size],
    [end[0] + fx * size, end[1] + fy * size],
    [bx + fx * w * 1.05, by + fy * w * 1.05],
    [bx - fx * w * 1.05, by - fy * w * 1.05],
  ]);
}
const DOT = 0.115;
/** Points of light on a grid: a stroke is every square it touches. */
function pixels(o: Outline, a: Pt[][]) {
  const on = new Set<string>();
  for (const p of a) {
    for (let i = 1; i < p.length; i++) {
      const n = Math.max(
        1,
        Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / (DOT * 0.5)),
      );
      for (let k = 0; k <= n; k++) {
        const at = (q: 0 | 1) => Math.round((p[i - 1][q] + ((p[i][q] - p[i - 1][q]) * k) / n) / DOT);
        on.add(`${at(0)},${at(1)}`);
      }
    }
  }
  const h = DOT * 0.44;
  for (const s of on) {
    const [x, y] = s.split(',').map(v => +v * DOT);
    o.poly([
      [x - h, y - h],
      [x + h, y - h],
      [x + h, y + h],
      [x - h, y + h],
    ]);
  }
}
export function ink(a: Stroke[], r: Rules): string {
  const o = new Outline();
  const w = r.weight;
  if (r.tool === 'dots') {
    pixels(
      o,
      a.map(s => trace(s)),
    );
    return o.d;
  }
  for (const s of a) {
    const p = trace(s, r.tool === 'trail' ? 3 : 6);
    const shut = closed(s);
    switch (r.tool) {
      case 'press':
        for (let i = 1; i < p.length; i++) wedge(o, p[i - 1], p[i]);
        break;
      case 'pen':
      case 'quill':
        nib(o, p, r);
        break;
      case 'brush':
        line(
          o,
          p,
          t => w * (0.35 + 0.65 * Math.min(1, t * 8 + 0.45) * (shut ? 1 : Math.pow(1 - t * 0.94, 0.55))),
        );
        break;
      case 'blade':
        line(o, p, t => w * (shut ? 0.8 : 0.35 + 0.65 * Math.min(1, Math.min(t, 1 - t) * 6)), true);
        break;
      case 'knot':
        // Rings are knots, everything else is cord.
        if (shut) {
          const [cx, y0] = p[0];
          const ry = Math.max(...p.map(q => q[1])) - y0;
          o.dot(cx, y0 + ry / 2, ry / 2, 10, ry * 0.62);
        } else line(o, p, () => 0.032);
        break;
      case 'light':
        line(o, p, () => w);
        for (const [x, y] of shut ? [] : [p[0], p[p.length - 1]]) o.dot(x, y, 0.062, 4);
        break;
      case 'trail':
        p.forEach(([x, y], i) => o.dot(x, y, w * (0.6 + 0.6 * (i % 2)), 7));
        break;
      case 'chisel':
      case 'type': {
        const [thick, thin] = [w, w * (1 - r.contrast)];
        for (let i = 1; i < p.length; i++) {
          const n = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) || 1e-6;
          const k = thin + (thick - thin) * Math.abs((p[i][1] - p[i - 1][1]) / n);
          o.bar(p[i - 1], p[i], k, k);
          if (i > 1 || shut) o.dot(p[i - 1][0], p[i - 1][1], k, 8);
        }
        if (r.serif && !shut && lengthOf(s) > 0.3) {
          foot(o, p[0], p[1], 0.085 + r.serif * 0.035, thin);
          foot(o, p[p.length - 1], p[p.length - 2], 0.085 + r.serif * 0.035, thin);
        }
        break;
      }
      default:
        line(o, p, () => w);
    }
  }
  return o.d;
}
