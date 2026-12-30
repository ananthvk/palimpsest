// Water that moves: light that comes and goes on the rivers, small waves that rise and sink at sea, and the shadows of clouds.
import type { StaticMap } from '../sim/terrain';
import type { Scene } from '../ui/layers';
import type { Stream } from './rivers';
import { h2 } from './wild';

export const WATER = {
  /** Zoom from which rivers are seen to run. */ runs: 9,
  /** Seconds that a glint on a river lasts, and the share of them lit at once. */ glint: 2.6,
  lit: 0.3,
  /** Pixels between waves, and seconds each one lives. */ apart: 74,
  life: 6,
  /** Cloud shadows: strength, size against the world, provinces a second. */ shade: 0.17,
  spread: 0.9,
  wind: 0.35,
};
/** Light catches a river here and there and lets go. Nothing travels, because from this high no one could see it run. */
export function current(s: Scene, streams: Stream[]) {
  const { g, cam, W, H, now } = s;
  if (cam.z < WATER.runs) return;
  const x0 = cam.x - W / 2 / cam.z;
  const y0 = cam.y - H / 2 / cam.z;
  const x1 = cam.x + W / 2 / cam.z;
  const y1 = cam.y + H / 2 / cam.z;
  const near = Math.min(1, (cam.z - WATER.runs) / 5);
  const paths = Array.from({ length: BANDS }, () => new Path2D());
  streams.forEach((q, n) => {
    const wide = q.w * cam.z;
    if (wide < 1.6 || q.box[2] < x0 || q.box[3] < y0 || q.box[0] > x1 || q.box[1] > y1) return;
    const long = Math.min(5, wide * 0.55);
    q.glints.forEach(([x, y, way], k) => {
      if (x < x0 || x > x1 || y < y0 || y > y1) return;
      const id = n * 977 + k;
      const t = now / 1000 / WATER.glint + h2(id, 31);
      if (h2(id, Math.floor(t) + 40) > WATER.lit) return;
      const light = Math.sin((t % 1) * Math.PI);
      const side = (h2(id, 32) - 0.5) * wide * 0.5;
      const X = s.X(x) - Math.sin(way) * side;
      const Y = s.Y(y) + Math.cos(way) * side;
      const p = paths[Math.min(BANDS - 1, Math.floor(light * BANDS))];
      p.moveTo(X - Math.cos(way) * long, Y - Math.sin(way) * long);
      p.lineTo(X + Math.cos(way) * long, Y + Math.sin(way) * long);
    });
  });
  g.lineCap = 'round';
  g.lineWidth = 0.9;
  paths.forEach((p, k) => {
    g.strokeStyle = `rgba(232,248,250,${(0.12 + 0.17 * k) * near})`;
    g.stroke(p);
  });
}
const heightAt = (m: StaticMap, x: number, y: number) => {
  // Past the seam the land is drawn again, with its own waves. Past an edge there is no water left.
  if (x < 0 || x >= m.w || (!m.round && (y < 0 || y >= m.h))) return 1;
  if (y < 0 || y >= m.h) return -1;
  const k = m.hw / m.w;
  return m.hm[Math.floor(y * k) * m.hw + Math.floor(x * k)];
};
const BANDS = 3;
/** Each wave is born somewhere on a loose grid tied to the map, drifts a little and dies. */
export function waves(s: Scene) {
  const { g, m, cam, W, H, now } = s;
  // The grid doubles as you come closer, so there are never too many or too few.
  const step = 2 ** Math.round(Math.log2(WATER.apart / cam.z));
  const x0 = Math.floor((cam.x - W / 2 / cam.z) / step);
  const x1 = Math.ceil((cam.x + W / 2 / cam.z) / step);
  const y0 = Math.floor((cam.y - H / 2 / cam.z) / step);
  const y1 = Math.ceil((cam.y + H / 2 / cam.z) / step);
  const paths = Array.from({ length: BANDS }, () => new Path2D());
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const id = y * 5003 + x;
      const t = now / 1000 / WATER.life + h2(id, 1);
      const turn = Math.floor(t);
      const u = t - turn;
      const px = (x + h2(id, turn * 2 + 3)) * step;
      const py = (y + h2(id, turn * 2 + 4)) * step;
      if (heightAt(m, px, py) > -0.05) continue;
      const lit = Math.sin(u * Math.PI);
      const X = s.X(px);
      const Y = s.Y(py);
      const l = 5 + 9 * h2(id, 7);
      const lift = 1 + 1.3 * h2(id, 8);
      // A crest is thick in the middle and thin at the ends. It brightens and fades where it is.
      const p = paths[Math.min(BANDS - 1, Math.floor(lit * BANDS))];
      p.moveTo(X - l, Y);
      p.quadraticCurveTo(X, Y - lift * 2, X + l, Y);
      p.quadraticCurveTo(X, Y - lift * 0.7, X - l, Y);
    }
  }
  paths.forEach((p, k) => {
    g.fillStyle = `rgba(232,247,247,${0.1 + 0.15 * k})`;
    g.fill(p);
  });
}
let sky: HTMLCanvasElement | null = null;
const SKY = 256;
/** Soft blots that join at the edges, made once. */
function clouds(): HTMLCanvasElement {
  if (sky) return sky;
  sky = document.createElement('canvas');
  sky.width = sky.height = SKY;
  const g = sky.getContext('2d')!;
  for (let k = 0; k < 90; k++) {
    const bank = k % 6;
    const x = (h2(bank, 900) + (h2(k, 901) - 0.5) * 0.34) * SKY;
    const y = (h2(bank, 902) + (h2(k, 903) - 0.5) * 0.16) * SKY;
    const r = 9 + 17 * h2(k, 904);
    for (const dx of [-SKY, 0, SKY]) {
      for (const dy of [-SKY, 0, SKY]) {
        const f = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        f.addColorStop(0, 'rgba(14,34,46,.4)');
        f.addColorStop(1, 'rgba(14,34,46,0)');
        g.fillStyle = f;
        g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      }
    }
  }
  return sky;
}
export function shadows(s: Scene) {
  const { g, m, cam, W, H, now } = s;
  const pic = clouds();
  const size = m.w * WATER.spread;
  const drift = ((now / 1000) * WATER.wind) % size;
  g.save();
  g.globalAlpha = s.dark ? 0 : WATER.shade * 2;
  for (let y = -size; y < m.h + size; y += size) {
    for (let x = -2 * size + drift; x < m.w + 2 * size; x += size) {
      const X = s.X(x);
      const Y = s.Y(y + drift * 0.3);
      const l = size * cam.z;
      if (X > W || Y > H || X + l < 0 || Y + l < 0) continue;
      g.drawImage(pic, X, Y, l, l);
    }
  }
  g.restore();
}
