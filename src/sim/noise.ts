import { hash } from './rng';
const G = [1, 0, -1, 0, 0, 1, 0, -1, 0.7071, 0.7071, -0.7071, 0.7071, 0.7071, -0.7071, -0.7071, -0.7071];
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
export class Noise {
  p = new Uint8Array(512);
  constructor(seed: number) {
    const a = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) {
      const j = hash(seed, i) % (i + 1);
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    for (let i = 0; i < 512; i++) this.p[i] = a[i & 255];
  }
  /** Gradient noise, about -1 to 1. */
  at(x: number, y: number): number {
    const xf = Math.floor(x);
    const yf = Math.floor(y);
    const X = xf & 255;
    const Y = yf & 255;
    const p = this.p;
    x -= xf;
    y -= yf;
    const g = (h: number, a: number, b: number) => {
      const i = (h & 7) * 2;
      return G[i] * a + G[i + 1] * b;
    };
    const u = fade(x);
    const v = fade(y);
    const A = p[X] + Y;
    const B = p[X + 1] + Y;
    const l = g(p[A], x, y);
    const r = g(p[B], x - 1, y);
    const l2 = g(p[A + 1], x, y - 1);
    const r2 = g(p[B + 1], x - 1, y - 1);
    const t = l + (r - l) * u;
    const b = l2 + (r2 - l2) * u;
    return (t + (b - t) * v) * 1.5;
  }
  fbm(x: number, y: number, oct: number): number {
    let s = 0;
    let a = 0.5;
    let n = 0;
    for (let i = 0; i < oct; i++) {
      s += a * this.at(x, y);
      n += a;
      a *= 0.5;
      x = x * 2.03 + 17.1;
      y = y * 2.03 + 5.3;
    }
    return s / n;
  }
  ridge(x: number, y: number, oct: number): number {
    let s = 0;
    let a = 0.5;
    let n = 0;
    for (let i = 0; i < oct; i++) {
      const v = 1 - Math.abs(this.at(x, y));
      s += a * v * v;
      n += a;
      a *= 0.5;
      x = x * 2.1 + 9.2;
      y = y * 2.1 + 31.7;
    }
    return s / n;
  }
}
