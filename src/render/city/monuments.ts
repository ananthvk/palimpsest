// The great buildings of the slanted view: seats, temples and the works that a name describes. They are built in the
// style of the town, only larger, because those who paid for them wanted to be recognised.
import type { Look } from '../../game/looks';
import type { Pt } from '../../game/plan';
import { block, cone, dome, drum, faces, flag, grow, square, type Pen } from './blocks';
import { shapeOf, trace } from './roofs';
import { crownOf, dressed, towerOf } from './roofing';
import { up } from './tilt';
import { css, hex, rgb, shade, type RGB } from './tint';

export interface Site {
  m: Pt;
  /** Along the longer side, and across it. */ u: Pt;
  v: Pt;
  l: Look;
  roof: RGB;
}
/** A rectangle that lies with the building: `x` and `y` from its middle, `w` long and `d` deep. */
const lot = (s: Site, x: number, y: number, w: number, d: number): Pt[] =>
  (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as Pt[]
  ).map(([a, b]) => spot(s, x + (a * w) / 2, y + (b * d) / 2));
const spot = (s: Site, x: number, y: number): Pt => [
  s.m[0] + s.u[0] * x + s.v[0] * y,
  s.m[1] + s.u[1] * x + s.v[1] * y,
];
/** Draws a list of things from back to front. */
function inOrder(all: [Pt, () => void][]) {
  all.sort((a, b) => a[0][0] + a[0][1] - b[0][0] - b[0][1]);
  for (const [, f] of all) f();
}
function hall(q: Pen, s: Site, p: Pt[], h: number, roof = s.l.genes.roof): number {
  const wall = rgb(s.l.wall);
  block(q, p, 0, h, wall, shade(wall, 0.1));
  dressed(q, p, h, s.l, 1, true);
  return crownOf(q, p, h, roof, s.roof, wall);
}
export function seat(q: Pen, s: Site, cloth: string) {
  const court = s.l.genes.plan === 'court';
  const all: [Pt, () => void][] = [];
  const put = (x: number, y: number, w: number, d: number, h: number) =>
    all.push([spot(s, x, y), () => hall(q, s, lot(s, x, y, w, d), h)]);
  if (court) {
    put(0, -2.5, 9, 1.7, 1.7);
    put(0, 2.5, 9, 1.7, 1.2);
    put(-3.7, 0, 1.6, 3.4, 1.4);
    put(3.7, 0, 1.6, 3.4, 1.4);
  } else {
    put(0, 0, 6.4, 3.6, 2.1);
    put(-4.2, 0.6, 2, 5, 1.4);
    put(4.2, 0.6, 2, 5, 1.4);
  }
  for (const [x, y] of [
    [-5.2, -3.3],
    [5.2, -3.3],
    [5.2, 3.4],
    [-5.2, 3.4],
  ]) {
    const m = spot(s, x, y);
    all.push([m, () => towerOf(q, m, 0.8, 3, s.l, s.roof)]);
  }
  inOrder(all);
  flag(q, s.m, court ? 2.2 : 4, cloth, 1.3);
}
export function shrine(q: Pen, s: Site, faith: RGB) {
  const wall = rgb(s.l.wall);
  const base = lot(s, 0, 0, 8.4, 5.4);
  block(q, base, 0, 0.35, shade(wall, 0.1));
  const roof = s.l.genes.roof;
  const all: [Pt, () => void][] = [];
  const p = lot(s, 0, 0, 5.6, 3.5);
  all.push([
    s.m,
    () => {
      block(q, p, 0.35, 2.7, wall, shade(wall, 0.1));
      dressed(q, p, 2.7, s.l, 1, true);
      crownOf(q, p, 2.7, roof === 'flat' ? 'steps' : roof, s.roof, wall);
    },
  ]);
  for (const x of [-3.6, 3.6]) {
    const m = spot(s, x, 2.1);
    all.push([m, () => towerOf(q, m, 0.7, 4.2, s.l, s.roof)]);
  }
  inOrder(all);
  flag(q, spot(s, 2.6, 2.4), 0.4, css(faith), 1.4);
}
const STONE = hex('#d8cdb0');
const GOLD = hex('#e0b040');
type Work = (q: Pen, s: Site) => void;
const pyramid =
  (c: RGB, n: number, stairs: boolean): Work =>
  (q, s) => {
    for (let k = 0; k < n; k++) {
      block(q, grow(square(s.m, 4.4), 1 - k / (n + 0.6)), (k * 5.4) / n, ((k + 1) * 5.4) / n, c);
    }
    if (stairs) block(q, square(s.m, 0.7), 5.4, 6.5, shade(c, 0.2));
  };
