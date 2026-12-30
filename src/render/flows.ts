// The Winds map: strokes that follow the air and the sea, bright at the head and fading behind.
import { E } from '../ui/engine';
import type { Scene } from '../ui/layers';
import { sample } from '../sim/airs';
import { h2 } from './wild';

const FLOW = {
  /** Pixels between strokes, points in each, and provinces from point to point. */ apart: 26,
  points: 11,
  step: 0.34,
  /** Seconds that one stroke lives. */ life: 5,
  /** Provinces that a stroke moves while it lives. */ moves: 2.4,
};
type Field = [Float32Array, Float32Array];
export function flows(s: Scene) {
  const airs = s.m.airs;
  if (E.mode !== 'winds' || !airs) return;
  strokes(s, [airs.cx, airs.cy], 1, true, i => tint(airs.gift[i]));
  strokes(s, [airs.wx, airs.wy], 2, false, () => '255,255,255');
}
/** Warm water is red, cold is blue, and water that is as warm as its place is neither. */
function tint(gift: number) {
  const t = Math.max(-1, Math.min(1, gift * 34));
  const [r, g, b] = t > 0 ? [232, 92, 62] : [44, 96, 214];
  const k = Math.min(1, Math.abs(t) * 1.3);
  return [r, g, b].map((c, n) => Math.round(c * k + [96, 176, 186][n] * (1 - k))).join(',');
}
function strokes(s: Scene, [fx, fy]: Field, salt: number, sea: boolean, color: (i: number) => string) {
  const { g, m, cam, W, H, now, calm } = s;
  const gap = 2 ** Math.round(Math.log2((FLOW.apart * (sea ? 0.8 : 1.35)) / cam.z));
  const from = (at: number, size: number) => Math.floor((at - size / 2 / cam.z) / gap) - 1;
  const to = (at: number, size: number) => Math.ceil((at + size / 2 / cam.z) / gap) + 1;
  g.lineCap = 'round';
  g.lineWidth = sea ? 2.6 : 1.5;
  for (let y = from(cam.y, H); y <= to(cam.y, H); y++) {
    for (let x = from(cam.x, W); x <= to(cam.x, W); x++) {
      const id = y * 4001 + x + salt * 77;
      const t = (calm ? 0.5 : now / 1000 / FLOW.life) + h2(id, 5);
      const age = calm ? 0.5 : t % 1;
      const turn = calm ? 0 : Math.floor(t);
      let px = (x + h2(id, turn + 9)) * gap;
      let py = (y + h2(id, turn + 90)) * gap;
      if (px < 0 || py < 0 || px >= m.w || py >= m.h) continue;
      const strong = Math.hypot(sample(m, fx, px, py), sample(m, fy, px, py));
      if (strong < 0.12) continue;
      const line: [number, number][] = [];
      const start = Math.round(age * (FLOW.moves / FLOW.step));
      for (let k = 0; k < start + FLOW.points; k++) {
        const i = Math.min(m.h - 1, Math.floor(py)) * m.w + Math.min(m.w - 1, Math.floor(px));
        if (sea && m.land[i]) break;
        if (k >= start) line.push([s.X(px), s.Y(py)]);
        const [vx, vy] = [sample(m, fx, px, py), sample(m, fy, px, py)];
        const v = Math.hypot(vx, vy) || 1;
        px += (vx / v) * FLOW.step * Math.min(1.4, 0.4 + v);
        py += (vy / v) * FLOW.step * Math.min(1.4, 0.4 + v);
        if (px < 0 || py < 0 || px >= m.w || py >= m.h) break;
      }
      if (line.length < 4) continue;
      const cell = Math.floor(y * gap < 0 ? 0 : Math.min(m.h - 1, (y + 0.5) * gap)) * m.w;
      const tone = color(cell + Math.floor(Math.max(0, Math.min(m.w - 1, (x + 0.5) * gap))));
      const light = Math.sin(age * Math.PI) * Math.min(1, 0.5 + strong) * (sea ? 1 : 0.85);
      // Two pieces: a faint tail and a bright head with its point.
      const mid = Math.floor(line.length / 2);
      for (const [a, b, k] of [
        [0, mid, 0.4],
        [mid, line.length - 1, 1],
      ]) {
        g.strokeStyle = `rgba(${tone},${light * k})`;
        g.beginPath();
        g.moveTo(...line[a]);
        for (let q = a + 1; q <= b; q++) g.lineTo(...line[q]);
        g.stroke();
      }
    }
  }
}
