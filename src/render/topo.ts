// Lines of equal height, cut from the finest heights there are. Made tile by tile when first looked at, then kept.
import type { StaticMap } from '../sim/terrain';
import { METRES } from '../game/summits';
import type { Scene } from '../ui/layers';
import type { Board, Box } from './marks';
import { wide } from './overlay';

/** Metres between lines, from the bold ones to those seen only from near, and the zoom each needs. */
export const STEPS = { bold: 1000, half: 500, fine: 250, close: 125, fineFrom: 5.5, closeFrom: 17 };
const TILE = 16; // provinces to a side
type Kind = 'bold' | 'half' | 'fine' | 'close' | 'sea' | 'deep' | 'surf' | 'swell';
interface Tag {
  x: number;
  y: number;
  turn: number;
  metres: number;
}
interface Tile {
  box: Box;
  lines: Record<Kind, Path2D>;
  tags: Tag[];
}
const kept = new WeakMap<StaticMap, Map<number, Tile>>();

const ofLand = (metres: number): Kind =>
  metres % STEPS.bold === 0
    ? 'bold'
    : metres % STEPS.half === 0
      ? 'half'
      : metres % STEPS.fine === 0
        ? 'fine'
        : 'close';
/** Every level a tile might hold, with the line it belongs to. */
const LEVELS: { h: number; metres: number; kind: Kind }[] = [];
for (let q = STEPS.close; q <= 1.2 * METRES; q += STEPS.close) {
  LEVELS.push({ h: q / METRES, metres: q, kind: ofLand(q) });
}
for (let q = 500; q <= METRES; q += 500) {
  LEVELS.push({ h: -q / METRES, metres: -q, kind: q % 2000 === 0 ? 'deep' : 'sea' });
}
// Two lines just off the shore, for the surf.
LEVELS.push({ h: -0.03, metres: 0, kind: 'surf' }, { h: -0.065, metres: 0, kind: 'swell' });
LEVELS.sort((a, b) => a.h - b.h);

