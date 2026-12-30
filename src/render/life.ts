// Pictures of living things and minerals, drawn from the same records the simulation reads. Nothing here is an image
// file. Plants grow by rewriting rules (L-systems), beasts are a spine with limbs hung on it, stones are cut by planes.
import { isStrange } from '../sim/nature';
import { hue, type Beast, type Folk, type Matter, type Plant } from '../sim/life';
import type { StaticMap } from '../sim/terrain';
import type { Nature } from '../sim/nature';

type G = CanvasRenderingContext2D;
type P = [number, number];
type Node = [number, number, number];
const INK = '#16313b';
const css = (c: number, a = 1) =>
  a < 1 ? `rgba(${c >> 16},${(c >> 8) & 255},${c & 255},${a})` : `#${c.toString(16).padStart(6, '0')}`;
const mix = (a: number, b: number, t: number) => {
  const q = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (q(16) << 16) | (q(8) << 8) | q(0);
};
const rng = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- plants
type Rules = Record<string, [number, string][]>;
/** One grammar for each habit of growth. F grows, brackets branch, L is a leaf, O a flower or fruit, S a spike of seed. */
const GROW: Record<
  Plant['form'],
  {
    start: string;
    rules: Rules;
    n: (p: Plant) => number;
    jitter: number;
    droop?: number;
    thin: number;
    short: number;
  }
