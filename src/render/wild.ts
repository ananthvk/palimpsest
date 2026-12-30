// Animals where people are few, and the lairs of worse things. The same drawings as the encyclopedia, made small.
import type { StaticMap } from '../sim/terrain';
import type { Beast } from '../sim/life';
import type { Lair } from '../sim/beasts';
import { nature } from '../game/pages';
import { natureKey } from '../sim/nature';
import type { Cam } from './overlay';

let art: typeof import('./life') | null = null;
let asked = false;
const cache = new Map<string, HTMLCanvasElement>();
const SW = 120;
const SH = 92;
const h2 = (a: number, b: number) => {
  let h = Math.imul(a ^ 0x5bd1e995, 0x2c1b3c6d) ^ Math.imul(b + 7, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
function sprite(m: StaticMap, x: Beast): HTMLCanvasElement | null {
  if (!art) {
    if (!asked) {
      asked = true;
      void import('./life').then(a => {
        art = a;
      });
    }
    return null;
  }
  const k = `${natureKey(m.cfg)}|${x.id}`;
  let c = cache.get(k);
  if (!c) {
    if (cache.size > 90) cache.clear();
    c = document.createElement('canvas');
    c.width = SW * 2;
    c.height = SH * 2;
    const g = c.getContext('2d')!;
    g.scale(2, 2);
    art.beast(g, x, SW, SH);
    cache.set(k, c);
  }
  return c;
}
/** Beasts wander in empty country. Which one is where is settled by the cell, so they do not flicker. */
export function wildlife(
  g: CanvasRenderingContext2D,
  m: StaticMap,
  pop: Uint8Array,
  cam: Cam,
  W: number,
  H: number,
  now: number,
  calm: boolean,
) {
  const n = nature(m);
  const x0 = Math.max(0, Math.floor(cam.x - W / 2 / cam.z));
  const x1 = Math.min(m.w - 1, Math.ceil(cam.x + W / 2 / cam.z));
  const y0 = Math.max(0, Math.floor(cam.y - H / 2 / cam.z));
  const y1 = Math.min(m.h - 1, Math.ceil(cam.y + H / 2 / cam.z));
  g.save();
  g.globalAlpha = Math.min(1, (cam.z - 11) / 3);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * m.w + x;
      const r = h2(i, 1);
      if (r > (m.land[i] ? 0.06 : 0.018) || pop[i] > 52 || (m.land[i] && m.elev[i] > 0.75)) continue;
      const here = n.beasts.filter(
        b =>
          !b.died &&
          !b.monster &&
          b.folk === undefined &&
          b.size > 0.08 &&
          b.biomes.includes(m.biome[i]) &&
          b.sea === !m.land[i],
      );
      if (!here.length) continue;
      const b = here[Math.floor(h2(i, 2) * here.length)];
      const s = sprite(m, b);
      if (!s) {
        g.restore();
        return;
      }
      const herd = m.land[i] ? 1 + Math.floor(b.herd * 3 * h2(i, 3)) : 1;
      for (let k = 0; k < herd; k++) {
        const p = h2(i, 4 + k) * 6.28;
        const t = calm ? 0 : now / (9000 + 5000 * h2(i, 9 + k)) + p;
        const px = (m.sx[i] + Math.sin(t) * 0.55 + (k % 2 ? 0.5 : -0.2) * k * 0.6 - cam.x) * cam.z + W / 2;
        const py = (m.sy[i] + Math.cos(t * 0.7) * 0.2 + k * 0.28 - cam.y) * cam.z + H / 2;
        const w = cam.z * 1.7 * Math.min(1.8, Math.max(0.55, Math.sqrt(b.size) * 0.62));
        const h = (w * SH) / SW;
        g.save();
        g.translate(px, py);
        if (Math.cos(t) < 0) g.scale(-1, 1);
        g.drawImage(s, -w / 2, -h, w, h);
        g.restore();
      }
    }
  }
  g.restore();
}
/** A round sign with the beast in it, and its name when there is room. */
export function lairs(
  g: CanvasRenderingContext2D,
  m: StaticMap,
  a: Lair[],
  cam: Cam,
  W: number,
  H: number,
  font: string,
) {
  const n = nature(m);
  for (const q of a) {
    if (q.gone) continue;
    const x = (m.sx[q.cell] - cam.x) * cam.z + W / 2;
    const y = (m.sy[q.cell] - cam.y) * cam.z + H / 2;
    const r = Math.min(26, 13 + cam.z * 0.7);
    if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
    const s = sprite(m, n.beasts[q.beast]);
    g.fillStyle = '#eef3ef';
    g.strokeStyle = '#a8324a';
    g.lineWidth = 2.4;
    g.beginPath();
    g.arc(x, y, r, 0, 6.3);
    g.fill();
    g.stroke();
    if (s) g.drawImage(s, x - r * 0.92, y - r * 0.72, r * 1.84, (r * 1.84 * SH) / SW);
    if (cam.z > 7.5) {
      g.font = `600 13px ${font}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 3.5;
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(247,248,240,.85)';
      g.strokeText(q.name, x, y + r + 10);
      g.fillStyle = '#7a1f33';
      g.fillText(q.name, x, y + r + 10);
      g.textAlign = 'left';
    }
  }
}
type Ruin = { cell: number; name: string; dead: number; founded: number };
/** Dead towns: broken columns, and a fallen one. Cracks run through land that has failed. */
export function remains(
  g: CanvasRenderingContext2D,
  m: StaticMap,
  cs: Iterable<Ruin>,
  year: number,
  taken: Set<number>,
  soil: Uint8Array | undefined,
  cam: Cam,
  W: number,
  H: number,
  font: string,
  land: boolean,
) {
  const X = (x: number) => (x - cam.x) * cam.z + W / 2;
  const Y = (y: number) => (y - cam.y) * cam.z + H / 2;
  if (soil && cam.z > 9) {
    const x0 = Math.max(0, Math.floor(cam.x - W / 2 / cam.z));
    const x1 = Math.min(m.w - 1, Math.ceil(cam.x + W / 2 / cam.z));
    const y0 = Math.max(0, Math.floor(cam.y - H / 2 / cam.z));
    const y1 = Math.min(m.h - 1, Math.ceil(cam.y + H / 2 / cam.z));
    g.strokeStyle = 'rgba(94,66,38,.5)';
    g.lineWidth = Math.max(0.8, cam.z * 0.045);
    g.beginPath();
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * m.w + x;
        if (soil[i] < 250) continue;
        const cx = m.sx[i];
        const cy = m.sy[i];
        for (let k = 0; k < 3; k++) {
          const a = h2(i, k) * 6.28 + k * 2.1;
          const l = 0.25 + h2(i, k + 5) * 0.3;
          const b = a + h2(i, k + 9) - 0.5;
          g.moveTo(X(cx), Y(cy));
          g.lineTo(X(cx + Math.cos(a) * l), Y(cy + Math.sin(a) * l));
          g.lineTo(X(cx + (Math.cos(a) + Math.cos(b)) * l), Y(cy + (Math.sin(a) + Math.sin(b)) * l));
        }
      }
    }
    g.stroke();
  }
  if (cam.z < (land ? 5 : 7)) return;
  const k = Math.min(1.5, 0.3 + cam.z * 0.045);
  const seen = new Set<number>();
  for (const c of cs) {
    if (!c.dead || c.dead > year || taken.has(c.cell) || seen.has(c.cell)) continue;
    seen.add(c.cell);
    const x = X(m.sx[c.cell]);
    const y = Y(m.sy[c.cell]);
    if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue;
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.lineWidth = 1.3;
    g.strokeStyle = '#5d5a4c';
    g.fillStyle = '#e2dcc6';
    g.lineJoin = 'round';
    const h = c.cell % 5;
    for (const [px, ph] of [
      [-7, 6 + h],
      [-1.5, 10 - h * 0.6],
      [4, 4 + ((h * 3) % 5)],
    ]) {
      g.beginPath();
      g.moveTo(px, 0);
      g.lineTo(px, -ph);
      g.lineTo(px + 1.7, -ph - 1.6);
      g.lineTo(px + 3.4, -ph + 0.6);
      g.lineTo(px + 3.4, 0);
      g.closePath();
      g.fill();
      g.stroke();
    }
    g.beginPath();
    g.rect(-9, 0, 18, 2.2);
    g.fill();
    g.stroke();
    g.restore();
    if (cam.z > 10) {
      g.font = `italic 500 12.5px ${font}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 3;
      g.lineJoin = 'round';
      g.strokeStyle = 'rgba(247,248,240,.8)';
      g.strokeText(c.name, x, y + 11 * k);
      g.fillStyle = '#55605a';
      g.fillText(c.name, x, y + 11 * k);
      g.textAlign = 'left';
    }
  }
}
