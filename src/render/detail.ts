// What you see when you lean in: woods, ploughland and rooftops, all placed from the same cells the simulation uses.
import { column, shorter } from '../sim/around';
import type { StaticMap } from '../sim/terrain';
import type { CityV } from '../protocol';
import type { Cam } from './overlay';
import type { Layers } from '../protocol';
import { THICK, dwelling, growth } from './woods';
import { ageOf } from './folk';

const rnd = (i: number, k: number) => {
  let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
const S = 48;
const sprites: Record<string, HTMLCanvasElement> = {};
const sprite = (k: string, f: (g: CanvasRenderingContext2D) => void) =>
  (sprites[k] ??= (() => {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    g.translate(S / 2, S - 4);
    g.lineJoin = 'round';
    f(g);
    return c;
  })());
const poly = (g: CanvasRenderingContext2D, p: number[], fill: string, line = '#2a3b35', w = 1.6) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (w) {
    g.strokeStyle = line;
    g.lineWidth = w;
    g.stroke();
  }
};
const round = (hue: string, dark: string) => (g: CanvasRenderingContext2D) => {
  g.strokeStyle = '#4a3a28';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(0, -14);
  g.stroke();
  g.fillStyle = dark;
  g.beginPath();
  g.arc(1, -20, 12, 0, 7);
  g.fill();
  g.fillStyle = hue;
  g.beginPath();
  g.arc(-2, -23, 9.5, 0, 7);
  g.fill();
};
const TREE: Record<number, () => HTMLCanvasElement> = {
  4: () =>
    sprite('fir', g => {
      poly(g, [-9, -4, 0, -22, 9, -4], '#2f5a4a', '', 0);
      poly(g, [-7, -14, 0, -34, 7, -14], '#3c6e58', '', 0);
      g.fillStyle = '#4a3a28';
      g.fillRect(-1.5, -4, 3, 4);
    }),
  5: () => sprite('oak', round('#6f9152', '#4d7044')),
  10: () => sprite('jungle', round('#4f8d55', '#2f6a49')),
  13: () => sprite('olive', round('#93a066', '#6f7f50')),
  9: () =>
    sprite('acacia', g => {
      g.strokeStyle = '#5a4630';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -16);
      g.stroke();
      g.fillStyle = '#7f8a45';
      g.beginPath();
      g.ellipse(0, -18, 14, 5, 0, 0, 7);
      g.fill();
    }),
};
const DENSE: Record<number, number> = { 4: 2, 5: 2, 10: 3, 13: 1, 9: 0.5 };
const field = (k: number) =>
  sprite(`field${k}`, g => {
    const [a, b] = [
      ['#d9c578', '#b89f51'],
      ['#b7c07a', '#8d9b57'],
      ['#cdb387', '#a98d5e'],
    ][k];
    poly(g, [-20, -4, -12, -18, 20, -18, 12, -4], a, b, 1.5);
    g.strokeStyle = b;
    g.lineWidth = 1.2;
    for (let i = 1; i < 5; i++) {
      g.beginPath();
      g.moveTo(-20 + i * 6.4, -4);
      g.lineTo(-12 + i * 6.4, -18);
      g.stroke();
    }
  });
const HOUSE = [
  () =>
    sprite('hut', g => {
      poly(g, [-8, 0, -8, -7, 8, -7, 8, 0], '#cbb391');
      poly(g, [-12, -6, 0, -20, 12, -6], '#a98a55');
    }),
  () =>
    sprite('house', g => {
      poly(g, [-9, 0, -9, -11, 9, -11, 9, 0], '#efe5cf');
      poly(g, [-12, -10, 0, -22, 12, -10], '#b35a45');
      g.fillStyle = '#4b3a33';
      g.fillRect(-2, -7, 4, 7);
    }),
  () =>
    sprite('hall', g => {
      poly(g, [-10, 0, -10, -17, 10, -17, 10, 0], '#eadfc8');
      poly(g, [-13, -16, -8, -26, 8, -26, 13, -16], '#6d7f86');
      g.fillStyle = '#4b5a60';
      for (const x of [-6, 0, 6]) g.fillRect(x - 1.3, -13, 2.6, 5);
    }),
  () =>
    sprite('tower', g => {
      poly(g, [-7, 0, -7, -36, 7, -36, 7, 0], '#c9d6da');
      g.fillStyle = '#5b7d8c';
      for (let y = -33; y < -4; y += 6) for (const x of [-4.5, 0, 4.5]) g.fillRect(x - 1.2, y, 2.4, 3.4);
    }),
];
const place = (g: CanvasRenderingContext2D, c: HTMLCanvasElement, x: number, y: number, s: number) =>
  g.drawImage(c, x - s / 2, y - s * (1 - 4 / S), s, s);

