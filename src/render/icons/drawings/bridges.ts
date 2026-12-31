// Bridges, one picture for each kind, in the order of BRIDGES in sim/rivers/bridge-kinds.ts. Then what is left of a bridge
// when the river has been, and the gate of a lock. All are seen from the side with the water under them.
import { SIZES } from '../sizes';
import { INK, type Drawing, type G } from './brush';

const WATER = '#5c98a8';
const WOOD = '#a87a4c';
const STONE = '#e4e2d6';

/** Runs of points, in units of the size. */
type Way = [x: number, y: number][];
function stroke(g: G, s: number, way: Way, colour = INK, wide = 1.3) {
  g.strokeStyle = colour;
  g.lineWidth = wide;
  g.beginPath();
  for (const [x, y] of way) g.lineTo(x * s, y * s);
  g.stroke();
}
function shape(g: G, s: number, way: Way, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  for (const [x, y] of way) g.lineTo(x * s, y * s);
  g.closePath();
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 1.3;
  g.stroke();
}
const box = (g: G, s: number, x: number, y: number, w: number, h: number, fill: string) =>
  shape(
    g,
    s,
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ],
    fill,
  );
/** A line that hangs or stands in a bow: `deep` below zero goes up. */
const bow = (from: number, to: number, y: number, deep: number): Way =>
  Array.from({ length: 13 }, (_, k) => {
    const t = k / 12;
    return [from + (to - from) * t, y + deep * 4 * t * (1 - t)];
  });
const water = (g: G, s: number) => {
  stroke(
    g,
    s,
    [
      [-1.1, 0.12],
      [-0.4, 0.12],
    ],
    WATER,
    Math.max(1.2, s * 0.16),
  );
  stroke(
    g,
    s,
    [
      [0.1, 0.12],
      [1, 0.12],
    ],
    WATER,
    Math.max(1.2, s * 0.16),
  );
};
const deck = (g: G, s: number, y: number, thick: number, fill: string) =>
  box(g, s, -1.7, y, 3.4, thick, fill);

