// The small drawn figures on the map: towns by age and size, and the people, carts, ships and beasts that move between them.
const N = 96;
const INK = '#16313b';
const PAPER = 'rgba(247,248,240,.92)';
type G = CanvasRenderingContext2D;
/** Drawings kept, in two halves. When the young half is full the old one goes, so that nothing in use is thrown away. */
let cache = new Map<string, HTMLCanvasElement>();
let older = new Map<string, HTMLCanvasElement>();
const KEPT = 700;
/** Draws `f` in a 48-unit box with the ground at y=0, then puts a pale rim round the whole shape so it reads on any colour of land. */
function make(key: string, f: (g: G) => void, rim = 2.2): HTMLCanvasElement {
  let had = cache.get(key);
  if (had) return had;
  if (cache.size > KEPT) {
    older = cache;
    cache = new Map();
  }
  had = older.get(key);
  if (had) {
    cache.set(key, had);
    return had;
  }
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!;
  const raw = document.createElement('canvas');
  raw.width = raw.height = N;
  const r = raw.getContext('2d')!;
  r.translate(N / 2, N - 12);
  r.scale(2, 2);
  r.lineJoin = r.lineCap = 'round';
  f(r);
  if (rim) {
    const sil = document.createElement('canvas');
    sil.width = sil.height = N;
    const s = sil.getContext('2d')!;
    s.drawImage(raw, 0, 0);
    s.globalCompositeOperation = 'source-in';
    s.fillStyle = PAPER;
    s.fillRect(0, 0, N, N);
    for (let k = 0; k < 10; k++) {
      g.drawImage(sil, Math.cos(k * 0.6283) * rim * 2, Math.sin(k * 0.6283) * rim * 2);
    }
  }
  g.drawImage(raw, 0, 0);
  cache.set(key, c);
  return c;
}
const poly = (g: G, p: number[], fill: string, w = 1.7) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (w) {
    g.strokeStyle = INK;
    g.lineWidth = w;
    g.stroke();
  }
};
const line = (g: G, p: number[], c = INK, w = 1.8) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.strokeStyle = c;
  g.lineWidth = w;
  g.stroke();
};
const disc = (g: G, x: number, y: number, r: number, fill: string, w = 1.5) => {
  g.beginPath();
  g.arc(x, y, r, 0, 6.3);
  g.fillStyle = fill;
  g.fill();
  if (w) {
    g.strokeStyle = INK;
    g.lineWidth = w;
    g.stroke();
  }
};
const put = (g: G, c: HTMLCanvasElement, x: number, y: number, s: number, flip = false) => {
  if (flip) {
    g.save();
    g.translate(x, y);
    g.scale(-1, 1);
    g.drawImage(c, -s / 2, -s * 0.875, s, s);
    g.restore();
  } else g.drawImage(c, x - s / 2, y - s * 0.875, s, s);
};

// ---- towns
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
export const ageOf = (tech: number) =>
  tech < 9 ? 0 : tech < 17 ? 1 : tech < 28 ? 2 : tech < 34 ? 3 : tech < 41 ? 4 : 5;
export const tierOf = (pop: number) => (pop < 12 ? 0 : pop < 60 ? 1 : pop < 260 ? 2 : 3);
/** Half the width of the drawing, as a share of its size: names start here. */
export const WIDTH = [0.24, 0.38, 0.4, 0.46];
export function town(g: G, x: number, y: number, s: number, age: number, tier: number, flag: string | null) {
  put(
    g,
    make(`t${age}|${tier}|${flag}`, q => {
      if (flag) {
        const t = TOP[age][tier];
        if (t > 28) {
          q.scale(28 / t, 28 / t);
        }
        PENNON(q, -t + 1, flag);
      }
      TOWN[age](q, tier);
    }),
    x,
    y + s * 0.12,
    s,
  );
}

