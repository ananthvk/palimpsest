// Towns by age and size, with and without the flag of a capital.
import { INK, disc, line, poly, type Drawing, type G } from './brush';

const hut = (g: G, x: number, s = 1) => {
  poly(g, [x - 5 * s, 0, x - 5 * s, -5 * s, x + 5 * s, -5 * s, x + 5 * s, 0], '#dcc7a0');
  poly(g, [x - 8 * s, -4 * s, x, -15 * s, x + 8 * s, -4 * s], '#a98a55');
};
const house = (g: G, x: number, y = 0, s = 1, roof = '#b9553f') => {
  poly(g, [x - 6 * s, y, x - 6 * s, y - 8 * s, x + 6 * s, y - 8 * s, x + 6 * s, y], '#f3ead6');
  poly(g, [x - 8 * s, y - 7.5 * s, x, y - 15 * s, x + 8 * s, y - 7.5 * s], roof);
};
const keep = (g: G, x: number, w: number, h: number, fill = '#ddd8c8') => {
  poly(
    g,
    [
      x - w,
      0,
      x - w,
      -h,
      x - w * 0.45,
      -h,
      x - w * 0.45,
      -h + 3,
      x + w * 0.45,
      -h + 3,
      x + w * 0.45,
      -h,
      x + w,
      -h,
      x + w,
      0,
    ],
    fill,
  );
};
const block = (g: G, x: number, w: number, h: number, fill: string, lit = '#5b7d8c') => {
  poly(g, [x - w, 0, x - w, -h, x + w, -h, x + w, 0], fill, 1.5);
  g.fillStyle = lit;
  for (let y = -h + 4; y < -4; y += 5) {
    for (let q = x - w + 2.4; q < x + w - 2; q += 3.6) g.fillRect(q, y, 1.7, 2.4);
  }
};
/** `age` runs 0 huts, 1 houses, 2 castles, 3 chimneys, 4 towers, 5 domes; `tier` 0 to 3 is how big the place is. */
const TOWN: ((g: G, t: number) => void)[] = [
  (g, t) => {
    if (t > 1) hut(g, 0, 1.35);
    if (t > 0) {
      hut(g, -9, 0.95);
      hut(g, 9, 0.95);
    } else hut(g, 0, 1.15);
    if (t > 2) line(g, [-18, 0, -18, -6, -15, 0], '#6d5232', 2);
  },
  (g, t) => {
    if (t > 1) {
      poly(g, [-9, 0, -9, -17, 9, -17, 9, 0], '#efe5cf');
      poly(g, [-12, -16, 0, -25, 12, -16], '#e0b95c');
      for (const x of [-5, 0, 5]) line(g, [x, -2, x, -15], '#8c8064', 1.6);
    }
    if (t > 0) {
      house(g, -11, 0, 0.95);
      house(g, 11, 0, 0.95);
    } else house(g, 0, 0, 1.15);
    if (t > 2) poly(g, [-20, 2, -20, -5, 20, -5, 20, 2], '#cfc4a8');
  },
  (g, t) => {
    if (t > 1) {
      keep(g, 0, 8, 26);
      g.fillStyle = INK;
      g.fillRect(-1.5, -17, 3, 6);
    }
    if (t > 0) {
      house(g, t > 1 ? -13 : -9, 0, 1);
      house(g, t > 1 ? 13 : 9, 0, 1, '#6d7f86');
    } else house(g, 0, 0, 1.2, '#6d7f86');
    if (t > 2) {
      poly(g, [-20, 2, -20, -8, 20, -8, 20, 2], '#d5cfbd');
      keep(g, -19, 3.4, 14, '#d5cfbd');
      keep(g, 19, 3.4, 14, '#d5cfbd');
      poly(g, [-3, 2, -3, -3, 0, -6, 3, -3, 3, 2], INK, 0);
    }
  },
  (g, t) => {
    if (t > 1) {
      poly(g, [6, 0, 7, -28, 11, -28, 12, 0], '#b0644c');
      disc(g, 12, -32, 3, '#d9dedd', 0);
      disc(g, 16, -35, 3.6, '#d9dedd', 0);
    }
    if (t > 0) poly(g, [-14, 0, -14, -14, -8, -9, -8, -14, -2, -9, -2, -14, 4, -9, 4, 0], '#c98a6e');
    else house(g, 0, 0, 1.2, '#7b5a52');
    if (t > 0) house(g, 13, 0, 0.9, '#6d7f86');
    if (t > 2) {
      house(g, -17, 0, 0.8, '#6d7f86');
      poly(g, [-9, 0, -8.4, -23, -5.6, -23, -5, 0], '#b0644c');
    }
  },
  (g, t) => {
    if (t > 1) block(g, 0, 6, 33, '#cfdde1');
    if (t > 0) {
      block(g, -10, 5, 19, '#dfe6e4');
      block(g, 10, 5, 23, '#b9ccd3');
    } else {
      block(g, 0, 6, 13, '#dfe6e4');
    }
    if (t > 2) {
      block(g, -17, 4, 12, '#b9ccd3');
      block(g, 17, 4, 14, '#dfe6e4');
      line(g, [0, -33, 0, -38]);
    }
  },
  (g, t) => {
    const dome = (x: number, r: number) => {
      g.beginPath();
      g.arc(x, 0, r, Math.PI, 0);
      g.closePath();
      g.fillStyle = 'rgba(178,222,226,.95)';
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = 1.7;
      g.stroke();
      line(g, [x - r * 0.55, -r * 0.45, x - r * 0.2, -r * 0.75], '#fff', 1.6);
    };
    if (t > 1) {
      poly(g, [-4, 0, -2.4, -34, 0, -39, 2.4, -34, 4, 0], '#e6eef0');
      disc(g, 0, -26, 4, '#d9a322');
    }
    if (t > 0) {
      dome(-11, 9);
      dome(11, 9);
    } else dome(0, 11);
    if (t > 2) {
      dome(0, 7);
    }
  },
];
const PENNON = (g: G, y: number, fill: string) => {
  line(g, [0, y, 0, y - 13], INK, 1.7);
  poly(g, [0, y - 13, 11, y - 10.6, 0, y - 7], fill, 1.4);
};
const TOP = [
  [13, 14, 21, 21],
  [18, 15, 26, 26],
  [19, 15, 27, 27],
  [19, 15, 24, 24],
  [14, 14, 34, 38],
  [12, 9, 39, 39],
];
const AGES = [0, 1, 2, 3, 4, 5];
const TIERS = [0, 1, 2, 3];
export const TOWNS: Drawing[] = AGES.flatMap(age =>
  TIERS.flatMap(tier =>
    [false, true].map(flag => ({
      name: `town ${age} ${tier}${flag ? ' flag' : ''}`,
      scale: 2,
      reach: 44,
      rim: 2.2,
      draw: (g: G, tint: string) => {
        if (flag) {
          const t = TOP[age][tier];
          // A tall town makes itself small, so that its flag stays in the picture.
          if (t > 28) g.scale(28 / t, 28 / t);
          PENNON(g, -t + 1, tint);
        }
        TOWN[age](g, tier);
      },
    })),
  ),
);