/** Marching squares over one tile. */
function cut(m: StaticMap, tx: number, ty: number): Tile {
  const k = m.hw / m.w;
  const x0 = Math.floor(tx * TILE * k);
  const y0 = Math.floor(ty * TILE * k);
  const x1 = Math.min(m.round ? m.hw : m.hw - 1, Math.floor((tx + 1) * TILE * k));
  const y1 = Math.min(m.hh - 1, Math.floor((ty + 1) * TILE * k));
  const lines = Object.fromEntries(
    (['bold', 'half', 'fine', 'close', 'sea', 'deep', 'surf', 'swell'] as Kind[]).map(q => [q, new Path2D()]),
  ) as Record<Kind, Path2D>;
  const tags: Tag[] = [];
  const at = (v: number) => (v + 0.5) / k;
  const { hm, hw } = m;
  const p = new Float32Array(8);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = y * hw + x;
      const e = x + 1 < hw ? i + 1 : i + 1 - hw;
      const a = hm[i];
      const b = hm[e];
      const c = hm[e + hw];
      const d = hm[i + hw];
      const lo = Math.min(a, b, c, d);
      const hi = Math.max(a, b, c, d);
      for (const l of LEVELS) {
        if (l.h <= lo) continue;
        if (l.h > hi) break;
        // Where the level crosses each side, in turn. Two crossings make a line, four make two.
        let n = 0;
        const h = l.h;
        const put = (px: number, py: number) => {
          p[n++] = at(px);
          p[n++] = at(py);
        };
        if (a < h !== b < h) put(x + (h - a) / (b - a), y);
        if (b < h !== c < h) put(x + 1, y + (h - b) / (c - b));
        if (d < h !== c < h) put(x + (h - d) / (c - d), y + 1);
        if (a < h !== d < h) put(x, y + (h - a) / (d - a));
        const path = lines[l.kind];
        for (let q = 0; q + 3 < n; q += 4) {
          path.moveTo(p[q], p[q + 1]);
          path.lineTo(p[q + 2], p[q + 3]);
        }
        if ((l.kind === 'bold' || l.kind === 'deep') && (x * 7 + y * 13) % 41 === 0) {
          let turn = Math.atan2(p[3] - p[1], p[2] - p[0]);
          if (turn > Math.PI / 2) turn -= Math.PI;
          if (turn < -Math.PI / 2) turn += Math.PI;
          tags.push({ x: (p[0] + p[2]) / 2, y: (p[1] + p[3]) / 2, turn, metres: l.metres });
        }
      }
    }
  }
  return { box: [tx * TILE, ty * TILE, (tx + 1) * TILE, (ty + 1) * TILE], lines, tags };
}
function tiles(s: Scene): Tile[] {
  const { m, cam, W, H } = s;
  let all = kept.get(m);
  if (!all) kept.set(m, (all = new Map()));
  const x0 = Math.max(0, Math.floor((cam.x - W / 2 / cam.z) / TILE));
  const y0 = Math.max(0, Math.floor((cam.y - H / 2 / cam.z) / TILE));
  const x1 = Math.min(Math.ceil(m.w / TILE) - 1, Math.floor((cam.x + W / 2 / cam.z) / TILE));
  const y1 = Math.min(Math.ceil(m.h / TILE) - 1, Math.floor((cam.y + H / 2 / cam.z) / TILE));
  const out: Tile[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      let t = all.get(y * 256 + x);
      if (!t) all.set(y * 256 + x, (t = cut(m, x, y)));
      out.push(t);
    }
  }
  return out;
}
function onMap(s: Scene, f: () => void) {
  const { g, cam, W, H } = s;
  g.save();
  g.translate(W / 2 - cam.x * cam.z, H / 2 - cam.y * cam.z);
  g.scale(cam.z, cam.z);
  g.lineCap = 'round';
  f();
  g.restore();
}
const INK: Record<'bold' | 'half' | 'fine' | 'close' | 'sea' | 'deep', [string, number]> = {
  close: ['rgba(110,72,38,.26)', 0.6],
  fine: ['rgba(110,72,38,.4)', 0.65],
  half: ['rgba(104,66,34,.55)', 0.8],
  bold: ['rgba(88,52,26,.85)', 1.35],
  sea: ['rgba(28,76,104,.38)', 0.7],
  deep: ['rgba(22,64,92,.6)', 1.1],
};
export function contours(s: Scene) {
  const { cam } = s;
  const shown = (Object.keys(INK) as (keyof typeof INK)[]).filter(k =>
    k === 'close' ? cam.z > STEPS.closeFrom : k === 'fine' ? cam.z > STEPS.fineFrom : true,
  );
  onMap(s, () => {
    for (const t of tiles(s)) {
      for (const k of shown) {
        s.g.strokeStyle = INK[k][0];
        s.g.lineWidth = INK[k][1] / cam.z;
        s.g.stroke(t.lines[k]);
      }
    }
  });
}
/** Heights written along the bold lines, where there is room. */
export function heights(s: Scene, board: Board, font: string) {
  const { g, cam, W, H } = s;
  if (cam.z < 8) return;
  g.font = `600 11px ${font}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  for (const t of tiles(s)) {
    for (const q of t.tags) {
      const x = s.X(q.x);
      const y = s.Y(q.y);
      if (x < 0 || y < 0 || x > W || y > H) continue;
      const word = Math.abs(q.metres).toLocaleString('en');
      const r = wide(g, word) / 2;
      // Keeps the next label of the same kind well away.
      if (!board.free([x - r - 34, y - 30, x + r + 34, y + 30])) continue;
      board.add([x - r, y - 8, x + r, y + 8]);
      g.save();
      g.translate(x, y);
      g.rotate(q.turn);
      g.lineWidth = 3.6;
      g.strokeStyle = q.metres < 0 ? 'rgba(196,222,226,.9)' : 'rgba(244,238,216,.92)';
      g.strokeText(word, 0, 0);
      g.fillStyle = q.metres < 0 ? '#1d4a63' : '#6a4020';
      g.fillText(word, 0, 0);
      g.restore();
    }
  }
}
/** Surf: two pale lines along every shore that come in by turns. */
export function surf(s: Scene) {
  const { cam, now } = s;
  if (cam.z < 6) return;
  const near = Math.min(1, (cam.z - 6) / 5);
  const t = now / 2600;
  onMap(s, () => {
    const all = tiles(s);
    for (const [k, lag] of [
      ['swell', 0],
      ['surf', 0.45],
    ] as const) {
      const a = Math.max(0, Math.sin((t - lag) * 2.4));
      if (a < 0.03) continue;
      s.g.strokeStyle = `rgba(240,250,248,${(0.5 * a * near).toFixed(3)})`;
      s.g.lineWidth = Math.min(0.09, 1.5 / cam.z) * (0.6 + 0.6 * a);
      for (const q of all) s.g.stroke(q.lines[k]);
    }
  });
}