> = {
  tree: {
    start: 'FFX',
    rules: {
      X: [
        [3, 'F[+X][-X]FX'],
        [2, 'F[+X]F[-X]X'],
        [2, 'F[-X][+FX]X'],
        [1, 'FF[+XL][-XL]'],
      ],
      F: [[1, 'F']],
    },
    n: p => p.depth,
    jitter: 0.5,
    thin: 0.68,
    short: 0.84,
  },
  bush: {
    start: '[++X][+X][X][-X][--X]',
    rules: {
      X: [
        [3, 'F[+X]L[-X]X'],
        [2, 'F[-XL]FX'],
        [1, 'FL[+X]X'],
      ],
    },
    n: p => p.depth,
    jitter: 0.6,
    thin: 0.72,
    short: 0.82,
  },
  fir: {
    start: 'FX',
    rules: { X: [[1, 'F[+B][-B]X']], B: [[1, 'fL[+l]L[-l]B']] },
    n: () => 10,
    jitter: 0.12,
    droop: 0.05,
    thin: 0.5,
    short: 1,
  },
  fern: {
    start: '[++++Y][++Y][Y][--Y][----Y]',
    rules: { Y: [[1, 'f[+++Z]f[---Z]Y']], Z: [[1, 'fLZ']] },
    n: () => 7,
    jitter: 0.12,
    droop: 0.055,
    thin: 0.6,
    short: 1,
  },
  vine: {
    start: 'X',
    rules: {
      X: [
        [3, 'F+F[++L][-T]F-FX'],
        [2, 'F-F[--L][+T]OF+FX'],
        [2, 'F+F[+X]L-FX'],
      ],
    },
    n: p => p.depth,
    jitter: 0.8,
    thin: 0.8,
    short: 0.9,
  },
  weed: {
    start: '[+++X][+X][-X][---X]',
    rules: {
      X: [
        [3, 'F[+X][-X]'],
        [2, 'FF+X'],
        [2, 'FF-X'],
        [1, 'F[+XO]-X'],
      ],
    },
    n: p => p.depth + 1,
    jitter: 0.5,
    thin: 0.84,
    short: 0.93,
  },
  grass: { start: '', rules: {}, n: () => 0, jitter: 0, thin: 1, short: 1 },
  palm: { start: '', rules: {}, n: () => 0, jitter: 0, thin: 1, short: 1 },
  cactus: { start: '', rules: {}, n: () => 0, jitter: 0, thin: 1, short: 1 },
  cap: { start: '', rules: {}, n: () => 0, jitter: 0, thin: 1, short: 1 },
  flower: { start: '', rules: {}, n: () => 0, jitter: 0, thin: 1, short: 1 },
};
interface Seg {
  a: P;
  b: P;
  w: number;
  d: number;
}
interface Bit {
  p: P;
  a: number;
  k: string;
  d: number;
}
function grow(p: Plant): { segs: Seg[]; bits: Bit[] } {
  const R = rng(p.seed);
  const r = GROW[p.form];
  let s = r.start;
  for (let k = 0; k < r.n(p); k++) {
    let o = '';
    for (const c of s) {
      const q = r.rules[c];
      if (!q || o.length > 14000) {
        o += c;
        continue;
      }
      let t = R() * q.reduce((a, x) => a + x[0], 0);
      let i = 0;
      while ((t -= q[i][0]) > 0) i++;
      o += q[i][1];
    }
    s = o;
  }
  const segs: Seg[] = [];
  const bits: Bit[] = [];
  const st: [number, number, number, number, number, number][] = [];
  let x = 0;
  let y = 0;
  let a = -Math.PI / 2;
  let w = 1;
  let len = 1;
  let d = 0;
  let up = 0;
  const ang = (p.angle * Math.PI) / 180;
  const bend = r.droop ?? 0;
  for (const c of s) {
    if (c === 'F' || c === 'f' || c === 'l' || c === 'T') {
      const L = (c === 'l' ? 0.5 : c === 'F' && p.form === 'fir' ? 1.5 : 1) * len * (0.8 + R() * 0.4);
      a += (R() - 0.5) * r.jitter * 0.4 + (bend ? bend * Math.sign(Math.cos(a)) * (d ? 1 : 0) : 0);
      const nx = x + Math.cos(a) * L;
      const ny = y + Math.sin(a) * L;
      segs.push({ a: [x, y], b: [nx, ny], w: w * (c === 'F' ? 1 : 0.4), d });
      x = nx;
      y = ny;
      if (c === 'F' || c === 'f') {
        w *= p.form === 'fir' && !d ? 0.93 : p.form === 'tree' ? 0.9 : 0.985;
        if (p.form === 'fir' && !d) up++;
        if (d) len *= p.form === 'fern' || p.form === 'fir' ? 0.93 : 0.985;
      }
      if (c === 'T') {
        for (let k = 0; k < 9; k++) {
          a += 0.55;
          const q = 0.3 * (1 - k / 11);
          const n: P = [x + Math.cos(a) * q, y + Math.sin(a) * q];
          segs.push({ a: [x, y], b: n, w: 0.12, d: d + 3 });
          [x, y] = n;
        }
      }
    } else if (c === '+') a += ang * (1 + (R() - 0.5) * r.jitter);
    else if (c === '-') a -= ang * (1 + (R() - 0.5) * r.jitter);
    else if (c === '[') {
      st.push([x, y, a, w, len, d]);
      w *= r.thin;
      len *= r.short;
      d++;
      if (p.form === 'fir' && d === 1) {
        len = Math.max(0.12, (10.5 - up) * 0.105);
      }
    } else if (c === ']') [x, y, a, w, len, d] = st.pop()!;
    else if (c === 'L' || c === 'O' || c === 'X') bits.push({ p: [x, y], a, k: c, d });
  }
  return { segs, bits };
}
const leafy = (g: G, x: number, y: number, a: number, l: number, w: number, c: number, line = 0.5) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(l * 0.45, -w, l, 0);
  g.quadraticCurveTo(l * 0.45, w, 0, 0);
  g.fillStyle = css(c);
  g.fill();
  if (line) {
    g.strokeStyle = css(mix(c, 0x16313b, 0.55));
    g.lineWidth = line;
    g.stroke();
  }
  g.restore();
};
const petals = (g: G, x: number, y: number, r: number, n: number, c: number, shape: number, turn = 0) => {
  for (let k = 0; k < n; k++) {
    leafy(g, x, y, turn + (k / n) * Math.PI * 2, r, r * (0.22 + shape * 0.42), c, 0.7);
  }
  g.beginPath();
  g.arc(x, y, r * 0.24, 0, 7);
  g.fillStyle = css(mix(c, 0xf0d070, 0.75));
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 0.7;
  g.stroke();
};
/** Draws a plant standing on the bottom edge of a box. */
export function plant(g: G, p: Plant, W: number, H: number) {
  const R = rng(p.seed ^ 99);
  const base = H - 16;
  const cx = W / 2;
  const dark = mix(p.leaf, 0x16313b, 0.35);
  const pale = mix(p.leaf, 0xf6f2dc, 0.3);
  const tone = () => mix(mix(p.leaf, dark, R() * 0.7), pale, R() * 0.5);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.fillStyle = css(mix(p.bark, 0xcbd4c4, 0.62));
  g.beginPath();
  g.ellipse(cx, base + 3, W * 0.34, 6, 0, 0, 7);
  g.fill();
  const stalk = (pts: P[], w0: number, w1: number, c: number) => {
    for (const [o, k] of [
      [1.6, INK],
      [0, css(c)],
    ] as const) {
      g.strokeStyle = k;
      for (let i = 1; i < pts.length; i++) {
        g.lineWidth = w0 + ((w1 - w0) * i) / pts.length + o;
        g.beginPath();
        g.moveTo(...pts[i - 1]);
        g.lineTo(...pts[i]);
        g.stroke();
      }
    }
  };
  const curve = (x: number, y: number, a: number, l: number, bend: number, n = 14): P[] => {
    const o: P[] = [[x, y]];
    for (let i = 0; i < n; i++) {
      a += bend / n;
      x += (Math.cos(a) * l) / n;
      y += (Math.sin(a) * l) / n;
      o.push([x, y]);
    }
    return o;
  };
  if (p.form === 'grass') {
    const n = 9 + Math.floor(p.shape * 8);
    const big = H * 0.74;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n - 0.5;
      const a = -Math.PI / 2 + t * (p.angle / 16) + (R() - 0.5) * 0.1;
      const l = big * (0.62 + R() * 0.38) * (1 - Math.abs(t) * 0.5);
      const pts = curve(cx + t * 44, base + 2, a, l, t * 1.5);
      stalk(pts, 3.4, 1.2, tone());
      if (k % 2) {
        const m = pts[6];
        leafy(g, m[0], m[1], a + (t > 0 ? 0.7 : -0.7), l * 0.42, 4, tone());
      }
      if (p.fruit || k % 3 === 0) {
        const c = p.fruit || mix(p.leaf, 0xd9c578, 0.6);
        const e = pts[pts.length - 1];
        const f = pts[pts.length - 3];
        const ea = Math.atan2(e[1] - f[1], e[0] - f[0]);
        const m = 4 + Math.round(p.shape * 5);
        for (let i = 0; i < m; i++) {
          for (const s of [-1, 1]) {
            leafy(
              g,
              e[0] - Math.cos(ea) * i * 5,
              e[1] - Math.sin(ea) * i * 5,
              ea + s * (0.5 + (1 - p.shape) * 0.5),
              9,
              2.7,
              mix(c, 0xffffff, R() * 0.2),
            );
          }
        }
        leafy(g, e[0], e[1], ea, 9, 2.4, c);
        if (p.bloom) petals(g, e[0], e[1], 7, 5, p.bloom, p.shape);
      }
    }
    return;
  }
  if (p.form === 'palm') {
    const lean = (R() - 0.5) * 0.5;
    const h = H * 0.56;
    const pts = curve(cx - lean * 30, base + 2, -Math.PI / 2 + lean * 0.4, h, lean, 18);
    stalk(pts, 13, 8, p.bark);
    g.strokeStyle = css(mix(p.bark, 0x16313b, 0.5));
    g.lineWidth = 1;
    for (let i = 1; i < pts.length - 1; i++) {
      g.beginPath();
      g.moveTo(pts[i][0] - 5, pts[i][1]);
      g.quadraticCurveTo(pts[i][0], pts[i][1] + 3, pts[i][0] + 5, pts[i][1]);
      g.stroke();
    }
    const [x, y] = pts[pts.length - 1];
    const n = 9 + Math.round(p.shape * 6);
    const order = Array.from({ length: n }, (_, k) => k).sort(
      (a, b) => Math.abs(b / n - 0.5) - Math.abs(a / n - 0.5),
    );
    for (const k of order) {
      const a = -Math.PI * (1.08 - (k / (n - 1)) * 1.16);
      const s = Math.cos(a) >= 0 ? 1 : -1;
      const l = H * (0.3 + R() * 0.08);
      const rib = curve(x, y, a, l, s * (0.9 + R() * 0.5), 16);
      const c = tone();
      for (let i = 2; i < rib.length; i++) {
        const q = rib[i];
        const o = rib[i - 1];
        const ra = Math.atan2(q[1] - o[1], q[0] - o[0]);
        const ll = 17 * Math.sin((Math.PI * (i + 1)) / (rib.length + 3)) + 4;
        leafy(g, q[0], q[1], ra + 0.85, ll, 2.4, c, 0.4);
        leafy(g, q[0], q[1], ra - 0.85, ll, 2.4, mix(c, 0xffffff, 0.12), 0.4);
      }
      g.strokeStyle = css(dark);
      g.lineWidth = 1.3;
      g.beginPath();
      rib.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
      g.stroke();
    }
    if (p.fruit || p.bloom) {
      for (let k = 0; k < 11; k++) dot(g, x - 12 + R() * 24, y + 3 + R() * 13, 3.6, p.fruit || p.bloom);
    }
    return;
  }
  if (p.form === 'cactus') {
    const arm = (x: number, y: number, l: number, w: number, side: number, d: number) => {
      const pts: P[] = side
        ? [
            [x, y],
            [x + side * w * 1.1, y],
            [x + side * w * 1.7, y - w * 0.5],
            [x + side * w * 1.8, y - w * 1.2],
            [x + side * w * 1.8, y - l],
          ]
        : [
            [x, y],
            [x, y - l],
          ];
      for (const [o, k] of [
        [2.6, INK],
        [0, css(p.leaf)],
      ] as const) {
        g.strokeStyle = k;
        g.lineWidth = w + o;
        g.beginPath();
        pts.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
        g.stroke();
      }
      const [ex, ey] = pts[pts.length - 1];
      const y0 = side ? pts[3][1] : y;
      g.strokeStyle = css(dark);
      g.lineWidth = 0.9;
      for (const q of [-0.28, 0, 0.28]) {
        g.beginPath();
        g.moveTo(ex + q * w, y0);
        g.lineTo(ex + q * w, ey);
        g.stroke();
      }
      g.strokeStyle = '#f2ead2';
      g.lineWidth = 0.8;
      for (let q = y0; q > ey; q -= 6) {
        for (const s of [-0.5, 0, 0.5]) {
          g.beginPath();
          g.moveTo(ex + s * w, q);
          g.lineTo(ex + s * w + (s || 0.3) * 6, q - 3);
          g.stroke();
        }
      }
      if (p.bloom || p.fruit) petals(g, ex, ey - w * 0.5, w * 0.34 + 2, 6, p.bloom || p.fruit, p.shape, 0.3);
      return [ex, ey, y0, d] as const;
    };
    const h = H * (0.58 + p.shape * 0.14);
    const w = 17 + p.shape * 12;
    const n = 2 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) {
      arm(cx, base - h * (0.22 + R() * 0.38), h * (0.2 + R() * 0.24), w * 0.6, k % 2 ? 1 : -1, 1);
    }
    arm(cx, base + 2, h, w, 0, 0);
    return;
  }
  if (p.form === 'cap') {
    const n = 2 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) {
      const s = k ? 0.42 + R() * 0.3 : 1;
      const x = cx + (k ? (k % 2 ? 1 : -1) * (38 + R() * 26) : 0);
      const h = H * 0.44 * s;
      const r = H * (0.17 + p.shape * 0.14) * s;
      const y = base + 2 - h;
      const t = r * (0.45 + p.shape * 0.6);
      stalk(curve(x, base + 2, -Math.PI / 2, h, 0, 6), 15 * s, 10 * s, mix(p.bark, 0xf6f0e0, 0.6));
      g.beginPath();
      g.moveTo(x - r, y);
      g.bezierCurveTo(x - r, y - t * 1.35, x + r, y - t * 1.35, x + r, y);
      g.quadraticCurveTo(x, y + r * 0.34, x - r, y);
      g.fillStyle = css(p.leaf);
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 1.5;
      g.stroke();
      g.save();
      g.clip();
      for (let q = 0; q < 9; q++) {
        dot(
          g,
          x + (R() * 2 - 1) * r,
          y - R() * t,
          (2 + R() * 4) * s,
          p.bloom || mix(p.leaf, 0xffffff, 0.5),
          0,
        );
      }
      g.restore();
      g.strokeStyle = css(mix(p.leaf, 0x16313b, 0.5));
      g.lineWidth = 0.8;
      for (let q = -4; q <= 4; q++) {
        g.beginPath();
        g.moveTo(x + q * r * 0.21, y + r * 0.13 * (1 - Math.abs(q) / 6));
        g.lineTo(x + q * 1.1, y + 1);
        g.stroke();
      }
    }
    return;
  }
  if (p.form === 'flower') {
    const n = 3 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) {
      const t = n > 1 ? k / (n - 1) - 0.5 : 0;
      const l = H * (0.6 - Math.abs(t) * 0.28 + R() * 0.08);
      const pts = curve(cx + t * 24, base + 2, -Math.PI / 2 + t * 0.7, l, t * 0.5);
      stalk(pts, 3.4, 2, mix(p.leaf, p.bark, 0.4));
      for (let i = 2; i < 10; i += 2) {
        leafy(
          g,
          pts[i][0],
          pts[i][1],
          -Math.PI / 2 + (i % 4 ? 1 : -1) * (0.7 + p.angle / 60),
          26 - i,
          6 * p.shape + 2,
          tone(),
        );
      }
      const [x, y] = pts[pts.length - 1];
      const c = p.bloom || mix(p.leaf, 0xf4e8b0, 0.7);
      const z = 13 + p.shape * 8 - Math.abs(t) * 6;
      petals(g, x, y, z, 5 + (p.seed % 4) * 2, c, p.shape, 0.4 * k);
      if (p.shape > 0.6) petals(g, x, y, z * 0.6, 5 + (p.seed % 3), mix(c, 0xffffff, 0.35), p.shape, 0.9);
    }
    return;
  }
  const { segs, bits } = grow(p);
  let x0 = 0;
  let x1 = 0;
  let y0 = 0;
  let y1 = 0;
  for (const s of segs) {
    y1 = Math.max(y1, s.b[1]);
    x0 = Math.min(x0, s.b[0]);
    x1 = Math.max(x1, s.b[0]);
    y0 = Math.min(y0, s.b[1]);
  }
  const z = Math.min((W - 44) / (x1 - x0 + 1), (H - 44) / (y1 - y0 + 1));
  const ox = cx - ((x0 + x1) / 2) * z * 0.7;
  const X = (q: P): P => [ox + q[0] * z, base + 2 + (q[1] - y1) * z];
  const thick = p.form === 'tree' ? 11 + p.shape * 7 : p.form === 'fir' ? 11 : p.form === 'vine' ? 5 : 4.5;
  const woody = p.form === 'tree' || p.form === 'fir' || p.form === 'bush' || p.form === 'vine';
  const wood = woody ? p.bark : mix(p.leaf, p.bark, 0.4);
  const twig = p.form === 'fir' || p.form === 'fern';
  const bone = segs.filter(s => !twig || s.d < 1 || p.form === 'fern');
  for (const [o, k] of [
    [1.5, INK],
    [0, css(wood)],
  ] as const) {
    g.strokeStyle = k;
    for (const s of bone) {
      const w = Math.max(p.form === 'fern' ? 0.7 : 0.6, s.w * thick);
      if (o && w < 1.4) continue;
      g.lineWidth = w + o;
      g.beginPath();
      g.moveTo(...X(s.a));
      g.lineTo(...X(s.b));
      g.stroke();
    }
  }
  if (twig) {
    for (const s of segs) {
      if (s.d) {
        const a = X(s.a);
        const b = X(s.b);
        const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
        const l = p.form === 'fir' ? 9 : 7;
        for (const q of [-1, 1]) {
          leafy(g, b[0], b[1], t + q * 0.75, l * (0.7 + p.shape * 0.5), 1.8 + p.shape, tone(), 0.35);
        }
      }
    }
    if (p.fruit) {
      for (let k = 0; k < 9; k++) {
        const s = segs[Math.floor(R() * segs.length)];
        const q = X(s.b);
        if (s.d) leafy(g, q[0], q[1], Math.PI / 2, 9, 3.4, p.fruit);
      }
    }
    return;
  }
  const tips = bits.filter(b => b.k !== 'O' && (p.form !== 'tree' || b.d > 1));
  const many = Math.min(1, 460 / (tips.length + 1));
  const size =
    p.form === 'tree'
      ? 11 - Math.min(4, tips.length / 160) + p.shape * 4
      : p.form === 'weed'
        ? 5
        : p.form === 'vine'
          ? 17
          : 10;
  for (const b of tips) {
    if (R() > many) continue;
    const [x, y] = X(b.p);
    if (p.form === 'weed') {
      dot(g, x, y, 2 + R() * 2.4, tone(), 0.4);
      continue;
    }
    for (let k = 0; k < (p.form === 'vine' ? 1 : 2); k++) {
      leafy(
        g,
        x + (R() - 0.5) * 5,
        y + (R() - 0.5) * 5,
        b.a + (R() - 0.5) * 2.4,
        size * (0.7 + R() * 0.6),
        size * (0.16 + p.shape * 0.26),
        tone(),
        0.4,
      );
    }
  }
  const c = p.bloom || p.fruit;
  if (c) {
    const at = tips.concat(bits.filter(b => b.k === 'O'));
    for (let k = 0; k < Math.min(26, at.length); k++) {
      const [x, y] = X(at[Math.floor(R() * at.length)].p);
      if (p.bloom) petals(g, x, y, p.form === 'tree' ? 5 : 7, 5, p.bloom, p.shape, R());
      else {
        dot(g, x, y + 4, p.form === 'vine' ? 3.6 : 4, p.fruit);
        if (p.form === 'vine') {
          for (const [i, j] of [
            [-3.5, 8],
            [3.5, 8],
            [0, 13],
          ]) {
            dot(g, x + i, y + j, 3.6, p.fruit);
          }
        }
      }
    }
  }
  if (p.use === 'mana') {
    g.globalCompositeOperation = 'screen';
    const q = g.createRadialGradient(cx, H * 0.4, 4, cx, H * 0.4, H * 0.45);
    q.addColorStop(0, 'rgba(150,120,255,.38)');
    q.addColorStop(1, 'rgba(150,120,255,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  }
}
const dot = (g: G, x: number, y: number, r: number, c: number, line = 0.8) => {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = css(c);
  g.fill();
  if (line) {
    g.strokeStyle = INK;
    g.lineWidth = line;
    g.stroke();
  }
};

// ---- beasts
/** A smooth tapering tube through some points. */
function tube(g: G, n: Node[], grow = 0) {
  const pts: Node[] = [];
  for (let i = 0; i < n.length - 1; i++) {
    const a = n[Math.max(0, i - 1)];
    const b = n[i];
    const c = n[i + 1];
    const d = n[Math.min(n.length - 1, i + 2)];
    for (let k = 0; k < 7; k++) {
      const t = k / 7;
      const f = (j: 0 | 1 | 2) =>
        0.5 *
        (2 * b[j] +
          (c[j] - a[j]) * t +
          (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      pts.push([f(0), f(1), Math.max(0.3, f(2)) + grow]);
    }
  }
  pts.push([n[n.length - 1][0], n[n.length - 1][1], n[n.length - 1][2] + grow]);
  g.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [x, y, r] = pts[i];
    g.moveTo(x + r, y);
    g.arc(x, y, r, 0, 7);
    if (i) {
      const [u, v, q] = pts[i - 1];
      const l = Math.hypot(x - u, y - v) || 1;
      const nx = -(y - v) / l;
      const ny = (x - u) / l;
      g.moveTo(u - nx * q, v - ny * q);
      g.lineTo(x - nx * r, y - ny * r);
      g.lineTo(x + nx * r, y + ny * r);
      g.lineTo(u + nx * q, v + ny * q);
      g.closePath();
    }
  }
  g.fill('nonzero');
}
/** Draws a beast in profile. Returns where its feet are and how many units a body length is, for the scale figure. */
export function beast(
  g: G,
  x: Beast,
  W: number,
  H: number,
  scale = 1,
): { foot: number; unit: number; right: number } {
  const b = x.body;
  const R = rng(x.id * 7919 + 13);
  const sea = x.sea || (b.legs === 0 && b.fins > 0.5);
  const snake = b.legs === 0 && !sea;
  const r = b.girth / 2;
  const wingy = b.wings > 0;
  // Everything first in body lengths, then fitted to the box.
  const body: Node[] = [];
  const leg = b.legs ? b.leg * 0.72 : 0;
  const slim = b.hide === 'feathers' ? 0.7 : 0.86;
  let hx: number;
  let hy: number;
  let ha: number;
  const h = Math.max(0.05, b.head * 0.36);
  if (snake) {
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      body.push([
        t * 1.9 - 0.5,
        Math.sin(t * 9 + x.id) * 0.11 * (1 - t * 0.4),
        r * Math.min(1, 0.25 + t * 2.2) * (1 - Math.max(0, t - 0.8) * 1.3),
      ]);
    }
    const e = body[12];
    body.push([e[0] + 0.12, e[1] - 0.14 - b.neck * 0.3, r * 0.75]);
    hx = e[0] + 0.22;
    hy = e[1] - 0.24 - b.neck * 0.4;
    ha = 0.1;
  } else if (sea) {
    const t = b.tail * 0.7 + 0.25;
    body.push(
      [-t, 0.02, r * 0.16],
      [-t * 0.45, 0.02, r * 0.5],
      [0.05, 0, r * 0.9],
      [0.5, -b.arch * 0.08, r],
      [0.9, 0.01, r * 0.86],
    );
    hx = 1 + b.neck * 0.5 + h * 0.4;
    hy = -b.neck * 0.28;
    ha = 0;
    if (b.neck > 0.3) body.push([1 + b.neck * 0.2, -b.neck * 0.16, r * 0.45]);
  } else {
    const a = b.neck > 0.12 ? 0.75 + Math.min(0.5, b.neck * 0.45) : 0.35;
    const n = b.neck * 0.8 + h * 0.5;
    body.push(
      [-0.04, -0.01, r * slim * 0.9],
      [0.18, -0.02, r * slim],
      [0.5, -b.arch * 0.13, r * (0.9 + b.arch * 0.2)],
      [0.84, 0, r],
    );
    hx = 0.95 + Math.cos(a) * n + Math.max(0, r - 0.17) * 0.75 * (b.neck > 0.6 ? 0.3 : 1);
    hy = -r * 0.35 - Math.sin(a) * n;
    ha = 0.12;
    if (b.neck > 0.05) {
      body.push(
        [
          0.95 + Math.cos(a) * n * 0.4,
          -r * 0.3 - Math.sin(a) * n * 0.38,
          Math.max(h * 0.62, r * 0.62 * (1 - Math.min(0.45, b.neck * 0.3))),
        ],
        [0.95 + Math.cos(a) * n * 0.8, -r * 0.33 - Math.sin(a) * n * 0.78, h * 0.68],
      );
    }
  }
  body.push([hx, hy, h * 0.82]);
  const trunk = b.snout > 1.8 && b.hide !== 'feathers';
  const beak = b.hide === 'feathers';
  const sl = trunk ? h * 0.7 : h * 0.55 + b.snout * h * 0.95;
  const ground = sea ? r + 0.12 : snake ? r + 0.1 : Math.max(r * 0.55 + leg, r + 0.07);
  const tail = b.tail * 0.95;
  const fly = x.size < 0.15 && b.hide !== 'feathers';
  const wl = wingy ? 0.55 + b.wings * 0.75 : 0;
  const top =
    Math.min(
      hy - h - (b.horns ? h * 2.2 : b.ears * h * 1.3),
      wingy && !sea ? -r - wl * (b.hide === 'feathers' ? 1.12 : fly ? 0.5 : 0.98) : 0,
      -r - b.crest * 0.16,
    ) - 0.04;
  const left = snake ? -0.62 : sea ? -b.tail * 0.7 - 0.5 : -tail * 0.86 - 0.16;
  const rightX = Math.max(hx + sl + h * 0.5, b.hands ? 1.36 : 0);
  const Z = Math.min((W - 26) / (rightX - left), (H - 26) / (ground - top)) * scale;
  const ox = (W - (rightX + left) * Z) / 2;
  const oy = sea ? H / 2 - ((ground + top) / 2) * Z : H - 13 - ground * Z;
  const S = (n: Node[]): Node[] => n.map(([a, c, q]) => [ox + a * Z, oy + c * Z, q * Z]);
  const pt = (a: number, c: number): P => [ox + a * Z, oy + c * Z];
  const near: Node[][] = [S(body)];
  const far: Node[][] = [];
  const o = Math.max(1.3, Math.min(2.1, Z * 0.012));
  if (!sea && !snake && tail > 0.06 && !beak) {
    const up = Math.min(0.1, (ground - 0.09) / 4.5);
    near.push(
      S([
        [0.02, -r * 0.35, r * 0.4],
        [-tail * 0.35, -r * 0.35 + up * 0.4, r * (b.hide === 'scales' ? 0.42 : 0.16)],
        [-tail * 0.72, up * 1.6, r * (b.hide === 'scales' ? 0.22 : 0.1) + b.brush * 0.035],
        [-tail * 0.96, up * 3.4 * (b.brush > 0.6 ? 1.3 : 0.7), b.brush > 0.3 ? 0.03 + b.brush * 0.03 : 0.012],
      ]),
    );
  }
  if (b.legs) {
    const pairs = Math.max(1, Math.round(b.legs / 2));
    const fw = b.foot === 'hoof' ? 0.05 : b.foot === 'pad' ? 0.11 : 0.06;
    const th = Math.min(0.2, 0.07 + r * 0.42);
    const bird = b.legs === 2;
    for (let k = 0; k < pairs; k++) {
      const px = bird ? 0.42 : pairs === 1 ? 0.5 : 0.06 + (k / (pairs - 1)) * 0.82;
      const back = k < pairs / 2;
      const bow = (back ? -1 : 1) * 0.1 * (b.foot === 'pad' ? 0.3 : 1);
      const y0 = r * 0.25;
      for (const f of [1, 0]) {
        const s = f ? 0.09 : 0;
        const step = (k % 2 ? 1 : -1) * (f ? 0.05 : -0.03) + s;
        const thin = b.foot === 'pad' ? 0.8 : 0.42;
        if (bird && b.hands) {
          near.push(
            S([
              [0.82, -r * 0.2 + f * 0.04, th * 0.9],
              [1.02 + r * 0.6 + f * 0.1, r * 0.5, th * 0.66],
              [0.98 + r + f * 0.12, r * 1.1, th * 0.6],
            ]),
          );
        }
        if (!f && b.hands && k === pairs - 1 && !bird) {
          near.push(
            S([
              [px, y0, th * 0.7],
              [px + 0.16, y0 + leg * 0.35, th * 0.4],
              [px + 0.3, y0 + leg * 0.2, th * 0.3],
              [px + 0.36, y0 + leg * 0.08, th * 0.34],
            ]),
          );
          continue;
        }
        (f ? far : near).push(
          S([
            [px + step * 0.4, y0, th * (back && !bird ? 1.15 : 0.95)],
            [px + bow + step, y0 + leg * 0.45, th * (thin + 0.12)],
            [px - bow * 0.35 + step, ground - leg * 0.16, th * thin * 0.78],
            [px + 0.02 + step, ground - 0.02, th * thin * 0.8],
          ]),
          S([
            [px + 0.02 + step, ground - 0.012, fw * 0.6],
            [px + 0.02 + fw + step, ground - 0.012, fw * 0.5],
          ]),
        );
      }
    }
  }
  if (trunk) {
    near.push(
      S([
        [hx, hy, h * 0.7],
        [hx + sl * 0.9, hy + h * 0.3, h * 0.42],
        [hx + sl * 1.35, hy + h * b.snout * 0.6, h * 0.26],
        [hx + sl * 1.15, hy + h * b.snout * 1.1, h * 0.17],
        [hx + sl * 1.6, hy + h * b.snout * 1.3, h * 0.13],
      ]),
    );
  } else if (!beak) {
    near.push(
      S([
        [hx, hy + h * 0.06, h * 0.74],
        [hx + sl * 0.55, hy + h * (0.24 + ha), h * (0.56 - Math.min(0.2, b.snout * 0.12))],
        [hx + sl, hy + h * (0.32 + ha), h * (0.42 - Math.min(0.2, b.snout * 0.13))],
      ]),
    );
  }
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (!sea) {
    g.fillStyle = 'rgba(22,49,59,.13)';
    g.beginPath();
    g.ellipse(ox + 0.45 * Z, H - 12, Z * 0.62, 5, 0, 0, 7);
    g.fill();
  }
  const deep = mix(b.c1, 0x16313b, 0.42);
  const wing = (f: boolean) => {
    const [x0, y0] = pt(0.68 + (f ? 0.1 : 0), -r * 0.6);
    const a = f ? -1.35 : -1.95;
    const L = wl * Z;
    const c = f ? deep : b.hide === 'feathers' ? mix(b.c1, b.c2, 0.25) : mix(b.c1, b.c2, 0.45);
    const ex = x0 + Math.cos(a) * L * 0.55;
    const ey = y0 + Math.sin(a) * L * 0.55;
    g.strokeStyle = INK;
    g.lineWidth = o;
    if (fly) {
      g.globalAlpha = 0.72;
      leafy(g, x0 - L * 0.1, y0, a + (f ? 0.1 : -0.5), L * 0.74, L * 0.34, mix(b.c2, 0xf2f6f4, 0.75), o);
      leafy(g, x0 - L * 0.2, y0, a - (f ? 0.6 : 1), L * 0.52, L * 0.25, mix(b.c2, 0xf2f6f4, 0.75), o);
      g.globalAlpha = 1;
    } else if (b.hide === 'feathers') {
      for (const [n, l0, w0, t] of [
        [9, 1, 0.075, 0],
        [7, 0.62, 0.075, 0.3],
      ] as const) {
        for (let k = 0; k < n; k++) {
          const u = k / (n - 1);
          const sx = x0 + (ex - x0) * (1 - u * 0.9);
          const sy = y0 + (ey - y0) * (1 - u * 0.9);
          const q = a - 0.35 - u * 1.25;
          leafy(
            g,
            sx,
            sy,
            q,
            L * l0 * (0.72 - u * 0.24),
            L * w0 * 1.7,
            mix(c, t ? b.c2 : b.c3, t ? t : 0.25 * (k % 2)),
            1,
          );
        }
      }
      g.fillStyle = css(c);
      tube(g, [
        [x0, y0, L * 0.075],
        [ex, ey, L * 0.045],
      ]);
    } else {
      const tips: P[] = Array.from({ length: 4 }, (_, k) => {
        const q = a - 0.12 - k * 0.52;
        const l = L * (1 - k * 0.1);
        return [ex + Math.cos(q) * l * 0.62, ey + Math.sin(q) * l * 0.62];
      });
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(ex, ey);
      g.lineTo(...tips[0]);
      for (let k = 1; k < 4; k++) {
        g.quadraticCurveTo(
          ((tips[k - 1][0] + tips[k][0]) / 2) * 0.72 + ex * 0.28,
          ((tips[k - 1][1] + tips[k][1]) / 2) * 0.72 + ey * 0.28,
          ...tips[k],
        );
      }
      const [jx, jy] = pt(0.12, -r * 0.4);
      g.quadraticCurveTo((tips[3][0] + jx) / 2 + 8, (tips[3][1] + jy) / 2 - 4, jx, jy);
      g.closePath();
      g.fillStyle = css(c);
      g.fill();
      g.stroke();
      g.lineWidth = o * 0.7;
      for (const t of tips) {
        g.beginPath();
        g.moveTo(ex, ey);
        g.lineTo(...t);
        g.stroke();
      }
      g.lineWidth = o * 2.4;
      g.strokeStyle = css(deep);
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(ex, ey);
      g.stroke();
    }
  };
  const fin = (a: P, q: P, c: P, col: number) => {
    g.beginPath();
    g.moveTo(...a);
    g.quadraticCurveTo((a[0] + q[0]) / 2 + 3, (a[1] + q[1]) / 2 - 3, ...q);
    g.quadraticCurveTo((q[0] + c[0]) / 2, (q[1] + c[1]) / 2 - 2, ...c);
    g.closePath();
    g.fillStyle = css(col);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = o;
    g.stroke();
  };
  if (wingy && !sea) wing(true);
  g.fillStyle = INK;
  for (const n of far) tube(g, n, o);
  g.fillStyle = css(deep);
  for (const n of far) tube(g, n);
  if (sea) {
    const t = -b.tail * 0.7 - 0.25;
    const f = 0.16 + b.fins * 0.12;
    const c = mix(b.c1, b.c3, 0.35);
    fin(pt(t + 0.08, 0.02), pt(t - f, -f * 1.25), pt(t - f * 0.35, 0.02), c);
    fin(pt(t + 0.08, 0.02), pt(t - f, f * 1.2), pt(t - f * 0.35, 0.02), c);
    if (b.crest > 0.15) fin(pt(0.62, -r * 0.8), pt(0.24, -r - 0.1 - b.crest * 0.2), pt(0.18, -r * 0.75), c);
    for (let k = 0; k < Math.min(2, b.fins + 1); k++) {
      fin(
        pt(0.75 - k * 0.45, r * 0.5),
        pt(0.5 - k * 0.45, r + 0.12 + b.fins * 0.09),
        pt(0.55 - k * 0.45, r * 0.55),
        c,
      );
    }
  }
  // Crest or mane behind the outline.
  const spine = body.slice(snake ? 3 : 0).map(([a, c, q]) => pt(a, c - q) as P);
  if (b.crest > 0.12 && !sea) {
    const n = 26;
    for (let k = 0; k < n; k++) {
      const t = b.hide === 'fur' ? 0.45 + (k / n) * 0.53 : k / n;
      const f = t * (spine.length - 1);
      const i = Math.min(spine.length - 2, Math.floor(f));
      const u = f - i;
      const px = spine[i][0] + (spine[i + 1][0] - spine[i][0]) * u;
      const py = spine[i][1] + (spine[i + 1][1] - spine[i][1]) * u;
      const dx = spine[i + 1][0] - spine[i][0];
      const dy = spine[i + 1][1] - spine[i][1];
      const q = Math.atan2(dy, dx) - Math.PI / 2 - 0.5;
      const l = Z * b.crest * (b.hide === 'fur' ? 0.17 : 0.12 + 0.06 * Math.sin(t * 9));
      leafy(g, px, py + 3, q, l, l * (b.hide === 'fur' ? 0.2 : 0.42), b.c3, 0.8);
    }
  }
  // The near side is painted on its own sheet, so that markings stay inside it.
  const cv = document.createElement('canvas');
  const dpr = g.getTransform().a || 1;
  cv.width = W * dpr;
  cv.height = H * dpr;
  const q = cv.getContext('2d')!;
  q.scale(dpr, dpr);
  q.fillStyle = css(b.c1);
  for (const n of near) tube(q, n);
  q.globalCompositeOperation = 'source-atop';
  q.lineCap = 'round';
  const inside = (): P => {
    const i = 1 + R() * (body.length - 2.01);
    const k = Math.floor(i);
    const u = i - k;
    const a = body[k];
    const c = body[Math.min(k + 1, body.length - 1)];
    const w = a[2] * 0.9;
    return pt(a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u + (R() - 0.55) * 2 * w);
  };
  if (b.mark === 'belly' || b.mark === 'mask' || b.mark === 'spots') {
    q.fillStyle = css(b.c2, b.mark === 'spots' ? 0.5 : 1);
    tube(q, S(body.slice(0, -1).map(([a, c, w]) => [a, c + w * 0.95, w * 0.62] as Node)));
  }
  if (b.mark === 'mask') {
    q.fillStyle = css(b.c2);
    q.beginPath();
    q.arc(...pt(hx + h * 0.35, hy + h * 0.1), h * 0.8 * Z, 0, 7);
    q.fill();
  }
  if (b.mark === 'spots') {
    for (let k = 0; k < 46; k++) {
      const [a, c] = inside();
      const z = Z * (0.014 + R() * 0.022) * (1 + b.girth);
      q.fillStyle = css(b.c2);
      q.beginPath();
      q.ellipse(a, c, z * 1.25, z, R() * 3, 0, 7);
      q.fill();
    }
  }
  if (b.mark === 'stripes') {
    q.strokeStyle = css(b.c3);
    for (let k = 0; k < 15; k++) {
      const a = -0.06 + (k / 14) * 1.05;
      const l = r * (0.9 + R() * 0.7);
      q.lineWidth = Z * (0.018 + R() * 0.018);
      q.beginPath();
      q.moveTo(...pt(a, -r * 1.2 - b.arch * 0.13));
      q.quadraticCurveTo(...pt(a + 0.05, -r * 0.4), ...pt(a - 0.02, -r * 1.05 + l));
      q.stroke();
    }
  }
  if (b.mark === 'bands') {
    q.fillStyle = css(b.c2);
    const n = 9;
    const a0 = body[0][0];
    const a1 = body[body.length - 2][0];
    for (let k = 0; k < n; k++) {
      const a = a0 + ((k + 0.4) / n) * (a1 - a0);
      q.fillRect(pt(a, 0)[0], 0, Z * ((a1 - a0) / n) * 0.45, H);
    }
  }
  // Light from above, then the grain of the hide.
  const sh = q.createLinearGradient(0, pt(0, -r)[1], 0, pt(0, r * 1.1)[1]);
  sh.addColorStop(0, 'rgba(255,250,235,.26)');
  sh.addColorStop(0.45, 'rgba(255,250,235,0)');
  sh.addColorStop(1, 'rgba(22,49,59,.34)');
  q.fillStyle = sh;
  q.fillRect(0, 0, W, H);
  q.strokeStyle = css(mix(b.c1, 0x16313b, 0.6), 0.5);
  q.fillStyle = css(mix(b.c1, 0xffffff, 0.4), 0.5);
  q.lineWidth = 0.9;
  const grain = b.hide === 'skin' ? 40 : 170 + b.shag * 260;
  for (let k = 0; k < grain; k++) {
    const [a, c] = inside();
    const l = Z * (0.03 + b.shag * 0.05);
    q.beginPath();
    if (b.hide === 'fur') {
      q.moveTo(a, c);
      q.lineTo(a - l, c + l * (0.35 + b.shag));
    } else if (b.hide === 'scales' || b.hide === 'plates') {
      const s = Z * (b.hide === 'plates' ? 0.055 : 0.026);
      q.arc(Math.round(a / s) * s, Math.round(c / s) * s, s * 0.6, 0.2, 2.9);
    } else if (b.hide === 'feathers') {
      q.arc(a, c, l * 0.7, 0.4, 2.3);
    } else {
      q.moveTo(a, c);
      q.lineTo(a - l * 0.7, c + l * 0.12);
    }
    q.stroke();
  }
  g.fillStyle = INK;
  for (const n of near) tube(g, n, o);
  if (b.shag > 0.35 && !sea) {
    g.strokeStyle = css(mix(b.c1, 0x16313b, 0.3));
    g.lineWidth = o * 1.2;
    for (let k = 0; k < 40 * b.shag; k++) {
      const i = (k / (40 * b.shag)) * (body.length - 1.01);
      const j = Math.floor(i);
      const u = i - j;
      const a = body[j];
      const c = body[j + 1];
      const [px, py] = pt(
        a[0] + (c[0] - a[0]) * u,
        a[1] + (c[1] - a[1]) * u + (a[2] + (c[2] - a[2]) * u) * 0.93,
      );
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px - 3, py + Z * 0.075 * b.shag * (0.7 + R() * 0.6));
      g.stroke();
    }
  }
  g.drawImage(cv, 0, 0, W, H);
  if (b.brush > 0.45 && !sea && !snake && tail > 0.2 && !beak) {
    const [tx, ty] = pt(
      -tail * 0.96,
      Math.min(0.1, (ground - 0.09) / 4.5) * 3.4 * (b.brush > 0.6 ? 1.3 : 0.7),
    );
    for (let k = 0; k < 9; k++) {
      leafy(g, tx + 4, ty - 7, 1.9 + (k - 4) * 0.13, Z * 0.2 * b.brush, 3, b.c3, 0.5);
    }
  }
  if (beak && tail > 0.1) {
    for (let k = 0; k < 5; k++) {
      const [tx, ty] = pt(-0.02, -r * 0.2);
      leafy(
        g,
        tx,
        ty,
        Math.PI + 0.35 - k * 0.2 * (0.6 + b.brush),
        Z * tail * 0.8,
        Z * 0.05,
        k % 2 ? b.c3 : b.c1,
        0.9,
      );
    }
  }
  // The head: what it hears, sees, eats and argues with.
  const at = (u: number, v: number): P => pt(hx + u * h, hy + v * h);
  const hz = h * Z;
  const horn = (s: number) => {
    const [a, c] = at(-0.1 + s * 0.3, -0.7);
    const col = b.horn === 'tusk' ? 0xf3ecd6 : mix(b.c3, 0xe8dcc0, 0.55);
    g.fillStyle = INK;
    const n: Node[] =
      b.horn === 'curl'
        ? Array.from({ length: 12 }, (_, k) => {
            const t = k * 0.5;
            const z = hz * (0.85 - k * 0.045);
            return [
              a - hz * 0.2 - Math.sin(t) * z * 0.7,
              c + hz * 0.35 - Math.cos(t) * z * 0.8,
              hz * 0.2 * (1 - k / 14),
            ] as Node;
          })
        : b.horn === 'tusk'
          ? (([u, v]) =>
              [
                [u, v, hz * 0.13],
                [u + hz * 0.45, v + hz * 0.35, hz * 0.1],
                [u + hz * 0.95, v + hz * 0.1, hz * 0.04],
              ] as Node[])(at(0.6, 0.62))
          : b.horn === 'single'
            ? (([u, v]) =>
                [
                  [u, v, hz * 0.17],
                  [u + hz * 0.7, v - hz * 0.95, hz * 0.09],
                  [u + hz * 1.35, v - hz * 1.75, hz * 0.02],
                ] as Node[])(at(0.35, -0.55))
            : [
                [a, c, hz * 0.16],
                [a - hz * 0.3, c - hz * 0.75, hz * 0.11],
                [a - hz * 0.02, c - hz * 1.5, hz * 0.03],
              ];
    const all = [n];
    if (b.horn === 'branch') {
      n.length = 0;
      n.push(
        [a, c, hz * 0.12],
        [a - hz * 0.7, c - hz * 0.8, hz * 0.09],
        [a - hz * 0.5, c - hz * 2, hz * 0.03],
      );
      for (const [u, l, d] of [
        [0.3, 0.8, 0.5],
        [0.62, 0.8, 0.3],
        [0.8, 0.6, -0.5],
      ]) {
        const px = a - hz * 0.75 * Math.min(1, u * 1.8);
        const py = c - hz * 2 * u * 0.85;
        all.push([
          [px, py, hz * 0.08],
          [px + hz * d * l, py - hz * l, hz * 0.025],
        ]);
      }
    }
    for (const m of all) tube(g, m, o * 0.8);
    g.fillStyle = css(s ? mix(col, 0x16313b, 0.2) : col);
    for (const m of all) tube(g, m);
  };
  if (b.horns && b.horn !== 'none') {
    for (let k = b.horn === 'single' ? 0 : Math.min(3, b.horns - 1); k >= 0; k--) horn(k);
  }
  if (b.ears > 0.05 && !sea) {
    const big = b.ears > 1.2 && b.hide === 'skin';
    const [a, c] = at(-0.35, -0.55);
    if (big) {
      g.beginPath();
      g.ellipse(a - hz * 0.35, c + hz * 0.65, hz * b.ears * 0.42, hz * b.ears * 0.62, 0.25, 0, 7);
      g.fillStyle = css(mix(b.c1, b.c2, 0.4));
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = o;
      g.stroke();
    } else {
      leafy(
        g,
        a + hz * 0.25,
        c,
        -1.75,
        hz * b.ears * 1.5,
        hz * (0.3 + b.ears * 0.12),
        mix(b.c1, 0x16313b, 0.25),
        o * 0.8,
      );
      leafy(g, a, c, -2.1, hz * b.ears * 1.5, hz * (0.34 + b.ears * 0.14), b.c1, o);
      leafy(g, a - 1, c - 2, -2.1, hz * b.ears, hz * 0.18, mix(b.c2, 0xd98a80, 0.35), 0);
    }
  }
  if (beak) {
    const L = hz * (0.7 + b.snout * 1.3);
    g.beginPath();
    g.moveTo(...at(0.5, -0.42));
    g.quadraticCurveTo(
      at(0.5, 0)[0] + L * 0.7,
      at(0, -0.35)[1],
      at(0.55, 0)[0] + L,
      at(0, b.snout < 0.9 ? 0.42 : 0.2)[1],
    );
    g.quadraticCurveTo(at(0.5, 0)[0] + L * 0.5, at(0, 0.36)[1], ...at(0.45, 0.45));
    g.closePath();
    g.fillStyle = css(mix(b.c3, 0xd9a322, 0.35));
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = o;
    g.stroke();
  } else if (!trunk) {
    const e = pt(hx + sl + h * 0.18, hy + h * (0.16 + ha));
    g.fillStyle = INK;
    g.beginPath();
    g.arc(e[0], e[1], hz * 0.09, 0, 7);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = o * 0.8;
    g.beginPath();
    g.moveTo(...pt(hx + sl + h * 0.22, hy + h * (0.5 + ha)));
    g.quadraticCurveTo(...pt(hx + sl * 0.6, hy + h * (0.55 + ha)), ...pt(hx + sl * 0.3, hy + h * 0.42));
    g.stroke();
    if (x.diet === 'meat' && x.temper > 0.4) {
      g.fillStyle = '#f7f2e4';
      for (let k = 0; k < 3; k++) {
        const [a, c] = pt(hx + sl * (0.95 - k * 0.22), hy + h * (0.52 + ha));
        g.beginPath();
        g.moveTo(a - hz * 0.08, c);
        g.lineTo(a, c + hz * 0.26);
        g.lineTo(a + hz * 0.08, c);
        g.fill();
        g.lineWidth = 0.6;
        g.stroke();
      }
    }
  }
  const eyes = Math.max(1, Math.round(b.eyes / 2));
  for (let k = 0; k < eyes; k++) {
    const [a, c] = at(0.3 - k * 0.44, -0.2 - (k % 2) * 0.24);
    const z = Math.max(1.5, hz * (0.2 - k * 0.035));
    dot(
      g,
      a,
      c,
      z,
      x.monster ? 0xf0c040 : x.temper > 0.65 && x.diet === 'meat' ? 0xe8c860 : 0xf7f2e4,
      Math.min(1.2, z * 0.4),
    );
    g.fillStyle = INK;
    g.beginPath();
    if (x.monster) g.ellipse(a + z * 0.2, c, z * 0.22, z * 0.75, 0, 0, 7);
    else g.arc(a + z * 0.2, c, z * 0.52, 0, 7);
    g.fill();
  }
  if (b.foot === 'claw' && b.legs) {
    g.fillStyle = '#f0e8d4';
    g.strokeStyle = INK;
    g.lineWidth = 0.7;
    for (const n of near) {
      if (n.length === 2) {
        for (let k = 0; k < 3; k++) {
          const a = n[1][0] + n[1][2] * (0.2 + k * 0.5);
          const c = n[1][1];
          g.beginPath();
          g.moveTo(a - 2, c);
          g.lineTo(a + 4, c + n[1][2]);
          g.lineTo(a + 1, c - 2);
          g.closePath();
          g.fill();
          g.stroke();
        }
      }
    }
  }
  if (b.foot === 'hoof') {
    g.fillStyle = css(b.c3);
    for (const n of near) {
      if (n.length === 2) {
        const [a, c, z] = n[0];
        g.beginPath();
        g.moveTo(a - z * 1.3, c - z);
        g.lineTo(a + z * 2.4, c - z);
        g.lineTo(a + z * 3, c + z * 1.1);
        g.lineTo(a - z * 1.5, c + z * 1.1);
        g.closePath();
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 0.8;
        g.stroke();
      }
    }
  }
  if (wingy && !sea) wing(false);
  g.restore();
  return { foot: H - 13, unit: Z / Math.max(0.05, x.size), right: ox + rightX * Z };
}
/** One of the thinking kinds, standing. */
export function person(g: G, f: Folk, limbs: number, W: number, H: number, seed: number, cloth = 0x2b6f73) {
  const R = rng(seed);
  const skin = f.skin[Math.floor(R() * f.skin.length)];
  const k = Math.min(1, 0.62 + f.tall * 0.2);
  const base = H - 12;
  const h = (H - 34) * k;
  const cx = W / 2;
  const hr = h * 0.105 * (f.tall < 1.4 ? 1.25 : 1);
  const hy = base - h + hr * 1.3;
  const sh = hy + hr * 1.75;
  const arms = Math.max(1, Math.round((limbs - 2) / 2));
  const bw = h * 0.13;
  const o = 1.7;
  const dark = mix(cloth, 0x16313b, 0.45);
  const O = () => {
    g.strokeStyle = INK;
    g.lineWidth = o;
    g.stroke();
  };
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.fillStyle = 'rgba(22,49,59,.13)';
  g.beginPath();
  g.ellipse(cx, base + 1, h * 0.24, 5, 0, 0, 7);
  g.fill();
  for (const s of [-1, 1]) {
    const n: Node[] = [
      [cx + s * bw * 0.45, base - h * 0.42, h * 0.05],
      [cx + s * bw * 0.5, base - h * 0.2, h * 0.036],
      [cx + s * bw * 0.5, base - 3, h * 0.028],
      [cx + s * bw * 0.85, base - 2, h * 0.025],
    ];
    g.fillStyle = INK;
    tube(g, n, o);
    g.fillStyle = css(mix(skin, 0x5b4532, 0.35));
    tube(g, n);
  }
  for (let a = arms - 1; a >= 0; a--) {
    for (const s of [-1, 1]) {
      const y = sh + a * h * 0.085 + h * 0.03;
      const u = a === 0 && s === 1;
      const n: Node[] = u
        ? [
            [cx + s * bw, y, h * 0.034],
            [cx + s * bw * 1.9, y + h * 0.1, h * 0.026],
            [cx + s * bw * 2.2, y - h * 0.04, h * 0.026],
          ]
        : [
            [cx + s * bw, y, h * 0.034],
            [cx + s * bw * (1.5 + a * 0.3), y + h * 0.15, h * 0.026],
            [cx + s * bw * (1.3 + a * 0.5), y + h * 0.29, h * 0.024],
          ];
      if (u) {
        g.strokeStyle = INK;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(n[2][0], base);
        g.lineTo(n[2][0], hy - h * 0.06);
        g.stroke();
        g.strokeStyle = '#a9814f';
        g.lineWidth = 2.6;
        g.stroke();
      }
      g.fillStyle = INK;
      tube(g, n, o);
      g.fillStyle = css(skin);
      tube(g, n);
    }
  }
  g.beginPath();
  g.moveTo(cx - bw * 1.05, sh);
  g.quadraticCurveTo(cx, sh - h * 0.05, cx + bw * 1.05, sh);
  g.lineTo(cx + bw * 0.86, sh + h * 0.25);
  g.lineTo(cx + bw * 1.45, base - h * 0.17);
  g.quadraticCurveTo(cx, base - h * 0.12, cx - bw * 1.45, base - h * 0.17);
  g.lineTo(cx - bw * 0.86, sh + h * 0.25);
  g.closePath();
  g.fillStyle = css(cloth);
  g.fill();
  O();
  g.fillStyle = css(dark);
  g.fillRect(cx - bw * 0.88, sh + h * 0.235, bw * 1.76, h * 0.035);
  g.strokeStyle = css(mix(cloth, 0xf0d070, 0.6));
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(cx - bw * 1.4, base - h * 0.185);
  g.quadraticCurveTo(cx, base - h * 0.135, cx + bw * 1.4, base - h * 0.185);
  g.stroke();
  const n: Node[] = [
    [cx, sh, hr * 0.5],
    [cx, hy + hr * 0.6, hr * 0.46],
  ];
  g.fillStyle = INK;
  tube(g, n, o);
  g.fillStyle = css(mix(skin, 0x16313b, 0.14));
  tube(g, n);
  if (f.horn) {
    for (const s of f.horn === 1 ? [0] : [-1, 1]) {
      const b: Node[] = [
        [cx + s * hr * 0.6, hy - hr * 0.7, hr * 0.2],
        [cx + s * hr * 1.15, hy - hr * 1.4, hr * 0.13],
        [cx + s * hr * (f.horn === 2 ? 0.75 : 1.5), hy - hr * 2.1, hr * 0.04],
      ];
      const all =
        f.horn === 3 && s
          ? [
              b,
              [
                [cx + s * hr * 1.2, hy - hr * 1.45, hr * 0.09],
                [cx + s * hr * 1.95, hy - hr * 1.75, hr * 0.03],
              ] as Node[],
            ]
          : [b];
      g.fillStyle = INK;
      for (const q of all) tube(g, q, 1.2);
      g.fillStyle = '#e3d6b8';
      for (const q of all) tube(g, q);
    }
  }
  for (const s of [-1, 1]) {
    if (f.ear > 0.75) {
      leafy(
        g,
        cx + s * hr * 0.8,
        hy + 1,
        s > 0 ? -0.45 : Math.PI + 0.45,
        hr * f.ear * 1.25,
        hr * 0.34,
        skin,
        o * 0.8,
      );
    } else {
      g.beginPath();
      g.ellipse(cx + s * hr * 0.98, hy + 1, hr * 0.2, hr * 0.32, 0, 0, 7);
      g.fillStyle = css(skin);
      g.fill();
      O();
    }
  }
  g.beginPath();
  g.moveTo(cx - hr * 0.95, hy - hr * 0.2);
  g.bezierCurveTo(cx - hr, hy - hr * 1.5, cx + hr, hy - hr * 1.5, cx + hr * 0.95, hy - hr * 0.2);
  g.bezierCurveTo(cx + hr * 0.95, hy + hr * 0.8, cx + hr * 0.4, hy + hr * 1.2, cx, hy + hr * 1.2);
  g.bezierCurveTo(cx - hr * 0.4, hy + hr * 1.2, cx - hr * 0.95, hy + hr * 0.8, cx - hr * 0.95, hy - hr * 0.2);
  g.fillStyle = css(skin);
  g.fill();
  O();
  if (f.beast < 0 || f.brow < 0.3) {
    g.beginPath();
    g.moveTo(cx - hr, hy - hr * 0.1);
    g.bezierCurveTo(cx - hr * 1.15, hy - hr * 1.75, cx + hr * 1.15, hy - hr * 1.75, cx + hr, hy - hr * 0.1);
    g.quadraticCurveTo(cx + hr * 0.3, hy - hr * 0.95, cx - hr, hy - hr * 0.1);
    g.fillStyle = css(mix(0x2a2220, 0x8a5a34, R()));
    g.fill();
    O();
  } else {
    for (let q = 0; q < 7; q++) {
      leafy(
        g,
        cx + (q - 3) * hr * 0.17,
        hy - hr * 1.05 + Math.abs(q - 3) * 1.4,
        -Math.PI / 2 + (q - 3) * 0.2,
        hr * f.brow * 0.9,
        2.6,
        mix(skin, 0x16313b, 0.45),
        0.7,
      );
    }
  }
  const e = Math.max(1, Math.round(Math.max(2, f.eye === 1 ? 2 : f.eye) / 2));
  for (let q = 0; q < e; q++) {
    for (const s of [-1, 1]) {
      const x = cx + s * hr * (0.36 + q * 0.12);
      const y = hy + hr * (0.06 - q * 0.34);
      const z = Math.max(1.5, hr * (0.17 - q * 0.03));
      dot(g, x, y, z, 0xf7f2e4, 0.8);
      g.fillStyle = INK;
      g.beginPath();
      g.arc(x, y, z * 0.6, 0, 7);
      g.fill();
    }
  }
  g.strokeStyle = INK;
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(cx - hr * 0.26, hy + hr * 0.72);
  g.quadraticCurveTo(cx, hy + hr * 0.84, cx + hr * 0.26, hy + hr * 0.7);
  g.stroke();
}

