// Trees as a bird sees them: a round of lobes for a broad tree, a star for a fir, fans for a palm, a cap for the big
// mushrooms of other worlds. Colours come from the plants that really grow there. Each is drawn once and stamped.
import type { CityLife } from '../../game/citylife';
import { css, grain, mix, rgb, shade, type RGB } from './tint';

type Kind = CityLife['plants'][0];
export type Species = Kind & { r: number };
const TALL = ['tree', 'fir', 'palm', 'cap'];
const LOW = ['bush', 'cactus', 'fern'];
const OAK: Kind = { name: 'oak', form: 'tree', leaf: 0x5f8a45, bloom: 0, fruit: 0, height: 20, use: '' };
/** The trees of a city, tallest kinds first, so that streets and woods hold what grows there. */
export function species(l: CityLife): Species[] {
  const tall = l.plants.filter(p => TALL.includes(p.form));
  const low = l.plants.filter(p => LOW.includes(p.form));
  const all = tall.length ? [...tall, ...low.slice(0, 1)] : low.length ? low : [OAK];
  return all
    .slice(0, 5)
    .map(p => ({ ...p, r: Math.min(1.25, 0.55 + Math.sqrt(Math.max(1, p.height)) * 0.13) }));
}
export const orchard = (l: CityLife): Species => {
  const p =
    l.plants.find(q => q.use === 'fruit' && TALL.includes(q.form)) ??
    l.plants.find(q => q.use === 'fruit') ??
    OAK;
  return { ...p, form: p.form === 'vine' ? 'bush' : p.form, r: 0.72 };
};
const kept = new Map<string, HTMLCanvasElement>();
function blob(g: CanvasRenderingContext2D, r: number, n: number, wild: number, seed: number) {
  const p = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 6.2832;
    const d = r * (1 - wild * grain(seed, i));
    return [Math.cos(a) * d, Math.sin(a) * d];
  });
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = p[i % n];
    const b = p[(i + 1) % n];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (i) g.quadraticCurveTo(a[0], a[1], m[0], m[1]);
    else g.moveTo(m[0], m[1]);
  }
  g.closePath();
}
const disc = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
function broad(g: CanvasRenderingContext2D, c: RGB, seed: number) {
  g.fillStyle = css(shade(c, -0.34));
  blob(g, 0.98, 11, 0.24, seed);
  g.fill();
  // Lobes from the shaded side to the lit one, so the light ones end on top.
  const lobes = Array.from({ length: 15 }, (_, i) => {
    const a = i * 2.4 + seed;
    const d = 0.68 * Math.sqrt((i + 0.4) / 15);
    return [Math.cos(a) * d, Math.sin(a) * d, 0.2 + 0.16 * grain(seed, i + 40)];
  }).sort((a, b) => b[0] + b[1] - a[0] - a[1]);
  for (const [x, y, r] of lobes) {
    const lit = -(x * 0.62 + y * 0.78);
    g.fillStyle = css(shade(c, -0.14 + lit * 0.3));
    disc(g, x, y, r);
    g.fillStyle = css(shade(c, 0.08 + lit * 0.34), 0.75);
    disc(g, x - r * 0.24, y - r * 0.3, r * 0.56);
  }
}
function fir(g: CanvasRenderingContext2D, c: RGB, seed: number) {
  for (const [r, k, o] of [
    [1, -0.4, 0],
    [0.74, -0.16, -0.05],
    [0.48, 0.08, -0.09],
    [0.22, 0.32, -0.12],
  ]) {
    g.fillStyle = css(shade(c, k));
    g.beginPath();
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 6.2832 + seed + r;
      const d = r * (i % 2 ? 0.66 : 0.9 + 0.1 * grain(seed, i));
      g.lineTo(Math.cos(a) * d + o, Math.sin(a) * d + o);
    }
    g.fill();
  }
}
function fans(g: CanvasRenderingContext2D, c: RGB, seed: number, n: number, wide: number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832 + seed + (grain(seed, i) - 0.5) * 0.3;
    const l = 0.8 + 0.2 * grain(seed, i + 9);
    const lit = -(Math.cos(a) * 0.62 + Math.sin(a) * 0.78);
    g.save();
    g.rotate(a);
    g.fillStyle = css(shade(c, -0.12 + lit * 0.28));
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(l * 0.5, -wide, l, 0.06);
    g.quadraticCurveTo(l * 0.5, wide, 0, 0);
    g.fill();
    g.strokeStyle = css(shade(c, -0.35), 0.7);
    g.lineWidth = 0.035;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(l * 0.92, 0.04);
    g.stroke();
    g.restore();
  }
}
function cap(g: CanvasRenderingContext2D, c: RGB, spot: RGB, seed: number) {
  for (let k = 6; k > 0; k--) {
    g.fillStyle = css(shade(c, -0.3 + (6 - k) * 0.09));
    blob(g, (k / 6) * 0.96, 14, 0.06, seed + k);
    g.save();
    g.translate(-(6 - k) * 0.035, -(6 - k) * 0.045);
    g.fill();
    g.restore();
  }
  g.fillStyle = css(shade(spot, 0.35), 0.85);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + seed;
    const d = 0.72 * Math.sqrt((i + 0.5) / 8);
    disc(g, Math.cos(a) * d, Math.sin(a) * d, 0.05 + 0.07 * grain(seed, i + 3));
  }
}
function paint(g: CanvasRenderingContext2D, s: Kind, v: number) {
  const seed = v * 1.7 + (s.leaf % 97);
  const c = mix(rgb(s.leaf), [104, 142, 92], 0.18);
  if (s.form === 'fir') fir(g, c, seed);
  else if (s.form === 'palm') fans(g, c, seed, 10, 0.17);
  else if (s.form === 'fern') fans(g, c, seed, 13, 0.1);
  else if (s.form === 'cap') cap(g, c, rgb(s.bloom || 0xf2ead2), seed);
  else if (s.form === 'cactus') {
    g.fillStyle = css(shade(c, -0.25));
    disc(g, 0, 0, 0.6);
    fans(g, shade(c, 0.05), seed, 9, 0.12);
  } else broad(g, c, seed);
  const dots = s.fruit || s.bloom;
  if (dots && s.form !== 'fir' && s.form !== 'cap') {
    g.fillStyle = css(rgb(dots), 0.9);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + seed * 3;
      const d = 0.74 * Math.sqrt((i + 0.6) / 9);
      disc(g, Math.cos(a) * d, Math.sin(a) * d, 0.055);
    }
  }
}
/** A crown of about the size wanted, in device pixels across. */
export function crown(s: Kind, v: number, px: number): HTMLCanvasElement {
  const size = px < 7 ? 8 : px < 14 ? 16 : px < 30 ? 32 : px < 62 ? 64 : 128;
  const k = `${s.form}${s.leaf}${s.bloom}${s.fruit}|${v}|${size}`;
  let c = kept.get(k);
  if (!c) {
    if (kept.size > 260) kept.clear();
    c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d')!;
    g.translate(size / 2, size / 2);
    g.scale(size / 2.06, size / 2.06);
    paint(g, s, v);
    kept.set(k, c);
  }
  return c;
}
