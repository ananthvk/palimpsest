// Simple bodies for the slanted view: blocks, drums, domes, cones, steps. Everything a town is built of is put together
// from these. All sizes are in units of the plan.
import type { Pt } from '../../game/plan';
import { FLAT, up } from './tilt';
import { trace, type G2 } from './roofs';
import { css, shade, type RGB } from './tint';

export interface Pen {
  g: G2;
  /** Pixels to a unit, which decides how much is worth drawing. */ z: number;
}
const middle = (p: Pt[]): Pt => {
  let x = 0;
  let y = 0;
  for (const q of p) {
    x += q[0];
    y += q[1];
  }
  return [x / p.length, y / p.length];
};
export const grow = (p: Pt[], k: number, m = middle(p)): Pt[] =>
  p.map(q => [m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k]);
export const square = (m: Pt, r: number, a = 0): Pt[] =>
  [0, 1, 2, 3].map(i => {
    const t = a + 0.7854 + i * 1.5708;
    return [m[0] + Math.cos(t) * r * 1.414, m[1] + Math.sin(t) * r * 1.414];
  });
function fill(q: Pen, p: Pt[], c: RGB, ink = true) {
  const { g } = q;
  trace(g, p);
  g.fillStyle = css(c);
  g.fill();
  if (!ink || q.z < 2) return;
  g.lineWidth = Math.max(0.03, 0.6 / q.z);
  g.strokeStyle = css(shade(c, -0.6), 0.75);
  g.stroke();
}
export interface Side {
  a: Pt;
  b: Pt;
  long: number;
  /** 1 for the lit side. */ lit: number;
}
/** The sides of a block that one can see, for windows and doors. */
export function sides(p: Pt[]): Side[] {
  const m = middle(p);
  const o: Side[] = [];
  for (let i = 0; i < p.length; i++) {
    const [a, b] = [p[i], p[(i + 1) % p.length]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
    let nx = (b[1] - a[1]) / long;
    let ny = (a[0] - b[0]) / long;
    if (nx * ((a[0] + b[0]) / 2 - m[0]) + ny * ((a[1] + b[1]) / 2 - m[1]) < 0) {
      nx = -nx;
      ny = -ny;
    }
    if (nx + ny <= 0.01) continue;
    const left = up(a)[0] < up(b)[0];
    o.push({ a: left ? a : b, b: left ? b : a, long, lit: ny > nx ? 1 : 0 });
  }
  return o;
}
export const wallOf = (c: RGB, s: Side) => shade(c, s.lit ? 0.04 : -0.24);
/** Walls from `h0` up to `h1`, and a flat top. */
export function block(q: Pen, p: Pt[], h0: number, h1: number, c: RGB, top: RGB | null = shade(c, 0.2)) {
  for (const s of sides(p)) fill(q, [up(s.a, h0), up(s.b, h0), up(s.b, h1), up(s.a, h1)], wallOf(c, s));
  if (top) {
    fill(
      q,
      p.map(x => up(x, h1)),
      top,
    );
  }
}
/** A roof with a ridge: every corner of a face says how high it is. */
export function faces(q: Pen, all: { p: Pt[]; h: number[] }[], c: RGB) {
  const deep = (f: Pt[]) => f.reduce((a, x) => a + x[0] + x[1], 0) / f.length;
  for (const f of [...all].sort((a, b) => deep(a.p) - deep(b.p))) {
    const m = middle(f.p);
    // Where the low edge lies from the high one tells which way it looks.
    let lo: Pt = m;
    let hi: Pt = m;
    f.p.forEach((x, i) => {
      if (f.h[i] <= Math.min(...f.h) + 1e-6) lo = [(lo[0] + x[0]) / 2, (lo[1] + x[1]) / 2];
      if (f.h[i] >= Math.max(...f.h) - 1e-6) hi = [(hi[0] + x[0]) / 2, (hi[1] + x[1]) / 2];
    });
    const l = Math.hypot(lo[0] - hi[0], lo[1] - hi[1]) || 1;
    const lit = ((lo[1] - hi[1]) * 0.55 - (lo[0] - hi[0]) * 0.75) / l;
    fill(
      q,
      f.p.map((x, i) => up(x, f.h[i])),
      shade(c, lit * 0.2),
    );
  }
}
const across = (g: G2, x: number, r: number, c: RGB, up = 0.22) => {
  const k = g.createLinearGradient(x - r, 0, x + r, 0);
  k.addColorStop(0, css(shade(c, up)));
  k.addColorStop(0.45, css(c));
  k.addColorStop(1, css(shade(c, -0.36)));
  return k;
};
function round(q: Pen, c: RGB) {
  if (q.z < 2) return;
  q.g.lineWidth = Math.max(0.03, 0.6 / q.z);
  q.g.strokeStyle = css(shade(c, -0.6), 0.75);
  q.g.stroke();
}
export function drum(q: Pen, m: Pt, r: number, h0: number, h1: number, c: RGB, r1 = r) {
  const { g } = q;
  const [x, y] = up(m);
  g.beginPath();
  g.ellipse(x, y - h0, r, r * FLAT, 0, 0, Math.PI);
  g.lineTo(x - r1, y - h1);
  g.ellipse(x, y - h1, r1, r1 * FLAT, 0, Math.PI, Math.PI * 2);
  g.closePath();
  g.fillStyle = across(g, x, r, c);
  g.fill();
  round(q, c);
  g.beginPath();
  g.ellipse(x, y - h1, r1, r1 * FLAT, 0, 0, 7);
  g.fillStyle = css(shade(c, 0.18));
  g.fill();
  round(q, c);
}
export function dome(q: Pen, m: Pt, r: number, h: number, c: RGB, tall = 0.95) {
  const { g } = q;
  const [x, y0] = up(m);
  const y = y0 - h;
  g.beginPath();
  g.ellipse(x, y, r, r * FLAT, 0, 0, Math.PI);
  g.ellipse(x, y, r, r * tall, 0, Math.PI, Math.PI * 2);
  g.closePath();
  const k = g.createRadialGradient(x - r * 0.4, y - r * tall * 0.6, r * 0.05, x, y - r * 0.2, r * 1.3);
  k.addColorStop(0, css(shade(c, 0.5)));
  k.addColorStop(0.4, css(c));
  k.addColorStop(1, css(shade(c, -0.4)));
  g.fillStyle = k;
  g.fill();
  round(q, c);
  pin(q, [x, y - r * tall], r * 0.35);
}
/** Swells first, then runs to a point. */
export function onion(q: Pen, m: Pt, r: number, h: number, c: RGB) {
  const { g } = q;
  const [x, y0] = up(m);
  const y = y0 - h;
  const t = r * 2.3;
  g.beginPath();
  g.moveTo(x, y - t);
  g.bezierCurveTo(x + r * 0.15, y - t * 0.62, x + r * 1.5, y - t * 0.55, x + r * 1.08, y - r * 0.12);
  g.quadraticCurveTo(x + r * 0.9, y + r * 0.35, x, y + r * FLAT * 0.8);
  g.quadraticCurveTo(x - r * 0.9, y + r * 0.35, x - r * 1.08, y - r * 0.12);
  g.bezierCurveTo(x - r * 1.5, y - t * 0.55, x - r * 0.15, y - t * 0.62, x, y - t);
  g.closePath();
  g.fillStyle = across(g, x, r * 1.2, c, 0.4);
  g.fill();
  round(q, c);
  pin(q, [x, y - t], r * 0.4);
}
export function cone(q: Pen, m: Pt, r: number, h: number, high: number, c: RGB) {
  const { g } = q;
  const [x, y0] = up(m);
  const y = y0 - h;
  g.beginPath();
  g.moveTo(x, y - high);
  g.lineTo(x + r, y);
  g.ellipse(x, y, r, r * FLAT, 0, 0, Math.PI);
  g.closePath();
  g.fillStyle = across(g, x, r, c, 0.3);
  g.fill();
  round(q, c);
}
function pin(q: Pen, p: Pt, l: number) {
  if (q.z < 4) return;
  q.g.beginPath();
  q.g.moveTo(p[0], p[1]);
  q.g.lineTo(p[0], p[1] - l);
  q.g.lineWidth = Math.max(0.05, 1.2 / q.z);
  q.g.strokeStyle = '#caa24a';
  q.g.stroke();
}
export function flag(q: Pen, m: Pt, h: number, c: string, size = 1) {
  const { g } = q;
  const [x, y0] = up(m);
  const y = y0 - h;
  g.lineWidth = Math.max(0.05, 1 / q.z);
  g.strokeStyle = '#4a3a2a';
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y - 1.6 * size);
  g.stroke();
  g.beginPath();
  g.moveTo(x, y - 1.6 * size);
  g.quadraticCurveTo(x + 0.4 * size, y - 1.8 * size, x + 0.95 * size, y - 1.45 * size);
  g.lineTo(x + 0.9 * size, y - 0.95 * size);
  g.quadraticCurveTo(x + 0.4 * size, y - 1.25 * size, x, y - 1 * size);
  g.closePath();
  g.fillStyle = c;
  g.fill();
  g.stroke();
}
