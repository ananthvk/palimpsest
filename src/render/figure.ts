// One of a people, standing: skin, ears, horns, wings, and what they wear. The look comes from sim/race.ts where a kind
// has one, and the clothes from game/ways/wear.ts. Nothing is a picture file. Every shape is measured in body heights,
// so a fairy and a giant are drawn by the same lines.
import type { Beast } from '../sim/life';
import type { Look } from '../sim/race';
import type { Outfit } from '../game/ways/wear';
import { beast } from './life';

type G = CanvasRenderingContext2D;
type P = [number, number];
const INK = '#16313b';
const css = (c: number, a = 1) => `rgba(${c >> 16},${(c >> 8) & 255},${c & 255},${a})`;
export const mix = (a: number, b: number, t: number) => {
  const q = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (q(16) << 16) | (q(8) << 8) | q(0);
};
const part = (seed: number, k: number) => {
  let h = Math.imul(seed ^ (k * 0x9e3779b1), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 15), 0x297a2d39);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
export interface Sitting {
  look: Look;
  /** Metres. */ tall: number;
  fem: boolean;
  seed: number;
  outfit?: Outfit;
  digs?: boolean;
  /** Where on its people's scale of skin this one falls, from 0 to 1. Left out, anywhere. */ tone?: number;
}

/** A closed smooth shape through some points. */
function blob(g: G, p: P[], fill: string, line = 1.6) {
  g.beginPath();
  const n = p.length;
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.moveTo(...mid(p[n - 1], p[0]));
  for (let i = 0; i < n; i++) g.quadraticCurveTo(...p[i], ...mid(p[i], p[(i + 1) % n]));
  g.closePath();
  paint(g, fill, line);
}
function paint(g: G, fill: string, line = 1.6) {
  g.fillStyle = fill;
  g.fill();
  if (!line) return;
  g.strokeStyle = INK;
  g.lineWidth = line;
  g.stroke();
}
function poly(g: G, p: P[], fill: string, line = 1.6) {
  g.beginPath();
  for (const q of p) g.lineTo(...q);
  g.closePath();
  paint(g, fill, line);
}
/** A limb: a bent, tapering line with an edge. */
function limb(g: G, p: P[], thick: number, fill: string) {
  for (const [w, c] of [
    [thick + 3, INK],
    [thick, fill],
  ] as [number, string][]) {
    g.beginPath();
    g.moveTo(...p[0]);
    if (p.length > 2) g.quadraticCurveTo(...p[1], ...p[2]);
    else g.lineTo(...p[1]);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  }
}
/** One fine line. */
function thin(g: G, p: P[], color: string) {
  g.beginPath();
  g.moveTo(...p[0]);
  g.quadraticCurveTo(...p[1], ...p[2]);
  g.strokeStyle = color;
  g.lineWidth = 1.5;
  g.stroke();
}
function dot(g: G, x: number, y: number, r: number, fill: string, line = 1.2) {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  paint(g, fill, line);
}

/** Draws one person with the feet at x, base. `size` is the height in pixels that a human of 1.75 m has. */
export function figure(g: G, s: Sitting, x: number, base: number, size: number) {
  g.save();
  g.lineJoin = g.lineCap = 'round';
  // Real sizes would leave a giant's knees and a fairy's dot. The differences are kept, and squeezed.
  const h = size * Math.min(1.45, Math.max(0.42, Math.pow(s.tall / 1.75, 0.55)));
  g.fillStyle = 'rgba(22,49,59,.15)';
  g.beginPath();
  g.ellipse(x, base + 1, h * 0.26, h * 0.035, 0, 0, 7);
  g.fill();
  const form = s.look.form;
  if (form === 'person') person(g, s, x, base, h);
  else if (form === 'beast' && s.look.body) animal(g, s, x, base, h);
  else (ODD[form] ?? ODD.jelly)!(g, s, x, base, h);
  g.restore();
}
function animal(g: G, s: Sitting, x: number, base: number, h: number) {
  const b = { id: s.seed, body: s.look.body!, sea: false, size: s.tall } as Beast;
  const [w, t] = [h * 0.92, h * 0.8];
  g.save();
  g.translate(x - w / 2, base - t);
  beast(g, b, w, t + 4);
  g.restore();
  // Whoever has no use for a coat can still wear a sash.
  if (s.outfit) dot(g, x, base - h * 0.42, h * 0.04, css(s.outfit.trim));
}

