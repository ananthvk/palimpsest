// The thing the letters are on: a clay tablet, a bundle of leaves, a mason's slab, a scroll. Drawn as plain SVG around a
// page of text whose letters are one unit high, so the interface and the scripts can both use it.
import { hash01 } from '../sim/rng';
import type { Surface, SurfaceKind } from '../sim/surfaces';
import type { Page } from '../game/glyphs';

export interface Slate {
  /** Drawn under the letters. */ under: string;
  /** Drawn over them. */ over: string;
  /** SVG viewBox. */ box: [number, number, number, number];
  ink: string;
  /** Colour of the lit edge of a cut, or empty where ink lies flat. */ lit: string;
  glow: boolean;
}
type P = [number, number];
const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const mix = (a: number, b: number, t: number) => {
  const q = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return css((q(16) << 16) | (q(8) << 8) | q(0));
};
const [DARK, WHITE] = [0x1d1a17, 0xffffff];
const lum = (c: number) => 0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255);

/** Draws in one colour family, with its own small dice so that each people has its own chips and stains. */
class Bench {
  private n = 0;
  constructor(private seed: number) {}
  r() {
    return hash01(this.seed, this.n++, 47);
  }
  /** From -a to a. */
  j(a: number) {
    return (this.r() - 0.5) * 2 * a;
  }
  path(p: P[], close = true) {
    return `M${p.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}${close ? 'Z' : ''}`;
  }
  /** A smooth closed line through points. */
  blob(p: P[]) {
    const n = p.length;
    const mid = (i: number): P => [
      (p[i % n][0] + p[(i + 1) % n][0]) / 2,
      (p[i % n][1] + p[(i + 1) % n][1]) / 2,
    ];
    const f = (q: P) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`;
    return `M${f(mid(n - 1))}${p.map((q, i) => `Q${f(q)} ${f(mid(i))}`).join('')}Z`;
  }
  /** A box whose edges wander by `a`, with a point every `step`. */
  edge(x0: number, y0: number, x1: number, y1: number, a: number, step = 1.2, bulge = 0): P[] {
    const o: P[] = [];
    const side = (ax: number, ay: number, bx: number, by: number) => {
      const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / step));
      const [nx, ny] = [Math.sign(by - ay), -Math.sign(bx - ax)];
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const b = Math.sin(t * Math.PI) * bulge;
        o.push([ax + (bx - ax) * t + this.j(a) + nx * b, ay + (by - ay) * t + this.j(a) + ny * b]);
      }
    };
    side(x0, y0, x1, y0);
    side(x1, y0, x1, y1);
    side(x1, y1, x0, y1);
    side(x0, y1, x0, y0);
    return o;
  }
  /** Lines that run the length of a thing and never quite straight. */
  strands(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    gap: number,
    wob: number,
    stroke: string,
    width: number,
    up = false,
  ) {
    let d = '';
    const [a, b] = up ? [x0, x1] : [y0, y1];
    const [s, e] = up ? [y0, y1] : [x0, x1];
    for (let v = a + gap * this.r(); v < b; v += gap * (0.5 + this.r())) {
      const k = (e - s) / 3;
      const f = (u: number, q: number) =>
        up ? `${q.toFixed(2)} ${u.toFixed(2)}` : `${u.toFixed(2)} ${q.toFixed(2)}`;
      d += `M${f(s, v)}C${f(s + k, v + this.j(wob))} ${f(s + 2 * k, v + this.j(wob))} ${f(e, v + this.j(wob / 2))}`;
    }
    return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"/>`;
  }
  specks(x0: number, y0: number, x1: number, y1: number, n: number, size: number, fill: string, o = 0.5) {
    let d = '';
    for (let i = 0; i < n; i++) {
      const [x, y, r] = [x0 + this.r() * (x1 - x0), y0 + this.r() * (y1 - y0), size * (0.3 + this.r())];
      d += this.blob([
        [x - r, y],
        [x, y - r * 0.7],
        [x + r, y + this.j(r / 2)],
        [x, y + r * 0.7],
      ]);
    }
    return `<path d="${d}" fill="${fill}" opacity="${o}"/>`;
  }
}
const shape = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const line = (d: string, stroke: string, w: number, more = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;

interface Job {
  b: Bench;
  /** Colour of the stuff. */ c: number;
  /** The text block. */ x0: number;
  y0: number;
  x1: number;
  y1: number;
  p: Page;
  down: boolean;
}
type Draw = (q: Job) => { under: string; over?: string; pad: number };
/** A thing with thickness: its shape, the same shape a little lower and darker, and a lit rim. */
const thick = (d: string, c: number, h: number) =>
  shape(d, mix(c, DARK, 0.45), `transform="translate(0 ${h})"`) +
  shape(d, css(c), `stroke="${mix(c, WHITE, 0.35)}" stroke-width=".05"`);

const clay: Draw = ({ b, c, x0, y0, x1, y1, p }) => {
  const m = 0.8;
  const d = b.blob(b.edge(x0 - m, y0 - m, x1 + m, y1 + m, 0.1, 1.4, 0.22));
  const rule = p.rows
    .slice(1)
    .map(y => `M${x0 - 0.3} ${(y - p.top - 0.14).toFixed(2)}L${x1 + 0.3} ${(y - p.top - 0.1).toFixed(2)}`)
    .join('');
  const crack = b.path(
    [
      [x1 + m, y0 + 0.6],
      [x1 + 0.1, y0 + 0.9],
      [x1 - 0.2, y0 + 1.5],
      [x1 - 0.7, y0 + 1.7],
    ],
    false,
  );
  return {
    under:
      thick(d, c, 0.32) +
      b.specks(x0 - 0.5, y0 - 0.5, x1 + 0.5, y1 + 0.5, 26, 0.09, mix(c, DARK, 0.4), 0.35) +
      b.specks(x0 - 0.5, y0 - 0.5, x1 + 0.5, y1 + 0.5, 18, 0.07, mix(c, WHITE, 0.5), 0.4) +
      line(rule, mix(c, DARK, 0.25), 0.045) +
      line(crack, mix(c, DARK, 0.5), 0.05),
    pad: 1.4,
  };
};
const wood: Draw = ({ b, c, x0, y0, x1, y1, p, down }) => {
  const k = lum(c) < 90 ? 0xa9805a : c;
  const [a, e] = [0.9, 0.35];
  const d = b.path(b.edge(x0 - a, y0 - e, x1 + a, y1 + e, 0.05, 2.5));
  const eye: P = [x0 + (x1 - x0) * (0.2 + b.r() * 0.6), y0 + (y1 - y0) * b.r()];
  const rings = [0.5, 0.34, 0.18]
    .map(
      r =>
        `<ellipse cx="${eye[0]}" cy="${eye[1]}" rx="${r * 1.7}" ry="${r * 0.7}" fill="none" stroke="${mix(k, DARK, 0.3)}" stroke-width=".05"/>`,
    )
    .join('');
  const rule = down
    ? ''
    : p.rows
        .slice(1)
        .map(y => `M${x0 - a} ${(y - p.top - 0.12).toFixed(2)}H${(x1 + a).toFixed(2)}`)
        .join('');
  return {
    under:
      thick(d, k, 0.28) +
      b.strands(x0 - a, y0 - e, x1 + a, y1 + e, 0.24, 0.12, mix(k, DARK, 0.2), 0.035) +
      rings +
      line(rule, mix(k, DARK, 0.45), 0.06),
    pad: 1.4,
  };
};
/** Narrow pieces, one for each line of text, tied together. */
const strips =
  (leaf: boolean): Draw =>
  ({ b, c, x0, y0, x1, y1, p, down }) => {
    const base = leaf
      ? +`0x${mix(c, 0xe2cf98, 0.72).slice(1)}`
      : lum(c) < 120
        ? 0xc9b07a
        : +`0x${mix(c, 0xe0cd9a, 0.5).slice(1)}`;
    const over = leaf ? 1.5 : 0.35;
    const s = p.step;
    let o = '';
    p.rows.forEach((at, i) => {
      const tone = +`0x${mix(base, i % 2 ? DARK : WHITE, 0.05 + b.r() * 0.05).slice(1)}`;
      const q = b.j(leaf ? 0.25 : 0.06);
      const [u0, u1] = down ? [y0 - over + q, y1 + over + q] : [x0 - over + q, x1 + over + q];
      const mid = down ? at + 0.475 : at + (s - p.top * 2) / 2 - 0.16 + 0.0;
      const h = down ? 0.66 : s / 2 - 0.05;
      const f = (u: number, v: number): P => (down ? [v, u] : [u, v]);
      const tip = leaf ? 0.55 : 1;
      const d = b.path([
        f(u0, mid - h * tip * 0.8),
        f(u0 + 0.7, mid - h),
        f(u1 - 0.7, mid - h),
        f(u1, mid - h * tip * 0.8),
        f(u1 + (leaf ? 0.12 : 0), mid),
        f(u1, mid + h * tip * 0.8),
        f(u1 - 0.7, mid + h),
        f(u0 + 0.7, mid + h),
        f(u0, mid + h * tip * 0.8),
        f(u0 - (leaf ? 0.12 : 0), mid),
      ]);
      o += thick(d, tone, 0.09);
      const [a0, a1] = [f(u0 + 0.1, mid - h * 0.85), f(u1 - 0.1, mid + h * 0.85)];
      o += b.strands(a0[0], a0[1], a1[0], a1[1], leaf ? 0.2 : 0.28, 0.03, mix(tone, DARK, 0.14), 0.025, down);
    });
    // The string that keeps them in order goes through a hole at each end, clear of the letters.
    const tie = mix(0xa8324a, DARK, 0.1);
    const ends = leaf ? [-0.75, 0.75] : [0.1, -0.1];
    const str = [ends[0], ends[1]].map((e, k) => {
      const u = (down ? (k ? y1 : y0) : k ? x1 : x0) + (leaf ? e : k ? 0.16 : -0.16);
      const from = down ? x0 - 0.5 : y0 - 0.55;
      const to = down ? x1 + 0.5 : y1 + 0.55;
      const d = down
        ? `M${from} ${u}Q${(from + to) / 2} ${u + 0.1} ${to} ${u}`
        : `M${u} ${from}Q${u + 0.1} ${(from + to) / 2} ${u} ${to}`;
      return leaf
        ? line(d, tie, 0.09)
        : line(d, tie, 0.09) + line(d, tie, 0.09, 'transform="translate(.1 .1)"');
    });
    return { under: o + (leaf ? '' : str.join('')), over: leaf ? str.join('') : '', pad: leaf ? 2.1 : 0.9 };
  };
const bark: Draw = ({ b, c, x0, y0, x1, y1 }) => {
  const k = +`0x${mix(c, 0xe9dcc4, 0.65).slice(1)}`;
  const d = b.path(b.edge(x0 - 0.8, y0 - 0.7, x1 + 0.8, y1 + 0.7, 0.13, 0.6));
  let dash = '';
  for (let i = 0; i < 40; i++) {
    const [x, y] = [x0 - 0.7 + b.r() * (x1 - x0 + 0.9), y0 - 0.6 + b.r() * (y1 - y0 + 1.2)];
    dash += `M${x.toFixed(2)} ${y.toFixed(2)}h${(0.15 + b.r() * 0.5).toFixed(2)}`;
  }
  return {
    under:
      thick(d, k, 0.16) +
      line(dash, mix(k, 0x6b4a2c, 0.45), 0.06, 'opacity=".55"') +
      b.strands(x0 - 0.8, y1 + 0.35, x1 + 0.8, y1 + 0.7, 0.2, 0.05, mix(k, DARK, 0.3), 0.04),
    pad: 1.2,
  };
};
const stone: Draw = ({ b, c, x0, y0, x1, y1 }) => {
  const m = 0.85;
  const top = b.edge(x0 - m, y0 - m, x1 + m, y1 + m, 0.07, 0.9);
  // One corner has been lost.
  const [cx, cy] = [x1 + m, y1 + m];
  const p = top.map(([x, y]): P =>
    Math.hypot(x - cx, y - cy) < 1.5 ? [x - 0.55 - b.r() * 0.3, y - 0.45 - b.r() * 0.3] : [x, y],
  );
  return {
    under:
      thick(b.path(p), c, 0.42) +
      b.specks(x0 - m, y0 - m, x1 + m, y1 + m, 60, 0.07, mix(c, DARK, 0.45), 0.35) +
      b.specks(x0 - m, y0 - m, x1 + m, y1 + m, 40, 0.09, mix(c, WHITE, 0.7), 0.4) +
      line(b.path(b.edge(x0 - 0.45, y0 - 0.45, x1 + 0.45, y1 + 0.45, 0.01, 9)), mix(c, DARK, 0.28), 0.06),
    pad: 1.5,
  };
};
const reed: Draw = ({ b, x0, y0, x1, y1 }) => {
  const c = 0xd9bf83;
  const d = b.path(b.edge(x0 - 0.9, y0 - 0.65, x1 + 0.9, y1 + 0.65, 0.07, 0.35));
  const roll = (x: number, s: number) =>
    shape(
      b.path([
        [x, y0 - 0.8],
        [x + s * 0.55, y0 - 0.8],
        [x + s * 0.55, y1 + 0.8],
        [x, y1 + 0.8],
      ]),
      mix(c, DARK, 0.12),
      `stroke="${mix(c, DARK, 0.4)}" stroke-width=".05"`,
    ) +
    b.strands(
      Math.min(x, x + s * 0.55),
      y0 - 0.75,
      Math.max(x, x + s * 0.55),
      y1 + 0.75,
      0.12,
      0.02,
      mix(c, DARK, 0.3),
      0.025,
      true,
    ) +
    `<ellipse cx="${x + s * 0.275}" cy="${y0 - 0.8}" rx=".27" ry=".1" fill="${mix(c, DARK, 0.35)}"/>`;
  return {
    under:
      thick(d, c, 0.12) +
      b.strands(x0 - 0.8, y0 - 0.6, x1 + 0.8, y1 + 0.6, 0.17, 0.03, mix(c, DARK, 0.13), 0.03) +
      b.strands(x0 - 0.8, y0 - 0.6, x1 + 0.8, y1 + 0.6, 0.3, 0.03, mix(c, WHITE, 0.3), 0.035, true) +
      roll(x0 - 0.9, -1) +
      roll(x1 + 0.9, 1),
    pad: 1.8,
  };
};
const hide: Draw = ({ b, x0, y0, x1, y1, c }) => {
  const [w, h] = [x1 - x0, y1 - y0];
  const m = 0.75;
  // Where the legs were.
  const p: P[] = [
    [x0 - m - 0.5, y0 - m - 0.3],
    [x0 + w * 0.2, y0 - m + 0.1],
    [x0 + w * 0.5, y0 - m - 0.35],
    [x0 + w * 0.8, y0 - m + 0.1],
    [x1 + m + 0.5, y0 - m - 0.4],
    [x1 + m + 0.05, y0 + h * 0.3],
    [x1 + m + 0.1, y0 + h * 0.7],
    [x1 + m + 0.6, y1 + m + 0.35],
    [x0 + w * 0.75, y1 + m],
    [x0 + w * 0.5, y1 + m + 0.25],
    [x0 + w * 0.25, y1 + m],
    [x0 - m - 0.6, y1 + m + 0.3],
    [x0 - m - 0.05, y0 + h * 0.7],
    [x0 - m, y0 + h * 0.3],
  ];
  const d = b.blob(p.map(([x, y]) => [x + b.j(0.12), y + b.j(0.12)] as P));
  return {
    under:
      thick(d, c, 0.1) +
      b.specks(x0, y0, x1, y1, 24, 0.05, mix(c, 0x7a4a25, 0.5), 0.35) +
      b.specks(x0 - 0.8, y0 - 0.6, x1 + 0.8, y1 + 0.6, 5, 0.5, mix(c, 0xa9805a, 0.35), 0.25),
    pad: 1.5,
  };
};
const bone: Draw = ({ b, c, x0, y0, x1, y1 }) => {
  const k = +`0x${mix(c, 0xe8dfc8, 0.5).slice(1)}`;
  const [w, h] = [x1 - x0, y1 - y0];
  const p: P[] = [
    [x0 - 0.9, y0 - 0.8],
    [x0 + w * 0.4, y0 - 0.95],
    [x1 + 0.6, y0 - 0.9],
    [x1 + 1.3, y0 + h * 0.4],
    [x1 + 1, y1 + 0.4],
    [x0 + w * 0.68, y1 + 1],
    [x0 + w * 0.56, y1 + 1.9],
    [x0 + w * 0.42, y1 + 1.9],
    [x0 + w * 0.34, y1 + 1.05],
    [x0 - 0.7, y1 + 0.6],
    [x0 - 1.2, y0 + h * 0.4],
  ];
  const ridge = b.path(
    [
      [x1 + 0.7, y0 - 0.2],
      [x1 + 0.75, y0 + h * 0.5],
      [x0 + w * 0.6, y1 + 1.2],
    ],
    false,
  );
  return {
    under:
      thick(b.blob(p), k, 0.2) +
      line(ridge, mix(k, DARK, 0.2), 0.08) +
      b.specks(x0 - 0.6, y0 - 0.5, x1 + 0.6, y1 + 0.5, 30, 0.04, mix(k, DARK, 0.5), 0.4),
    pad: 1.9,
  };
};
const cloth: Draw = ({ b, x0, y0, x1, y1, c }) => {
  const trim = [0x2b6f73, 0xa8324a, 0x6d5a8c, 0x8a6a2c][Math.floor(b.r() * 4)];
  const r = (x: number, y: number, w: number, h: number, fill: string, rx = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"/>`;
  const w = x1 - x0;
  const rod = (y: number) =>
    r(x0 - 1.15, y, w + 2.3, 0.26, mix(0x6b4a2c, DARK, 0.2), 0.1) +
    r(x0 - 1.35, y - 0.05, 0.25, 0.36, mix(0x6b4a2c, DARK, 0.5), 0.08) +
    r(x1 + 1.1, y - 0.05, 0.25, 0.36, mix(0x6b4a2c, DARK, 0.5), 0.08);
  return {
    under:
      r(x0 - 0.95, y0 - 1.3, w + 1.9, y1 - y0 + 2.6, css(trim)) +
      b.strands(x0 - 0.95, y0 - 1.3, x1 + 0.95, y1 + 1.3, 0.5, 0, mix(trim, WHITE, 0.25), 0.05, true) +
      r(x0 - 0.6, y0 - 0.7, w + 1.2, y1 - y0 + 1.4, css(c)) +
      b.strands(x0 - 0.6, y0 - 0.7, x1 + 0.6, y1 + 0.7, 0.13, 0.01, mix(c, DARK, 0.07), 0.02) +
      rod(y0 - 1.5) +
      rod(y1 + 1.24),
    pad: 1.8,
  };
};
const wax: Draw = ({ b, c, x0, y0, x1, y1 }) => {
  const oak = 0x9a6f43;
  const frame = b.path(b.edge(x0 - 1.1, y0 - 1.05, x1 + 1.1, y1 + 1.05, 0.03, 4));
  const pit = b.path(b.edge(x0 - 0.55, y0 - 0.5, x1 + 0.55, y1 + 0.5, 0.02, 3));
  const holes = [0.3, 0.7]
    .map(t => `<circle cx="${x0 - 0.83}" cy="${y0 + (y1 - y0) * t}" r=".12" fill="${css(DARK)}"/>`)
    .join('');
  return {
    under:
      thick(frame, oak, 0.24) +
      b.strands(x0 - 1.1, y0 - 1.05, x1 + 1.1, y1 + 1.05, 0.2, 0.05, mix(oak, DARK, 0.2), 0.03) +
      shape(pit, css(c), `stroke="${mix(oak, DARK, 0.5)}" stroke-width=".08"`) +
      b.specks(x0 - 0.4, y0 - 0.4, x1 + 0.4, y1 + 0.4, 6, 0.6, mix(c, WHITE, 0.3), 0.18) +
      holes,
    pad: 1.5,
  };
};
const metal: Draw = ({ b, c, x0, y0, x1, y1 }) => {
  const d = b.path(b.edge(x0 - 0.7, y0 - 0.6, x1 + 0.7, y1 + 0.6, 0.05, 1.6));
  const shine = [0.15, 0.24, 0.62]
    .map(t => {
      const x = x0 + (x1 - x0) * t;
      return b.path([
        [x, y0 - 0.5],
        [x + 0.4, y0 - 0.5],
        [x - 0.6, y1 + 0.5],
        [x - 1, y1 + 0.5],
      ]);
    })
    .join('');
  const nails = (
    [
      [x0 - 0.45, y0 - 0.35],
      [x1 + 0.45, y0 - 0.35],
      [x0 - 0.45, y1 + 0.35],
      [x1 + 0.45, y1 + 0.35],
    ] as P[]
  )
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".11" fill="${mix(c, DARK, 0.6)}"/>`)
    .join('');
  return {
    under:
      thick(d, c, 0.1) +
      shape(shine, css(WHITE), 'opacity=".22"') +
      b.specks(x0 - 0.6, y0 - 0.5, x1 + 0.6, y1 + 0.5, 9, 0.25, '#5d9a86', 0.4) +
      nails,
    pad: 1.2,
  };
};
const crystal: Draw = ({ b, c, x0, y0, x1, y1 }) => {
  const k = +`0x${mix(c, 0x1a1636, 0.55).slice(1)}`;
  const [w, h] = [x1 - x0, y1 - y0];
  const p: P[] = [
    [x0 - 0.6, y0 - 1.1],
    [x0 + w * 0.7, y0 - 1.3],
    [x1 + 1.2, y0 - 0.2],
    [x1 + 1, y0 + h * 0.75],
    [x0 + w * 0.8, y1 + 1.1],
    [x0 + w * 0.15, y1 + 1.2],
    [x0 - 1.2, y1],
    [x0 - 1.3, y0 + h * 0.2],
  ];
  const inner = p.map(([x, y]): P => [
    x0 + w / 2 + (x - x0 - w / 2) * 0.9,
    y0 + h / 2 + (y - y0 - h / 2) * 0.86,
  ]);
  const facets = p
    .map((q, i) =>
      shape(
        b.path([q, p[(i + 1) % 8], inner[(i + 1) % 8], inner[i]]),
        i % 3 ? mix(c, WHITE, 0.08 + 0.13 * (i % 4)) : mix(c, 0x1a1636, 0.3),
      ),
    )
    .join('');
  return {
    under:
      thick(b.path(p), k, 0.15) +
      facets +
      shape(b.path(inner), css(k)) +
      shape(
        b.path([inner[0], inner[1], [x0 + w * 0.4, y0 + h * 0.6], [x0, y0 + h * 0.8]]),
        css(WHITE),
        'opacity=".07"',
      ),
    pad: 1.7,
  };
};
const air: Draw = ({ b, c, x0, y0, x1, y1 }) => ({
  under:
    `<rect x="${x0 - 1.2}" y="${y0 - 1}" width="${x1 - x0 + 2.4}" height="${y1 - y0 + 2}" rx=".5" fill="${mix(c, 0x0d1230, 0.6)}"/>` +
    b.strands(x0 - 1.2, y0 - 0.8, x1 + 1.2, y1 + 0.8, 0.9, 0.7, mix(c, 0xb9a0e0, 0.5), 0.05) +
    b.specks(x0 - 1, y0 - 0.8, x1 + 1, y1 + 0.8, 40, 0.06, '#e6dcff', 0.7),
  pad: 1.4,
});
const scent: Draw = q => {
  const o = wood({ ...q, c: 0x8a6a48 });
  return { ...o, under: o.under + q.b.specks(q.x0, q.y0, q.x1, q.y1, 26, 0.42, '#d9a322', 0.13) };
};
const sheet: Draw = ({ b, c, x0, y0, x1, y1 }) => {
  const d = b.path(b.edge(x0 - 0.8, y0 - 0.75, x1 + 0.8, y1 + 0.75, 0.05, 0.4));
  return {
    under:
      thick(d, c, 0.08) +
      b.specks(x0 - 0.6, y0 - 0.5, x1 + 0.6, y1 + 0.5, 50, 0.03, mix(c, 0x7a5a30, 0.6), 0.4) +
      b.specks(x0 - 0.6, y0 - 0.5, x1 + 0.6, y1 + 0.5, 3, 0.7, mix(c, 0xb98a5e, 0.4), 0.18) +
      line(`M${(x0 + x1) / 2} ${y0 - 0.7}V${y1 + 0.7}`, mix(c, DARK, 0.1), 0.03),
    pad: 1.2,
  };
};
const printed: Draw = ({ c, x0, y0, x1, y1 }) => {
  const r = (i: number) =>
    `<rect x="${x0 - 1 + i}" y="${y0 - 0.9 + i}" width="${x1 - x0 + 2}" height="${y1 - y0 + 1.8}" fill="${mix(c, DARK, i ? 0.12 : 0)}" stroke="${mix(c, DARK, 0.3)}" stroke-width=".03"/>`;
  return {
    under:
      r(0.16) +
      r(0.08) +
      r(0) +
      `<rect x="${x0 - 0.55}" y="${y0 - 0.5}" width="${x1 - x0 + 1.1}" height="${y1 - y0 + 1}" fill="none" stroke="${mix(c, DARK, 0.6)}" stroke-width=".04"/>`,
    pad: 1.3,
  };
};
const screen: Draw = ({ c, x0, y0, x1, y1 }) => {
  const r = (m: number, fill: string, rx: number) =>
    `<rect x="${x0 - m}" y="${y0 - m}" width="${x1 - x0 + 2 * m}" height="${y1 - y0 + 2 * m}" rx="${rx}" fill="${fill}"/>`;
  return { under: r(1.05, '#39464b', 0.4) + r(0.98, '#22292c', 0.36) + r(0.65, css(c), 0.12), pad: 1.3 };
};
const DRAW: Record<SurfaceKind, Draw> = {
  clay, wood, slips: strips(false), bark, leaf: strips(true), stone, reed, hide, bone, cloth, wax,
  cord: () => ({ under: '', pad: 0.5 }),
  metal, crystal, air, scent, paper: sheet, print: printed, screen,
}; // prettier-ignore
const CUT: SurfaceKind[] = ['clay', 'wood', 'stone', 'bone', 'metal'];
const INK: Partial<Record<SurfaceKind, string>> = {
  wax: '#f0ddb0', crystal: '#f3f0ff', air: '#e9e0ff', scent: '#f3cf6a', screen: '#9fe3c8', cord: '#8a5a34', leaf: '#2b2016', wood: '#38230f',
}; // prettier-ignore
export function slate(s: Surface, p: Page, down: boolean, seed: number): Slate {
  const [x0, y0, x1, y1] = [0, -p.top, p.w, p.h - p.top];
  const q = DRAW[s.kind]({ b: new Bench(seed), c: s.color, x0, y0, x1, y1, p, down });
  const cut = CUT.includes(s.kind);
  const dark = lum(s.color) < 95;
  return {
    under: q.under,
    over: q.over ?? '',
    box: [x0 - q.pad, y0 - q.pad, x1 - x0 + q.pad * 2, y1 - y0 + q.pad * 2 + 0.2],
    ink: INK[s.kind] ?? (cut ? (dark ? '#f0e4cc' : mix(s.color, DARK, 0.78)) : dark ? '#f0e4cc' : '#241d18'),
    lit: cut ? (s.kind === 'wood' ? '#e8c9a0' : mix(s.color, WHITE, 0.6)) : '',
    glow: s.tool === 'light' || s.tool === 'dots',
  };
}
/** The whole picture as text, for scripts. */
export const slateSvg = (t: Slate, p: Page, width: number) =>
  `<svg viewBox="${t.box.map(v => v.toFixed(2)).join(' ')}" width="${width}">${t.under}${t.lit ? `<path d="${p.d}" fill="${t.lit}" transform="translate(.035 .045)" opacity=".7"/>` : ''}<path d="${p.d}" fill="${t.ink}"/>${t.over}</svg>`;