// ---- stones
export function matter(g: G, m: Matter, W: number, H: number) {
  const R = rng(m.role * 991 + m.color);
  const cx = W / 2;
  const base = H - 18;
  const pale = mix(m.color, 0xffffff, 0.45);
  const dark = mix(m.color, 0x16313b, 0.5);
  g.lineJoin = 'round';
  g.fillStyle = 'rgba(22,49,59,.13)';
  g.beginPath();
  g.ellipse(cx, base + 4, W * 0.32, 6, 0, 0, 7);
  g.fill();
  const O = (w = 1.4) => {
    g.strokeStyle = INK;
    g.lineWidth = w;
    g.stroke();
  };
  const poly = (p: P[], c: number, w = 1.2) => {
    g.beginPath();
    p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
    g.closePath();
    g.fillStyle = css(c);
    g.fill();
    if (w) O(w);
  };
  /** A rough lump: a many-sided shape, cut into facets that catch the light. */
  const lump = (x: number, y: number, rx: number, ry: number, c: number, n: number) => {
    const ring: P[] = Array.from({ length: n }, (_, k) => {
      const a = (k / n) * Math.PI * 2 + 0.2;
      const q = 0.82 + R() * 0.3;
      return [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q];
    });
    const inn: P[] = ring.map(([a, b]) => [
      x + (a - x) * (0.45 + R() * 0.2) - rx * 0.08,
      y + (b - y) * (0.45 + R() * 0.2) - ry * 0.16,
    ]);
    ring.forEach((a, i) => {
      const j = (i + 1) % n;
      const lit = ((x - (a[0] + ring[j][0]) / 2) / rx) * 0.35 + ((y - (a[1] + ring[j][1]) / 2) / ry) * 0.65;
      poly(
        [a, ring[j], inn[j], inn[i]],
        lit > 0 ? mix(c, 0xffffff, lit * (0.25 + m.shine * 0.45)) : mix(c, 0x16313b, -lit * 0.7),
        0.7,
      );
    });
    poly(inn, mix(c, 0xffffff, 0.12 + m.shine * 0.2), 0.7);
    g.beginPath();
    ring.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
    g.closePath();
    O(1.7);
    return inn;
  };
  const prism = (x: number, y: number, l: number, w: number, a: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    const n = Math.max(3, m.sides);
    const f = Math.max(2, Math.ceil(n / 2));
    for (let k = 0; k < f; k++) {
      const u = -Math.cos((k / f) * Math.PI) * w;
      const v = -Math.cos(((k + 1) / f) * Math.PI) * w;
      const t = (k + 0.5) / f;
      const c = mix(mix(pale, m.color, t * 1.6 > 1 ? 1 : t * 1.6), dark, Math.max(0, t - 0.4) * 1.2);
      poly(
        [
          [u, 0],
          [v, 0],
          [v, -l],
          [u, -l],
        ],
        c,
        0.8,
      );
      poly(
        [
          [u, -l],
          [v, -l],
          [0, -l - w * (0.8 + m.spread)],
        ],
        mix(c, 0xffffff, 0.22),
        0.8,
      );
    }
    g.beginPath();
    g.moveTo(-w, 0);
    g.lineTo(-w, -l);
    g.lineTo(0, -l - w * (0.8 + m.spread));
    g.lineTo(w, -l);
    g.lineTo(w, 0);
    g.closePath();
    O(1.6);
    g.restore();
  };
  if (m.kind === 'gem') {
    lump(cx, base - 8, W * 0.3, 17, 0x9aa09a, 9);
    const n = 5 + Math.floor(m.spread * 4);
    const o = Array.from({ length: n }, (_, k) => k - (n - 1) / 2).sort((a, b) => Math.abs(b) - Math.abs(a));
    for (const k of o) {
      prism(
        cx + k * 11,
        base - 13,
        H * (0.5 - Math.abs(k) * 0.075) * (0.8 + R() * 0.25),
        9 + R() * 6,
        k * (0.1 + m.spread * 0.16),
      );
    }
  } else if (m.kind === 'salt') {
    for (let k = 0; k < 8; k++) {
      const s = 17 + R() * 25;
      const x = cx + (R() - 0.5) * W * 0.4;
      const y = base - (k < 5 ? 0 : 22 + R() * 22);
      const d = s * 0.42;
      poly(
        [
          [x - s / 2, y],
          [x + s / 2, y],
          [x + s / 2, y - s],
          [x - s / 2, y - s],
        ],
        mix(m.color, 0xffffff, 0.25),
      );
      poly(
        [
          [x - s / 2, y - s],
          [x + s / 2, y - s],
          [x + s / 2 + d, y - s - d * 0.6],
          [x - s / 2 + d, y - s - d * 0.6],
        ],
        mix(m.color, 0xffffff, 0.6),
      );
      poly(
        [
          [x + s / 2, y],
          [x + s / 2 + d, y - d * 0.6],
          [x + s / 2 + d, y - s - d * 0.6],
          [x + s / 2, y - s],
        ],
        mix(m.color, 0x16313b, 0.24),
      );
    }
  } else if (m.kind === 'stone') {
    for (const [x, y, w, h] of [
      [-0.3, 0, 0.58, 0.3],
      [-0.2, -0.3, 0.44, 0.24],
    ]) {
      const X = cx + x * W;
      const Y = base + y * H;
      const w1 = w * W;
      const h1 = h * H;
      const d = 26;
      g.save();
      poly(
        [
          [X, Y],
          [X + w1, Y],
          [X + w1, Y - h1],
          [X, Y - h1],
        ],
        m.color,
        1.6,
      );
      g.clip();
      g.strokeStyle = css(mix(m.color, 0x16313b, 0.3), 0.7);
      for (let k = 0; k < 6; k++) {
        g.lineWidth = 0.7 + R() * 1.8;
        let yy = Y - R() * h1;
        g.beginPath();
        g.moveTo(X, yy);
        for (let q = X; q < X + w1; q += 10) {
          yy += (R() - 0.42) * 9;
          g.lineTo(q, yy);
        }
        g.stroke();
      }
      g.restore();
      poly(
        [
          [X, Y - h1],
          [X + w1, Y - h1],
          [X + w1 + d, Y - h1 - 13],
          [X + d, Y - h1 - 13],
        ],
        mix(m.color, 0xffffff, 0.35),
        1.4,
      );
      poly(
        [
          [X + w1, Y],
          [X + w1 + d, Y - 13],
          [X + w1 + d, Y - h1 - 13],
          [X + w1, Y - h1],
        ],
        mix(m.color, 0x16313b, 0.26),
        1.4,
      );
    }
  } else if (m.sides === 0) {
    g.beginPath();
    g.ellipse(cx, base - 6, W * 0.33, 20, 0, 0, 7);
    g.fillStyle = css(m.color);
    g.fill();
    O(1.6);
    g.fillStyle = css(mix(m.color, 0xffffff, 0.35), 0.75);
    g.beginPath();
    g.ellipse(cx - W * 0.1, base - 11, W * 0.13, 5, -0.1, 0, 7);
    g.fill();
    for (const [x, y, r] of [
      [0, 0.52, 25],
      [-32, 0.32, 11],
      [30, 0.36, 14],
    ]) {
      const X = cx + x;
      const Y = base - y * H;
      g.beginPath();
      g.moveTo(X, Y - r * 1.9);
      g.bezierCurveTo(X + r * 0.4, Y - r, X + r, Y - r * 0.4, X + r, Y);
      g.arc(X, Y, r, 0, Math.PI);
      g.bezierCurveTo(X - r, Y - r * 0.4, X - r * 0.4, Y - r, X, Y - r * 1.9);
      g.fillStyle = css(m.color);
      g.fill();
      O(1.6);
      g.fillStyle = css(pale, 0.8);
      g.beginPath();
      g.ellipse(X - r * 0.36, Y - 1, r * 0.16, r * 0.42, 0.3, 0, 7);
      g.fill();
    }
  } else if (m.kind === 'fuel') {
    for (const [x, y, r] of [
      [-0.18, 0.12, 0.17],
      [0.19, 0.11, 0.15],
      [0.01, 0.23, 0.2],
    ]) {
      lump(cx + x * W, base - y * H, r * W, r * W * 0.8, m.color, 8);
    }
  } else {
    // Metal: the ore as it is found, with the metal showing, and a bar beside it.
    const inn = lump(cx - W * 0.14, base - H * 0.24, W * 0.24, H * 0.26, 0x8d8a80, 9);
    g.save();
    g.beginPath();
    inn.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
    g.closePath();
    g.clip();
    for (let k = 0; k < 12; k++) {
      const x = cx - W * 0.14 + (R() - 0.5) * W * 0.3;
      const y = base - H * 0.28 + (R() - 0.5) * H * 0.3;
      const s = 5 + R() * 11;
      const n = Math.max(3, m.sides);
      const t = R() * 3;
      poly(
        Array.from({ length: n }, (_, q) => [
          x + Math.cos(t + (q / n) * 6.283) * s,
          y + Math.sin(t + (q / n) * 6.283) * s * 0.8,
        ]),
        mix(m.color, 0xffffff, R() * 0.5 * m.shine),
        0.7,
      );
    }
    g.restore();
    const x = cx + W * 0.06;
    const y = base;
    const w = W * 0.27;
    const h = 25;
    const d = 17;
    poly(
      [
        [x, y],
        [x + w, y],
        [x + w - 7, y - h],
        [x + 7, y - h],
      ],
      m.color,
      1.6,
    );
    poly(
      [
        [x + 7, y - h],
        [x + w - 7, y - h],
        [x + w - 7 + d, y - h - 11],
        [x + 7 + d, y - h - 11],
      ],
      mix(m.color, 0xffffff, 0.3 + m.shine * 0.3),
      1.4,
    );
    poly(
      [
        [x + w, y],
        [x + w + d, y - 11],
        [x + w - 7 + d, y - h - 11],
        [x + w - 7, y - h],
      ],
      mix(m.color, 0x16313b, 0.32),
      1.4,
    );
    g.strokeStyle = 'rgba(255,255,255,.7)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x + 16, y - 6);
    g.lineTo(x + 26, y - h + 5);
    g.stroke();
  }
  if (m.glow) {
    g.globalCompositeOperation = 'screen';
    const q = g.createRadialGradient(cx, H * 0.5, 4, cx, H * 0.5, H * 0.6);
    q.addColorStop(0, css(mix(m.color, 0xffffff, 0.3), 0.5 * m.glow));
    q.addColorStop(1, css(m.color, 0));
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  }
}

