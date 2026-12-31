// A view of one city, drawn from its real state: the land around it, its size and tools, its people's way with roofs,
import type { CityView } from '../game/shapes';
import { STUFF } from '../sim/building/stuff';
// its wonders, and whatever is happening to it today. The same city always has the same streets.
export const VW = 344;
export const VH = 172;
const INK = '#16313b';
const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const mix = (a: string, b: string, t: number) => {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map(i =>
      Math.round(p(a, i) * (1 - t) + p(b, i) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};
interface Place {
  sky: string;
  far: string;
  near: string;
  soil: string;
  wall: string[];
  tree: string;
}
const PLACES: Record<string, Place> = {
  cold: {
    sky: '#dbe6ec',
    far: '#b9ccd3',
    near: '#8fa9a3',
    soil: '#e9f0f0',
    wall: ['#d8cdb8', '#c9b79a', '#b9a88f'],
    tree: '#3c6e58',
  },
  wood: {
    sky: '#d9e8e2',
    far: '#a9c4b0',
    near: '#7d9f78',
    soil: '#a9b982',
    wall: ['#efe5cf', '#e2d3b4', '#d4c09c'],
    tree: '#4d7044',
  },
  plain: {
    sky: '#e2ebe0',
    far: '#c3cfa8',
    near: '#a9b77c',
    soil: '#c9c587',
    wall: ['#ece0c6', '#dfcfa9', '#d3bd92'],
    tree: '#6f9152',
  },
  dry: {
    sky: '#f2e6c8',
    far: '#dcc394',
    near: '#cdab72',
    soil: '#dfc48c',
    wall: ['#ead2a4', '#dcbf8b', '#cfae7a'],
    tree: '#7f8a45',
  },
  wet: {
    sky: '#d5e6dc',
    far: '#8fb89a',
    near: '#5b9468',
    soil: '#86a868',
    wall: ['#e6dcc0', '#d2c39d', '#bfae88'],
    tree: '#2f6a49',
  },
  high: {
    sky: '#dfe7ea',
    far: '#a5b1b5',
    near: '#8a9a94',
    soil: '#a7ab93',
    wall: ['#d9d4c8', '#c4beb0', '#b0aa9c'],
    tree: '#3c6e58',
  },
};
const place = (b: number) =>
  PLACES[
    b === 2 || b === 3 || b === 4
      ? 'cold'
      : b === 5
        ? 'wood'
        : b === 8 || b === 13 || b === 9
          ? 'dry'
          : b === 10 || b === 12
            ? 'wet'
            : b === 11
              ? 'high'
              : 'plain'
  ];
const ROOF = [
  ['#b35a45', '#9c4b3b'],
  ['#6d7f86', '#596b73'],
  ['#4f7f6b', '#3e6a58'],
  ['#c79a48', '#ad8238'],
  ['#7a5a78', '#664a65'],
  ['#a8324a', '#8d283d'],
];
/** Which of the roofs drawn below stands for a roof of a style. */
const ROOF_OF: Record<string, number> = {
  gable: 0,
  garden: 1,
  dome: 2,
  onion: 2,
  flat: 3,
  steps: 3,
  curled: 4,
  steep: 5,
  cone: 5,
  shard: 5,
};
/** The outline of a tall building: 0 runs to a point, 1 leans, 2 is round on top. */
const TALL_OF: Record<string, number> = { needle: 0, spire: 0, storeys: 0, square: 1, horns: 1, stub: 2 };
export function drawCity(c: HTMLCanvasElement, v: CityView, scale = 2) {
  c.width = VW * scale;
  c.height = VH * scale;
  const g = c.getContext('2d')!;
  g.scale(scale, scale);
  g.lineJoin = 'round';
  let h = Math.imul(v.seed + 11, 0x9e3779b1) | 0;
  const R = () => {
    h = (Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
  const L = place(v.biome);
  const sky = v.siege
    ? mix(L.sky, '#d9a08a', 0.55)
    : v.plague
      ? mix(L.sky, '#b9b48c', 0.6)
      : v.dead
        ? mix(L.sky, '#c9cfcb', 0.5)
        : v.golden
          ? mix(L.sky, '#f3cf72', 0.5)
          : L.sky;
  const poly = (p: number[], f: string, line = INK, w = 0.9) => {
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.closePath();
    g.fillStyle = f;
    g.fill();
    if (w) {
      g.strokeStyle = line;
      g.lineWidth = w;
      g.stroke();
    }
  };
  const box = (x: number, y: number, w: number, hh: number, f: string, lw = 0.9) =>
    poly([x, y, x + w, y, x + w, y + hh, x, y + hh], f, INK, lw);
  const disc = (x: number, y: number, r: number, f: string, lw = 0) => {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fillStyle = f;
    g.fill();
    if (lw) {
      g.strokeStyle = INK;
      g.lineWidth = lw;
      g.stroke();
    }
  };
  g.fillStyle = sky;
  g.fillRect(0, 0, VW, VH);
  disc(
    52 + R() * 240,
    26 + R() * 18,
    11,
    v.siege ? '#a8324a' : v.golden ? '#d9a322' : mix(sky, '#ffffff', 0.7),
  );
  const G = 128;
  const ridge = (y: number, amp: number, f: string, jag: boolean) => {
    g.beginPath();
    g.moveTo(0, VH);
    let x = 0;
    while (x <= VW + 20) {
      g.lineTo(x, y - R() * amp);
      x += jag ? 14 + R() * 18 : 9;
    }
    g.lineTo(VW + 60, VH);
    g.closePath();
    g.fillStyle = f;
    g.fill();
  };
  if (v.hills || v.biome === 11) {
    for (let k = 0; k < 6; k++) {
      const x = R() * VW;
      const w = 34 + R() * 46;
      const y = 52 + R() * 26;
      poly([x - w, G, x, y, x + w, G], mix(L.far, sky, 0.25), '', 0);
      poly(
        [
          x - w * 0.24,
          y + (G - y) * 0.24,
          x,
          y,
          x + w * 0.24,
          y + (G - y) * 0.24,
          x + w * 0.06,
          y + (G - y) * 0.18,
          x - w * 0.08,
          y + (G - y) * 0.28,
        ],
        '#f5f7f5',
        '',
        0,
      );
    }
  }
  ridge(104, 12, L.far, true);
  ridge(118, 6, L.near, false);
  if (v.sea) {
    g.fillStyle = '#8fb6bf';
    g.fillRect(0, 114, VW, VH);
  }
  g.fillStyle = L.soil;
  g.beginPath();
  g.moveTo(0, v.sea ? 134 : 126);
  g.quadraticCurveTo(VW / 2, v.sea ? 118 : 122, VW, v.sea ? 134 : 126);
  g.lineTo(VW, VH);
  g.lineTo(0, VH);
  g.fill();
  const tree = (x: number, y: number, s: number) => {
    if (v.biome === 8) {
      g.strokeStyle = '#5a4630';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 2, y - s * 0.6, x + 1, y - s);
      g.stroke();
      g.strokeStyle = '#6f8a45';
      g.lineWidth = 1.8;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * 6.3;
        g.beginPath();
        g.moveTo(x + 1, y - s);
        g.quadraticCurveTo(
          x + 1 + Math.cos(a) * s * 0.3,
          y - s - 3,
          x + 1 + Math.cos(a) * s * 0.45,
          y - s + 3 + Math.sin(a),
        );
        g.stroke();
      }
    } else if (v.biome === 4 || v.biome === 3 || v.biome === 11) {
      poly([x - s * 0.3, y, x, y - s, x + s * 0.3, y], L.tree, '', 0);
    } else {
      g.fillStyle = '#4a3a28';
      g.fillRect(x - 0.7, y - s * 0.5, 1.4, s * 0.5);
      disc(x, y - s * 0.7, s * 0.34, L.tree);
    }
  };
  if (!v.sea) {
    for (let k = 0; k < 14; k++) {
      const x = R() * VW;
      if (Math.abs(x - VW / 2) > 70) tree(x, 128 + R() * 5, 9 + R() * 9);
    }
  }
  const big = Math.max(0, Math.min(1, Math.log2(1 + v.pop) / 11));
  const half = 42 + big * 116;
  const era = v.era;
  const look = v.look;
  const shape = look ? ROOF_OF[look.genes.roof] : v.style;
  const cloth = look ? css(look.second ?? look.hue) : '';
  const roof = (k: number) => {
    const old = ROOF[(v.style + (k % 3 === 2 ? 1 : 0)) % ROOF.length][k & 1];
    return look ? mix(mix(css(look.wall), cloth, 0.6), INK, (k % 3) * 0.08) : old;
  };
  const house = (x: number, y: number, w: number, hh: number, back: boolean) => {
    const k = Math.floor(R() * 6);
    const land = era >= 7 && k > 2 ? ['#b7d0d6', '#93b4bf', '#d6e2e2'][k - 3] : L.wall[k % 3];
    const stuff = look ? mix(land, css(look.wall), 0.7) : land;
    const wall = back ? mix(stuff, sky, 0.35) : stuff;
    const rf = back ? mix(roof(k), sky, 0.35) : roof(k);
    const lw = back ? 0.6 : 0.9;
    const t = y - hh;
    const lit = v.golden || era >= 7;
    if (v.dead) {
      const a = R() * 0.6 + 0.2;
      const b = R() * 0.6 + 0.2;
      poly(
        [
          x,
          y,
          x,
          y - hh * a,
          x + w * 0.3,
          y - hh * (a + 0.12),
          x + w * 0.55,
          y - hh * b * 0.7,
          x + w,
          y - hh * b,
          x + w,
          y,
        ],
        mix(wall, '#9aa79a', 0.4),
        INK,
        lw,
      );
      return;
    }
    if (era === 0) {
      if (v.style % 2) {
        poly([x, y, x + w * 0.1, y - hh * 0.55, x + w * 0.9, y - hh * 0.55, x + w, y], wall, INK, lw);
        poly(
          [x - 2, y - hh * 0.5, x + w / 2, t - 3, x + w + 2, y - hh * 0.5],
          mix('#a98a55', rf, 0.2),
          INK,
          lw,
        );
      } else {
        g.beginPath();
        g.ellipse(x + w / 2, y, w / 2, hh * 0.9, 0, Math.PI, 0);
        g.closePath();
        g.fillStyle = mix('#a98a55', wall, 0.3);
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = lw;
        g.stroke();
      }
    } else if (era >= 9 && (hh > 22 || k > 3)) {
      // Glass that leans, terraces that grow, and domes over the rest
      const pane = ['#bfe0dc', '#9fc9d0', '#dfeae4', '#8fb7c6', '#cfe3cf', '#e9e4d2'][k];
      const gl = look ? mix(pane, css(look.wall), 0.7) : pane;
      const form = (look && k !== 5 ? TALL_OF[look.genes.tower] : undefined) ?? k % 3;
      const f = back ? mix(gl, sky, 0.4) : gl;
      const mid = x + w / 2;
      if (hh < 24) {
        g.beginPath();
        g.ellipse(mid, y, w * 0.8, hh * 0.7, 0, Math.PI, 0);
        g.closePath();
        g.fillStyle = f;
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = lw;
        g.stroke();
        g.lineWidth = 0.4;
        for (const q of [-0.45, 0, 0.45]) {
          g.beginPath();
          g.moveTo(mid + q * w, y);
          g.quadraticCurveTo(mid + q * w * 0.7, y - hh * 0.5, mid, y - hh * 0.7);
          g.stroke();
        }
        return;
      }
      const H = hh * (era > 9 ? 1.5 : 1.25);
      const top = y - H;
      if (form === 0) {
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + w * 0.1, y - H * 0.5, x + w * 0.32, y - H * 0.8, mid, top);
        g.bezierCurveTo(x + w * 0.68, y - H * 0.8, x + w * 0.9, y - H * 0.5, x + w, y);
        g.closePath();
      } else if (form === 1) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + w * 0.12, top + w * 0.8);
        g.quadraticCurveTo(x + w * 0.2, top, x + w, top + w * 0.2);
        g.lineTo(x + w * 0.9, y);
        g.closePath();
      } else {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, top + w * 0.5);
        g.arc(mid, top + w * 0.5, w / 2, Math.PI, 0);
        g.lineTo(x + w, y);
        g.closePath();
      }
      g.fillStyle = f;
      g.fill();
      g.strokeStyle = INK;
      g.lineWidth = lw;
      g.stroke();
      g.save();
      g.clip();
      g.fillStyle = back ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.55)';
      for (let q = y - 6; q > top; q -= 7) g.fillRect(x, q, w, 1.3);
      g.fillStyle = 'rgba(22,49,59,.16)';
      g.fillRect(x + w * 0.66, top, w * 0.4, H);
      if (k > 2) {
        for (let q = 1; q < 4; q++) {
          g.fillStyle = '#6f9a5c';
          g.fillRect(x, y - (H * q) / 4.2, w, 3.4);
        }
      }
      g.restore();
      if (form === 0) {
        g.beginPath();
        g.moveTo(mid, top);
        g.lineTo(mid, top - 9);
        g.stroke();
        disc(mid, top - 9, 1.3, '#f0c04a');
      }
      return;
    } else {
      box(x, t, w, hh, wall, lw);
      g.fillStyle = lit ? '#f0c04a' : mix(wall, INK, 0.55);
      for (let yy = t + 4; yy < y - 4; yy += 6) {
        for (let xx = x + 2.5; xx < x + w - 2.5; xx += 4.6) {
          if (R() < (back ? 0.4 : 0.6)) g.fillRect(xx, yy, 1.8, 2.8);
        }
      }
      if (hh > 44 && era >= 7) {
        box(x + w * 0.2, t - 4, w * 0.6, 4, wall, lw);
      } else {
        switch (shape) {
          case 0:
            poly([x - 1.5, t, x + w / 2, t - w * 0.55, x + w + 1.5, t], rf, INK, lw);
            break;
          case 1:
            poly(
              [x - 1.5, t, x + w * 0.2, t - w * 0.42, x + w * 0.8, t - w * 0.42, x + w + 1.5, t],
              rf,
              INK,
              lw,
            );
            break;
          case 2:
            g.beginPath();
            g.ellipse(x + w / 2, t, w * 0.42, w * 0.46, 0, Math.PI, 0);
            g.closePath();
            g.fillStyle = rf;
            g.fill();
            g.strokeStyle = INK;
            g.lineWidth = lw;
            g.stroke();
            break;
          case 3:
            box(x - 1.2, t - 2.6, w + 2.4, 2.6, rf, lw);
            if (k > 3) box(x + w * 0.2, t - 7, w * 0.4, 4.4, wall, lw);
            break;
          case 4:
            for (let q = 0; q < (k > 3 ? 2 : 1); q++) {
              const ty = t - q * w * 0.4;
              const ww = w * (1 - q * 0.35);
              const xx = x + (w - ww) / 2;
              g.beginPath();
              g.moveTo(xx - 3, ty - 1.5);
              g.quadraticCurveTo(xx + ww * 0.25, ty - 1, xx + ww / 2, ty - ww * 0.42);
              g.quadraticCurveTo(xx + ww * 0.75, ty - 1, xx + ww + 3, ty - 1.5);
              g.closePath();
              g.fillStyle = rf;
              g.fill();
              g.strokeStyle = INK;
              g.lineWidth = lw;
              g.stroke();
            }
            break;
          default:
            poly([x, t, x + w / 2, t - w * 1.05, x + w, t], rf, INK, lw);
        }
      }
    }
    if (era === 6 && k === 0 && !back) {
      box(x + w * 0.7, t - 14, 3, 16, '#8d5a4a', 0.7);
      g.fillStyle = 'rgba(70,80,84,.35)';
      for (let q = 0; q < 4; q++) {
        g.beginPath();
        g.arc(x + w * 0.7 + 3 + q * 4, t - 17 - q * 4, 2.4 + q * 1.3, 0, 7);
        g.fill();
      }
    }
  };
  const grow = 1.62 - 0.5 * big;
  const row = (y: number, n: number, sc: number, back: boolean) => {
    sc *= grow;
    for (let k = 0; k < n; k++) {
      const u = n < 2 ? 0 : (k / (n - 1)) * 2 - 1;
      const x = VW / 2 + u * half * (back ? 0.82 : 1) + (R() - 0.5) * 8;
      const cen = 1 - u * u;
      const tall =
        era >= 7
          ? 14 + cen * 52 * big * (0.5 + R() * 0.8)
          : era >= 5
            ? 12 + cen * 20 * (0.5 + R() * 0.6)
            : era
              ? 9 + cen * 13 * (0.4 + R() * 0.8)
              : 9 + R() * 3;
      house(x - 6 * sc, y, (9 + R() * 7) * sc, tall * sc, back);
    }
  };
  const n = Math.round(4 + big * 20);
  const base = v.sea ? 130 : 132;
  row(base - 7, Math.round(n * 0.8), 1, true);
  const work = (x: number, y: number, kind: string, s: number, col: string, gone: boolean) => {
    const f = gone ? mix(col, '#9aa79a', 0.6) : col;
    if (gone) {
      poly(
        [
          x - 13 * s,
          y,
          x - 13 * s,
          y - 12 * s,
          x - 6 * s,
          y - 20 * s,
          x - 2 * s,
          y - 9 * s,
          x + 5 * s,
          y - 14 * s,
          x + 12 * s,
          y - 5 * s,
          x + 12 * s,
          y,
        ],
        f,
      );
      return;
    }
    if (kind === 'temple') {
      if (shape === 3 || shape === 5) {
        for (let q = 0; q < 5; q++) {
          box(
            x - (18 - q * 3.6) * s,
            y - (q + 1) * 7 * s,
            (36 - q * 7.2) * s,
            7 * s,
            q & 1 ? mix(f, '#ffffff', 0.25) : f,
          );
        }
        box(x - 3 * s, y - 42 * s, 6 * s, 7 * s, css(v.faith < 0 ? 0xeadfc8 : v.faith));
      } else if (shape === 4) {
        for (let q = 0; q < 4; q++) {
          box(x - (11 - q * 2) * s, y - (q + 1) * 10 * s, (22 - q * 4) * s, 10 * s, f);
          poly(
            [
              x - (16 - q * 2.4) * s,
              y - (q + 1) * 10 * s,
              x,
              y - (q + 1) * 10 * s - 6 * s,
              x + (16 - q * 2.4) * s,
              y - (q + 1) * 10 * s,
            ],
            css(v.faith < 0 ? 0xa8324a : v.faith),
          );
        }
      } else {
        box(x - 16 * s, y - 20 * s, 32 * s, 20 * s, f);
        g.beginPath();
        g.arc(x, y - 20 * s, 12 * s, Math.PI, 0);
        g.closePath();
        g.fillStyle = css(v.faith < 0 ? 0xd9a322 : v.faith);
        g.fill();
        g.strokeStyle = INK;
        g.lineWidth = 0.9;
        g.stroke();
        box(x - 0.8, y - 39 * s, 1.6, 8 * s, f, 0.6);
        for (const q of [-1, 1]) {
          box(x + q * 19 * s - 2 * s, y - 33 * s, 4 * s, 33 * s, f);
          poly(
            [
              x + q * 19 * s - 3 * s,
              y - 33 * s,
              x + q * 19 * s,
              y - 40 * s,
              x + q * 19 * s + 3 * s,
              y - 33 * s,
            ],
            css(v.faith < 0 ? 0xd9a322 : v.faith),
          );
        }
      }
    } else if (kind === 'learning') {
      box(x - 15 * s, y - 24 * s, 30 * s, 24 * s, f);
      for (let q = -2; q <= 2; q++) box(x + q * 6 * s - 1.2 * s, y - 20 * s, 2.4 * s, 20 * s, '#f5efe0', 0.6);
      poly([x - 18 * s, y - 24 * s, x, y - 35 * s, x + 18 * s, y - 24 * s], mix(f, '#ffffff', 0.35));
    } else if (kind === 'garden') {
      for (let q = 0; q < 4; q++) {
        const w = (36 - q * 8) * s;
        box(x - w / 2, y - (q + 1) * 8 * s, w, 8 * s, f);
        for (let t = 0; t < 5 - q; t++) {
          disc(x - w / 2 + (t + 0.5) * (w / (5 - q)), y - (q + 1) * 8 * s - 1.5, 3.4 * s, '#5c8a4c');
        }
      }
    } else if (kind === 'harbour') {
      poly([x - 7 * s, y, x - 4 * s, y - 40 * s, x + 4 * s, y - 40 * s, x + 7 * s, y], f);
      box(x - 5.5 * s, y - 47 * s, 11 * s, 7 * s, '#f0c04a');
      poly([x - 6.5 * s, y - 47 * s, x, y - 54 * s, x + 6.5 * s, y - 47 * s], '#a8324a');
      g.fillStyle = 'rgba(240,192,74,.28)';
      g.beginPath();
      g.moveTo(x, y - 44 * s);
      g.lineTo(x + 90, y - 58 * s);
      g.lineTo(x + 90, y - 30 * s);
      g.fill();
    } else {
      box(x - 9 * s, y - 9 * s, 18 * s, 9 * s, mix(f, INK, 0.15));
      poly(
        [
          x - 5 * s,
          y - 9 * s,
          x - 3 * s,
          y - 46 * s,
          x,
          y - 52 * s,
          x + 3 * s,
          y - 46 * s,
          x + 5 * s,
          y - 9 * s,
        ],
        f,
      );
    }
  };
  const ws = v.wonders.slice(-4);
  ws.forEach((q, k) => {
    const u = ws.length < 2 ? 0.12 : (k / (ws.length - 1)) * 1.5 - 0.75;
    work(
      VW / 2 + u * half * 0.8,
      base - 5,
      q.kind,
      1.05 + (era >= 7 ? 0.35 : 0.2) * grow + big * 0.25,
      ['#e3bd5c', '#dfc9a0', '#d8b48a', '#e8d6ae'][k],
      q.gone || v.dead,
    );
  });
  if (v.cap && !v.dead && era > 0) {
    const x = VW / 2 - (ws.length ? 20 : 0);
    const t = 30 + big * 12;
    box(x - 13, base - t, 26, t, L.wall[0]);
    for (const q of [-1, 1]) {
      box(x + q * 13 - 4, base - t - 9, 8, t + 9, L.wall[1]);
      poly(
        [x + q * 13 - 5.5, base - t - 9, x + q * 13, base - t - 19, x + q * 13 + 5.5, base - t - 9],
        roof(1),
      );
    }
    g.strokeStyle = INK;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, base - t);
    g.lineTo(x, base - t - 24);
    g.stroke();
    poly([x, base - t - 24, x + 15, base - t - 20, x, base - t - 14], css(v.color));
  }
  // Ships that leave, and later a thread that people simply ride up.
  if (era >= 9 && !v.dead && !v.siege && v.pop > 50) {
    const x = VW * (v.seed & 1 ? 0.86 : 0.13);
    const dir = v.seed & 1 ? -1 : 1;
    if (era > 9) {
      g.strokeStyle = INK;
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(x, base);
      g.lineTo(x + dir * 7, 0);
      g.stroke();
      g.strokeStyle = '#f5f7f5';
      g.lineWidth = 0.6;
      g.stroke();
      for (const q of [0.3, 0.62, 0.85]) {
        const cx = x + dir * 7 * q;
        const cy = base * (1 - q);
        poly(
          [cx - 3, cy - 4, cx + 3, cy - 4, cx + 3, cy + 4, cx - 3, cy + 4],
          q > 0.5 ? '#f0c04a' : css(v.color),
        );
      }
      poly([x - 15, base, x - 5, base - 13, x + 5, base - 13, x + 15, base], '#cfd9d6');
    } else {
      g.fillStyle = 'rgba(255,255,255,.7)';
      for (let q = 0; q < 11; q++) {
        g.beginPath();
        g.arc(x + dir * q * q * 0.16, base - q * 7.6, 5.5 - q * 0.38, 0, 7);
        g.fill();
      }
      const rx = x + dir * 21;
      const ry = base - 92;
      g.save();
      g.translate(rx, ry);
      g.rotate(dir * 0.4);
      poly([-3, 9, -3, -4, 0, -11, 3, -4, 3, 9], '#f5f7f5');
      poly([-3, 9, -6, 12, -3, 3], '#a8324a');
      poly([3, 9, 6, 12, 3, 3], '#a8324a');
      g.restore();
      box(x - 9, base - 24, 3, 24, '#8d9a9c', 0.7);
    }
  }
  row(base, n, 1.08, false);
  if (v.walls && era < 6) {
    const x0 = VW / 2 - half - 12;
    const x1 = VW / 2 + half + 12;
    const f = v.dead ? '#a9afa2' : mix(L.wall[2], '#8d8a80', 0.35);
    const y = base - 1;
    if (v.dead) {
      for (let x = x0; x < x1; x += 26) {
        if (R() < 0.6) {
          poly([x, y + 9, x + 2, y - 1, x + 9, y + 2, x + 15, y - 3 + R() * 6, x + 20, y + 9], f);
        }
      }
    } else {
      box(x0, y, x1 - x0, 9, f);
      g.fillStyle = f;
      for (let x = x0; x < x1 - 3; x += 6) box(x, y - 3, 3.4, 3.4, f, 0.6);
      for (let x = x0; x <= x1 + 1; x += (x1 - x0) / 5) {
        box(x - 5, y - 9, 10, 18, mix(f, '#ffffff', 0.15));
        g.strokeStyle = INK;
        g.beginPath();
        g.moveTo(x, y - 9);
        g.lineTo(x, y - 20);
        g.stroke();
        poly([x, y - 20, x + 8, y - 17.5, x, y - 14.5], css(v.color), INK, 0.7);
      }
      g.fillStyle = '#3a2f28';
      g.beginPath();
      g.arc(VW / 2 + 16, y + 9, 5, Math.PI, 0);
      g.fill();
    }
  }
  if (v.sea || v.river) {
    const y0 = v.sea ? base + 12 : base + 16;
    g.fillStyle = v.sea ? '#5f93a3' : '#7fabb5';
    g.beginPath();
    if (v.sea) {
      g.moveTo(0, y0 + 5);
      g.quadraticCurveTo(VW / 2, y0 - 4, VW, y0 + 5);
      g.lineTo(VW, VH);
      g.lineTo(0, VH);
    } else {
      g.moveTo(0, y0 + 4);
      g.bezierCurveTo(90, y0 - 6, 200, y0 + 14, VW, y0 + 1);
      g.lineTo(VW, y0 + 13);
      g.bezierCurveTo(200, y0 + 27, 90, y0 + 6, 0, y0 + 17);
    }
    g.fill();
    g.strokeStyle = 'rgba(238,243,239,.6)';
    g.lineWidth = 1;
    for (let k = 0; k < (v.sea ? 16 : 6); k++) {
      const x = R() * VW;
      const y = y0 + 6 + R() * (v.sea ? 24 : 4);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 4, y - 2, x + 8, y);
      g.stroke();
    }
    if (!v.dead && !v.plague) {
      for (let k = 0; k < (v.sea ? 1 + Math.round(big * 4) : big > 0.4 ? 1 : 0); k++) {
        const x = 24 + R() * (VW - 60);
        const y = v.sea ? y0 + 10 + R() * 18 : y0 + 9;
        const s = v.sea ? 0.8 + (y - y0) / 40 : 0.7;
        poly(
          [x - 11 * s, y - 3 * s, x + 11 * s, y - 3 * s, x + 7 * s, y + 2 * s, x - 7 * s, y + 2 * s],
          era >= 6 ? '#3d4f57' : '#7a5236',
        );
        if (era >= 6) {
          box(x - 4 * s, y - 7 * s, 8 * s, 4 * s, '#e9e2d0', 0.7);
          box(x - 1.5 * s, y - 13 * s, 3 * s, 6 * s, '#a8324a', 0.7);
        } else if (v.sail) {
          g.strokeStyle = INK;
          g.lineWidth = 0.8;
          for (const q of v.sail > 1 ? [-4, 4] : [0]) {
            g.beginPath();
            g.moveTo(x + q * s, y - 3 * s);
            g.lineTo(x + q * s, y - 18 * s);
            g.stroke();
            poly(
              [x + q * s, y - 17 * s, x + (q + 8) * s, y - 10 * s, x + q * s, y - 5 * s],
              k & 1 ? '#f5efe0' : css(v.color),
              INK,
              0.7,
            );
          }
        }
      }
    }
  }
  if (!v.sea) {
    g.save();
    g.globalAlpha = v.dead ? 0.35 : 1;
    const y0 = v.river ? 162 : 152;
    for (let k = 0; k < 9; k++) {
      const x = k * 42 - 14 + R() * 8;
      const y = y0 + (v.river ? 0 : (k % 2) * 9);
      const f = v.dead
        ? L.near
        : [L.soil, mix(L.soil, '#d9b548', 0.45), mix(L.soil, '#7d9f58', 0.45)][Math.floor(R() * 3)];
      poly([x, y + 9, x + 9, y, x + 42, y, x + 35, y + 9], f, mix(f, INK, 0.35), 0.7);
      g.strokeStyle = mix(f, INK, 0.22);
      g.lineWidth = 0.6;
      for (let q = 1; q < 6; q++) {
        g.beginPath();
        g.moveTo(x + q * 6, y + 9);
        g.lineTo(x + 9 + q * 5.6, y);
        g.stroke();
      }
    }
    g.restore();
  }
  if (v.dead && !v.sunk) {
    for (let k = 0; k < 9; k++) tree(VW / 2 + (R() - 0.5) * half * 2, base + 2 + R() * 4, 12 + R() * 12);
  }
  if (v.siege && !v.dead) {
    for (let k = 0; k < 9; k++) {
      const x = 14 + k * 38 + R() * 10;
      const y = 160 + R() * 6;
      poly([x - 9, y, x, y - 12, x + 9, y], '#f1e6cf');
      g.strokeStyle = INK;
      g.beginPath();
      g.moveTo(x, y - 12);
      g.lineTo(x, y - 18);
      g.stroke();
      poly([x, y - 18, x + 6, y - 16, x, y - 14], '#a8324a', INK, 0.6);
    }
    for (let k = 0; k < 4; k++) {
      const x = VW / 2 + (R() - 0.5) * half * 1.5;
      const y = base - 14 - R() * 8;
      g.fillStyle = 'rgba(60,52,50,.4)';
      for (let q = 0; q < 6; q++) {
        g.beginPath();
        g.arc(x + q * 5, y - 6 - q * 8, 3.5 + q * 2, 0, 7);
        g.fill();
      }
      poly([x - 4, y, x - 2, y - 8, x, y - 4, x + 2, y - 11, x + 5, y], '#d9702f', '', 0);
    }
  }
  if (v.plague && !v.dead) {
    for (let k = 0; k < 6; k++) {
      const x = VW / 2 + (k / 5 - 0.5) * half * 1.8;
      const y = base - 16;
      g.strokeStyle = INK;
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y - 14);
      g.stroke();
      poly([x, y - 14, x + 8, y - 12, x + 7, y - 6, x, y - 7], '#2a2f33', '', 0);
    }
  }
  g.strokeStyle = INK;
  g.lineWidth = 0.9;
  if (era > 9 && !v.dead) {
    for (let k = 0; k < 6; k++) {
      const x = 50 + R() * 240;
      const y = 40 + R() * 40;
      g.beginPath();
      g.ellipse(x, y, 4.6, 1.7, 0, 0, 7);
      g.fillStyle = k & 1 ? '#f5f7f5' : css(v.color);
      g.fill();
      g.stroke();
    }
  }
  if (v.sunk) {
    flood(g, R, VW, VH);
    return;
  }
  if (!v.siege) {
    for (let k = 0; k < 5; k++) {
      const x = 60 + R() * 220;
      const y = 22 + R() * 34;
      g.beginPath();
      g.moveTo(x - 4, y - 1.5);
      g.quadraticCurveTo(x - 2, y - 3, x, y);
      g.quadraticCurveTo(x + 2, y - 3, x + 4, y - 1.5);
      g.stroke();
    }
  }
}
/** The sea over a drowned town: green water, light from above, weed on the walls and fish in the streets. */
function flood(g: CanvasRenderingContext2D, R: () => number, wide: number, high: number) {
  const water = g.createLinearGradient(0, 0, 0, high);
  water.addColorStop(0, 'rgba(120,186,186,.55)');
  water.addColorStop(1, 'rgba(22,72,88,.8)');
  g.fillStyle = water;
  g.fillRect(0, 0, wide, high);
  for (let k = 0; k < 6; k++) {
    const x = R() * wide;
    const w = 8 + R() * 18;
    g.fillStyle = 'rgba(230,250,240,.09)';
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + w, 0);
    g.lineTo(x + w * 2.2 - 50, high);
    g.lineTo(x - 50, high);
    g.fill();
  }
  g.lineWidth = 1.6;
  for (let k = 0; k < 16; k++) {
    const x = R() * wide;
    const tall = 14 + R() * 30;
    g.strokeStyle = k % 2 ? 'rgba(38,92,72,.9)' : 'rgba(64,118,78,.8)';
    g.beginPath();
    g.moveTo(x, high);
    g.bezierCurveTo(x - 7, high - tall * 0.3, x + 8, high - tall * 0.6, x + (R() - 0.5) * 8, high - tall);
    g.stroke();
  }
  for (let k = 0; k < 11; k++) {
    const x = R() * wide;
    const y = 30 + R() * (high - 60);
    const size = 3 + R() * 4;
    const way = R() < 0.5 ? 1 : -1;
    g.fillStyle = k % 4 ? 'rgba(214,232,222,.85)' : 'rgba(226,150,84,.9)';
    g.beginPath();
    g.ellipse(x, y, size, size * 0.42, 0, 0, 7);
    g.moveTo(x - way * size * 0.7, y);
    g.lineTo(x - way * size * 1.7, y - size * 0.5);
    g.lineTo(x - way * size * 1.7, y + size * 0.5);
    g.fill();
  }
}
/** One plain sentence on what the picture shows, for the caption and for anyone who cannot see it. */
export function cityWords(v: CityView): string {
  if (v.sunk) return 'Fish go in and out of the windows, and light comes down through the green water';
  if (v.dead) return 'Trees grow through the roofs, and nobody comes to cut them';
  const size =
    v.pop > 1500
      ? 'A vast city'
      : v.pop > 250
        ? 'A great city'
        : v.pop > 50
          ? 'A busy city'
          : v.pop > 12
            ? 'A walled town'
            : 'A small town';
  const old = [
    'of thatch and mud',
    'of clay and timber',
    'of timber and stone',
    'of brick and stone',
    'of narrow stone streets',
    'of tall stone houses',
    'of brick and chimney smoke',
    'of glass and electric light',
    'of towers that never go dark',
    'of glass and gardens, with ships leaving for the sky',
    'of spires, at the foot of a road into the sky',
  ];
  // What stands there is said as it is. Only what the tools of the time add to it goes by the age.
  const light = [
    '',
    '',
    '',
    '',
    '',
    '',
    ' and chimney smoke',
    ' and electric light',
    ', and never dark',
    ', with ships leaving for the sky',
    ', at the foot of a road into the sky',
  ];
  const age = Math.min(10, v.era);
  const built = v.look ? `of ${STUFF[v.look.stuff].name}${light[age]}` : old[age];
  const where = v.sea
    ? 'by the sea'
    : v.river
      ? 'on a river'
      : v.biome === 11
        ? 'in the mountains'
        : v.biome === 8
          ? 'at the edge of the sand'
          : v.biome === 10
            ? 'deep in the forest'
            : 'among its fields';
  return `${(v.walls && v.era < 6) || size !== 'A walled town' ? size : 'A town'} ${built}, ${where}${v.siege ? '. An army is camped outside' : v.plague ? '. Black flags hang from the doors' : v.golden ? ', in its golden age' : ''}`;
}
