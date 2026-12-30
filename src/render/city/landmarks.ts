// The buildings that are not houses: the seat of the ruler, temples, great works and the yards of the trades.
// All are drawn around the origin, turned to face their street, in the units of the plan.
import type { Shop } from '../../game/trades';
import type { Pt } from '../../game/plan';
import { css, grain, hex, shade, type RGB } from './tint';
import type { G2 } from './roofs';

const INK = 'rgba(22,49,59,.85)';
const STONE = hex('#d9cfb4');
const rect = (g: G2, x: number, y: number, w: number, h: number, c: string, line = true) => {
  g.fillStyle = c;
  g.beginPath();
  g.rect(x - w / 2, y - h / 2, w, h);
  g.fill();
  if (line) g.stroke();
};
const ring = (g: G2, x: number, y: number, r: number, c: string, line = true) => {
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = c;
  g.fill();
  if (line) g.stroke();
};
/** A roof with four sloping sides over a w by h box. `a` is how far the drawing is turned, so that light stays put. */
function hipped(g: G2, x: number, y: number, w: number, h: number, c: RGB, a: number) {
  const lit = (nx: number, ny: number) => {
    const rx = nx * Math.cos(a) - ny * Math.sin(a);
    const ry = nx * Math.sin(a) + ny * Math.cos(a);
    return -(rx * 0.62 + ry * 0.78);
  };
  const long = w >= h;
  const i = Math.min(w, h) / 2;
  const [ax, ay, bx, by] = long ? [x - w / 2 + i, y, x + w / 2 - i, y] : [x, y - h / 2 + i, x, y + h / 2 - i];
  const L = x - w / 2;
  const R = x + w / 2;
  const T = y - h / 2;
  const B = y + h / 2;
  const top = [ax, ay];
  const end = [bx, by];
  const faces: [number[][], number][] = long
    ? [
        [[[L, T], [R, T], end, top], lit(0, -1)],
        [[[L, B], [R, B], end, top], lit(0, 1)],
        [[[L, T], [L, B], top], lit(-1, 0)],
        [[[R, T], [R, B], end], lit(1, 0)],
      ]
    : [
        [[[L, T], [L, B], end, top], lit(-1, 0)],
        [[[R, T], [R, B], end, top], lit(1, 0)],
        [[[L, T], [R, T], top], lit(0, -1)],
        [[[L, B], [R, B], end], lit(0, 1)],
      ];
  for (const [p, k] of faces) {
    g.beginPath();
    for (const q of p) g.lineTo(q[0], q[1]);
    g.closePath();
    g.fillStyle = css(shade(c, k * 0.24));
    g.fill();
  }
  g.beginPath();
  g.rect(L, T, w, h);
  g.stroke();
}
/** A dome, lit from the upper left. */
function dome(g: G2, x: number, y: number, r: number, c: RGB, a: number) {
  const lx = -(Math.cos(a) * 0.62 + Math.sin(a) * 0.78) * r * 0.45;
  const ly = -(-Math.sin(a) * 0.62 + Math.cos(a) * 0.78) * r * 0.45;
  const s = g.createRadialGradient(x + lx, y + ly, r * 0.05, x, y, r);
  s.addColorStop(0, css(shade(c, 0.55)));
  s.addColorStop(0.5, css(c));
  s.addColorStop(1, css(shade(c, -0.42)));
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = s;
  g.fill();
  g.stroke();
  ring(g, x, y, r * 0.1, css(shade(c, 0.7)), false);
}
const shadow = (g: G2, x: number, y: number, w: number, h: number, a: number, t: number) => {
  // Shadows fall down and to the right on the page, however the building stands.
  const dx = Math.cos(a) * t + Math.sin(a) * t * 0.75;
  const dy = -Math.sin(a) * t + Math.cos(a) * t * 0.75;
  g.fillStyle = 'rgba(36,44,52,.3)';
  g.beginPath();
  g.rect(x - w / 2 + dx, y - h / 2 + dy, w, h);
  g.fill();
};
const bed = (g: G2, x: number, y: number, w: number, h: number) => {
  rect(g, x, y, w, h, '#8fb07c', false);
  rect(g, x, y, w * 0.5, h * 0.4, '#a9c691', false);
};
/** The seat of the ruler: a hall at first, then a court with towers, then columns and lawns. */
export function palace(g: G2, a: number, era: number, clay: RGB, flag: string) {
  const gold = hex('#c99a3c');
  if (era < 2) {
    ring(g, 0, 0, 4.5, 'rgba(203,185,143,.7)', false);
    g.save();
    g.setLineDash([0.35, 0.25]);
    g.lineWidth = 0.3;
    g.strokeStyle = '#7a6040';
    g.beginPath();
    g.arc(0, 0, 4.4, 0.35, 6);
    g.stroke();
    g.restore();
    shadow(g, 0, 0, 5.4, 2.6, a, 0.7);
    hipped(g, 0, 0, 5.4, 2.6, hex('#b79758'), a);
    rect(g, 3.3, 0, 0.3, 0.3, flag);
    return;
  }
  const c = era < 7 ? shade(clay, -0.08) : hex('#e2ddcd');
  shadow(g, 0, 0, 9, 6.6, a, 1.1);
  rect(g, 0, 0, 9, 6.6, css(shade(STONE, 0.1)));
  bed(g, -1.1, -1, 2.2, 1.1);
  bed(g, -1.1, 1, 2.2, 1.1);
  bed(g, 1.6, -1, 2.2, 1.1);
  bed(g, 1.6, 1, 2.2, 1.1);
  ring(g, 0.25, 0, 0.42, '#7fb0bb');
  hipped(g, 0, -2.6, 9, 1.4, c, a);
  hipped(g, 0, 2.6, 9, 1.4, c, a);
  hipped(g, 3.8, 0, 1.4, 3.8, c, a);
  shadow(g, -3.4, 0, 2.3, 4.2, a, 1.3);
  hipped(g, -3.4, 0, 2.3, 4.2, era < 7 ? hex('#b14e45') : c, a);
  if (era >= 4) dome(g, -3.4, 0, 0.85, gold, a);
  if (era < 7) {
    for (const [x, y] of [
      [-4.4, -3.2],
      [4.4, -3.2],
      [4.4, 3.2],
      [-4.4, 3.2],
    ]) {
      dome(g, x, y, 0.75, hex('#b9b3a0'), a);
    }
  }
  rect(g, -3.4, 0, 0.18, 0.18, flag);
}
/** A temple in the colours of its faith. Each faith builds in its own way, chosen by nothing but the faith itself. */
export function temple(g: G2, a: number, era: number, faith: RGB, kind: number) {
  const stone = era < 2 ? hex('#cbb98f') : hex('#e8e0ca');
  shadow(g, 0, 0, 7.6, 4.4, a, 0.9);
  rect(g, 0, 0, 7.8, 4.6, css(shade(stone, -0.08)));
  rect(g, 0, 0, 7, 3.9, css(stone));
  if (era < 2) {
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * 6.2832;
      ring(g, Math.cos(t) * 2.7, Math.sin(t) * 1.6, 0.27, '#9a9282');
    }
    ring(g, 0, 0, 0.7, css(faith));
    return;
  }
  switch (kind % 4) {
    case 0:
      hipped(g, 0.8, 0, 5, 2.8, shade(stone, -0.12), a);
      dome(g, -1.6, 0, 1.35, faith, a);
      break;
    case 1:
      for (let i = 0; i < 4; i++) {
        rect(g, 0, 0, 6 - i * 1.4, 3.6 - i * 0.85, css(shade(i === 3 ? faith : stone, i * 0.05 - 0.12)));
      }
      break;
    case 2:
      hipped(g, 0, -1.4, 6.4, 1.05, shade(stone, -0.1), a);
      hipped(g, 0, 1.4, 6.4, 1.05, shade(stone, -0.1), a);
      hipped(g, 2.6, 0, 1.2, 1.8, shade(stone, -0.1), a);
      dome(g, -1.8, 0, 0.95, faith, a);
      ring(g, 0.6, 0, 0.35, '#7fb0bb');
      break;
    default:
      hipped(g, 0, 0, 6, 2.6, faith, a);
      for (const y of [-1.65, 1.65]) {
        for (let x = -3; x <= 3; x += 0.75) ring(g, x, y, 0.13, '#fbf6e6', false);
      }
  }
}
type Work = (g: G2, a: number, seed: number) => void;
const pyramid =
  (c: RGB): Work =>
  (g, a) => {
    shadow(g, 0, 0, 7, 7, a, 1.8);
    hipped(g, 0, 0, 7, 7, c, a);
    hipped(g, 0, 0, 4.6, 4.6, shade(c, 0.06), a);
    hipped(g, 0, 0, 1.2, 1.2, hex('#e0b64a'), a);
  };