// ---- people and beasts; `f` is the step, 0 or 1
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
const FIG: Record<string, Fig> = {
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
export type FigName =
  | 'walker'
  | 'porter'
  | 'camel'
  | 'cart'
  | 'golemcart'
  | 'drift'
  | 'coach'
  | 'train'
  | 'lorry'
  | 'pod'
  | 'glider'
  | 'canoe'
  | 'sail'
  | 'galleon'
  | 'steamer'
  | 'freighter'
  | 'skimmer'
  | 'plane'
  | 'airship'
  | 'satellite'
  | 'station'
  | 'spear'
  | 'sword'
  | 'rider'
  | 'musket'
  | 'tank'
  | 'mech';
export const fig = (
  g: G,
  k: string,
  f: number,
  tint: string,
  x: number,
  y: number,
  s: number,
  flip = false,
) =>
  put(
    g,
    make(`f${k}|${f}|${tint}`, q => FIG[k](q, f, tint), 1.8),
    x,
    y + s * 0.1,
    s,
    flip,
  );
/** The same drawing turned to a heading. For things seen from above. */
export function turned(g: G, k: FigName, tint: string, x: number, y: number, s: number, turn: number) {
  const c = make(`f${k}|0|${tint}`, q => FIG[k](q, 0, tint), 1.8);
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  // Its middle sits 52 pixels down in a box of 96.
  g.drawImage(c, -s / 2, -s * (52 / N), s, s);
  g.restore();
}
/** What to call each kind of traveller. */
export const CALLED: Partial<Record<FigName, string>> = {
  porter: 'Porters',
  camel: 'Pack train',
  cart: 'Trade cart',
  golemcart: 'Cart pulled by a walking stone',
  drift: 'Floating load',
  coach: 'Coach',
  train: 'Goods train',
  lorry: 'Lorry',
  pod: 'Freight pod',
  glider: 'Floating barge',
  canoe: 'Trading canoe',
  sail: 'Sailing ship',
  galleon: 'Tall ship',
  steamer: 'Steamship',
  freighter: 'Freighter',
  skimmer: 'Wing ship',
  plane: 'Aircraft',
  airship: 'Ship held up by magic',
};
/** Ways to carry goods, and how many crafts a country knows when each one takes over. The last that fits is used. */
const BY_LAND: [number, FigName][] = [
  [0, 'porter'],
  [7, 'cart'],
  [19, 'coach'],
  [28, 'train'],
  [35, 'lorry'],
  [41, 'pod'],
  [47, 'glider'],
];
const BY_SEA: [number, FigName][] = [
  [0, 'canoe'],
  [7, 'sail'],
  [20, 'galleon'],
  [28, 'steamer'],
  [35, 'freighter'],
  [44, 'skimmer'],
];
const lastThatFits = (l: [number, FigName][], tech: number) => l.filter(q => q[0] <= tech).pop()![1];
/** What carries goods over land. Dry country keeps its pack beasts until there are rails. */
export const carrier = (tech: number, dry: boolean): FigName =>
  dry && tech >= 7 && tech < 28 ? 'camel' : lastThatFits(BY_LAND, tech);
/** The same where magic pulls. Rails and engines, once there are any, carry more than either. */
export const pulled = (tech: number, dry: boolean, by?: 'golem' | 'air'): FigName =>
  !by || tech >= 28 ? carrier(tech, dry) : by === 'air' ? 'drift' : 'golemcart';
export const vessel = (tech: number): FigName => lastThatFits(BY_SEA, tech);
/** Old engines are sold on. Where anybody builds the newest ones, nobody is left with less than the ones before. */
export const handedDown = (own: number, best: number) => Math.max(own, best >= 47 ? 41 : best >= 41 ? 35 : 0);
export const soldier = (tech: number, k: number): FigName =>
  tech < 10
    ? 'spear'
    : tech < 24
      ? k % 3 === 2
        ? 'rider'
        : 'sword'
      : tech < 33
        ? k % 3 === 2
          ? 'rider'
          : 'musket'
        : tech < 41
          ? k % 2
            ? 'musket'
            : 'tank'
          : k % 2
            ? 'mech'
            : 'tank';