const tall =
  (c: RGB, top: RGB, light: boolean): Work =>
  (q, s) => {
    block(q, square(s.m, 2.2), 0, 0.8, shade(c, -0.05));
    drum(q, s.m, 1.4, 0.8, 7.2, c, 1);
    drum(q, s.m, 1.35, 7.2, 7.5, shade(c, 0.1));
    if (light) {
      drum(q, s.m, 0.6, 7.5, 8.3, hex('#ffe9a0'));
      cone(q, s.m, 0.8, 8.3, 0.9, top);
    } else dome(q, s.m, 1.1, 7.5, top);
  };
function columns(q: Pen, s: Site, w: number, d: number, h: number, c: RGB) {
  const all: [Pt, () => void][] = [];
  const n = Math.round(w / 1.1);
  for (let i = 0; i <= n; i++) {
    for (const y of [-d / 2, d / 2]) {
      const m = spot(s, -w / 2 + (i / n) * w, y);
      all.push([m, () => drum(q, m, 0.2, 0.3, h, c)]);
    }
  }
  inOrder(all);
}
/** Great works by the word in their name that says what they look like. The first match wins. */
const WORKS: [RegExp, Work][] = [
  [/Pyramid|Tomb/, pyramid(hex('#a39a86'), 9, false)],
  [/Stair/, pyramid(hex('#d6c394'), 5, true)],
  [
    /Pagoda/,
    (q, s) => {
      const l = { ...s.l, wall: 0xefe9da, genes: { ...s.l.genes, tower: 'storeys' as const } };
      towerOf(q, s.m, 2.4, 7.5, l, hex('#a8483e'));
    },
  ],
  [
    /Dome|Sun Temple/,
    (q, s) => {
      block(q, lot(s, 0, 0, 7.6, 6.2), 0, 1.9, STONE);
      dressed(q, lot(s, 0, 0, 7.6, 6.2), 1.9, { ...s.l, wall: 0xd8cdb0, stuff: 'stone' }, 1, true);
      for (const x of [-3.1, 3.1]) dome(q, spot(s, x, -2.4), 0.6, 1.9, GOLD);
      drum(q, s.m, 2.4, 1.9, 2.7, STONE);
      dome(q, s.m, 2.4, 2.7, GOLD);
      for (const x of [-3.1, 3.1]) dome(q, spot(s, x, 2.4), 0.6, 1.9, GOLD);
    },
  ],
  [/Observatory|Star Tower/, tall(hex('#cfc7b2'), hex('#5b7f9b'), false)],
  [/Lighthouse/, tall(hex('#efe7d2'), hex('#d9843a'), true)],
  [
    /Colossus/,
    (q, s) => {
      const c = hex('#a98246');
      block(q, square(s.m, 2), 0, 1.4, STONE);
      const at = (x: number): Pt => [s.m[0] + x, s.m[1] - x];
      drum(q, at(-0.35), 0.35, 1.4, 4, c, 0.42);
      drum(q, at(0.35), 0.35, 1.4, 4, c, 0.42);
      drum(q, s.m, 0.72, 3.8, 6.2, c, 0.95);
      dome(q, s.m, 0.55, 6.9, c, 1.2);
      drum(q, at(0.95), 0.2, 5.6, 8.6, c);
      dome(q, at(0.95), 0.4, 8.6, hex('#ffc860'), 1.5);
    },
  ],
  [
    /Pillars/,
    (q, s) => {
      block(q, lot(s, 0, 0, 9, 6), 0, 0.3, STONE);
      columns(q, s, 8, 2, 3, hex('#cfc4a4'));
      columns(q, s, 8, 5, 3, hex('#cfc4a4'));
      block(q, lot(s, 0, 0, 8.6, 5.6), 3, 3.5, STONE, hex('#b5684e'));
    },
  ],
  [
    /Labyrinth/,
    (q, s) => {
      for (let i = 4; i > 0; i--) {
        block(
          q,
          grow(square(s.m, 4.2), i / 4),
          0,
          0.55 + (4 - i) * 0.12,
          hex('#8fa77c'),
          i % 2 ? hex('#6f8f5c') : STONE,
        );
      }
    },
  ],
  [
    /Terraces/,
    (q, s) => {
      for (let i = 0; i < 5; i++) {
        block(
          q,
          lot(s, 0, 0, 8 - i * 1.4, 6.2 - i * 1.1),
          i * 0.95,
          (i + 1) * 0.95,
          STONE,
          i % 2 ? hex('#86ad6f') : hex('#6d9a5e'),
        );
      }
    },
  ],
  [
    /Glass/,
    (q, s) => {
      const c = hex('#a8d0cb');
      const p = lot(s, 0, 0, 7.6, 5);
      block(q, p, 0, 1.3, c);
      crownOf(q, p, 1.3, 'gable', shade(c, 0.2), c);
      dome(q, s.m, 1.4, 3, hex('#bfe0d8'));
    },
  ],
  [
    /Fountains/,
    (q, s) => {
      drum(q, s.m, 3.6, 0, 0.3, STONE);
      drum(q, s.m, 3.2, 0.3, 0.31, hex('#78b0bf'));
      drum(q, s.m, 0.5, 0.3, 1.6, STONE);
      drum(q, s.m, 1.2, 1.6, 1.8, hex('#a9d2da'));
    },
  ],
  [
    /Canal|Bridge/,
    (q, s) => {
      block(q, lot(s, 0, 0, 10, 2), 0.9, 1.5, STONE);
      for (const x of [-4, 0, 4]) block(q, lot(s, x, 0, 1, 2.4), 0, 2.4, shade(STONE, -0.06));
    },
  ],
  [
    /Gate/,
    (q, s) => {
      const c = hex('#b8904a');
      block(q, lot(s, -2.3, 0, 2, 2.6), 0, 4.2, c);
      block(q, lot(s, 0, 0, 3, 1.8), 2.8, 4.4, shade(c, 0.1));
      block(q, lot(s, 2.3, 0, 2, 2.6), 0, 4.2, c);
    },
  ],
];
export function great(q: Pen, s: Site, name: string) {
  const w = WORKS.find(x => x[0].test(name));
  if (w) return w[1](q, s);
  shrine(q, s, rgb(s.l.hue));
}
/** A long shed with a round roof of glass, and trains under it. */
export function halt(q: Pen, s: Site) {
  const wall = hex('#b9856a');
  const p = lot(s, 0, 0, 10.8, 3.4);
  block(q, p, 0, 1.6, wall);
  dressed(q, p, 1.6, { ...s.l, wall: 0xb9856a, stuff: 'brick' }, 1, true);
  for (let k = 0; k < 6; k++) {
    const y = -1.7 + k * 0.57;
    const y2 = y + 0.57;
    const arch = (t: number) => 1.6 + Math.sqrt(Math.max(0, 1.7 * 1.7 - t * t)) * 0.8;
    faces(
      q,
      [
        {
          p: [spot(s, -5.4, y), spot(s, 5.4, y), spot(s, 5.4, y2), spot(s, -5.4, y2)],
          h: [arch(y), arch(y), arch(y2), arch(y2)],
        },
      ],
      hex('#9fb4b8'),
    );
  }
}
/** Walls without a roof, and grass inside. */
export function broken(q: Pen, p: Pt[], h: number, c: RGB) {
  const low = p.map((_, i) => h * (0.35 + ((((i * 37 + Math.round(p[0][0] * 10)) % 10) + 10) % 10) / 14));
  const f = shapeOf({ p, tall: 1, c: 0 });
  for (let i = 0; i < p.length; i++) {
    const j = (i + 1) % p.length;
    const lit = (p[i][1] + p[j][1]) / 2 - f.m[1] > (p[i][0] + p[j][0]) / 2 - f.m[0];
    trace(q.g, [up(p[i]), up(p[j]), up(p[j], low[j]), up(p[i], low[i])]);
    q.g.fillStyle = css(shade(c, lit ? 0 : -0.25));
    q.g.fill();
  }
}
