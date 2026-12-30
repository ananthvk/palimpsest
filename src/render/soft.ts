// The map without the graphics card. Some phones and browsers refuse WebGL, and a world nobody can see is no use.
// The land is painted once into a picture, province by province, and the picture is then moved and stretched.
import { column, shorter } from '../sim/around';
import type { StaticMap } from '../sim/terrain';
import type { Paint } from './gl';

/** What both ways of drawing the land can do. `gl.ts` is the other one. */
export interface LandPainter {
  w: number;
  setMap(m: StaticMap): void;
  setPaint(p: Paint): void;
  draw(
    cam: { x: number; y: number; z: number },
    dpr: number,
    sel: number,
    hov: number,
    fast?: boolean,
    line?: number,
    /** Above 1, light and shade are worked out finely. */ relief?: number,
  ): void;
}
type Rgb = [number, number, number];
const SEA: Rgb = [95, 147, 163];
const SHALLOW: Rgb = [167, 206, 206];
const NOISE = 256;

/** A square of smooth noise that repeats, made once and looked up after that. */
function noiseTile(): Float32Array {
  const tile = new Float32Array(NOISE * NOISE);
  let s = 12345;
  const roll = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 8) / 16777216;
  for (const [step, weight] of [
    [32, 0.5],
    [16, 0.27],
    [8, 0.15],
    [4, 0.08],
  ]) {
    const n = NOISE / step;
    const knots = Float32Array.from({ length: n * n }, roll);
    for (let y = 0; y < NOISE; y++) {
      for (let x = 0; x < NOISE; x++) {
        const cx = Math.floor(x / step);
        const cy = Math.floor(y / step);
        const u = smooth((x % step) / step);
        const v = smooth((y % step) / step);
        const at = (i: number, j: number) => knots[((cy + j) % n) * n + ((cx + i) % n)];
        const top = at(0, 0) + (at(1, 0) - at(0, 0)) * u;
        const low = at(0, 1) + (at(1, 1) - at(0, 1)) * u;
        tile[y * NOISE + x] += weight * (top + (low - top) * v);
      }
    }
  }
  return tile;
}
const smooth = (t: number) => t * t * (3 - 2 * t);
const step = (a: number, b: number, x: number) => smooth(Math.max(0, Math.min(1, (x - a) / (b - a))));
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
/** The colour of bare land by height, warmth and rain, the same scale the shader uses. */
function ground(h: number, warm: number, wet: number, mana: number): Rgb {
  const cold = blend([184, 188, 174], [102, 133, 112], step(0.22, 0.42, wet));
  const mild = blend(
    blend([230, 204, 154], [204, 197, 143], step(0.1, 0.22, wet)),
    blend([167, 185, 120], [106, 143, 100], step(0.4, 0.56, wet)),
    step(0.24, 0.36, wet),
  );
  const hot = blend(
    blend([230, 204, 154], [198, 186, 115], step(0.14, 0.42, wet)),
    [67, 123, 88],
    step(0.54, 0.72, wet),
  );
  let c = blend(blend(cold, mild, step(0.3, 0.44, warm)), hot, step(0.6, 0.76, warm));
  c = blend([241, 245, 246], c, step(0.06, 0.22, warm));
  c = blend(c, [156, 142, 125], step(0.42, 0.72, h) * 0.85);
  c = blend(c, [246, 247, 246], step(0.86, 1.02, h + (0.5 - warm) * 0.35));
  return blend(c, [143, 120, 204], step(0.34, 0.95, mana) * 0.62);
}

