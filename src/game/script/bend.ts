// What a surface and a tool do to a letter. A sign is a few strokes, and every step of a script's life passes them through
// here: clay straightens them, a leaf rounds them, wood tilts whatever lies along the grain, a pen runs them together.
import type { Rules } from '../../sim/surfaces';
import { ring, type Pt, type Stroke } from './pictures';

/** Chance for one sign at one step: a number from 0 to 1 for each question asked. */
export type Luck = (question: number) => number;
const far = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lengthOf = (s: Stroke) => s.p.reduce((n, q, i) => (i ? n + far(q, s.p[i - 1]) : 0), 0);
export const closed = (s: Stroke) => s.p.length > 3 && far(s.p[0], s.p[s.p.length - 1]) < 0.02;
const each = (a: Stroke[], f: (p: Pt) => Pt): Stroke[] => a.map(s => ({ ...s, p: s.p.map(f) }));

/** Keeps the points that matter and forgets the small wobbles. */
function plain(p: Pt[], by: number): Pt[] {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]];
  const d = far(a, b) || 1e-6;
  let at = 0;
  let most = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const off =
      d < 0.02
        ? far(p[i], a)
        : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / d;
    if (off > most) {
      most = off;
      at = i;
    }
  }
  if (most < by) return [a, b];
  return [...plain(p.slice(0, at + 1), by).slice(0, -1), ...plain(p.slice(at), by)];
}
/** A curve cut with a straight edge. Rings become boxes, lozenges or triangles, whichever the script prefers. */
function straighten(s: Stroke, corner: number): Stroke {
  if (!s.soft) return s;
  if (!closed(s)) return { p: plain(s.p, 0.13), soft: false };
  const xs = s.p.map(q => q[0]);
  const ys = s.p.map(q => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const p: Pt[] =
    corner < 0.45
      ? [
          [cx, y0],
          [x1, cy],
          [cx, y1],
          [x0, cy],
          [cx, y0],
        ]
      : corner < 0.75
        ? [
            [x0, y0],
            [x1, y0],
            [x1, y1],
            [x0, y1],
            [x0, y0],
          ]
        : [
            [cx, y0],
            [x1, y1],
            [x0, y1],
            [cx, y0],
          ];
  return { p, soft: false };
}
/** Turns every stretch of a stroke to the nearest direction the tool can make. */
function turn(s: Stroke, ways: number, slant: number): Stroke {
  const shut = closed(s);
  const p: Pt[] = [s.p[0]];
  for (let i = 1; i < s.p.length; i++) {
    const [x, y] = s.p[i - 1];
    const [u, v] = s.p[i];
    const n = Math.hypot(u - x, v - y);
    const unit = Math.PI / ways;
    let a = Math.round(Math.atan2(v - y, u - x) / unit) * unit;
    if (slant && Math.abs(Math.sin(a)) < 0.2) a += (Math.cos(a) > 0 ? 1 : -1) * slant * 0.5;
    const [px, py] = p[p.length - 1];
    p.push([px + Math.cos(a) * n, py + Math.sin(a) * n]);
  }
  if (shut) p[p.length - 1] = [...p[0]];
  return { p, soft: s.soft };
}
/** Bows a stroke out so that no part of it runs straight along the leaf. */
function bow(s: Stroke, q: number): Stroke {
  if (s.soft && s.p.length > 2) return s;
  const out: Pt[] = [s.p[0]];
  const side = q < 0.5 ? 1 : -1;
  for (let i = 1; i < s.p.length; i++) {
    const [x, y] = s.p[i - 1];
    const [u, v] = s.p[i];
    const n = far(s.p[i - 1], s.p[i]);
    if (n > 0.3) {
      const k = (s.p.length === 2 ? 0.26 + ((q * 7) % 1) * 0.24 : 0.16) * side;
      out.push([(x * 3 + u) / 4 - (v - y) * k * 0.8, (y * 3 + v) / 4 + (u - x) * k * 0.8]);
      out.push([(x + u * 3) / 4 - (v - y) * k * 0.8, (y + v * 3) / 4 + (u - x) * k * 0.8]);
    }
    out.push([u, v]);
  }
  return { p: out, soft: true };
}
/** Ends in a curl, as a point does when it is lifted off a leaf. */
function curl(s: Stroke): Stroke {
  const n = s.p.length;
  const [a, b] = [s.p[n - 2], s.p[n - 1]];
  const d = far(a, b) || 1;
  const [ux, uy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  const r = 0.16;
  const at = (f: number, g: number): Pt => [b[0] + ux * f * r - uy * g * r, b[1] + uy * f * r + ux * g * r];
  return { p: [...s.p, at(0.9, 0.7), at(0.4, 1.8), at(-0.7, 1.5), at(-0.6, 0.5)], soft: true };
}
/** Runs the end of one stroke into the start of the next, when they are close. */
function link(a: Stroke[], reach: number): Stroke[] {
  const o = a.map(s => ({ ...s }));
  for (let i = 0; i < o.length; i++) {
    for (let j = 0; j < o.length; j++) {
      if (i === j || closed(o[i]) || closed(o[j])) continue;
      const end = o[i].p[o[i].p.length - 1];
      const from = o[j].p[0];
      const back = o[j].p[o[j].p.length - 1];
      const flip = far(end, back) < far(end, from);
      if (Math.min(far(end, from), far(end, back)) > reach) continue;
      const p = flip ? [...o[j].p].reverse() : o[j].p;
      o[i] = { p: [...o[i].p, ...(far(end, p[0]) < 0.05 ? p.slice(1) : p)], soft: true };
      o.splice(j, 1);
      return o;
    }
  }
  return o;
}
/** A cord cannot be drawn on. Each stroke becomes a knot, as high up as the stroke was. */
function knots(a: Stroke[]): Stroke[] {
  const marks = a
    .filter(s => lengthOf(s) < 3)
    .map(s => ({ y: s.p.reduce((n, q) => n + q[1], 0) / s.p.length, big: closed(s) || s.p.length > 3 }))
    .sort((x, y) => x.y - y.y);
  const o: Stroke[] = [
    {
      p: [
        [0.5, 0],
        [0.5, 1],
      ],
      soft: false,
    },
  ];
  marks.slice(0, 5).forEach((q, i) => {
    const y = Math.min(0.94, Math.max(0.12 + i * 0.18, q.y * 0.85 + 0.08));
    o.push({ p: ring(0.5, y, q.big ? 0.13 : 0.08).p, soft: true });
  });
  return o;
}
const shorter = (a: Stroke[], most: number) => {
  if (a.length <= most) return a;
  const keep = [...a].sort((x, y) => lengthOf(y) - lengthOf(x)).slice(0, most);
  return a.filter(s => keep.includes(s));
};
/** Passes a sign through a surface. `habit` is the script's own taste, `luck` belongs to this one sign. */
export function bend(a: Stroke[], r: Rules, habit: Luck, luck: Luck, extra = 0): Stroke[] {
  let o = shorter(a, r.most + extra);
  if (r.tool === 'knot') return knots(o);
  if (r.curve < 0.25) {
    const slant = r.level === 'slant' ? (habit(41) < 0.5 ? 1 : -1) : 0;
    o = o.map(s => turn(straighten(s, habit(42)), Math.max(4, r.ways), slant));
  } else if (r.curve >= 1) {
    o = o.map((s, i) => bow(s, luck(50 + i)));
    o = o.map((s, i) => (!closed(s) && luck(60 + i) < 0.35 + habit(43) * 0.3 ? curl(s) : s));
  } else {
    o = o.map((s, i) => (s.soft && !closed(s) && luck(50 + i) > r.curve + 0.2 ? straighten(s, 0) : s));
  }
  if (r.run > 0 && luck(70) < r.run) o = link(o, 0.5);
  if (r.run > 0.55 && luck(71) < r.run - 0.2) o = link(o, 0.35);
  if (r.ring) o = o.map(s => (lengthOf(s) < 0.25 ? ring(s.p[0][0], s.p[0][1], 0.08) : s));
  return o;
}
/** What new hands do to an old letter: turn it round, forget a stroke, stretch one, or lean on it. */
export function mishear(a: Stroke[], luck: Luck): Stroke[] {
  const q = luck(1);
  const at = Math.floor(luck(2) * a.length);
  if (q < 0.1) return each(a, ([x, y]) => [1 - x, y]);
  if (q < 0.16) return each(a, ([x, y]) => [y, 1 - x]);
  if (q < 0.3 && a.length > 1) return shorter(a, a.length - 1);
  if (q < 0.42) {
    return a.map((s, i) =>
      i === at ? { ...s, p: s.p.map(([x, y]) => [x + (luck(3) - 0.5) * 0.5, y] as Pt) } : s,
    );
  }
  if (q < 0.54) {
    // One end grows a tail.
    return a.map((s, i) => {
      if (i !== at || closed(s)) return s;
      const [x, y] = s.p[s.p.length - 1];
      return { ...s, p: [...s.p.slice(0, -1), [x + (luck(4) - 0.5) * 0.4, y + 0.3] as Pt] };
    });
  }
  if (q < 0.62) {
    const lean = (luck(5) - 0.5) * 0.6;
    return each(a, ([x, y]) => [x + (0.5 - y) * lean, y]);
  }
  return a;
}
/** Fits a sign to its place on the line. Thin signs stay thin. */
export function fit(a: Stroke[], wide: number, tall = 1): Stroke[] {
  const all = a.flatMap(s => s.p);
  const xs = all.map(p => p[0]);
  const ys = all.map(p => p[1]);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const w = Math.max(...xs) - x0;
  const h = Math.max(...ys) - y0;
  const k = Math.min(wide / Math.max(w, 0.05), tall / Math.max(h, 0.05));
  // Halfway between keeping the proportions and filling the box, so that signs sit well side by side.
  const mix = (full: number, size: number) => (size < 0.16 ? k : (k + Math.min(full / size, k * 2.2)) / 2);
  const [sx, sy] = [mix(wide, w), mix(tall, h)];
  const [dx, dy] = [(wide - w * sx) / 2, (tall - h * sy) / 2];
  return each(a, ([x, y]) => [dx + (x - x0) * sx, dy + (y - y0) * sy]);
}
/** Snaps a sketch to a few heights and widths. It is what makes the signs of one script look like one hand. */
export const onGrid = (a: Stroke[], nx: number, ny: number) =>
  a.map(s =>
    closed(s) && s.soft
      ? s
      : { ...s, p: s.p.map(([x, y]) => [Math.round(x * nx) / nx, Math.round(y * ny) / ny] as Pt) },
  );
/** The points a stroke really passes, close together where it bends. */
export function trace(s: Stroke, fine = 6): Pt[] {
  if (!s.soft || s.p.length < 3) return s.p;
  const p = s.p;
  const shut = closed(s);
  const n = p.length;
  const at = (i: number): Pt =>
    shut ? p[((i % (n - 1)) + (n - 1)) % (n - 1)] : p[Math.max(0, Math.min(n - 1, i))];
  const o: Pt[] = [p[0]];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 1; k <= fine; k++) {
      const t = k / fine;
      const f = (q: 0 | 1) =>
        0.5 *
        (2 * b[q] +
          (c[q] - a[q]) * t +
          (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t +
          (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
      o.push([f(0), f(1)]);
    }
  }
  return o;
}