// ---- bodies that are not two arms and two legs
type Draw = (g: G, s: Sitting, x: number, base: number, h: number) => void;
function skinOf(s: Sitting): number {
  const a = s.look.skin;
  if (s.tone === undefined) return a[Math.floor(part(s.seed, 1) * a.length)];
  // Neighbours look alike, though not the same.
  const at = Math.max(0, Math.min(a.length - 1.001, s.tone * (a.length - 1) + (part(s.seed, 1) - 0.5) * 0.7));
  return mix(a[Math.floor(at)], a[Math.floor(at) + 1] ?? a[0], at % 1);
}
const hairOf = (s: Sitting) => s.look.hair[Math.floor(part(s.seed, 2) * s.look.hair.length)];
function eyes(g: G, x: number, y: number, r: number, n: number, gap: number) {
  for (let k = 0; k < n; k++) {
    const row = Math.floor(k / 2);
    const side = n === 1 ? 0 : k % 2 ? 1 : -1;
    const [ex, ey, er] = [x + side * gap * (1 + row * 0.45), y - row * r * 2.2, r * (1 - row * 0.18)];
    dot(g, ex, ey, er, '#f7f2e4', 0.9);
    dot(g, ex, ey, er * 0.55, INK, 0);
  }
}
const ODD: Partial<Record<Look['form'], Draw>> = {
  swarm: (g, s, x, base, h) => {
    const c = skinOf(s);
    for (let k = 0; k < 90; k++) {
      const a = part(s.seed, 10 + k) * 6.28;
      const y = part(s.seed, 200 + k);
      const r =
        h * (0.08 + 0.15 * Math.sin(Math.PI * Math.min(1, y * 1.1))) * Math.sqrt(part(s.seed, 400 + k));
      const [px, py] = [x + Math.cos(a) * r, base - h * (0.05 + y * 0.9)];
      dot(g, px, py, h * 0.018, css(mix(c, hairOf(s), part(s.seed, 600 + k))), 0.8);
      g.fillStyle = 'rgba(255,255,255,.6)';
      g.fillRect(px - h * 0.02, py - h * 0.026, h * 0.04, h * 0.01);
    }
  },
  web: (g, s, x, base, h) => {
    const c = css(skinOf(s));
    for (let k = 0; k < 9; k++) {
      const a = -Math.PI * (0.08 + (0.84 * k) / 8);
      limb(
        g,
        [
          [x, base - h * 0.1],
          [x + Math.cos(a) * h * 0.2, base - h * 0.35],
          [x + Math.cos(a) * h * 0.42, base + Math.sin(a) * h * 0.72],
        ],
        h * 0.018,
        c,
      );
      const top: P = [x + Math.cos(a) * h * 0.42, base + Math.sin(a) * h * 0.72];
      blob(
        g,
        [
          [top[0] - h * 0.07, top[1]],
          [top[0], top[1] - h * 0.1],
          [top[0] + h * 0.07, top[1]],
        ],
        css(hairOf(s)),
      );
    }
    blob(
      g,
      [
        [x - h * 0.2, base],
        [x - h * 0.12, base - h * 0.2],
        [x + h * 0.12, base - h * 0.2],
        [x + h * 0.2, base],
      ],
      c,
    );
  },
  grove: (g, s, x, base, h) => {
    const bark = css(skinOf(s));
    for (const q of [-1, 1]) {
      limb(
        g,
        [
          [x, base - h * 0.55],
          [x + q * h * 0.2, base - h * 0.6],
          [x + q * h * 0.3, base - h * 0.42],
        ],
        h * 0.05,
        bark,
      );
      limb(
        g,
        [
          [x + q * h * 0.04, base - h * 0.2],
          [x + q * h * 0.1, base - h * 0.08],
          [x + q * h * 0.14, base],
        ],
        h * 0.07,
        bark,
      );
    }
    blob(
      g,
      [
        [x - h * 0.09, base - h * 0.08],
        [x - h * 0.08, base - h * 0.7],
        [x + h * 0.08, base - h * 0.7],
        [x + h * 0.1, base - h * 0.08],
      ],
      bark,
    );
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * 6.28;
      dot(
        g,
        x + Math.cos(a) * h * 0.17,
        base - h * 0.8 + Math.sin(a) * h * 0.1,
        h * 0.1,
        css(mix(hairOf(s), 0xffffff, part(s.seed, k) * 0.18)),
      );
    }
    dot(g, x, base - h * 0.82, h * 0.13, css(hairOf(s)), 0);
    eyes(g, x, base - h * 0.56, h * 0.02, 2, h * 0.035);
    limb(
      g,
      [
        [x - h * 0.03, base - h * 0.47],
        [x + h * 0.03, base - h * 0.47],
      ],
      0.1,
      INK,
    );
  },
  stone: (g, s, x, base, h) => {
    const c = skinOf(s);
    const slab = (cx: number, cy: number, w: number, t: number, k: number) => {
      const j = (n: number) => (part(s.seed, k * 9 + n) - 0.5) * w * 0.24;
      poly(
        g,
        [
          [cx - w + j(1), cy],
          [cx - w * 0.8, cy - t + j(2)],
          [cx + w * 0.7, cy - t + j(3)],
          [cx + w + j(4), cy + j(5) * 0.4],
          [cx + w * 0.7, cy + t],
          [cx - w * 0.7, cy + t + j(6) * 0.4],
        ],
        css(mix(c, k % 2 ? 0xffffff : INK_N, 0.12)),
      );
    };
    for (const q of [-1, 1]) {
      slab(x + q * h * 0.12, base - h * 0.1, h * 0.07, h * 0.1, 1 + q);
      slab(x + q * h * 0.28, base - h * 0.45, h * 0.06, h * 0.14, 4 + q);
    }
    slab(x, base - h * 0.45, h * 0.2, h * 0.22, 7);
    slab(x, base - h * 0.78, h * 0.1, h * 0.09, 8);
    g.fillStyle = css(hairOf(s));
    for (const q of [-1, 1]) g.fillRect(x + q * h * 0.04 - h * 0.017, base - h * 0.81, h * 0.034, h * 0.02);
  },
  jelly: (g, s, x, base, h) => {
    const c = skinOf(s);
    blob(
      g,
      [
        [x - h * 0.26, base + 2],
        [x - h * 0.22, base - h * 0.4],
        [x, base - h * 0.66],
        [x + h * 0.22, base - h * 0.4],
        [x + h * 0.26, base + 2],
      ],
      css(c, 0.78),
    );
    g.fillStyle = 'rgba(255,255,255,.4)';
    g.beginPath();
    g.ellipse(x - h * 0.08, base - h * 0.4, h * 0.03, h * 0.07, 0.4, 0, 7);
    g.fill();
    dot(g, x + h * 0.05, base - h * 0.16, h * 0.05, css(mix(c, INK_N, 0.3), 0.7), 0);
    eyes(g, x, base - h * 0.34, h * 0.03, Math.max(1, s.look.eye), h * 0.07);
  },
  tentacle: (g, s, x, base, h) => {
    const c = css(skinOf(s));
    for (let k = 0; k < 8; k++) {
      const q = (k - 3.5) / 3.5;
      limb(
        g,
        [
          [x + q * h * 0.08, base - h * 0.4],
          [x + q * h * 0.36, base - h * 0.25],
          [x + q * h * 0.3, base - (k % 3) * h * 0.04],
        ],
        h * 0.04,
        c,
      );
    }
    blob(
      g,
      [
        [x - h * 0.14, base - h * 0.35],
        [x - h * 0.18, base - h * 0.7],
        [x, base - h * 0.95],
        [x + h * 0.18, base - h * 0.7],
        [x + h * 0.14, base - h * 0.35],
      ],
      c,
    );
    eyes(g, x, base - h * 0.48, h * 0.035, Math.max(2, s.look.eye), h * 0.07);
  },
};
const INK_N = 0x16313b;