export class MapSoft implements LandPainter {
  w = 0;
  private h = 0;
  private round = false;
  /** Picture points to a province. Phones get fewer. */
  private grain: number;
  private pic = document.createElement('canvas');
  private noise = noiseTile();
  private cell = new Int32Array(0);
  private land = new Uint8ClampedArray(0);
  private shade = new Float32Array(0);
  private paint: Paint | null = null;
  private shown = -1;
  constructor(
    public cv: HTMLCanvasElement,
    light: boolean,
  ) {
    this.grain = light ? 7 : 9;
  }
  setMap(m: StaticMap) {
    this.w = m.w;
    this.h = m.h;
    this.round = m.round;
    const k = this.grain;
    const W = m.w * k;
    const H = m.h * k;
    this.pic.width = W;
    this.pic.height = H;
    this.cell = new Int32Array(W * H).fill(-1);
    this.land = new Uint8ClampedArray(W * H * 3);
    this.shade = new Float32Array(W * H).fill(1);
    const wave = (x: number, y: number) =>
      this.noise[(Math.floor(y) & (NOISE - 1)) * NOISE + (Math.floor(x) & (NOISE - 1))] - 0.5;
    const height = (x: number, y: number) => {
      const across = (x / m.w) * m.hw - 0.5;
      const fx = m.round ? (across + m.hw) % m.hw : Math.max(0, Math.min(m.hw - 1.001, across));
      const fy = Math.max(0, Math.min(m.hh - 1.001, (y / m.h) * m.hh - 0.5));
      const row = Math.floor(fy) * m.hw;
      const i = row + Math.floor(fx);
      const e = row + (Math.floor(fx + 1) % m.hw);
      const u = fx % 1;
      const top = m.hm[i] + (m.hm[e] - m.hm[i]) * u;
      const low = m.hm[i + m.hw] + (m.hm[e + m.hw] - m.hm[i + m.hw]) * u;
      return top + (low - top) * (fy % 1);
    };
    for (let py = 0; py < H; py++) {
      for (let px = 0; px < W; px++) {
        const o = py * W + px;
        const x = (px + 0.5) / k;
        const y = (py + 0.5) / k;
        const h = height(x, y) + wave(x * 19, y * 19) * 0.045;
        let c: Rgb;
        if (h <= 0) c = blend(SHALLOW, SEA, step(0, 1, Math.min(1, -h * 1.9)));
        else {
          const i = this.nearest(m, x + wave(x * 9, y * 9) * 1.1, y + wave(x * 9 + 90, y * 9 + 40) * 1.1);
          this.cell[o] = i;
          const at = i >= 0 ? i : Math.floor(y) * m.w + Math.floor(x);
          const wet = m.moist[at] + Math.min(0.25, Math.max(0, m.flux[at] - 8) / 90);
          c = ground(
            h + wave(x * 9, y * 9) * 0.1,
            m.temp[at] + wave(x * 5, y * 5) * 0.09,
            wet + wave(x * 5 + 30, y * 5) * 0.16,
            m.mana?.[at] ?? 0,
          );
          const slope =
            (height(x + 0.16, y) - height(x - 0.16, y)) * 1.94 +
            (height(x, y + 0.16) - height(x, y - 0.16)) * 2.44;
          this.shade[o] = Math.max(0.55, Math.min(1.35, 1 + slope * 1.55));
        }
        this.land.set(c, o * 3);
      }
    }
    this.shown = -1;
  }
  /** The province whose middle lies closest. */
  private nearest(m: StaticMap, x: number, y: number): number {
    const bx = Math.floor(x);
    const by = Math.floor(y);
    let best = 99;
    let got = -1;
    for (let v = Math.max(0, by - 1); v <= Math.min(m.h - 1, by + 1); v++) {
      for (let u = bx - 1; u <= bx + 1; u++) {
        const col = column(m, u);
        const i = v * m.w + col;
        if (col < 0 || !m.land[i]) continue;
        const d = shorter(m, m.sx[i] - x) ** 2 + (m.sy[i] - y) ** 2;
        if (d < best) {
          best = d;
          got = i;
        }
      }
    }
    return got;
  }
  setPaint(p: Paint) {
    this.paint = p;
    this.shown = -1;
  }
  /** Puts the colours of the open map layer over the land. */
  private colour(sel: number) {
    const p = this.paint!;
    const W = this.pic.width;
    const H = this.pic.height;
    const g = this.pic.getContext('2d')!;
    const out = g.createImageData(W, H);
    const d = out.data;
    const { cell, land, shade } = this;
    const id = (o: number) => (o < 0 || o >= cell.length || cell[o] < 0 ? -1 : p.id[cell[o]]);
    for (let o = 0; o < cell.length; o++) {
      const i = cell[o];
      let r = land[o * 3];
      let v = land[o * 3 + 1];
      let b = land[o * 3 + 2];
      if (p.flat) [r, v, b] = i >= 0 ? [230, 230, 222] : [158, 187, 195];
      if (i >= 0) {
        const strength = p.col[i * 4 + 3] / 255;
        const own = p.id[i];
        const edge =
          p.glow > 0 && (id(o + 1) !== own || id(o + W) !== own || id(o - 1) !== own || id(o - W) !== own);
        const near =
          p.glow > 0 &&
          !edge &&
          (id(o + 3) !== own || id(o + W * 3) !== own || id(o - 3) !== own || id(o - W * 3) !== own);
        if (strength > 0) {
          const stripe = p.col2[i * 4 + 3] > 0 && ((o % W) + Math.floor(o / W)) % 8 < 3;
          const from = stripe ? p.col2 : p.col;
          const a = Math.min(0.97, strength * p.fill * (near ? 1.05 : 0.68));
          const grey = (r * 0.34 + v * 0.45 + b * 0.21) * 0.6 + 95;
          r = (r * p.terr + grey * (1 - p.terr)) * (1 - a) + from[i * 4] * a;
          v = (v * p.terr + grey * (1 - p.terr)) * (1 - a) + from[i * 4 + 1] * a;
          b = (b * p.terr + grey * (1 - p.terr)) * (1 - a) + from[i * 4 + 2] * a;
        }
        if (sel > 0 && own !== sel) {
          const grey = (r + v + b) / 3;
          r += (grey - r) * 0.42;
          v += (grey - v) * 0.42;
          b += (grey - b) * 0.42;
        }
        const dark = edge ? 0.42 : p.flat ? 1 : shade[o];
        r *= dark;
        v *= dark;
        b *= dark;
      } else if (cell[o + 1] >= 0 || cell[o - 1] >= 0 || cell[o + W] >= 0 || cell[o - W] >= 0) {
        r = 44;
        v = 76;
        b = 90;
      }
      if (p.night) {
        const l = (r + v + b) / 3;
        r = l * 0.17;
        v = l * 0.25 + 3;
        b = l * 0.38 + 9;
      }
      d[o * 4] = r;
      d[o * 4 + 1] = v;
      d[o * 4 + 2] = b;
      d[o * 4 + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    this.shown = sel;
  }
  draw(cam: { x: number; y: number; z: number }, dpr: number, sel: number, hov: number) {
    if (!this.paint || !this.w) return;
    if (this.shown !== sel) this.colour(sel);
    const g = this.cv.getContext('2d')!;
    const z = cam.z * dpr;
    const left = this.cv.width / 2 - cam.x * z;
    const top = this.cv.height / 2 - cam.y * z;
    g.fillStyle = this.paint.night || !this.round ? '#0e182a' : `rgb(${SEA.join()})`;
    g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    const wide = this.w * z;
    for (const k of this.round ? [-1, 0, 1] : [0]) {
      const x = left + k * wide;
      if (x < this.cv.width && x + wide > 0) g.drawImage(this.pic, x, top, wide + 0.5, this.h * z);
    }
    if (hov < 0) return;
    g.strokeStyle = 'rgba(255,255,255,.8)';
    g.lineWidth = 1.5 * dpr;
    g.strokeRect(left + (hov % this.w) * z, top + Math.floor(hov / this.w) * z, z, z);
  }
}