const tiers =
  (c: RGB, trim: RGB): Work =>
  (g, a) => {
    shadow(g, 0, 0, 5.6, 5.6, a, 2.2);
    for (let i = 0; i < 5; i++) {
      hipped(g, 0, 0, 6 - i * 1.15, 6 - i * 1.15, i % 2 ? trim : c, a);
    }
    ring(g, 0, 0, 0.28, '#e0b64a');
  };
const tower =
  (c: RGB, top: RGB): Work =>
  (g, a) => {
    shadow(g, 2.4, 0, 6, 2.2, a, 1.6);
    rect(g, 0, 0, 5.6, 5.6, css(STONE));
    ring(g, 0, 0, 1.9, css(shade(c, -0.1)));
    dome(g, 0, 0, 1.45, top, a);
    for (let i = 0; i < 4; i++) {
      dome(g, Math.cos(i * 1.571 + 0.785) * 3.2, Math.sin(i * 1.571 + 0.785) * 3.2, 0.5, top, a);
    }
  };
/** Great works by the word in their name that says what they look like. The first match wins. */
const WORKS: [RegExp, Work][] = [
  [/Pyramid|Tomb/, pyramid(hex('#6f6a63'))],
  [/Stair/, pyramid(hex('#cdb98a'))],
  [/Pagoda/, tiers(hex('#efe9da'), hex('#a8483e'))],
  [
    /Dome/,
    (g, a) => {
      shadow(g, 0, 0, 7.4, 6, a, 1.6);
      rect(g, 0, 0, 7.6, 6.2, css(shade(STONE, 0.15)));
      dome(g, 0, 0, 2.5, hex('#e0b040'), a);
      for (const x of [-3.1, 3.1]) for (const y of [-2.4, 2.4]) dome(g, x, y, 0.55, hex('#e0b040'), a);
    },
  ],
  [
    /Sun Temple/,
    (g, a) => {
      for (let i = 0; i < 12; i++) {
        g.save();
        g.rotate((i / 12) * 6.2832);
        rect(g, 3.4, 0, 1.6, 0.5, css(hex('#e2c06a')));
        g.restore();
      }
      dome(g, 0, 0, 2.5, hex('#e9b93c'), a);
    },
  ],
  [
    /Cathedral|Library|Questions/,
    (g, a) => {
      shadow(g, 0, 0, 8.4, 5.6, a, 1.3);
      const c = hex('#7b8a90');
      hipped(g, 0, -2.1, 8.4, 1.5, c, a);
      hipped(g, 0, 2.1, 8.4, 1.5, c, a);
      hipped(g, -3.4, 0, 1.6, 5.6, c, a);
      hipped(g, 3.4, 0, 1.6, 5.6, c, a);
      bed(g, 0, 0, 4.4, 2.2);
      dome(g, 0, 0, 0.8, hex('#5fa08c'), a);
    },
  ],
  [/Observatory|Star Tower/, tower(hex('#cfc7b2'), hex('#5b7f9b'))],
  [/Lighthouse/, tower(hex('#efe7d2'), hex('#d9843a'))],
  [
    /Colossus/,
    (g, a) => {
      rect(g, 0, 0, 4.6, 4.6, css(STONE));
      shadow(g, 1.8, 0, 5.4, 1.7, a, 1.4);
      g.fillStyle = '#a98246';
      g.beginPath();
      g.ellipse(0, 0, 0.8, 1.6, 0, 0, 7);
      g.fill();
      g.stroke();
      dome(g, 0.1, 0, 0.62, hex('#c79a52'), a);
      rect(g, 1.2, -1.5, 1.9, 0.4, '#a98246');
    },
  ],
  [
    /Pillars/,
    (g, a) => {
      shadow(g, 0, 0, 8, 5.4, a, 0.9);
      rect(g, 0, 0, 8, 5.4, css(shade(STONE, 0.12)));
      for (let x = -3.5; x <= 3.5; x += 0.7) {
        for (let y = -2.2; y <= 2.2; y += 0.73) ring(g, x, y, 0.17, '#a9a08a', false);
      }
      hipped(g, 0, 0, 3, 1.9, hex('#b5684e'), a);
    },
  ],
  [
    /Labyrinth/,
    g => {
      ring(g, 0, 0, 4, '#d9cfb4');
      g.save();
      g.lineWidth = 0.22;
      g.strokeStyle = '#5f7f55';
      for (let i = 1; i < 6; i++) {
        g.beginPath();
        g.arc(0, 0, 0.7 * i, i * 1.9, i * 1.9 + 5.7);
        g.stroke();
      }
      g.restore();
    },
  ],
  [
    /Terraces/,
    (g, a) => {
      shadow(g, 0, 0, 7.6, 6, a, 1.2);
      for (let i = 0; i < 5; i++) {
        rect(g, -i * 0.3, 0, 7.6 - i * 1.4, 6 - i * 1.1, css(STONE));
        rect(g, -i * 0.3, 0, 7.1 - i * 1.4, 5.5 - i * 1.1, i % 2 ? '#86ad6f' : '#6d9a5e', false);
      }
    },
  ],
  [
    /Glass/,
    (g, a) => {
      shadow(g, 0, 0, 7.6, 5, a, 1);
      for (let i = -2; i <= 2; i++) hipped(g, 0, i, 7.6, 0.95, hex('#a8d0cb'), a);
      dome(g, 0, 0, 1.4, hex('#bfe0d8'), a);
    },
  ],
  [
    /Fountains/,
    g => {
      ring(g, 0, 0, 4, '#e4dcc4');
      for (let i = 0; i < 14; i++) {
        const r = i ? (i < 6 ? 1.7 : 3.1) : 0;
        ring(g, Math.cos(i * 1.26) * r, Math.sin(i * 1.26) * r, i ? 0.42 : 0.9, '#78b0bf');
      }
    },
  ],
  [
    /Canal|Bridge/,
    g => {
      rect(g, 0, 0, 9, 3.4, '#7fa9b4');
      for (const y of [-2, 2]) rect(g, 0, y, 9, 0.7, css(STONE));
      for (const x of [-3, 0, 3]) rect(g, x, 0, 1, 4.8, css(shade(STONE, -0.08)));
    },
  ],
  [
    /Gate/,
    (g, a) => {
      shadow(g, 0, 0, 3, 7, a, 1.6);
      rect(g, 0, -2.2, 3, 2.6, '#9c7a3f');
      rect(g, 0, 2.2, 3, 2.6, '#9c7a3f');
      rect(g, 0, 0, 1.5, 2, '#c09a52');
    },
  ],
];
export function work(g: G2, a: number, name: string) {
  const w = WORKS.find(q => q[0].test(name)) ?? WORKS[0];
  w[1](g, a, name.length);
}
export function station(g: G2, a: number) {
  shadow(g, 0, 0, 10.8, 3.4, a, 0.9);
  hipped(g, 0, -1.15, 10.8, 1.2, hex('#7a5a4c'), a);
  hipped(g, 0, 1.15, 10.8, 1.2, hex('#7a5a4c'), a);
  rect(g, 0, 0, 10.8, 1.1, '#9fb6bb');
  for (let x = -5; x <= 5; x += 0.8) rect(g, x, 0, 0.08, 1.1, '#5d6b75', false);
}
/** Yards, pits, kilns and wheels: what tells one trade from another at a glance. Drawn over or beside its house. */
export function yard(g: G2, s: Shop, a: number, long: number, wide: number) {
  const seed = s.p[0] * 3 + s.p[1];
  switch (s.t.look) {
    case 'forge':
      rect(g, long * 0.18, 0, long * 0.5, wide * 0.7, '#3d3632');
      ring(g, long * 0.1, 0, 0.26, '#e8772e', false);
      ring(g, long * 0.1, 0, 0.13, '#ffd37a', false);
      rect(g, long * 0.32, 0.05, 0.3, 0.16, '#a9b1b4', false);
      break;
    case 'kiln':
      ring(g, long * 0.2, 0, 0.42, '#a96f52');
      ring(g, long * 0.2, 0, 0.17, '#3c2a22', false);
      ring(g, -long * 0.22, wide * 0.12, 0.3, '#bb8463');
      break;
    case 'vats': {
      const c = ['#a8433c', '#3f6f94', '#c99a35', '#6f8a4a', '#7a5a8f', '#c7b48f'];
      rect(g, 0, 0, long * 0.96, wide * 0.96, '#b8a37e');
      const nx = Math.max(2, Math.round(long / 0.62));
      const ny = Math.max(2, Math.round(wide / 0.62));
      for (let x = 0; x < nx; x++) {
        for (let y = 0; y < ny; y++) {
          ring(
            g,
            ((x + 0.5) / nx - 0.5) * long * 0.9,
            ((y + 0.5) / ny - 0.5) * wide * 0.88,
            0.22,
            c[Math.floor(grain(seed, x * 7 + y) * 6)],
          );
        }
      }
      break;
    }
    case 'yard':
      rect(g, 0, 0, long * 0.46, wide * 0.42, '#dccba0');
      ring(g, 0, 0, 0.14, '#5f7f86');
      break;
    case 'hull':
      // Ribs on a slip, with the keel towards the water.
      g.fillStyle = '#c9b184';
      g.beginPath();
      g.ellipse(0, 0, 2.3, 0.78, 0, 0, 7);
      g.fill();
      g.stroke();
      g.save();
      g.lineWidth = 0.13;
      g.strokeStyle = '#7a5835';
      g.beginPath();
      g.moveTo(-2.3, 0);
      g.lineTo(2.3, 0);
      for (let x = -1.8; x <= 1.8; x += 0.4) {
        const w = 0.78 * Math.sqrt(1 - (x / 2.35) ** 2);
        g.moveTo(x, -w);
        g.lineTo(x, w);
      }
      g.stroke();
      g.restore();
      break;
    case 'columns':
      hipped(g, 0, 0, long * 0.94, wide * 0.94, hex('#d8d1bd'), a);
      for (let x = -long * 0.42; x <= long * 0.43; x += 0.34) ring(g, x, wide * 0.52, 0.09, '#fbf6e6', false);
      break;
    case 'big':
      hipped(g, 0, 0, long, wide, hex(s.t.tint ?? '#c9b48a'), a);
      break;
    case 'ring': {
      const r = Math.max(0.8, Math.min(long, wide) * 0.62);
      ring(g, 0, 0, r, css(hex(s.t.tint ?? '#cdbf9c')));
      ring(g, 0, 0, r * 0.62, css(shade(hex(s.t.tint ?? '#cdbf9c'), 0.25)));
      ring(g, 0, 0, r * 0.24, s.t.tint ? '#efe6ff' : '#a8875a');
      break;
    }
    case 'stack':
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * long * 0.27;
        ring(g, x, wide * 0.2, 0.42, '#9a5a48');
        ring(g, x, wide * 0.2, 0.23, '#26282b', false);
      }
      break;
    case 'mast':
      ring(g, 0, 0, 0.7, '#c9c2ae');
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(Math.cos(i * 2.09) * 1.9, Math.sin(i * 2.09) * 1.9);
        g.stroke();
      }
      ring(g, 0, 0, 0.2, '#b8433a');
      break;
    case 'graves':
      ring(g, 0, 0, 4.6, '#b4c49a', false);
      for (let i = 0; i < 46; i++) {
        const t = i * 2.4;
        const r = 4.1 * Math.sqrt((i + 0.5) / 46);
        rect(g, Math.cos(t) * r, Math.sin(t) * r, 0.2, 0.42, '#d8d5c8');
      }
      break;
    case 'pad':
      rect(g, 0, 0, 16, 2, '#8f948f');
      for (let x = -7; x <= 7; x += 1.4) rect(g, x, 0, 0.7, 0.12, '#f3f0e4', false);
      rect(g, -3, 3, 4, 2, '#b9beba');
      rect(g, 3, 2.6, 2.6, 1.4, '#a3563f');
      break;
    case 'arch':
      ring(g, 0, 0, 1.7, '#cfc7b2');
      ring(g, 0, 0, 1.15, '#8f7fe0', false);
      ring(g, 0, 0, 0.6, '#d9d2ff', false);
      for (let i = 0; i < 8; i++) {
        ring(g, Math.cos(i * 0.785) * 1.5, Math.sin(i * 0.785) * 1.5, 0.2, '#7a7466');
      }
      break;
    default:
      break;
  }
}
/** The wheel or the sails. Turned a little further each frame. */
export function wheel(g: G2, water: boolean, turn: number) {
  g.save();
  if (water) {
    // Seen from above a waterwheel is a ladder that never gets anywhere.
    rect(g, 0, 0, 1.7, 0.55, '#7a5a3b');
    g.strokeStyle = '#d9c49a';
    g.lineWidth = 0.1;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const x = -0.85 + (((i + turn * 2) % 6) / 6) * 1.7;
      g.moveTo(x, -0.27);
      g.lineTo(x, 0.27);
    }
    g.stroke();
  } else {
    ring(g, 0, 0, 0.8, '#d6c6a0');
    g.rotate(turn);
    for (let i = 0; i < 4; i++) {
      g.rotate(1.5708);
      rect(g, 1.35, 0.16, 2, 0.42, '#f3ead2');
    }
    ring(g, 0, 0, 0.24, '#7a5a3b');
  }
  g.restore();
}
export const inkOf = () => INK;
export type { Pt };