function log(g: G, s: number) {
  water(g, s);
  shape(
    g,
    s,
    [
      [-1.5, -0.5],
      [1.5, -0.75],
      [1.5, -0.35],
      [-1.5, -0.1],
    ],
    WOOD,
  );
  g.beginPath();
  g.ellipse(-1.5 * s, -0.3 * s, 0.14 * s, 0.22 * s, 0, 0, 7);
  g.fillStyle = '#e9dcc0';
  g.fill();
  g.stroke();
}
function rope(g: G, s: number) {
  water(g, s);
  for (const x of [-1.6, 1.6])
    {stroke(
      g,
      s,
      [
        [x, 0],
        [x, -1.5],
      ],
      INK,
      Math.max(1.6, s * 0.18),
    );}
  stroke(g, s, bow(-1.6, 1.6, -1.45, 0.5));
  stroke(g, s, bow(-1.6, 1.6, -0.95, 0.6), INK, Math.max(2.4, s * 0.3));
  stroke(g, s, bow(-1.6, 1.6, -0.95, 0.6), '#c9a46a', Math.max(1.1, s * 0.16));
}
function roots(g: G, s: number) {
  water(g, s);
  for (const x of [-1.6, 1.6]) {
    stroke(
      g,
      s,
      [
        [x, 0.1],
        [x, -1],
      ],
      '#5b4630',
      Math.max(2, s * 0.32),
    );
    g.beginPath();
    g.arc(x * s, -1.5 * s, 0.62 * s, 0, 7);
    g.fillStyle = '#6f9a58';
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.3;
    g.stroke();
  }
  stroke(g, s, bow(-1.6, 1.6, -0.3, -0.45), '#5b4630', Math.max(2, s * 0.3));
  stroke(g, s, bow(-1.6, 1.6, 0, -0.35), '#5b4630', 1.2);
}
function boats(g: G, s: number) {
  for (const x of [-1.15, 0, 1.15])
    {shape(
      g,
      s,
      [
        [x - 0.5, -0.35],
        [x + 0.5, -0.35],
        [x + 0.3, 0.1],
        [x - 0.3, 0.1],
      ],
      '#8e6240',
    );}
  deck(g, s, -0.65, 0.3, '#d9c49a');
}
function timber(g: G, s: number) {
  water(g, s);
  for (const x of [-1.1, -0.35, 0.35, 1.1])
    {stroke(
      g,
      s,
      [
        [x, 0.2],
        [x, -0.7],
      ],
      '#5b4630',
      Math.max(1.6, s * 0.18),
    );}
  stroke(
    g,
    s,
    [
      [-1.1, 0],
      [-0.35, -0.7],
    ],
    '#5b4630',
    1,
  );
  stroke(
    g,
    s,
    [
      [1.1, 0],
      [0.35, -0.7],
    ],
    '#5b4630',
    1,
  );
  deck(g, s, -0.95, 0.3, WOOD);
  stroke(g, s, [
    [-1.6, -1.35],
    [1.6, -1.35],
  ]);
}
/** Round arches under a road that rises a little to the middle. */
function arches(g: G, s: number, fill: string) {
  shape(
    g,
    s,
    [
      [-1.8, 0.15],
      [-1.8, -0.7],
      [0, -1.05],
      [1.8, -0.7],
      [1.8, 0.15],
    ],
    fill,
  );
  for (const x of [-1.05, 0, 1.05]) {
    g.beginPath();
    g.arc(x * s, 0.12 * s, 0.42 * s, Math.PI, 0);
    g.closePath();
    g.fillStyle = WATER;
    g.fill();
    g.stroke();
  }
}
function gate(g: G, s: number, tint: string) {
  arches(g, s, STONE);
  for (const x of [-1.75, 1.05]) {
    box(g, s, x, -1.7, 0.7, 1.2, STONE);
    shape(
      g,
      s,
      [
        [x - 0.1, -1.7],
        [x + 0.35, -2.35],
        [x + 0.8, -1.7],
      ],
      tint,
    );
  }
}
function iron(g: G, s: number) {
  water(g, s);
  stroke(g, s, bow(-1.6, 1.6, -0.55, -1.05), '#48575c', Math.max(1.8, s * 0.22));
  for (const x of [-1, -0.5, 0, 0.5, 1])
    {stroke(
      g,
      s,
      [
        [x, -0.55],
        [x, -0.55 - 1.05 * (1 - (x / 1.6) ** 2)],
      ],
      '#48575c',
      1,
    );}
  deck(g, s, -0.6, 0.26, '#7d8c90');
}
function hung(g: G, s: number, tint: string) {
  water(g, s);
  for (const x of [-0.95, 0.95])
    {stroke(
      g,
      s,
      [
        [x, 0.2],
        [x, -2],
      ],
      tint,
      Math.max(2, s * 0.24),
    );}
  stroke(g, s, bow(-0.95, 0.95, -1.95, 1.1), INK, 1.2);
  stroke(
    g,
    s,
    [
      [-1.8, -0.7],
      [-0.95, -1.95],
    ],
    INK,
    1.2,
  );
  stroke(
    g,
    s,
    [
      [1.8, -0.7],
      [0.95, -1.95],
    ],
    INK,
    1.2,
  );
  deck(g, s, -0.72, 0.22, '#dfe6e4');
}
function poured(g: G, s: number) {
  water(g, s);
  for (const x of [-0.9, 0.9]) box(g, s, x - 0.16, -0.7, 0.32, 0.9, '#c3c8c4');
  deck(g, s, -1, 0.34, '#dfe3df');
}
function spell(g: G, s: number) {
  water(g, s);
  stroke(g, s, bow(-1.6, 1.6, -0.45, -0.7), INK, Math.max(3.2, s * 0.42));
  stroke(g, s, bow(-1.6, 1.6, -0.45, -0.7), '#8fe6dc', Math.max(1.8, s * 0.26));
  for (const [x, y] of [
    [-0.8, -1.7],
    [0.2, -1.95],
    [1.1, -1.55],
  ]) {
    g.fillStyle = '#fffdf2';
    g.beginPath();
    g.arc(x * s, y * s, 0.15 * s, 0, 7);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 0.9;
    g.stroke();
  }
}
function fallen(g: G, s: number) {
  water(g, s);
  shape(
    g,
    s,
    [
      [-1.8, 0.15],
      [-1.8, -0.75],
      [-0.95, -0.85],
      [-0.7, -0.4],
      [-0.95, 0.15],
    ],
    '#c9c4b4',
  );
  shape(
    g,
    s,
    [
      [1.8, 0.15],
      [1.8, -0.75],
      [1.1, -0.8],
      [1.2, -0.3],
      [0.9, 0.15],
    ],
    '#c9c4b4',
  );
  stroke(
    g,
    s,
    [
      [-0.3, 0.1],
      [0.1, -0.5],
    ],
    WOOD,
    Math.max(1.6, s * 0.18),
  );
}
/** Two gates that lean against the water behind them. */
function lock(g: G, s: number) {
  box(g, s, -1.5, -0.75, 0.6, 1, STONE);
  box(g, s, 0.9, -0.75, 0.6, 1, STONE);
  shape(
    g,
    s,
    [
      [-0.9, -0.55],
      [0, -0.3],
      [0, 0.35],
      [-0.9, 0.1],
    ],
    WOOD,
  );
  shape(
    g,
    s,
    [
      [0.9, -0.55],
      [0, -0.3],
      [0, 0.35],
      [0.9, 0.1],
    ],
    WOOD,
  );
  stroke(
    g,
    s,
    [
      [-1.5, -1.05],
      [-0.1, -0.5],
    ],
    INK,
    1.6,
  );
  stroke(
    g,
    s,
    [
      [1.5, -1.05],
      [0.1, -0.5],
    ],
    INK,
    1.6,
  );
}
type Draw = (g: G, s: number, tint: string) => void;
const KINDS: Draw[] = [
  log,
  rope,
  roots,
  boats,
  timber,
  (g, s) => arches(g, s, STONE),
  gate,
  iron,
  hung,
  poured,
  spell,
  fallen,
];

const all: [string, Draw][] = [
  ...KINDS.map((draw, k): [string, Draw] => [`bridge ${k}`, draw]),
  ['lock', lock],
];
export const CROSSINGS: Drawing[] = all.flatMap(([name, draw]) =>
  SIZES.map(size => ({
    name: `${name} @${size}`,
    scale: 2,
    reach: size * 5,
    draw: (g: G, tint: string) => {
      g.lineJoin = 'round';
      g.lineCap = 'round';
      draw(g, size, tint);
    },
  })),
);