// ---- people, more or less
function person(g: G, s: Sitting, x: number, base: number, h: number) {
  const { look: L, outfit: o, fem } = s;
  const skin = skinOf(s);
  const flesh = css(skin);
  const shade = css(mix(skin, INK_N, 0.16));
  const wide = h * 0.105 * L.bulk * (fem ? 0.9 : 1);
  const head = h * 0.075 * (s.tall < 1.45 ? 1.22 : s.tall > 2.6 ? 0.9 : 1);
  const top = base - h;
  const hy = top + head * 1.15;
  const neck = hy + head * 1.25;
  const waist = base - h * 0.52;
  const foot = base - 2;
  const ghost = L.legs === 'smoke' ? 0.72 : 1;
  if (L.glow > 0.2) {
    const q = g.createRadialGradient(x, base - h * 0.55, h * 0.1, x, base - h * 0.55, h * 0.6);
    q.addColorStop(0, css(mix(skin, 0xffffff, 0.5), L.glow * 0.55));
    q.addColorStop(1, css(mix(skin, 0xffffff, 0.5), 0));
    g.fillStyle = q;
    g.fillRect(x - h * 0.6, base - h * 1.15, h * 1.2, h * 1.2);
  }
  g.globalAlpha = ghost;
  if (L.wings) wings(g, L, x, neck + h * 0.04, h, skin);
  if (L.tail > 0.1) {
    limb(
      g,
      [
        [x + wide * 0.4, waist + h * 0.08],
        [x + h * 0.28 * L.tail, waist + h * 0.2],
        [x + h * (0.14 + 0.2 * L.tail), waist + h * (0.05 + 0.2 * (1 - L.tail))],
      ],
      h * 0.035,
      L.hide === 'fur' ? flesh : shade,
    );
  }
  // A cloak hangs behind everything.
  if (o?.cloak) {
    const c = o.cloak;
    const low = waist + (foot - waist) * c.long;
    blob(
      g,
      [
        [x - wide * 1.2, neck],
        [x - wide * 2, low],
        [x, low + h * 0.03],
        [x + wide * 2, low],
        [x + wide * 1.2, neck],
        [x, neck - h * 0.02],
      ],
      css(c.color),
    );
  }
  const long = fem ? 0.45 + part(s.seed, 5) * 0.55 : part(s.seed, 5) < 0.35 ? 0.4 : 0;
  const mane = css(hairOf(s));
  const bald =
    L.hide === 'scales' ||
    L.hide === 'stone' ||
    L.snout === 'beak' ||
    L.snout === 'frog' ||
    L.hide === 'crystal';
  const cover = o?.head.kind ?? 'none';
  if (!bald && long && cover !== 'veil' && cover !== 'hood') {
    blob(
      g,
      [
        [x - head * 0.95, hy - head * 0.6],
        [x - head * 1.35, hy + head * (0.6 + long * 1.8)],
        [x, hy + head * (0.9 + long * 1.8)],
        [x + head * 1.35, hy + head * (0.6 + long * 1.8)],
        [x + head * 0.95, hy - head * 0.6],
      ],
      mane,
    );
  }
  legs(g, s, x, waist, foot, h, wide, skin);
  // Arms behind the coat, hands in front of it.
  const sleeve = o ? o.top.sleeve : 0;
  for (const q of [-1, 1]) {
    const a: P = [x + q * wide * 0.98, neck + h * 0.045];
    const e: P = [x + q * wide * 1.75, waist - h * 0.05];
    const p: P = [x + q * wide * 1.55, waist + h * 0.09];
    const thick = h * 0.042 * Math.sqrt(L.bulk);
    limb(g, [a, e, p], thick, flesh);
    dot(g, p[0], p[1], thick * 0.62, flesh);
    if (o && sleeve > 0.1) {
      const t = sleeve;
      const mid: P = [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t];
      const end: P = t > 0.6 ? [e[0] + (p[0] - e[0]) * (t - 0.35), e[1] + (p[1] - e[1]) * (t - 0.35)] : mid;
      limb(g, [a, mid, end], thick * (1.25 + 0.9 * o.top.loose), css(o.top.color));
    }
  }
  // Neck and chest.
  blob(
    g,
    [
      [x - head * 0.45, hy + head * 0.5],
      [x - head * 0.45, neck + h * 0.03],
      [x + head * 0.45, neck + h * 0.03],
      [x + head * 0.45, hy + head * 0.5],
    ],
    shade,
    1.4,
  );
  const chest: P[] = [
    [x - wide * 0.7, neck - h * 0.004],
    [x - wide * 1.12, neck + h * 0.03],
    [x - wide * (fem ? 0.78 : 0.86), waist],
    [x + wide * (fem ? 0.78 : 0.86), waist],
    [x + wide * 1.12, neck + h * 0.03],
    [x + wide * 0.7, neck - h * 0.004],
  ];
  poly(g, chest, flesh);
  if (L.hide === 'fur' || L.hide === 'feathers' || L.hide === 'scales') texture(g, L, x, neck, wide, h, skin);
  if (o) dressed(g, s, o, { x, neck, waist, foot, h, wide });
  face(g, s, x, hy, head, skin, mane, bald, cover);
  if (o) hat(g, o, x, hy, head);
  g.globalAlpha = 1;
}
function texture(g: G, L: Look, x: number, neck: number, wide: number, h: number, skin: number) {
  g.strokeStyle = css(mix(skin, INK_N, 0.3));
  g.lineWidth = 1;
  for (let r = 0; r < 5; r++) {
    for (let k = -2; k <= 2; k++) {
      const [px, py] = [x + (k + (r % 2) * 0.5) * wide * 0.34, neck + h * (0.05 + r * 0.045)];
      g.beginPath();
      if (L.hide === 'scales') g.arc(px, py, h * 0.012, 0, 3.14);
      else {
        g.moveTo(px, py);
        g.lineTo(px + 1.5, py + h * 0.02);
      }
      g.stroke();
    }
  }
}
function wings(g: G, L: Look, x: number, y: number, h: number, skin: number) {
  for (const q of [-1, 1]) {
    if (L.wings === 'fly') {
      for (const [a, l] of [
        [-0.5, 0.42],
        [0.25, 0.3],
      ]) {
        g.beginPath();
        g.ellipse(
          x + q * Math.cos(a) * h * l * 0.62,
          y + Math.sin(a) * h * l * 0.62 + h * 0.04,
          h * l * 0.55,
          h * 0.075,
          q * a,
          0,
          7,
        );
        paint(g, 'rgba(200,232,236,.65)', 1.2);
      }
    } else if (L.wings === 'bat') {
      const w = css(mix(skin, INK_N, 0.35));
      poly(
        g,
        [
          [x + q * h * 0.05, y],
          [x + q * h * 0.3, y - h * 0.14],
          [x + q * h * 0.52, y + h * 0.02],
          [x + q * h * 0.4, y + h * 0.1],
          [x + q * h * 0.38, y + h * 0.24],
          [x + q * h * 0.25, y + h * 0.18],
          [x + q * h * 0.18, y + h * 0.3],
          [x + q * h * 0.08, y + h * 0.16],
        ],
        w,
      );
    } else {
      const w = L.hide === 'feathers' ? skin : 0xf2ecdc;
      for (let k = 5; k >= 0; k--) {
        const a = -0.55 + k * 0.32;
        const l = h * (0.46 - k * 0.035);
        limb(
          g,
          [
            [x + q * h * 0.05, y + h * 0.02],
            [x + q * Math.cos(a) * l, y + Math.sin(a) * l + h * 0.03],
          ],
          h * 0.05,
          css(mix(w, INK_N, k * 0.035)),
        );
      }
    }
  }
}
function legs(
  g: G,
  s: Sitting,
  x: number,
  waist: number,
  foot: number,
  h: number,
  wide: number,
  skin: number,
) {
  const { look: L, outfit: o } = s;
  const flesh = css(skin);
  const kind = L.legs;
  if (kind === 'fish') {
    blob(
      g,
      [
        [x - wide * 0.8, waist - 2],
        [x - wide * 0.7, waist + h * 0.25],
        [x + h * 0.08, foot - h * 0.08],
        [x + h * 0.14, foot - h * 0.1],
        [x + wide * 0.8, waist + h * 0.2],
        [x + wide * 0.8, waist - 2],
      ],
      css(mix(skin, 0x2b8a8a, 0.5)),
    );
    poly(
      g,
      [
        [x + h * 0.1, foot - h * 0.09],
        [x - h * 0.02, foot + 1],
        [x + h * 0.11, foot - h * 0.03],
        [x + h * 0.27, foot - h * 0.02],
        [x + h * 0.17, foot - h * 0.13],
      ],
      css(mix(skin, 0x2b8a8a, 0.6)),
    );
    return;
  }
  if (kind === 'snake') {
    const c = css(mix(skin, 0x4a5a2a, 0.25));
    limb(
      g,
      [
        [x, waist],
        [x - h * 0.08, foot - h * 0.2],
        [x - h * 0.02, foot - h * 0.06],
      ],
      wide * 1.5,
      c,
    );
    limb(
      g,
      [
        [x - h * 0.06, foot - h * 0.05],
        [x + h * 0.16, foot + h * 0.01],
        [x + h * 0.3, foot - h * 0.12],
      ],
      wide * 0.8,
      c,
    );
    return;
  }
  if (kind === 'smoke') {
    blob(
      g,
      [
        [x - wide * 0.85, waist - 2],
        [x - wide * 1.2, waist + h * 0.18],
        [x - h * 0.02, foot - h * 0.12],
        [x + h * 0.1, foot],
        [x + h * 0.06, foot - h * 0.14],
        [x + wide * 1.2, waist + h * 0.14],
        [x + wide * 0.85, waist - 2],
      ],
      css(mix(skin, 0xffffff, 0.25), 0.8),
      1,
    );
    return;
  }
  if (kind === 'spider') {
    for (const q of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        limb(
          g,
          [
            [x, waist + h * 0.1],
            [x + q * h * (0.2 + k * 0.05), waist - h * (0.04 - k * 0.03)],
            [x + q * h * (0.36 - k * 0.07), foot],
          ],
          h * 0.02,
          flesh,
        );
      }
    }
    g.beginPath();
    g.ellipse(x, waist + h * 0.13, wide * 1.5, h * 0.12, 0, 0, 7);
    paint(g, css(mix(skin, INK_N, 0.2)));
    return;
  }
  if (kind === 'horse') {
    const c = css(mix(hairOf(s), 0xa08060, 0.35));
    for (const [px, d] of [
      [-0.02, 0],
      [0.06, 2],
      [0.4, 0],
      [0.47, 2],
    ]) {
      limb(
        g,
        [
          [x + h * px, waist + h * 0.16],
          [x + h * (px + 0.01), foot - h * 0.15],
          [x + h * px, foot - d],
        ],
        h * 0.035,
        c,
      );
    }
    limb(
      g,
      [
        [x + h * 0.46, waist + h * 0.1],
        [x + h * 0.6, waist + h * 0.14],
        [x + h * 0.56, waist + h * 0.32],
      ],
      h * 0.03,
      css(hairOf(s)),
    );
    blob(
      g,
      [
        [x - wide * 0.9, waist - 3],
        [x - wide * 0.9, waist + h * 0.22],
        [x + h * 0.25, waist + h * 0.23],
        [x + h * 0.52, waist + h * 0.24],
        [x + h * 0.52, waist + h * 0.04],
        [x + h * 0.25, waist + h * 0.08],
        [x + wide * 0.9, waist - 3],
      ],
      c,
    );
    return;
  }
  const goat = kind === 'goat';
  const lower = o?.lower;
  const legging =
    lower?.kind === 'trousers' ? css(lower.color) : goat ? css(mix(skin, 0x5a4030, 0.6)) : flesh;
  for (const q of [-1, 1]) {
    const hip: P = [x + q * wide * 0.44, waist];
    const knee: P = [x + q * wide * (goat ? 0.95 : 0.56), waist + (foot - waist) * 0.5];
    const end: P = [x + q * wide * 0.52, foot - h * 0.012];
    limb(
      g,
      [hip, knee, end],
      h * 0.058 * Math.sqrt(L.bulk) * (lower?.kind === 'trousers' ? 1 + 0.6 * lower.loose : 1),
      legging,
    );
    if (goat) {
      poly(
        g,
        [
          [end[0] - h * 0.02, foot - h * 0.03],
          [end[0] + h * 0.02, foot - h * 0.03],
          [end[0] + h * 0.025, foot + 1],
          [end[0] - h * 0.025, foot + 1],
        ],
        '#3a302c',
      );
      continue;
    }
    const feet = o?.feet.kind ?? 'bare';
    const c = feet === 'bare' ? flesh : css(o!.feet.color);
    if (feet === 'boots') {
      limb(
        g,
        [
          [end[0], foot - h * 0.15],
          [end[0], foot - h * 0.01],
        ],
        h * 0.058,
        c,
      );
    }
    g.beginPath();
    g.ellipse(end[0] + q * h * 0.012, foot - h * 0.004, h * 0.038, h * 0.017, 0, 0, 7);
    paint(g, feet === 'sandals' ? flesh : c, 1.3);
    if (feet === 'sandals') {
      limb(
        g,
        [
          [end[0] - h * 0.02, foot - h * 0.012],
          [end[0] + h * 0.03, foot - h * 0.012],
        ],
        0.8,
        c,
      );
    }
  }
}
interface Frame {
  x: number;
  neck: number;
  waist: number;
  foot: number;
  h: number;
  wide: number;
}
function dressed(g: G, s: Sitting, o: Outfit, f: Frame) {
  const { x, neck, waist, foot, h, wide } = f;
  const odd = !!s.look.legs && s.look.legs !== 'goat';
  const down = foot - waist;
  const hem = (long: number, loose: number): P[] => {
    const y = waist + down * Math.min(odd ? 0.3 : 0.97, long);
    const w = wide * (0.95 + loose * 0.75 * Math.min(1, long * 1.6));
    return [
      [x + w, y],
      [x, y + h * 0.018],
      [x - w, y],
    ];
  };
  const L = o.lower;
  if (L.kind === 'skirt' || L.kind === 'wrap') {
    const e = hem(L.long, L.loose);
    const shape: P[] = [[x - wide * 0.86, waist - h * 0.012], [x + wide * 0.86, waist - h * 0.012], ...e];
    poly(g, shape, css(L.color));
    pattern(g, o, shape, L.color, h);
    if (L.kind === 'wrap') {
      limb(
        g,
        [
          [x + wide * 0.3, waist],
          [x + wide * 0.75, waist + down * L.long],
        ],
        0.4,
        INK,
      );
    }
  }
  const t = o.top;
  if (t.kind !== 'bare') {
    const body: P[] = [];
    if (t.kind === 'chest') {
      body.push(
        [x - wide * 1.02, neck + h * 0.085],
        [x + wide * 1.02, neck + h * 0.085],
        [x + wide * 0.86, waist],
        [x - wide * 0.86, waist],
      );
    } else if (t.kind === 'over') {
      body.push(
        [x - wide * 0.95, neck + h * 0.0],
        [x - wide * 0.25, neck - h * 0.012],
        ...hem(Math.max(0.05, t.long), t.loose),
        [x - wide * 0.86, waist],
        [x - wide * 1.08, neck + h * 0.04],
      );
    } else {
      body.push(
        [x - wide * 1.16, neck + h * 0.03],
        [x - wide * 0.6, neck - h * 0.012],
        [x + wide * 0.6, neck - h * 0.012],
        [x + wide * 1.16, neck + h * 0.03],
        [x + wide * 0.9, waist],
        ...hem(Math.max(0.03, t.long), t.loose),
        [x - wide * 0.9, waist],
      );
    }
    poly(g, body, css(t.color));
    pattern(g, o, body, t.color, h);
    const edge = css(o.trim);
    if (t.kind === 'coat') {
      const low = waist + down * Math.min(odd ? 0.3 : 0.97, t.long);
      limb(
        g,
        [
          [x, neck],
          [x, low],
        ],
        h * 0.012,
        edge,
      );
    } else if (t.kind === 'suit') {
      poly(
        g,
        [
          [x - wide * 0.35, neck - h * 0.01],
          [x, waist - h * 0.08],
          [x + wide * 0.35, neck - h * 0.01],
        ],
        '#f5efe0',
        1.2,
      );
      poly(
        g,
        [
          [x - h * 0.008, neck + h * 0.01],
          [x + h * 0.008, neck + h * 0.01],
          [x + h * 0.014, waist - h * 0.1],
          [x, waist - h * 0.08],
          [x - h * 0.014, waist - h * 0.1],
        ],
        edge,
        0.8,
      );
    } else if (t.kind !== 'chest' && t.kind !== 'over') {
      g.beginPath();
      g.moveTo(x - wide * 0.5, neck - h * 0.004);
      g.quadraticCurveTo(x, neck + h * 0.055, x + wide * 0.5, neck - h * 0.004);
      g.strokeStyle = edge;
      g.lineWidth = h * 0.014;
      g.stroke();
    }
    if (t.fur) {
      for (const [a, b, y] of [
        [-0.62, 0.62, neck + h * 0.01],
        [-1, 1, waist + down * Math.min(odd ? 0.3 : 0.97, t.long)],
      ]) {
        for (let k = 0; k <= 8; k++) {
          dot(
            g,
            x + wide * (a + ((b - a) * k) / 8) * (a < -0.9 ? 1 + t.loose * 0.5 : 1),
            y,
            h * 0.016,
            css(t.fur),
            0.8,
          );
        }
      }
    }
  }
  if (o.belt) {
    limb(
      g,
      [
        [x - wide * 0.88, waist],
        [x + wide * 0.88, waist],
      ],
      h * 0.02,
      css(o.belt),
    );
  }
  for (let k = 0; k < o.jewels.n; k++) {
    g.beginPath();
    g.arc(x, neck - h * 0.03, h * (0.06 + k * 0.022), 0.5, 2.64);
    g.setLineDash([h * 0.004, h * 0.018]);
    g.strokeStyle = css(o.jewels.color);
    g.lineWidth = h * 0.014;
    g.stroke();
    g.setLineDash([]);
  }
}
/** The people's own pattern, woven or painted, kept inside the garment. */
function pattern(g: G, o: Outfit, shape: P[], on: number, h: number) {
  const p = o.pattern;
  if (p.kind === 'plain') return;
  g.save();
  g.beginPath();
  for (const q of shape) g.lineTo(...q);
  g.closePath();
  g.clip();
  const xs = shape.map(q => q[0]);
  const ys = shape.map(q => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const d = h * 0.045;
  g.strokeStyle = g.fillStyle = css(p.color === on ? mix(on, 0xffffff, 0.5) : p.color);
  g.lineWidth = h * 0.011;
  const line = (a: P, b: P) => {
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.stroke();
  };
  if (p.kind === 'border') {
    for (const k of [0.5, 0.95]) line([x0, y1 - d * k], [x1, y1 - d * k]);
  } else if (p.kind === 'bands') for (let y = y0 + d * 0.6; y < y1; y += d) line([x0, y], [x1, y]);
  else if (p.kind === 'stripes') for (let x = x0 + d * 0.5; x < x1; x += d) line([x, y0], [x, y1]);
  else if (p.kind === 'checks') {
    for (let y = y0 + d * 0.6; y < y1; y += d) line([x0, y], [x1, y]);
    for (let x = x0 + d * 0.5; x < x1; x += d) line([x, y0], [x, y1]);
  } else {
    let row = 0;
    for (let y = y0 + d * 0.6; y < y1; y += d, row++) {
      for (let x = x0 + (row % 2) * d * 0.5; x < x1; x += d) {
        g.beginPath();
        if (p.kind === 'dots') g.arc(x, y, h * 0.008, 0, 7);
        else if (p.kind === 'waves') g.arc(x, y, d * 0.4, 0, 3.14);
        else {
          g.moveTo(x, y - d * 0.32);
          g.lineTo(x + d * 0.25, y);
          g.lineTo(x, y + d * 0.32);
          g.lineTo(x - d * 0.25, y);
          g.closePath();
        }
        if (p.kind === 'waves') g.stroke();
        else g.fill();
      }
    }
  }
  g.restore();
}
function face(
  g: G,
  s: Sitting,
  x: number,
  y: number,
  r: number,
  skin: number,
  mane: string,
  bald: boolean,
  cover: string,
) {
  const L = s.look;
  const flesh = css(skin);
  if (L.horns) for (const q of [-1, 1]) horn(g, L.horns, x, y, r, q);
  ears(g, L, x, y, r, skin);
  blob(
    g,
    [
      [x - r * 0.95, y - r * 0.9],
      [x - r * 1.02, y + r * 0.4],
      [x - r * 0.45, y + r * 1.2],
      [x + r * 0.45, y + r * 1.2],
      [x + r * 1.02, y + r * 0.4],
      [x + r * 0.95, y - r * 0.9],
      [x, y - r * 1.25],
    ],
    flesh,
  );
  if (L.beard > 0.1 && !s.fem && part(s.seed, 6) < L.beard) {
    blob(
      g,
      [
        [x - r * 0.95, y + r * 0.2],
        [x - r * 0.7, y + r * (1.1 + L.beard * 0.9)],
        [x, y + r * (1.3 + L.beard * 1.1)],
        [x + r * 0.7, y + r * (1.1 + L.beard * 0.9)],
        [x + r * 0.95, y + r * 0.2],
        [x, y + r * 0.6],
      ],
      mane,
      1.3,
    );
  }
  if (!bald && cover !== 'veil') {
    blob(
      g,
      [
        [x - r * 1.05, y + r * 0.1],
        [x - r * 1.15, y - r * 0.9],
        [x, y - r * 1.55],
        [x + r * 1.15, y - r * 0.9],
        [x + r * 1.05, y + r * 0.1],
        [x + r * 0.4, y - r * 0.6],
      ],
      mane,
      1.3,
    );
  }
  if (L.crest > 0.15) {
    for (let k = -2; k <= 2; k++) {
      limb(
        g,
        [
          [x + k * r * 0.2, y - r * 1.05],
          [x + k * r * 0.34, y - r * (1.2 + L.crest)],
        ],
        r * 0.12,
        css(mix(skin, 0xa8324a, 0.4)),
      );
    }
  }
  snout(g, L, x, y, r, skin);
  eyes(g, x, y - r * 0.05, r * (L.snout === 'frog' ? 0.28 : 0.17), Math.max(1, L.eye), r * 0.4);
  if (L.snout === 'none' || L.snout === 'flat') {
    g.beginPath();
    g.moveTo(x - r * 0.24, y + r * 0.68);
    g.quadraticCurveTo(x, y + r * (0.7 + 0.14 * (part(s.seed, 8) - 0.3)), x + r * 0.24, y + r * 0.66);
    g.strokeStyle = s.fem ? '#8a3a3a' : INK;
    g.lineWidth = 1.2;
    g.stroke();
  }
  if (L.tusk > 0.2) {
    for (const q of [-1, 1]) {
      poly(
        g,
        [
          [x + q * r * 0.24, y + r * 0.72],
          [x + q * r * 0.4, y + r * 0.72],
          [x + q * r * 0.34, y + r * (0.7 - 0.4 * L.tusk)],
        ],
        '#f5efe0',
        0.8,
      );
    }
  }
  if (L.fang) {
    for (const q of [-1, 1]) {
      poly(
        g,
        [
          [x + q * r * 0.12, y + r * 0.68],
          [x + q * r * 0.24, y + r * 0.67],
          [x + q * r * 0.18, y + r * (0.7 + 0.24 * L.fang)],
        ],
        '#fff',
        0.6,
      );
    }
  }
}
function horn(g: G, kind: Look['horns'], x: number, y: number, r: number, q: number) {
  const c = '#d9caa6';
  const root: P = [x + q * r * 0.6, y - r * 0.85];
  if (kind === 'stub') limb(g, [root, [x + q * r * 0.75, y - r * 1.4]], r * 0.22, c);
  else if (kind === 'tall') {
    limb(g, [root, [x + q * r * 1.5, y - r * 1.3], [x + q * r * 1.2, y - r * 2.4]], r * 0.2, c);
  } else if (kind === 'curl') {
    limb(g, [root, [x + q * r * 1.9, y - r * 1.9], [x + q * r * 1.55, y - r * 0.2]], r * 0.24, c);
  } else {
    limb(g, [root, [x + q * r * 1.2, y - r * 1.8], [x + q * r * 1.7, y - r * 2.6]], r * 0.13, c);
    limb(
      g,
      [
        [x + q * r * 1.1, y - r * 1.7],
        [x + q * r * 0.7, y - r * 2.5],
      ],
      r * 0.1,
      c,
    );
    limb(
      g,
      [
        [x + q * r * 1.35, y - r * 2],
        [x + q * r * 2, y - r * 1.9],
      ],
      r * 0.1,
      c,
    );
  }
}
function ears(g: G, L: Look, x: number, y: number, r: number, skin: number) {
  const c = css(skin);
  for (const q of [-1, 1]) {
    const at = (dx: number, dy: number): P => [x + q * r * dx, y + r * dy];
    if (L.ear === 'round') {
      g.beginPath();
      g.ellipse(x + q * r, y + r * 0.05, r * 0.18, r * 0.3, 0, 0, 7);
      paint(g, c, 1.3);
    } else if (L.ear === 'point') poly(g, [at(0.85, -0.25), at(1.5, -0.55), at(0.9, 0.3)], c, 1.3);
    else if (L.ear === 'long') poly(g, [at(0.85, -0.25), at(2.1, -0.75), at(0.9, 0.3)], c, 1.3);
    else if (L.ear === 'cat' || L.ear === 'fox' || L.ear === 'wolf') {
      poly(g, [at(0.15, -1), at(0.8, L.ear === 'cat' ? -1.75 : -2.1), at(0.98, -0.6)], c, 1.3);
    } else if (L.ear === 'rabbit') limb(g, [at(0.4, -1), at(0.6, -2), at(0.5, -2.9)], r * 0.32, c);
    else if (L.ear === 'bear' || L.ear === 'mouse') {
      dot(g, x + q * r * 0.8, y - r * 0.95, r * (L.ear === 'mouse' ? 0.6 : 0.36), c);
    } else if (L.ear === 'fin') {
      poly(
        g,
        [at(0.85, -0.5), at(1.75, -0.7), at(1.4, -0.1), at(1.65, 0.4), at(0.9, 0.4)],
        css(mix(skin, 0x2b8a8a, 0.5)),
        1.2,
      );
    }
  }
}
function snout(g: G, L: Look, x: number, y: number, r: number, skin: number) {
  const pale = css(mix(skin, 0xffffff, 0.35));
  const nose = (w: number, dy: number) => {
    g.beginPath();
    g.ellipse(x, y + r * dy, r * w, r * w * 0.7, 0, 0, 7);
    paint(g, '#2a2220', 0);
  };
  const muzzle = (w: number, t: number, dy: number, c = pale) => {
    g.beginPath();
    g.ellipse(x, y + r * dy, r * w, r * t, 0, 0, 7);
    paint(g, c, 1.2);
  };
  if (L.snout === 'cat') {
    muzzle(0.42, 0.3, 0.6);
    nose(0.13, 0.4);
  } else if (L.snout === 'dog') {
    muzzle(0.42, 0.42, 0.65);
    nose(0.2, 0.42);
  } else if (L.snout === 'mouse') {
    muzzle(0.26, 0.34, 0.62);
    nose(0.13, 0.86);
  } else if (L.snout === 'lizard') {
    muzzle(0.62, 0.42, 0.6, css(skin));
    for (const q of [-1, 1]) dot(g, x + q * r * 0.16, y + r * 0.42, r * 0.05, INK, 0);
    limb(
      g,
      [
        [x - r * 0.4, y + r * 0.72],
        [x + r * 0.4, y + r * 0.72],
      ],
      0.1,
      INK,
    );
  } else if (L.snout === 'bull') {
    muzzle(0.66, 0.46, 0.75);
    for (const q of [-1, 1]) dot(g, x + q * r * 0.26, y + r * 0.7, r * 0.1, INK, 0);
  } else if (L.snout === 'frog') {
    limb(
      g,
      [
        [x - r * 0.75, y + r * 0.55],
        [x, y + r * 0.85],
        [x + r * 0.75, y + r * 0.55],
      ],
      0.1,
      INK,
    );
  } else if (L.snout === 'beak') {
    poly(
      g,
      [
        [x - r * 0.35, y + r * 0.15],
        [x + r * 0.35, y + r * 0.15],
        [x, y + r * 1.05],
      ],
      '#e0a030',
      1.3,
    );
  } else {
    thin(
      g,
      [
        [x, y + r * 0.1],
        [x + r * 0.08, y + r * 0.38],
        [x - r * 0.04, y + r * 0.4],
      ],
      css(mix(skin, INK_N, 0.55)),
    );
  }
}
function hat(g: G, o: Outfit, x: number, y: number, r: number) {
  const c = css(o.head.color);
  const edge = css(o.trim);
  const k = o.head.kind;
  if (k === 'band') {
    limb(
      g,
      [
        [x - r, y - r * 0.55],
        [x, y - r * 0.85],
        [x + r, y - r * 0.55],
      ],
      r * 0.18,
      c,
    );
  } else if (k === 'cap') {
    blob(
      g,
      [
        [x - r * 1.1, y - r * 0.45],
        [x - r * 0.9, y - r * 1.7],
        [x + r * 0.9, y - r * 1.7],
        [x + r * 1.1, y - r * 0.45],
        [x, y - r * 0.7],
      ],
      c,
    );
  } else if (k === 'wide') {
    g.beginPath();
    g.ellipse(x, y - r * 0.75, r * 2.3, r * 0.42, 0, 0, 7);
    paint(g, c);
    poly(
      g,
      [
        [x - r * 0.95, y - r * 0.85],
        [x, y - r * 2.1],
        [x + r * 0.95, y - r * 0.85],
      ],
      c,
    );
    limb(
      g,
      [
        [x - r * 0.8, y - r * 0.95],
        [x + r * 0.8, y - r * 0.95],
      ],
      r * 0.12,
      edge,
    );
  } else if (k === 'cloth') {
    blob(
      g,
      [
        [x - r * 1.2, y - r * 0.35],
        [x - r * 1.15, y - r * 1.5],
        [x, y - r * 2],
        [x + r * 1.15, y - r * 1.5],
        [x + r * 1.2, y - r * 0.35],
        [x, y - r * 0.75],
      ],
      c,
    );
    limb(
      g,
      [
        [x - r * 1.05, y - r * 0.7],
        [x, y - r * 1.3],
        [x + r * 1, y - r * 1.3],
      ],
      r * 0.08,
      edge,
    );
    limb(
      g,
      [
        [x + r * 1.05, y - r * 0.4],
        [x + r * 1.35, y + r * 0.8],
        [x + r * 1.1, y + r * 1.7],
      ],
      r * 0.28,
      c,
    );
  } else if (k === 'fur') {
    for (let q = 0; q <= 8; q++) {
      dot(g, x + r * (-1.15 + q * 0.29), y - r * (0.55 + 0.3 * Math.sin((q / 8) * 3.14)), r * 0.32, c, 1);
    }
    blob(
      g,
      [
        [x - r, y - r * 0.8],
        [x - r * 0.7, y - r * 1.8],
        [x + r * 0.7, y - r * 1.8],
        [x + r, y - r * 0.8],
      ],
      edge,
    );
  } else if (k === 'feathers') {
    for (let q = -3; q <= 3; q++) {
      limb(
        g,
        [
          [x + q * r * 0.28, y - r * 0.8],
          [x + q * r * 0.55, y - r * (2.1 - Math.abs(q) * 0.16)],
        ],
        r * 0.2,
        q % 2 ? edge : c,
      );
    }
    limb(
      g,
      [
        [x - r, y - r * 0.55],
        [x, y - r * 0.85],
        [x + r, y - r * 0.55],
      ],
      r * 0.2,
      edge,
    );
  } else if (k === 'hood' || k === 'veil') {
    g.beginPath();
    g.moveTo(x - r * 1.25, y + r * 1.6);
    g.bezierCurveTo(x - r * 1.7, y - r * 2, x + r * 1.7, y - r * 2, x + r * 1.25, y + r * 1.6);
    g.bezierCurveTo(x + r * 1.05, y - r * 0.9, x - r * 1.05, y - r * 0.9, x - r * 1.25, y + r * 1.6);
    paint(g, c);
  } else if (k === 'brim') {
    limb(
      g,
      [
        [x - r * 1.5, y - r * 0.75],
        [x + r * 1.5, y - r * 0.75],
      ],
      r * 0.16,
      c,
    );
    poly(
      g,
      [
        [x - r * 0.9, y - r * 0.85],
        [x - r * 0.8, y - r * 1.8],
        [x + r * 0.8, y - r * 1.8],
        [x + r * 0.9, y - r * 0.85],
      ],
      c,
    );
  }
}
