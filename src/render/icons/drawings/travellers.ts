// People, beasts, carts, ships, flying things and soldiers. `f` is the step, 0 or 1.
import { INK, disc, line, poly, type Drawing, type G } from './brush';
import type { FigName } from '../../folk';

const body = (g: G, x: number, coat: string, f: number, s = 1) => {
  const k = f ? 3 : -3;
  line(g, [x - k * s, 0, x, -8 * s, x + k * s, 0], INK, 2.4 * s);
  poly(g, [x - 3.6 * s, -7 * s, x - 2.6 * s, -17 * s, x + 2.6 * s, -17 * s, x + 3.6 * s, -7 * s], coat, 1.5);
  disc(g, x, -20.5 * s, 3.6 * s, '#c99a6b', 1.4);
};
const wheel = (g: G, x: number, r: number, f: number) => {
  disc(g, x, -r, r, '#c9a877', 1.8);
  const a = f ? 0.8 : 0;
  for (let k = 0; k < 2; k++) {
    const c = Math.cos(a + k * 1.57) * r;
    const s = Math.sin(a + k * 1.57) * r;
    line(g, [x - c, -r - s, x + c, -r + s], INK, 1.1);
  }
};
const beast = (g: G, x: number, f: number, hide: string, s = 1, neck = 6, horn = 0, hump = 0) => {
  const k = f ? 2 : -2;
  for (const [a, b] of [
    [-7, k],
    [-4, -k],
    [5, k],
    [8, -k],
  ]) {
    line(g, [x + a * s, -8 * s, x + (a + b) * s, 0], INK, 2 * s);
  }
  g.beginPath();
  g.ellipse(x, -11 * s, 10 * s, 5.4 * s, 0, 0, 7);
  g.fillStyle = hide;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  g.stroke();
  if (hump) disc(g, x - 1, -16 * s, 4 * s, hide, 1.4);
  line(g, [x + 8 * s, -13 * s, x + 12 * s, (-13 - neck) * s], INK, 5.4 * s);
  line(g, [x + 8 * s, -13 * s, x + 12 * s, (-13 - neck) * s], hide, 3.2 * s);
  g.beginPath();
  g.ellipse(x + 14 * s, (-14 - neck) * s, 4.2 * s, 2.7 * s, 0.25, 0, 7);
  g.fillStyle = hide;
  g.fill();
  g.lineWidth = 1.4;
  g.stroke();
  if (horn) line(g, [x + 12 * s, (-16 - neck) * s, x + (12 + horn) * s, (-21 - neck) * s], INK, 1.6);
};
const load = (g: G, x: number, y: number, w: number) => {
  poly(g, [x - w, y, x - w * 0.8, y - 7, x + w * 0.8, y - 7, x + w, y], '#d9a322', 1.4);
};
type Fig = (g: G, f: number, tint: string) => void;
const FIG: Record<FigName, Fig> = {
  walker: (g, f, c) => {
    body(g, 0, c, f);
    line(g, [2, -14, 6, -10]);
  },
  porter: (g, f, c) => {
    body(g, 1, c, f);
    disc(g, -5, -15, 5, '#c79b5b', 1.5);
    line(g, [7, -17, 8, 0], '#6d5232', 1.8);
  },
  camel: (g, f) => {
    beast(g, -2, f, '#cfa86c', 1.05, 9, 0, 1);
    load(g, -8, -13, 4);
  },
  cart: (g, f, c) => {
    beast(g, 8, f, '#8e6e4e', 0.72, 2, 3);
    line(g, [3, -8, -4, -7]);
    poly(g, [-20, -7, -20, -13, -4, -13, -3, -7], '#a87a4c');
    load(g, -12, -13, 6);
    wheel(g, -12, 5.4, f);
    disc(g, -5, -18, 2.8, '#c99a6b', 1.3);
    poly(g, [-8, -9, -7, -15, -3, -15, -2, -9], c, 1.3);
  },
  // Something made of clay walks between the shafts. It does not get tired, and is not fed.
  golemcart: (g, f, c) => {
    const k = f ? 2.5 : -2.5;
    line(g, [8 - k, 0, 9, -8, 10 + k, 0], '#6f6d78', 4);
    poly(g, [3, -7, 2, -20, 16, -20, 15, -7], '#8b8a94', 1.6);
    disc(g, 9, -23, 4, '#8b8a94', 1.5);
    disc(g, 11, -23, 1.4, '#b9a5ff', 0);
    line(g, [3, -14, -4, -8], INK, 1.4);
    poly(g, [-20, -7, -20, -13, -4, -13, -3, -7], '#a87a4c');
    load(g, -12, -13, 6);
    wheel(g, -12, 5.4, f);
    line(g, [-20, -10, -4, -10], c, 2);
  },
  // Goods on a board that somebody keeps in the air, walking ahead of it.
  drift: (g, f, c) => {
    const y = -9 - f * 0.9;
    g.fillStyle = 'rgba(170,150,255,.4)';
    g.beginPath();
    g.ellipse(-7, -1, 13 - f, 2.4, 0, 0, 7);
    g.fill();
    poly(g, [-20, y, -18, y + 3, 4, y + 3, 6, y], '#a87a4c', 1.5);
    load(g, -12, y, 5);
    load(g, -2, y, 5);
    body(g, 14, c, f, 0.9);
    line(g, [12, -13, 5, y + 1], '#b9a5ff', 1.4);
  },
  coach: (g, f, c) => {
    beast(g, 9, f, '#6d4a38', 0.76, 6);
    line(g, [3, -8, -4, -7]);
    poly(g, [-21, -6, -21, -18, -4, -18, -2, -6], '#f0e6cf');
    poly(g, [-22, -17, -17, -22, -7, -22, -3, -17], c, 1.4);
    wheel(g, -17, 4.8, f);
    wheel(g, -6, 4.2, f);
  },
  train: (g, f, c) => {
    poly(g, [-3, -5, -3, -14, 12, -14, 15, -5], '#3d4f57');
    poly(g, [-9, -5, -9, -20, -1, -20, -1, -5], c);
    line(g, [9, -14, 9, -20], INK, 3.6);
    const p = f ? 1.5 : 0;
    disc(g, 6 - p, -25, 3, '#e6eaea', 0);
    disc(g, 0 - p, -29, 4, '#e6eaea', 0);
    poly(g, [-22, -5, -22, -13, -11, -13, -11, -5], '#a87a4c');
    for (const x of [-19, -13, -6, 2, 10]) disc(g, x, -3, 3, '#cfd6d6', 1.4);
  },
  lorry: (g, _f, c) => {
    poly(g, [-18, -4, -18, -19, 5, -19, 5, -4], '#eef3ef');
    poly(g, [-18, -13, 5, -13, 5, -9, -18, -9], c, 0);
    poly(g, [6, -4, 6, -15, 12, -15, 16, -9, 16, -4], c);
    for (const x of [-12, 1, 11]) disc(g, x, -3, 3.4, '#48575c', 1.5);
  },
  pod: (g, f, c) => {
    line(g, [-20, 0, 20, 0], '#7f9aa3', 1.6);
    g.beginPath();
    g.ellipse(0, -8 - f * 0.6, 17, 6, 0, 0, 7);
    g.fillStyle = '#eef3ef';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.7;
    g.stroke();
    poly(g, [2, -12 - f * 0.6, 12, -9 - f * 0.6, 2, -8 - f * 0.6], '#8fc7d0', 1.2);
    line(g, [-12, -7 - f * 0.6, 0, -7 - f * 0.6], c, 2.4);
  },
  // A slab that hangs in the air, with a light under it.
  glider: (g, f, c) => {
    const y = -9 - f * 0.8;
    g.fillStyle = 'rgba(120,220,235,.45)';
    g.beginPath();
    g.ellipse(0, -1, 15 - f, 2.6, 0, 0, 7);
    g.fill();
    poly(g, [-20, y, 13, y, 20, y - 3, 12, y - 6, -18, y - 6], '#dfe8ea');
    poly(g, [-15, y - 6, -15, y - 12, -4, y - 12, -4, y - 6], c, 1.3);
    poly(g, [-2, y - 6, -2, y - 11, 7, y - 11, 7, y - 6], '#cfd6d6', 1.3);
    line(g, [-17, y - 1.6, 11, y - 1.6], '#6fd0de', 1.4);
  },
  // It flies a hand above the water and never lands on it.
  skimmer: (g, f, c) => {
    const y = -8 - f * 0.7;
    line(g, [-15, -0.5, -6, -0.5], '#dff2f4', 1.6);
    line(g, [2, 0.5, 13, 0.5], '#dff2f4', 1.6);
    poly(g, [-14, y - 3, -19, y - 13, -14, y - 13, -7, y - 4], c, 1.4);
    poly(g, [-18, y - 1, 12, y, 20, y - 4, 10, y - 8, -13, y - 6], '#eef3ef');
    poly(g, [-6, y - 2, 3, y - 2, -1, y + 4, -12, y + 4], '#b9c8cc', 1.3);
    poly(g, [9, y - 7, 15, y - 5, 10, y - 4], '#5b7d8c', 1);
  },
  canoe: (g, f, c) => {
    poly(g, [-15, -6, 15, -6, 10, 0, -10, 0], '#8e6240');
    poly(g, [-3, -6, -2, -13, 3, -13, 4, -6], c, 1.4);
    disc(g, 0.5, -16, 3, '#c99a6b', 1.3);
    line(g, f ? [2, -12, 8, 2] : [2, -12, 11, 0], '#6d5232', 1.8);
  },
  // Flat, with its load amidships. Somebody walks along the side and pushes with a pole.
  barge: (g, f, c) => {
    line(g, f ? [11, -13, 17, 3] : [11, -13, 20, 2], '#6d5232', 1.8);
    poly(g, [8, -6, 9, -13, 13, -13, 14, -6], c, 1.4);
    disc(g, 11, -16, 3, '#c99a6b', 1.3);
    load(g, -10, -6, 6);
    load(g, -1, -6, 5);
    poly(g, [-19, -7, 19, -7, 15, 0, -15, 0], '#8e6240');
    line(g, [-16, -4, 16, -4], c, 1.6);
  },
  tug: (g, _f, c) => {
    poly(g, [-17, -7, -17, -15, -10, -15, -10, -7], '#fffdf2');
    line(g, [-12, -15, -12, -20], INK, 1.8);
    for (const [k, x] of [-7, 0, 7].entries()) {
      poly(g, [x, -7, x, -13, x + 6, -13, x + 6, -7], [c, '#5f93a3', '#d9a322'][k], 1.2);
    }
    poly(g, [-20, -7, 20, -7, 16, 1, -18, 1], '#3d4f57');
  },
  sail: (g, _f, c) => {
    line(g, [0, -5, 0, -30], '#6d5232', 2);
    poly(g, [1, -28, 13, -10, 1, -9], '#fbf7e6');
    poly(g, [-1, -25, -10, -10, -1, -9], c);
    poly(g, [-15, -6, 16, -7, 11, 1, -11, 1], '#8e6240');
  },
  galleon: (g, _f, c) => {
    for (const [x, h] of [
      [-8, 25],
      [2, 32],
      [11, 23],
    ]) {
      line(g, [x, -6, x, -h], '#6d5232', 1.9);
      poly(g, [x - 5, -h + 3, x + 5, -h + 3, x + 6, -11, x - 6, -11], '#fbf7e6', 1.4);
    }
    line(g, [2, -32, 2, -36], INK, 1.4);
    poly(g, [2, -36, 9, -34, 2, -32], c, 1);
    poly(g, [-18, -11, -10, -7, 18, -8, 12, 1, -13, 1], '#8e6240');
    line(g, [-13, -3, 13, -3], '#e6cf8f', 1.4);
  },
  steamer: (g, f, c) => {
    poly(g, [-10, -7, -10, -13, 9, -13, 9, -7], '#f3ead6');
    poly(g, [-4, -13, -3.4, -23, 2.4, -23, 3, -13], c);
    const p = f ? 1.5 : 0;
    disc(g, -5 - p, -27, 3.2, '#dfe5e5', 0);
    disc(g, -11 - p, -30, 4, '#dfe5e5', 0);
    poly(g, [-19, -8, 19, -8, 14, 1, -15, 1], '#3d4f57');
    line(g, [-16, -3, 16, -3], c, 1.6);
  },
  freighter: (g, _f, c) => {
    const k = ['#d9a322', '#5f93a3', '#a8324a', '#eef3ef'];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < (i === 3 ? 1 : 2); j++) {
        poly(
          g,
          [-8 + i * 6, -8 - j * 5, -8 + i * 6, -13 - j * 5, -2 + i * 6, -13 - j * 5, -2 + i * 6, -8 - j * 5],
          i + j === 2 ? c : k[(i + j) % 4],
          1.1,
        );
      }
    }
    poly(g, [-17, -8, -17, -22, -10, -22, -10, -8], '#fffdf2');
    poly(g, [-21, -8, 21, -9, 16, 1, -18, 1], '#2f5563');
  },
  // Seen from above, nose to the right, so it can be turned to any heading.
  plane: (g, _f, c) => {
    g.translate(0, -16);
    poly(g, [3, -1, -4, -15, -8, -15, -4, 0, -8, 15, -4, 15, 3, 1], '#dfe8ea');
    poly(g, [-11, 0, -15, -6, -17, -6, -15.5, 0, -17, 6, -15, 6], c);
    poly(g, [16, 0, 12, -2.2, -13, -1.6, -13, 1.6, 12, 2.2], '#fffdf2');
    line(g, [-10, 0, 8, 0], c, 1.6);
  },
  // A ship that somebody holds up. From above, with its glowing thing in the middle.
  airship: (g, _f, c) => {
    g.translate(0, -16);
    poly(g, [-4, -5, -13, -15, -2, -14, 5, -5], c);
    poly(g, [-4, 5, -13, 15, -2, 14, 5, 5], c);
    poly(g, [17, 0, 9, -5, -11, -5, -15, -2, -15, 2, -11, 5, 9, 5], '#a9794a');
    line(g, [-11, 0, 13, 0], '#7c5432', 1.2);
    disc(g, 0, 0, 4.4, '#8fe6dc', 1.3);
    disc(g, 0, 0, 1.8, '#ffffff', 0.5);
  },
  satellite: (g, _f, c) => {
    g.translate(0, -16);
    poly(g, [-17, -4, -6, -4, -6, 4, -17, 4], '#4f7fa0');
    poly(g, [6, -4, 17, -4, 17, 4, 6, 4], '#4f7fa0');
    for (const x of [-13.5, -9.6, 9.6, 13.5]) line(g, [x, -4, x, 4], '#cfe0e8', 0.9);
    line(g, [-6, 0, 6, 0]);
    poly(g, [-4, -5, 4, -5, 4, 5, -4, 5], '#f0d98c');
    disc(g, 0, -8, 2.6, c, 1.3);
  },
  station: (g, _f, c) => {
    g.translate(0, -16);
    g.strokeStyle = INK;
    g.lineWidth = 6;
    g.beginPath();
    g.ellipse(0, 0, 14, 10, 0, 0, 7);
    g.stroke();
    g.strokeStyle = '#eef3ef';
    g.lineWidth = 3.4;
    g.stroke();
    line(g, [-13, 0, 13, 0], INK, 2);
    line(g, [0, -9, 0, 9], INK, 2);
    disc(g, 0, 0, 4.6, c);
  },
  spear: (g, f, c) => {
    body(g, 0, c, f);
    line(g, [6, 0, 6, -29], '#6d5232', 1.7);
    poly(g, [4.4, -28, 6, -34, 7.6, -28], '#cfd6d6', 1.1);
    disc(g, -3.5, -11.5, 4.6, c, 1.6);
  },
  sword: (g, f, c) => {
    body(g, 0, c, f);
    g.beginPath();
    g.arc(0, -21, 4, Math.PI, 0);
    g.closePath();
    g.fillStyle = '#cfd6d6';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.4;
    g.stroke();
    poly(g, [-8, -16, -1, -16, -1, -10, -4.5, -5, -8, -10], c);
    line(g, [4, -11, 11, -22], '#e8eded', 2);
    line(g, [4, -13, 7, -11], INK, 1.8);
  },
  rider: (g, f, c) => {
    beast(g, -1, f, '#7d5a40', 0.95, 6);
    poly(g, [-4, -14, -3, -23, 3, -23, 4, -14], c, 1.5);
    disc(g, 0, -26.4, 3.3, '#c99a6b', 1.3);
    line(g, [5, -12, 13, -32], '#6d5232', 1.7);
  },
  musket: (g, f, c) => {
    body(g, 0, c, f);
    poly(g, [-4, -23, -4, -28, 4, -28, 4, -23], INK, 0);
    line(g, [2, -10, 10, -27], '#6d5232', 2.2);
    line(g, [-2.4, -16, 2.4, -9], '#fffdf2', 1.4);
  },
  tank: (g, f, c) => {
    line(g, [2, -15, 21, -17], INK, 2.6);
    poly(g, [-8, -12, -6, -19, 5, -19, 7, -12], c);
    poly(g, [-18, -5, -15, -13, 13, -13, 17, -5], '#7f8a62');
    g.beginPath();
    g.ellipse(-1, -3.6, 17, 3.8, 0, 0, 7);
    g.fillStyle = '#48575c';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    g.stroke();
    for (let x = -13 + f * 2; x < 13; x += 6) disc(g, x, -3.6, 1.7, '#cfd6d6', 0);
  },
  mech: (g, f, c) => {
    const k = f ? 3 : -3;
    line(g, [-5 - k, 0, -7, -9, -3, -16], '#48575c', 3);
    line(g, [5 + k, 0, 7, -9, 3, -16], '#48575c', 3);
    poly(g, [-9, -15, -7, -27, 8, -27, 11, -19, 8, -15], '#dfe6e4');
    poly(g, [2, -25, 8, -25, 9.6, -20, 2, -20], c, 1.2);
    line(g, [8, -17, 17, -17], INK, 2.4);
  },
};
export const TRAVELLERS: Drawing[] = Object.entries(FIG).flatMap(([name, draw]) =>
  [0, 1].map(step => ({
    name: `${name} ${step}`,
    scale: 2,
    reach: 44,
    rim: 1.8,
    draw: (g: G, tint: string) => draw(g, step, tint),
  })),
);
