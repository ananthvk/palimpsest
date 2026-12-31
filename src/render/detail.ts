// What you see when you lean in: woods, ploughland and rooftops, all placed from the same cells the simulation uses.
import { column, shorter } from '../sim/around';
import type { StaticMap } from '../sim/terrain';
import type { CityV } from '../protocol';
import type { Cam } from './overlay';
import type { Layers } from '../protocol';
import { THICK, dwelling, growth } from './woods';
import { ageOf } from './folk';
import { stamp } from './icons/sheet';

const rnd = (i: number, k: number) => {
  let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
/** Units of the drawings across the size that a plant or a house is asked for in. */
const UNITS = 48;
/** What grows in each kind of country, and how much of it. */
const TREE: Record<number, string> = { 4: 'fir', 5: 'oak', 10: 'jungle', 13: 'olive', 9: 'acacia' };
const DENSE: Record<number, number> = { 4: 2, 5: 2, 10: 3, 13: 1, 9: 0.5 };
const HOUSE = ['hut', 'house', 'hall', 'tower'];
const place = (g: CanvasRenderingContext2D, name: string, x: number, y: number, s: number) =>
  stamp(g, name, x, y, s / UNITS);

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
                `field ${Math.floor(rnd(i, k + 5) * 3)}`,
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
      else if (TREE[b]) place(g, TREE[b], X(u), Y(v), size * 0.85);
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
          } else place(g, HOUSE[h], X(hx), Y(hy) + z * 0.1, z * (h === 3 ? 0.62 : 0.44));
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
