// Camps, forts, spirits, dens and the other places that are not towns.
import { SIZES } from '../sizes';
import { INK, type Drawing, type G } from './brush';

const path = (g: G, p: number[]) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fill();
  g.stroke();
};
function tent(g: G, x: number, y: number, s: number, fill: string) {
  g.fillStyle = fill;
  path(g, [x - s, y, x, y - s * 1.5, x + s, y]);
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(x - s * 0.25, y);
  g.lineTo(x, y - s * 0.75);
  g.lineTo(x + s * 0.25, y);
  g.fill();
}
/** One tent, a few, tents round a fire, and at last a hut with a roof. */
function camp(g: G, x: number, y: number, s: number, look: number, fill: string) {
  if (look >= 3) {
    g.fillStyle = '#e9dcc0';
    path(g, [x - s * 0.8, y, x - s * 0.8, y - s * 0.8, x + s * 0.8, y - s * 0.8, x + s * 0.8, y]);
    g.fillStyle = '#b98a4c';
    path(g, [x - s * 1.15, y - s * 0.75, x, y - s * 1.7, x + s * 1.15, y - s * 0.75]);
  } else {
    if (look > 0) tent(g, x - s * 1.2, y + s * 0.2, s * 0.75, '#e9dcc0');
    tent(g, x, y, s, fill);
    if (look > 1) tent(g, x + s * 1.2, y + s * 0.3, s * 0.75, '#d9c49a');
  }
}
function fort(g: G, x: number, y: number, s: number, look: number, flag: string) {
  g.fillStyle = look === 0 ? '#c9a46a' : '#e4e2d6';
  if (look === 3) {
    const p: number[] = [];
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? s * 0.75 : s * 1.35;
      const a = (k * Math.PI) / 5 - Math.PI / 2;
      p.push(x + Math.cos(a) * r, y - s * 0.6 + Math.sin(a) * r * 0.75);
    }
    path(g, p);
  } else if (look === 4) {
    path(g, [x - s * 1.2, y, x - s * 1.2, y - s * 0.7, x + s * 1.2, y - s * 0.7, x + s * 1.2, y]);
    g.fillStyle = '#8b9a94';
    g.beginPath();
    g.arc(x, y - s * 0.7, s * 0.55, Math.PI, 0);
    g.fill();
    g.stroke();
  } else {
    const h = look === 2 ? 1.7 : 1.05;
    path(g, [
      x - s,
      y,
      x - s,
      y - s * h,
      x - s * 0.6,
      y - s * h,
      x - s * 0.6,
      y - s * (h - 0.3),
      x - s * 0.2,
      y - s * (h - 0.3),
      x - s * 0.2,
      y - s * h,
      x + s * 0.2,
      y - s * h,
      x + s * 0.2,
      y - s * (h - 0.3),
      x + s * 0.6,
      y - s * (h - 0.3),
      x + s * 0.6,
      y - s * h,
      x + s,
      y - s * h,
      x + s,
      y,
    ]);
  }
  const top = y - s * (look === 2 ? 1.6 : 1.1);
  g.beginPath();
  g.moveTo(x, top);
  g.lineTo(x, top - s);
  g.stroke();
  g.fillStyle = flag;
  path(g, [x, top - s, x + s * 0.8, top - s * 0.75, x, top - s * 0.5]);
}
/** People who stand rather than walk, with a flag. */
function crowd(g: G, x: number, y: number, s: number, flag: string) {
  g.beginPath();
  g.moveTo(x + s * 0.2, y);
  g.lineTo(x + s * 0.2, y - s * 3);
  g.stroke();
  g.fillStyle = flag;
  path(g, [x + s * 0.2, y - s * 3, x + s * 1.9, y - s * 2.6, x + s * 0.2, y - s * 2]);
  for (const [dx, dy, coat] of [
    [-0.9, -0.25, '#8a6a4c'],
    [0.9, -0.25, '#4f6b74'],
    [0, 0, '#c9a46a'],
  ] as const) {
    g.fillStyle = coat;
    path(g, [
      x + (dx - 0.5) * s,
      y + dy * s,
      x + (dx - 0.35) * s,
      y + (dy - 1) * s,
      x + (dx + 0.35) * s,
      y + (dy - 1) * s,
      x + (dx + 0.5) * s,
      y + dy * s,
    ]);
    g.fillStyle = '#f0dcc0';
    g.beginPath();
    g.arc(x + dx * s, y + (dy - 1.3) * s, s * 0.36, 0, 7);
    g.fill();
    g.stroke();
  }
}
/** Somebody with a stick and a bundle, facing the way they go. */
function traveller(g: G, x: number, y: number, s: number, look: number, fill: string) {
  const to = look ? -1 : 1;
  g.fillStyle = fill;
  path(g, [x - s * 0.55, y, x - s * 0.3, y - s * 1.3, x + s * 0.3, y - s * 1.3, x + s * 0.55, y]);
  g.fillStyle = '#f0dcc0';
  g.beginPath();
  g.arc(x, y - s * 1.65, s * 0.42, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.fillRect(x - s * 0.7, y - s * 1.95, s * 1.4, s * 0.2);
  g.beginPath();
  g.moveTo(x + to * s * 0.95, y);
  g.lineTo(x + to * s * 0.8, y - s * 1.7);
  g.stroke();
  g.fillStyle = '#b98a4c';
  g.beginPath();
  g.arc(x - to * s * 0.75, y - s * 1.05, s * 0.36, 0, 7);
  g.fill();
  g.stroke();
}
/** Half a god: something taller than anything near it, with light behind it. */
function halfGod(g: G, x: number, y: number, s: number, look: number) {
  const glow = g.createRadialGradient(x, y - s, 0, x, y - s, s * 2.4);
  glow.addColorStop(0, 'rgba(255, 233, 160, .85)');
  glow.addColorStop(1, 'rgba(255, 233, 160, 0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(x, y - s, s * 2.4, 0, 7);
  g.fill();
  if (look === 3 || look === 4) {
    // A tree on two roots.
    g.fillStyle = '#4c6b3a';
    g.beginPath();
    g.arc(x, y - s * 1.9, s * 0.95, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = '#7b5a3a';
    path(g, [
      x - s * 0.2,
      y - s * 1.1,
      x + s * 0.2,
      y - s * 1.1,
      x + s * 0.55,
      y,
      x,
      y - s * 0.45,
      x - s * 0.55,
      y,
    ]);
    return;
  }
  if (look === 2) {
    // Shoulders, horns and a good deal of neck.
    g.fillStyle = '#7d3b46';
    path(g, [
      x - s * 1.1,
      y,
      x - s * 0.8,
      y - s * 1.1,
      x - s * 0.2,
      y - s * 1.5,
      x - s * 0.35,
      y - s * 2.3,
      x,
      y - s * 1.9,
      x + s * 0.35,
      y - s * 2.3,
      x + s * 0.2,
      y - s * 1.5,
      x + s * 0.8,
      y - s * 1.1,
      x + s * 1.1,
      y,
    ]);
    return;
  }
  // Somebody in a long coat, or something that has put one on.
  g.fillStyle = look > 5 ? '#3d3452' : look === 5 ? '#8fa3a8' : '#f3ead2';
  path(g, [x - s * 0.7, y, x - s * 0.35, y - s * 1.6, x + s * 0.35, y - s * 1.6, x + s * 0.7, y]);
  g.beginPath();
  g.arc(x, y - s * 1.95, s * 0.38, 0, 7);
  g.fill();
  g.stroke();
}
/** A small light with a face, held up by nothing. */
function spirit(g: G, x: number, y: number, s: number, fill: string) {
  const glow = g.createRadialGradient(x, y - s, 0, x, y - s, s * 1.8);
  glow.addColorStop(0, fill);
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(x, y - s, s * 1.8, 0, 7);
  g.fill();
  g.fillStyle = '#fbfff8';
  g.beginPath();
  g.moveTo(x, y - s * 2.1);
  g.quadraticCurveTo(x + s * 1.1, y - s * 0.8, x, y - s * 0.3);
  g.quadraticCurveTo(x - s * 1.1, y - s * 0.8, x, y - s * 2.1);
  g.fill();
  g.stroke();
  eyes(g, x, y - s * 0.95, s * 0.13);
}
function eyes(g: G, x: number, y: number, r: number) {
  g.fillStyle = INK;
  for (const d of [-1, 1]) {
    g.beginPath();
    g.arc(x + d * r * 1.7, y, r, 0, 7);
    g.fill();
  }
}
/** A sheet with nobody under it. A house with one lit window is where somebody puts them to work. */
function haunt(g: G, x: number, y: number, s: number, house: number) {
  if (house) {
    g.fillStyle = '#54455f';
    path(g, [x - s * 0.7, y, x - s * 0.8, y - s, x, y - s * 1.9, x + s * 0.7, y - s, x + s * 0.7, y]);
    g.fillStyle = '#f2dc7a';
    g.fillRect(x - s * 0.18, y - s * 0.95, s * 0.36, s * 0.45);
    return;
  }
  g.save();
  g.globalAlpha *= 0.85;
  g.fillStyle = '#eef3f6';
  g.beginPath();
  g.moveTo(x - s * 0.7, y);
  g.lineTo(x - s * 0.7, y - s * 0.9);
  g.arc(x, y - s * 0.95, s * 0.7, Math.PI, 0);
  g.lineTo(x + s * 0.7, y);
  g.lineTo(x + s * 0.35, y - s * 0.3);
  g.lineTo(x, y);
  g.lineTo(x - s * 0.35, y - s * 0.3);
  g.closePath();
  g.fill();
  g.stroke();
  eyes(g, x, y - s * 0.95, s * 0.12);
  g.restore();
}
/** A black flag on a crooked pole, with a wave under it for those who live off ships. */
function den(g: G, x: number, y: number, s: number, sea: number) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + s * 0.2, y - s * 1.9);
  g.stroke();
  g.fillStyle = '#2b2f36';
  path(g, [
    x + s * 0.2,
    y - s * 1.9,
    x + s * 1.5,
    y - s * 1.6,
    x + s * 1.1,
    y - s * 1.3,
    x + s * 1.4,
    y - s,
    x + s * 0.1,
    y - s * 1.1,
  ]);
  g.fillStyle = '#eef3ef';
  g.beginPath();
  g.arc(x + s * 0.65, y - s * 1.45, s * 0.2, 0, 7);
  g.fill();
  if (!sea) return;
  g.beginPath();
  g.arc(x - s * 0.4, y, s * 0.4, Math.PI, 0);
  g.arc(x + s * 0.4, y, s * 0.4, Math.PI, 0);
  g.stroke();
}
/** What a place spoiled by magic looks like from far away, in the order of SPOILED. */
const SPOILT_COLOR = [
  '#bfe6f2',
  '#6fae7a',
  '#c9cdd2',
  '#f1e2d0',
  '#cdb6e8',
  '#3f7d43',
  '#e8d37a',
  '#9fc3d8',
  '#a59c91',
  '#ffe98a',
  '#b5764f',
  '#d5b43c',
];
/** A burst of splinters around a town that is no longer quite a town. */
function spoiled(g: G, x: number, y: number, s: number, look: number) {
  g.fillStyle = SPOILT_COLOR[look] ?? '#cdb6e8';
  for (const [dx, h] of [
    [-0.8, 0.9],
    [0.8, 1.1],
    [-0.35, 1.6],
    [0.4, 1.9],
    [0, 1.3],
  ]) {
    path(g, [x + dx * s - s * 0.28, y, x + dx * s * 1.25, y - h * s, x + dx * s + s * 0.28, y]);
    g.stroke();
  }
}
/** A round door in a small hill, shut or not. */
function door(g: G, x: number, y: number, s: number, open: number) {
  g.fillStyle = '#8f9a6a';
  g.beginPath();
  g.arc(x, y, s * 1.5, Math.PI, 0);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = open ? '#16313b' : '#c3ccca';
  g.beginPath();
  g.arc(x, y - s * 0.55, s * 0.55, 0, 7);
  g.fill();
  g.stroke();
  if (open) return;
  g.beginPath();
  g.moveTo(x - s * 0.3, y - s * 0.55);
  g.lineTo(x + s * 0.3, y - s * 0.55);
  g.moveTo(x, y - s * 0.85);
  g.lineTo(x, y - s * 0.25);
  g.stroke();
}
/** A plain gold band, larger for the one that matters. */
function ring(g: G, x: number, y: number, s: number, great: boolean) {
  g.save();
  for (const [color, wide] of [
    [INK, s * 0.75],
    [great ? '#ffd24a' : '#e9dca6', s * 0.42],
  ] as const) {
    g.strokeStyle = color;
    g.lineWidth = wide;
    g.beginPath();
    g.ellipse(x, y, s, s * 0.8, 0, 0, 7);
    g.stroke();
  }
  g.restore();
}
/** Tents of soldiers for hire, with a flag that anybody can rent. */
function hired(g: G, x: number, y: number, s: number, fill: string) {
  tent(g, x + s * 1.1, y + s * 0.2, s * 0.8, '#d9c49a');
  tent(g, x, y, s, fill);
  g.beginPath();
  g.moveTo(x, y - s * 1.5);
  g.lineTo(x, y - s * 3);
  g.stroke();
  g.fillStyle = '#e8c14e';
  path(g, [x, y - s * 3, x + s * 1.2, y - s * 2.6, x, y - s * 2.2]);
}

/** What a scenario hangs out for all to read. */
function notice(g: G, x: number, y: number, s: number) {
  g.fillStyle = '#123a52';
  path(g, [
    x - s * 1.1,
    y - s * 2,
    x + s * 1.1,
    y - s * 2,
    x + s * 1.1,
    y - s * 0.5,
    x - s * 1.1,
    y - s * 0.5,
  ]);
  g.fillStyle = '#a9e6ff';
  for (const [line, long] of [1.7, 1.35, 1].map((up, k) => [up, [1.6, 1.6, 0.9][k]])) {
    g.fillRect(x - s * 0.8, y - s * line, s * long, s * 0.16);
  }
}

/** Name of the picture, and how to draw it `s` pixels large. */
const PLACES: Record<string, (g: G, s: number, tint: string) => void> = {
  notice: (g, s) => notice(g, 0, 0, s),
  crowd: (g, s, tint) => crowd(g, 0, 0, s, tint),
  hired: (g, s, tint) => hired(g, 0, 0, s, tint),
  spirit: (g, s, tint) => spirit(g, 0, 0, s, tint),
};
const looks = (name: string, all: number[], draw: (g: G, s: number, look: number, tint: string) => void) => {
  for (const look of all) PLACES[`${name} ${look}`] = (g, s, tint) => draw(g, s, look, tint);
};
looks('camp', [0, 1, 2, 3], (g, s, look, tint) => camp(g, 0, 0, s, look, tint));
looks('fort', [0, 1, 2, 3, 4], (g, s, look, tint) => fort(g, 0, 0, s, look, tint));
looks('half', [1, 2, 3, 5, 6], (g, s, look) => halfGod(g, 0, 0, s, look));
looks('haunt', [0, 1], (g, s, look) => haunt(g, 0, 0, s, look));
looks('den', [0, 1], (g, s, look) => den(g, 0, 0, s, look));
looks('door', [0, 1], (g, s, look) => door(g, 0, 0, s, look));
looks('traveller', [0, 1], (g, s, look, tint) => traveller(g, 0, 0, s, look, tint));
looks('ring', [0, 1], (g, s, look) => ring(g, 0, 0, s, !!look));
looks(
  'spoiled',
  SPOILT_COLOR.map((_, k) => k),
  (g, s, look) => spoiled(g, 0, 0, s, look),
);

/** Their outlines are as thick from afar as from near, so each is baked at a few sizes and the nearest one is used. */
export const CAMPS: Drawing[] = Object.entries(PLACES).flatMap(([name, draw]) =>
  SIZES.map(size => ({
    name: `${name} @${size}`,
    scale: 2,
    reach: size * 5,
    draw: (g: G, tint: string) => {
      g.lineJoin = 'round';
      g.strokeStyle = INK;
      g.lineWidth = 1.3;
      draw(g, size, tint);
    },
  })),
);
