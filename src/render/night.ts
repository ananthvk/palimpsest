// The world after dark. Hearths first, then streets, then a glow that can be seen from the moon.
import type { StaticMap } from '../sim/terrain';
import type { CityV, Layers } from '../protocol';
import type { Cam } from './overlay';
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};
const step = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 0 is firelight, 1 is electricity. */
const lamp = (tech: number) => step(27, 34, tech);
const souls = (b: number) => (2 ** (b / 20) - 1) / 4;
const hue = (e: number) => [255, Math.round(150 + 78 * e), Math.round(64 + 116 * e)] as const;
let haze: HTMLCanvasElement | null = null;
let was = '';
let dots: Float32Array = new Float32Array(0);
/** Country light, one soft pixel a province, and the farm windows scattered through it. */
function prepare(m: StaticMap, l: Layers, key: string) {
  if (key === was) return;
  was = key;
  haze ??= document.createElement('canvas');
  haze.width = m.w;
  haze.height = m.h;
  const g = haze.getContext('2d')!;
  const im = g.createImageData(m.w, m.h);
  const o: number[] = [];
  for (const i of m.landCells) {
    const p = souls(l.pop[i]);
    if (p < 1.2) continue;
    const e = lamp(l.tech[i]);
    const c = hue(e);
    const a = Math.min(1, Math.sqrt(p / 90)) * (0.13 + 0.6 * e);
    im.data.set([c[0], c[1], c[2], Math.round(255 * Math.min(0.85, a))], i * 4);
    const n = Math.min(9, Math.floor(Math.sqrt(p) * (0.28 + 0.75 * e) + rnd(i) * 0.9));
    for (let k = 0; k < n; k++) {
      o.push(
        m.sx[i] + rnd(i * 9 + k) * 1.5 - 0.75,
        m.sy[i] + rnd(i * 9 + k + 0.5) * 1.5 - 0.75,
        e,
        rnd(i + k * 77),
      );
    }
  }
  g.putImageData(im, 0, 0);
  dots = Float32Array.from(o);
}
export function drawNight(
  g: CanvasRenderingContext2D,
  m: StaticMap,
  l: Layers,
  cs: CityV[],
  cam: Cam,
  W: number,
  H: number,
  now: number,
  calm: boolean,
  key: string,
) {
  prepare(m, l, key);
  const X = (x: number) => (x - cam.x) * cam.z + W / 2;
  const Y = (y: number) => (y - cam.y) * cam.z + H / 2;
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  // Provinces sit on the middle of their pixel, so the glow is shifted by half of one.
  g.globalAlpha = 0.5;
  g.drawImage(haze!, X(-0.0), Y(-0.0), m.w * cam.z, m.h * cam.z);
  g.globalAlpha = 1;
  const d = Math.max(0.8, Math.min(2.4, cam.z * 0.11));
  for (let k = 0; k < dots.length; k += 4) {
    const x = X(dots[k]);
    const y = Y(dots[k + 1]);
    if (x < 0 || y < 0 || x > W || y > H) continue;
    const e = dots[k + 2];
    const r = dots[k + 3];
    const c = hue(e);
    const f = calm || e > 0.5 ? 1 : 0.8 + 0.2 * Math.sin(now / 170 + r * 90);
    g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${((0.3 + 0.45 * r) * f * (0.75 + 0.25 * e)).toFixed(2)})`;
    const s = d * (0.7 + r * 0.7);
    g.fillRect(x - s / 2, y - s / 2, s, s);
  }
  for (const c of cs) {
    const x = X(m.sx[c.cell]);
    const y = Y(m.sy[c.cell]);
    const e = lamp(l.tech[c.cell]);
    const q = hue(e);
    const R = (0.7 + Math.pow(c.pop, 0.34) * (0.2 + 0.3 * e)) * Math.pow(cam.z, 0.92);
    if (x < -R || y < -R || x > W + R || y > H + R) continue;
    const a = Math.min(1, 0.4 + 0.45 * e + Math.sqrt(c.pop) * 0.01);
    const h = g.createRadialGradient(x, y, 0, x, y, R);
    h.addColorStop(0, `rgba(255,${q[1] + 16},${q[2] + 46},${a})`);
    h.addColorStop(0.16, `rgba(${q.join()},${a * 0.62})`);
    h.addColorStop(0.45, `rgba(${q.join()},${a * 0.17})`);
    h.addColorStop(1, `rgba(${q.join()},0)`);
    g.fillStyle = h;
    g.fillRect(x - R, y - R, R * 2, R * 2);
    const n = Math.min(70, Math.floor(Math.sqrt(c.pop) * (0.7 + 1.6 * e)));
    g.fillStyle = `rgba(255,${q[1] + 14},${q[2] + 40},${0.55 + 0.3 * e})`;
    for (let k = 0; k < n; k++) {
      const t = rnd(c.id * 31 + k) * 6.283;
      const z = Math.pow(rnd(c.id * 17 + k * 3), 1.5) * R * 0.5;
      const s = d * (0.7 + 0.6 * rnd(k + c.id));
      g.fillRect(x + Math.cos(t) * z - s / 2, y + Math.sin(t) * z * 0.8 - s / 2, s, s);
    }
  }
  g.restore();
}