let cache: HTMLCanvasElement | null = null;
let was = '';
let at: Cam = { x: 0, y: 0, z: 1 };
/** Draws one plant or house that was made elsewhere, standing on its place. */
const stand = (g: CanvasRenderingContext2D, c: HTMLCanvasElement, x: number, y: number, s: number) =>
  g.drawImage(c, x - s / 2, y - s * 0.92, s, s);
/** How large plants stand, in provinces, and how many places a province has for them from afar and from near. */
const WOODS = { size: 0.4, few: 5, many: 9, near: 17 };
const rise = (a: number, b: number, x: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));
/** What the climate allows: no trees without rain or a river, few where it is bitterly cold or high up. */
function allowed(m: StaticMap, i: number): number {
  const water = Math.max(rise(0.16, 0.66, m.moist[i]), 0.55 * rise(6, 40, m.flux[i]));
  return water * rise(0.17, 0.36, m.temp[i]) * (1 - rise(0.35, 0.8, m.elev[i]));
}
/** Trees keep company. Runs from nothing in a clearing to about 1.9 in the thick of a wood. */
function grove(x: number, y: number): number {
  const [i, j] = [Math.floor(x * 0.9), Math.floor(y * 0.9)];
  const [u, v] = [x * 0.9 - i, y * 0.9 - j];
  const at = (a: number, b: number) => rnd((j + b) * 911 + i + a, 77);
  const top = at(0, 0) * (1 - u) + at(1, 0) * u;
  const low = at(0, 1) * (1 - u) + at(1, 1) * u;
  return 1.9 * rise(0.3, 0.75, top * (1 - v) + low * v);
}
/** Draws into a cached layer, so a still camera costs one copy per frame. */
export function drawDetail(
  out: CanvasRenderingContext2D,
  m: StaticMap,
  l: Layers,
  cs: CityV[],
  cam: Cam,
  W: number,
  H: number,
  d: number,
  stamp: string,
  rich: boolean,
) {
  if (cam.z < 12) return; // Drawn with a margin, so dragging only slides the picture until the edge comes near.
  const vw = W;
  const vh = H;
  const view = cam;
  const key = `${cam.z.toFixed(3)}|${W}|${H}|${rich}|${stamp}`;
  const M = Math.round(Math.min(160, W * 0.3));
  cache ??= document.createElement('canvas');
  let ox = (at.x - cam.x) * cam.z;
  let oy = (at.y - cam.y) * cam.z;
  if (key !== was || Math.abs(ox) > M || Math.abs(oy) > M) {
    was = key;
    at = { ...view };
    ox = oy = 0;
    W = vw + 2 * M;
    H = vh + 2 * M;
    const cw = Math.round(W * d);
    const ch = Math.round(H * d);
    if (cache.width !== cw || cache.height !== ch) {
      cache.width = cw;
      cache.height = ch;
    }
    const g = cache.getContext('2d')!;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, W, H);
    const z = cam.z;
    const X = (x: number) => (x - cam.x) * z + W / 2;
    const Y = (y: number) => (y - cam.y) * z + H / 2;
    const near = new Map<number, number>();
    for (const c of cs) {
      const r = 1 + Math.min(3, Math.sqrt(c.pop) * 0.13);
      const cx = c.cell % m.w;
      const cy = Math.floor(c.cell / m.w);
      for (let y = -3; y <= 3; y++) {
        for (let x = -3; x <= 3; x++) {
          const q = Math.sqrt(x * x + y * y);
          if (q > r) continue;
          const col = column(m, cx + x);
          const i = (cy + y) * m.w + col;
          if (col >= 0 && i >= 0 && i < m.n) near.set(i, Math.max(near.get(i) ?? 0, 1 - q / (r + 0.6)));
        }
      }
    }
    const x0 = Math.floor(cam.x - W / 2 / z) - 1;
    const x1 = Math.ceil(cam.x + W / 2 / z) + 1;
    const y0 = Math.max(0, Math.floor(cam.y - H / 2 / z) - 1);
    const y1 = Math.min(m.h - 1, Math.ceil(cam.y + H / 2 / z) + 1);
    const plants: [x: number, y: number, cell: number, k: number][] = [];
    const most = z < WOODS.near ? WOODS.few : WOODS.many;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const col = column(m, x);
        const i = y * m.w + col;
        if (col < 0 || !m.land[i] || m.elev[i] < 0.02) continue;
        // Beyond the seam the same land comes again, a whole world further on.
        const on = m.sx[i] + x - col;
        const b = m.biome[i];
        const pop = 2 ** (l.pop[i] / 20) / 4;
        const town = near.get(i) ?? 0;
        const farm = town * 0.75 + Math.min(0.5, pop / 90);
        if (town < 0.75 && farm > 0.3 && b !== 11 && b !== 2 && b !== 3) {
          const n = farm > 0.5 ? 2 : 1;
          for (let k = 0; k < n; k++) {
            if (rnd(i, k) < farm + 0.15) {
              place(
                g,
                field(Math.floor(rnd(i, k + 5) * 3)),
                X(on + (rnd(i, k + 9) - 0.5) * 0.8),
                Y(m.sy[i] + (rnd(i, k + 13) - 0.3) * 0.8),
                z * 0.62,
              );
            }
          }
        }
        const f = ((rich ? THICK[b] : DENSE[b]) ?? 0) * allowed(m, i);
        if (f > 0.02 && town < 0.5) {
          const open = 1 - Math.min(0.85, farm * 1.3);
          for (let k = 0; k < most; k++) {
            const u = on + (rnd(i, k + 30) - 0.5) * 1.1;
            const v = m.sy[i] + (rnd(i, k + 40) - 0.5) * 1.1 + 0.1;
            if (rnd(i, k + 20) < (f / 2.6) * open * grove(m.round ? (u + m.w) % m.w : u, v)) {
              plants.push([u, v, i, k]);
            }
          }
        }
      }
    }
    plants.sort((p, q) => p[1] - q[1]);
    for (const [u, v, i, k] of plants) {
      const b = m.biome[i];
      const own = rich ? growth(m, b, rnd(i, (k % 4) + 60)) : null;
      const size = z * WOODS.size * (0.75 + 0.5 * rnd(i, k + 50));
      if (own) stand(g, own[0], X(u), Y(v), size * own[1] * 1.45);
      else if (TREE[b]) place(g, TREE[b](), X(u), Y(v), size * 0.85);
    }
    if (z > 14) {
      for (const c of cs) {
        const x = X(cam.x + shorter(m, m.sx[c.cell] - cam.x));
        const y = Y(m.sy[c.cell]);
        if (x < -90 || y < -90 || x > W + 90 || y > H + 90) continue;
        const t = l.tech[c.cell];
        const n = Math.min(46, Math.round(3 + Math.sqrt(c.pop) * 1.5));
        const at: [number, number, number][] = [];
        for (let k = 0; k < n; k++) {
          const a = k * 2.39996 + rnd(c.cell, 60) * 6;
          const r = 0.42 + 0.17 * Math.sqrt(k + 0.5);
          const hx = m.sx[c.cell] + Math.cos(a) * r * 1.25;
          const hy = m.sy[c.cell] + Math.sin(a) * r * 0.8;
          const cell = Math.round(hy) * m.w + Math.round(hx);
          if (!m.land[cell]) continue;
          const u = rnd(c.cell, k + 70);
          at.push([
            hx,
            hy,
            t < 14
              ? 0
              : t < 30
                ? u < 0.85
                  ? 1
                  : 2
                : t < 38
                  ? u < 0.5
                    ? 1
                    : 2
                  : k < n * 0.4 && u < 0.75
                    ? 3
                    : u < 0.6
                      ? 2
                      : 1,
          ]);
        }
        at.sort((a, b) => a[1] - b[1]);
        for (const [hx, hy, h] of at) {
          if (rich) {
            const big = h === 3 || (h === 2 && t < 38) || rnd(c.cell, Math.round(hx * 97)) < 0.2;
            const home = dwelling(ageOf(t), big ? 1 : 0, m.biome[c.cell], l.cul[c.cell]);
            stand(g, home, X(hx), Y(hy) + z * 0.1, z * 0.58);
          } else place(g, HOUSE[h](), X(hx), Y(hy) + z * 0.1, z * (h === 3 ? 0.62 : 0.44));
        }
      }
    }
  }
  out.save();
  out.setTransform(1, 0, 0, 1, 0, 0);
  out.globalAlpha = Math.min(1, (cam.z - 12) / 4);
  out.drawImage(cache, Math.round((ox - M) * d), Math.round((oy - M) * d));
  out.restore();
}