// ---- the world itself
/** The whole map wrapped on a ball, under its own sun, with its moons. */
export function globe(g: G, m: StaticMap, n: Nature, W: number, H: number, turn: number) {
  g.fillStyle = '#0f2029';
  g.fillRect(0, 0, W, H);
  const R0 = rng(m.cfg.seed);
  for (let k = 0; k < 90; k++) {
    g.fillStyle = `rgba(255,255,255,${0.15 + R0() * 0.6})`;
    g.fillRect(R0() * W, R0() * H, 1.2, 1.2);
  }
  for (let k = 0; k < n.suns; k++) {
    const x = W * 0.1 + k * 30;
    const y = H * 0.2 + k * 18;
    const r = 15 - k * 5;
    const q = g.createRadialGradient(x, y, r * 0.5, x, y, r * 5);
    q.addColorStop(0, css(n.star.color, 0.9));
    q.addColorStop(0.2, css(n.star.color, 0.35));
    q.addColorStop(1, css(n.star.color, 0));
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
    g.fillStyle = css(mix(n.star.color, 0xffffff, 0.5));
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  const r = Math.round(H * 0.4);
  const S = r * 2;
  const dpr = g.getTransform().a || 1;
  const cv = document.createElement('canvas');
  const D = Math.round(S * dpr);
  cv.width = cv.height = D;
  const q = cv.getContext('2d')!;
  const im = q.createImageData(D, D);
  const leaf = hue(n.leaf, isStrange(n.kind) ? 0.32 : 0.35, 0.42);
  const sea = isStrange(n.kind) ? hue(n.water, 0.3, 0.42) : 0x4a7f92;
  const land = [
    0,
    0,
    0xf2f6f7,
    0xb9beae,
    mix(leaf, 0x3a5a50, 0.45),
    leaf,
    mix(leaf, 0xd9d090, 0.35),
    0xc4b98a,
    0xdcc292,
    0xc6b674,
    mix(leaf, 0x16313b, 0.3),
    0x8a8074,
    mix(leaf, 0x4a6a60, 0.3),
    mix(leaf, 0xc8b070, 0.45),
  ];
  const tilt = (n.tilt * Math.PI) / 180;
  const ct = Math.cos(tilt);
  const sn = Math.sin(tilt);
  const sun = [-0.62, -0.42, 0.66];
  for (let y = 0; y < D; y++) {
    for (let x = 0; x < D; x++) {
      const u = ((x + 0.5) / D) * 2 - 1;
      const v = ((y + 0.5) / D) * 2 - 1;
      const d = u * u + v * v;
      const i = (y * D + x) * 4;
      if (d > 1) continue;
      const z = Math.sqrt(1 - d);
      const a = u * ct + v * sn;
      const b = -u * sn + v * ct;
      const lat = Math.asin(b) / Math.PI + 0.5;
      const lon = (((Math.atan2(a, z) / (2 * Math.PI) + turn) % 1) + 1) % 1;
      const mx = lon * m.w;
      const my = lat * m.h;
      const jx = Math.min(m.w - 1, Math.max(0, Math.floor(mx + (R0() - 0.5) * 1.1)));
      const c = Math.min(m.n - 1, Math.floor(Math.max(0, my + (R0() - 0.5) * 0.9)) * m.w + jx);
      const hh =
        m.hm[
          Math.min(m.hh - 1, Math.floor((my / m.h) * m.hh)) * m.hw +
            Math.min(m.hw - 1, Math.floor((mx / m.w) * m.hw))
        ];
      let k = hh > 0 ? land[m.biome[c]] || 0xb9b48a : mix(sea, 0x122f3c, Math.min(0.6, -hh * 1.4));
      if (hh > 0.62) k = mix(k, 0xf2f6f7, 0.6);
      if (m.mana && m.mana[c] > 0.45) k = mix(k, 0x9a80ff, 0.55);
      const l = Math.max(0.06, u * sun[0] + v * sun[1] + z * sun[2]) * 1.15;
      const e = Math.pow(1 - z, 3) * 0.55;
      const t = n.star.color;
      im.data[i] = Math.min(
        255,
        ((k >> 16) & 255) * l * (0.7 + (0.3 * ((t >> 16) & 255)) / 255) + 120 * e * l,
      );
      im.data[i + 1] = Math.min(
        255,
        ((k >> 8) & 255) * l * (0.7 + (0.3 * ((t >> 8) & 255)) / 255) + 170 * e * l,
      );
      im.data[i + 2] = Math.min(255, (k & 255) * l * (0.7 + (0.3 * (t & 255)) / 255) + 210 * e * l);
      im.data[i + 3] = 255 * Math.min(1, (1 - Math.sqrt(d)) * r * dpr);
    }
  }
  q.putImageData(im, 0, 0);
  const gx = W * 0.5 - r;
  const gy = H * 0.5 - r;
  g.drawImage(cv, gx, gy, S, S);
  n.moons.forEach((o, k) => {
    const x = W * (0.78 + k * 0.075);
    const y = H * (0.3 + ((k * 0.37) % 0.5));
    const s = 6 + o.size * 8;
    const f = g.createRadialGradient(x - s * 0.5, y - s * 0.4, 1, x, y, s * 1.2);
    f.addColorStop(0, css(mix(o.color, 0xffffff, 0.3)));
    f.addColorStop(1, css(mix(o.color, 0x0f2029, 0.8)));
    g.fillStyle = f;
    g.beginPath();
    g.arc(x, y, s, 0, 7);
    g.fill();
  });
}
