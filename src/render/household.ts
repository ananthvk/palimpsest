// A people at home: two of them in their own clothes, before their own kind of house, on their own kind of ground.
import type { Home } from '../game/ways/home';
import type { WaysD } from '../game/ways';
import { figure, mix } from './figure';
import { earthLook } from './ground';

type G = CanvasRenderingContext2D;
type P = [number, number];
const INK = '#16313b';
const css = (c: number, a = 1) => `rgba(${c >> 16},${(c >> 8) & 255},${c & 255},${a})`;

function shape(g: G, p: P[], fill: string, line = 1.8) {
  g.beginPath();
  for (const q of p) g.lineTo(...q);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (!line) return;
  g.strokeStyle = INK;
  g.lineWidth = line;
  g.stroke();
}
const noise = (seed: number, k: number) => {
  let h = Math.imul(seed * 7919 + k * 104729 + 17, 0x2c1b3c6d);
  h ^= h >>> 14;
  return ((Math.imul(h, 0x297a2d39) >>> 9) & 0xffff) / 65536;
};
function sky(g: G, d: WaysD, W: number, H: number, line: number) {
  const { warm, wet, high, coast } = d.land;
  const far = g.createLinearGradient(0, 0, 0, line);
  far.addColorStop(0, css(mix(0x9cc4d4, warm > 0.62 && wet < 0.4 ? 0xe8c890 : 0xb8ccd4, 0.5)));
  far.addColorStop(1, '#f2efe0');
  g.fillStyle = far;
  g.fillRect(0, 0, W, H);
  const hills = high > 0.2 ? 0.55 : 0.2;
  for (let r = 0; r < 2; r++) {
    const p: P[] = [[0, line]];
    for (let x = 0; x <= W; x += W / 14) {
      p.push([x, line - H * hills * (0.25 + 0.5 * noise(d.id + r * 9, x)) * (r ? 0.6 : 1)]);
    }
    p.push([W, line]);
    shape(g, p, css(mix(r ? 0x8fa58c : 0xa9bcc0, 0xf2efe0, 0.35)), 0);
  }
  if (coast > 0.3) {
    g.fillStyle = '#7fb0bc';
    g.fillRect(0, line - H * 0.05, W, H * 0.06);
  }
}
function trees(g: G, d: WaysD, W: number, line: number, H: number) {
  const n = Math.round(d.land.trees * 16);
  const cold = d.land.warm < 0.42;
  const hot = d.land.warm > 0.64;
  for (let k = 0; k < n; k++) {
    const x = noise(d.id, 40 + k) * W;
    const h = H * (0.2 + 0.16 * noise(d.id, 80 + k));
    const y = line + 3 + noise(d.id, 120 + k) * 7;
    const leaf = css(mix(cold ? 0x3f6656 : hot ? 0x4f8a4a : 0x6b9450, 0x223a30, noise(d.id, 160 + k) * 0.25));
    g.fillStyle = '#5a4634';
    g.fillRect(x - 1.5, y - h * 0.4, 3, h * 0.4);
    if (cold) {
      shape(
        g,
        [
          [x - h * 0.22, y - h * 0.2],
          [x, y - h],
          [x + h * 0.22, y - h * 0.2],
        ],
        leaf,
        1,
      );
    } else {
      g.beginPath();
      g.ellipse(x, y - h * 0.66, h * (hot ? 0.36 : 0.27), h * (hot ? 0.2 : 0.32), 0, 0, 7);
      g.fillStyle = leaf;
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 1;
      g.stroke();
    }
  }
}
/** Marks on a wall that say what it is made of. */
function grain(g: G, h: Home, x0: number, x1: number, y0: number, y1: number) {
  g.save();
  g.beginPath();
  g.rect(x0, y0, x1 - x0, y1 - y0);
  g.clip();
  g.strokeStyle = css(mix(h.wall, 0x16313b, 0.32));
  g.lineWidth = 1;
  const row = (dy: number, dx: number) => {
    for (let y = y0 + dy, r = 0; y < y1 + dy; y += dy, r++) {
      g.beginPath();
      g.moveTo(x0, y);
      g.lineTo(x1, y);
      if (dx) {
        for (let x = x0 + (r % 2) * dx * 0.5; x < x1; x += dx) {
          g.moveTo(x, y);
          g.lineTo(x, y - dy);
        }
      }
      g.stroke();
    }
  };
  if (h.walls === 'stone' || h.walls === 'snow') row(11, 19);
  else if (h.walls === 'brick') row(6, 12);
  else if (h.walls === 'timber') row(7, 0);
  else if (h.walls === 'reed') {
    for (let x = x0; x < x1; x += 5) {
      g.beginPath();
      g.moveTo(x, y0);
      g.lineTo(x, y1);
      g.stroke();
    }
  } else if (h.walls === 'mud') {
    for (let k = 0; k < 22; k++) {
      g.strokeRect(x0 + noise(3, k) * (x1 - x0), y0 + noise(5, k) * (y1 - y0), 3, 0.5);
    }
  }
  g.restore();
}
function house(g: G, h: Home, x: number, base: number, s: number) {
  const w = s * 0.62;
  const lift = h.stilts ? s * 0.2 : 0;
  const floor = s * (h.floors > 3 ? 0.26 : 0.36);
  const wall = floor * h.floors;
  const y = base - lift;
  const [wc, tc] = [css(h.wall), css(h.top)];
  g.lineJoin = 'round';
  if (h.stilts) {
    for (const q of [-0.8, -0.27, 0.27, 0.8]) {
      shape(
        g,
        [
          [x + w * q - 3, y],
          [x + w * q + 3, y],
          [x + w * q + 3, base],
          [x + w * q - 3, base],
        ],
        '#7a5c3c',
        1.3,
      );
    }
  }
  const door = (dy = 0) =>
    shape(
      g,
      [
        [x - s * 0.08, y + dy],
        [x - s * 0.08, y - s * 0.24],
        [x + s * 0.08, y - s * 0.24],
        [x + s * 0.08, y + dy],
      ],
      '#4a3a2c',
      1.4,
    );
  if (h.roof === 'dome' || h.roof === 'cone') {
    const outline = () => {
      g.beginPath();
      g.moveTo(x - w, y);
      if (h.roof === 'cone') {
        g.lineTo(x - s * 0.05, y - s * 0.95);
        g.lineTo(x + s * 0.05, y - s * 0.95);
        g.lineTo(x + w, y);
      } else g.bezierCurveTo(x - w * 1.05, y - s * 0.85, x + w * 1.05, y - s * 0.85, x + w, y);
      g.closePath();
    };
    outline();
    g.fillStyle = h.walls === 'dug' ? tc : wc;
    g.fill();
    g.save();
    g.clip();
    grain(g, { ...h, walls: h.walls === 'dug' ? 'hide' : h.walls }, x - w, x + w, y - s, y);
    g.strokeStyle = css(h.top);
    g.lineWidth = 5;
    if (h.walls === 'hide') {
      for (const q of [0.3, 0.62]) {
        g.beginPath();
        g.moveTo(x - w, y - s * q);
        g.lineTo(x + w, y - s * q);
        g.stroke();
      }
    }
    g.restore();
    outline();
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.stroke();
    if (h.walls === 'dug') {
      shape(
        g,
        [
          [x - s * 0.17, y],
          [x - s * 0.17, y - s * 0.28],
          [x, y - s * 0.38],
          [x + s * 0.17, y - s * 0.28],
          [x + s * 0.17, y],
        ],
        wc,
      );
    }
    door();
    return;
  }
  const box: P[] = [
    [x - w, y],
    [x - w, y - wall],
    [x + w, y - wall],
    [x + w, y],
  ];
  shape(g, box, wc);
  grain(g, h, x - w, x + w, y - wall, y);
  shape(g, box, 'rgba(0,0,0,0)');
  for (let f = 0; f < h.floors; f++) {
    for (const q of h.walls === 'glass'
      ? [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75]
      : f
        ? [-0.6, 0, 0.6]
        : [-0.6, 0.6]) {
      const u = h.walls === 'glass' ? 0.08 : 0.055;
      shape(
        g,
        [
          [x + w * q - s * u, y - floor * f - floor * 0.35],
          [x + w * q - s * u, y - floor * f - floor * 0.75],
          [x + w * q + s * u, y - floor * f - floor * 0.75],
          [x + w * q + s * u, y - floor * f - floor * 0.35],
        ],
        h.walls === 'glass' ? '#d8ecee' : '#38505a',
        1.1,
      );
    }
  }
  if (h.roof === 'flat') {
    shape(
      g,
      [
        [x - w * 1.05, y - wall],
        [x - w * 1.05, y - wall - s * 0.07],
        [x + w * 1.05, y - wall - s * 0.07],
        [x + w * 1.05, y - wall],
      ],
      tc,
    );
  } else {
    const rise = s * (h.roof === 'steep' ? 0.55 : 0.32);
    shape(
      g,
      [
        [x - w * 1.18, y - wall + s * 0.03],
        [x - w * 0.12, y - wall - rise],
        [x + w * 0.12, y - wall - rise],
        [x + w * 1.18, y - wall + s * 0.03],
      ],
      tc,
    );
  }
  if (h.walls === 'brick') {
    shape(
      g,
      [
        [x + w * 0.5, y - wall - s * 0.08],
        [x + w * 0.5, y - wall - s * 0.38],
        [x + w * 0.68, y - wall - s * 0.38],
        [x + w * 0.68, y - wall - s * 0.02],
      ],
      css(h.wall),
    );
  }
  door();
}
/** The whole scene. */
export function household(g: G, d: WaysD, W: number, H: number) {
  const line = H * 0.62;
  sky(g, d, W, H, line);
  g.fillStyle = css(earthLook(d.land));
  g.fillRect(0, line, W, H - line);
  trees(g, d, W, line, H);
  house(g, d.home, W * 0.27, H * 0.8, H * (d.home.floors > 3 ? 0.42 : 0.55));
  const size = H * 0.6;
  const sit = { look: d.look, tall: d.tall, digs: d.digs, tone: d.tone };
  figure(g, { ...sit, fem: false, seed: d.id * 31 + 5, outfit: d.wear.man }, W * 0.62, H * 0.93, size);
  figure(g, { ...sit, fem: true, seed: d.id * 31 + 11, outfit: d.wear.woman }, W * 0.84, H * 0.95, size);
}
