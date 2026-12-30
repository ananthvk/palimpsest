// What a scene turns into on wood, wool, glass or bare rock. Each surface takes the finished scene as pixels and makes it
// again the way the stuff allows.
import type { Shown } from '../../game/art';
import { css, dice, mix, type G } from './scene';

export interface Pix {
  data: Uint8ClampedArray;
  w: number;
  h: number;
}
const at = (p: Pix, x: number, y: number) => {
  const i = (Math.min(p.h - 1, Math.max(0, y | 0)) * p.w + Math.min(p.w - 1, Math.max(0, x | 0))) * 4;
  return (p.data[i] << 16) | (p.data[i + 1] << 8) | p.data[i + 2];
};
const far = (a: number, b: number) => {
  const [r, g, l] = [
    ((a >> 16) & 255) - ((b >> 16) & 255),
    ((a >> 8) & 255) - ((b >> 8) & 255),
    (a & 255) - (b & 255),
  ];
  return r * r + g * g * 1.6 + l * l;
};
/** The nearest colour the school has in its pots. */
export function pots(p: Pix, hues: number[], share: number) {
  const seen = new Map<number, number>();
  const all = [...hues, mix(hues[0], 0xffffff, 0.5), mix(hues[2], hues[1], 0.4), mix(hues[3], hues[0], 0.5)];
  for (let i = 0; i < p.data.length; i += 4) {
    const c = (p.data[i] << 16) | (p.data[i + 1] << 8) | p.data[i + 2];
    const k = c & 0xf8f8f8;
    let b = seen.get(k);
    if (b === undefined) {
      b = all.reduce((x, y) => (far(y, c) < far(x, c) ? y : x));
      seen.set(k, b);
    }
    const o = mix(c, b, share);
    p.data[i] = o >> 16;
    p.data[i + 1] = (o >> 8) & 255;
    p.data[i + 2] = o & 255;
  }
}
const lum = (c: number) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
/** Cuts a picture into one stuff: light comes from the upper left, and every edge throws a shadow. */
export function carve(p: Pix, stuff: number, depth: number, seed: number) {
  const r = dice(seed);
  const old = { ...p, data: p.data.slice() };
  for (let y = 0; y < p.h; y++) {
    for (let x = 0; x < p.w; x++) {
      const i = (y * p.w + x) * 4;
      if (!old.data[i + 3]) continue;
      const here = lum(at(old, x, y));
      const edge = lum(at(old, x + 2, y + 2)) - lum(at(old, x - 2, y - 2));
      const side = (x / p.w - 0.5) * 0.35;
      const v = Math.max(
        0,
        Math.min(1, 0.56 + here * 0.3 + edge * depth - side * depth + (r() - 0.5) * 0.05),
      );
      const c = v < 0.6 ? mix(0x1c1712, stuff, v / 0.6) : mix(stuff, 0xfffdf2, (v - 0.6) * 1.5);
      p.data[i] = c >> 16;
      p.data[i + 1] = (c >> 8) & 255;
      p.data[i + 2] = c & 255;
    }
  }
}
type Make = (g: G, p: Pix, d: Shown, W: number, H: number, r: () => number) => void;
/** Runs over a grid with a step and gives the colour under each point. */
function grid(
  p: Pix,
  W: number,
  H: number,
  s: number,
  f: (x: number, y: number, c: number, i: number, j: number) => void,
) {
  for (let j = 0; j * s < H; j++) {
    for (let i = 0; i * s < W; i++) {
      f(i * s, j * s, at(p, ((i + 0.5) * s * p.w) / W, ((j + 0.5) * s * p.h) / H), i, j);
    }
  }
}
const put = (g: G, p: Pix, W: number, H: number) => {
  const c = document.createElement('canvas');
  c.width = p.w;
  c.height = p.h;
  c.getContext('2d')!.putImageData(new ImageData(p.data as Uint8ClampedArray<ArrayBuffer>, p.w, p.h), 0, 0);
  g.drawImage(c, 0, 0, W, H);
};
const frame = (g: G, W: number, H: number, c: number) => {
  g.lineWidth = 9;
  g.strokeStyle = css(c);
  g.strokeRect(4.5, 4.5, W - 9, H - 9);
  g.lineWidth = 1.5;
  g.strokeStyle = css(mix(c, 0xffffff, 0.45));
  g.strokeRect(8.5, 8.5, W - 17, H - 17);
};
/** By the hand of the school: strokes, dots, blocks or a smooth brush. */
function brush(g: G, p: Pix, d: Shown, W: number, H: number, r: () => number) {
  const line = d.manner.line;
  if (line === 'dots') {
    g.fillStyle = css(d.manner.hues[0]);
    g.fillRect(0, 0, W, H);
    grid(p, W, H, 4, (x, y, c, i, j) => {
      g.fillStyle = css(mix(c, i % 2 === j % 2 ? 0xffffff : 0x1c1712, r() * 0.22));
      g.beginPath();
      g.arc(x + (j % 2) * 2 + 1, y + 2, 1.5 + r() * 0.8, 0, 7);
      g.fill();
    });
  } else if (line === 'blocks') {
    grid(p, W, H, 9, (x, y, c, i, j) => {
      const e = at(p, ((x + 8) * p.w) / W, ((y + 8) * p.h) / H);
      g.fillStyle = css(c);
      g.fillRect(x, y, 9.5, 9.5);
      g.fillStyle = css(e);
      g.beginPath();
      g.moveTo(x + ((i + j) % 2 ? 0 : 9.5), y + 9.5);
      g.lineTo(x + 9.5, y + ((i + j) % 2 ? 9.5 : 0));
      g.lineTo(x + 9.5, y + 9.5);
      g.lineTo(x, y + 9.5);
      g.fill();
    });
  } else if (line === 'brush') {
    put(g, p, W, H);
    g.lineCap = 'round';
    for (let i = 0; i < 2600; i++) {
      const [x, y] = [r() * W, r() * H];
      const [px, py] = [(x * p.w) / W, (y * p.h) / H];
      const c = at(p, px, py);
      const gx = lum(at(p, px + 3, py)) - lum(at(p, px - 3, py));
      const gy = lum(at(p, px, py + 3)) - lum(at(p, px, py - 3));
      const a =
        Math.abs(gx) + Math.abs(gy) > 0.05 ? Math.atan2(gx, -gy) : Math.sin(x * 0.02 + d.seed) + y * 0.01;
      g.strokeStyle = css(mix(c, r() < 0.5 ? 0xffffff : 0x1c1712, r() * 0.16), 0.85);
      g.lineWidth = 1.5 + r() * 2.5;
      g.beginPath();
      g.moveTo(x - Math.cos(a) * 5, y - Math.sin(a) * 5);
      g.quadraticCurveTo(x + (r() - 0.5) * 3, y + (r() - 0.5) * 3, x + Math.cos(a) * 5, y + Math.sin(a) * 5);
      g.stroke();
    }
  } else {
    if (line === 'soft') g.filter = 'blur(.7px)';
    put(g, p, W, H);
    g.filter = 'none';
  }
}
const old = (g: G, W: number, H: number, r: () => number, n: number, c: number) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = css(c, 0.04 + r() * 0.1);
    g.beginPath();
    g.ellipse(r() * W, r() * H, r() * W * 0.12, r() * H * 0.08, r() * 3, 0, 7);
    g.fill();
  }
};
export const SURFACES: Record<Exclude<Shown['surface'], 'statue'>, Make> = {
  paint(g, p, d, W, H, r) {
    pots(p, d.manner.hues, d.manner.line === 'hard' ? 1 : 0.55);
    brush(g, p, d, W, H, r);
    if (d.framed) frame(g, W, H, mix(d.manner.hues[3], 0x5a3a1c, 0.5));
    else old(g, W, H, r, 26, 0xe9dfc4);
  },
  rock(g, p, d, W, H, r) {
    const wall = 0xb39a7c;
    g.fillStyle = css(wall);
    g.fillRect(0, 0, W, H);
    old(g, W, H, r, 90, 0x5a4634);
    old(g, W, H, r, 60, 0xe9dcc0);
    const back = d.manner.hues[0];
    grid(p, W, H, 1.6, (x, y, c) => {
      const k = Math.sqrt(far(c, back)) / 300;
      if (k < 0.2 || r() < 0.2) return;
      g.fillStyle = css(lum(c) < 0.35 ? 0x33261f : 0x9a4026, 0.35 + Math.min(0.5, k * 0.6));
      g.fillRect(x + r(), y + r(), 1.8, 1.8);
    });
  },
  sand(g, p, d, W, H, r) {
    pots(p, d.manner.hues, 0.8);
    grid(p, W, H, 1.5, (x, y, c) => {
      g.fillStyle = css(mix(c, r() < 0.5 ? 0xffffff : 0x3a302a, r() * 0.28));
      g.fillRect(x, y, 1.7, 1.7);
    });
  },
  relief(g, p, d, W, H) {
    carve(p, d.stuff, 1.6, d.seed);
    put(g, p, W, H);
    g.fillStyle = css(mix(d.stuff, 0x1c1712, 0.45), 0.5);
    for (let y = H / 3; y < H - 4; y += H / 3) g.fillRect(0, y, W, 1.2);
    for (let i = 1; i < 8; i++) g.fillRect((i * W) / 4 - (i % 2 ? W / 8 : 0), i % 2 ? 0 : H / 3, 1.2, H / 3);
  },
  cloth(g, p, d, W, H, r) {
    pots(p, d.manner.hues, 0.95);
    const low = H - 14;
    grid(p, W, low, 3, (x, y, c, i, j) => {
      g.fillStyle = css(mix(c, 0x1c1712, (i + j) % 2 ? 0.14 : 0));
      g.fillRect(x, y, 3.2, 3.2);
      g.fillStyle = css(mix(c, 0xffffff, 0.2), 0.7);
      g.fillRect(x + ((i + j) % 2 ? 0.4 : 1.4), y + 0.3, 1.2, 2.4);
    });
    for (const x of [0, W - 8]) {
      for (let y = 0; y < low; y += 8) {
        g.fillStyle = css(d.manner.hues[2 + ((y / 8) % 3)] ?? d.manner.hues[1]);
        g.fillRect(x, y, 8, 8);
      }
    }
    for (let x = 1; x < W; x += 4) {
      g.strokeStyle = css(d.manner.hues[x % 3 ? 3 : 2]);
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(x, low);
      g.lineTo(x + (r() - 0.5) * 4, low + 9 + r() * 5);
      g.stroke();
    }
  },
  tiles(g, p, d, W, H, r) {
    pots(p, d.manner.hues, 0.75);
    g.fillStyle = '#7d7466';
    g.fillRect(0, 0, W, H);
    grid(p, W, H, 5, (x, y, c) => {
      g.save();
      g.translate(x + 2.5, y + 2.5);
      g.rotate((r() - 0.5) * 0.35);
      g.fillStyle = css(mix(c, r() < 0.5 ? 0xffffff : 0x1c1712, r() * 0.2));
      const s = 3.9 + r() * 0.6;
      g.fillRect(-s / 2, -s / 2, s, s);
      g.restore();
    });
  },
  glass(g, p, d, W, H, r) {
    // Panes grow round scattered points. Where two meet runs a strip of lead.
    pots(p, d.manner.hues, 0.6);
    const s = 15;
    const [nx, ny] = [Math.ceil(W / s) + 1, Math.ceil(H / s) + 1];
    const pts = Array.from({ length: nx * ny }, (_, k) => [
      ((k % nx) + r()) * s,
      (Math.floor(k / nx) + r()) * s,
    ]);
    g.save();
    g.beginPath();
    g.moveTo(0, H);
    g.lineTo(0, H * 0.4);
    g.quadraticCurveTo(0, H * 0.12, W / 2, 0);
    g.quadraticCurveTo(W, H * 0.12, W, H * 0.4);
    g.lineTo(W, H);
    g.closePath();
    g.clip();
    const q = 1.5;
    for (let y = 0; y < H; y += q) {
      for (let x = 0; x < W; x += q) {
        const [ci, cj] = [Math.floor(x / s), Math.floor(y / s)];
        let [a, b, k] = [1e9, 1e9, 0];
        for (let j = -1; j <= 1; j++) {
          for (let i = -1; i <= 1; i++) {
            const n = (cj + j) * nx + ci + i;
            if (ci + i < 0 || ci + i >= nx || !pts[n]) continue;
            const e = (pts[n][0] - x) ** 2 + (pts[n][1] - y) ** 2;
            if (e < a) [b, a, k] = [a, e, n];
            else if (e < b) b = e;
          }
        }
        const c = at(p, (pts[k][0] * p.w) / W, (pts[k][1] * p.h) / H);
        const lead = Math.sqrt(b) - Math.sqrt(a) < 1.6;
        g.fillStyle = lead
          ? '#1b1d22'
          : css(mix(boost(c), 0xffffff, 0.22 * (1 - Math.min(1, Math.sqrt(a) / 9))));
        g.fillRect(x, y, q + 0.3, q + 0.3);
      }
    }
    g.lineWidth = 8;
    g.strokeStyle = '#8a8272';
    g.stroke();
    g.restore();
  },
  print(g, p, d, W, H, r) {
    g.fillStyle = '#efe6cf';
    g.fillRect(0, 0, W, H);
    old(g, W, H, r, 14, 0xa58a5a);
    const back = d.manner.hues[0];
    grid(p, W, H, 1, (x, y, c) => {
      const [px, py] = [(x * p.w) / W, (y * p.h) / H];
      const e =
        Math.abs(lum(at(p, px + 1.4, py)) - lum(at(p, px - 1.4, py))) +
        Math.abs(lum(at(p, px, py + 1.4)) - lum(at(p, px, py - 1.4)));
      const wash = Math.sqrt(far(c, back)) > 60 ? (1 - lum(c)) * 0.32 : 0;
      const v = Math.min(0.92, e * 2.4 + wash);
      if (v < 0.05) return;
      g.fillStyle = `rgba(28,26,34,${v})`;
      g.fillRect(x, y, 1.1, 1.1);
    });
    const s = H * 0.09;
    g.fillStyle = css(0xb03a2a);
    g.fillRect(W - s * 1.6, H - s * 1.6, s, s);
  },
  photo(g, p, _d, W, H, r) {
    for (let i = 0; i < p.data.length; i += 4) {
      const v = lum((p.data[i] << 16) | (p.data[i + 1] << 8) | p.data[i + 2]) + (r() - 0.5) * 0.12;
      const c = mix(0x2a1e14, 0xf1e6cf, Math.max(0, Math.min(1, v)));
      p.data[i] = c >> 16;
      p.data[i + 1] = (c >> 8) & 255;
      p.data[i + 2] = c & 255;
    }
    put(g, p, W, H);
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.65);
    v.addColorStop(0, 'rgba(20,12,6,0)');
    v.addColorStop(1, 'rgba(20,12,6,.55)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    g.lineWidth = 12;
    g.strokeStyle = '#f4eedd';
    g.strokeRect(6, 6, W - 12, H - 12);
  },
  screen(g, p, d, W, H) {
    grid(p, W, H, 4, (x, y, c, i, j) => {
      const k = boost(c);
      g.fillStyle = css(mix(k, d.manner.hues[2], (i + j) % 2 ? 0.14 : 0));
      g.fillRect(x, y, 4.2, 4.2);
    });
    g.fillStyle = 'rgba(10,20,30,.13)';
    for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
  },
  light(g, p, d, W, H, r) {
    g.fillStyle = '#0e1626';
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    const back = d.manner.hues[0];
    grid(p, W, H, 3, (x, y, c) => {
      const k = Math.sqrt(far(c, back)) / 260;
      if (k < 0.14) return;
      g.fillStyle = css(boost(mix(c, 0x9fdcff, 0.25)), Math.min(0.7, k));
      g.beginPath();
      g.arc(x + r() * 2, y + r() * 2, 1 + r() * 2, 0, 7);
      g.fill();
      if (r() < 0.05) {
        g.fillStyle = css(0xcfeeff, 0.35);
        g.beginPath();
        g.arc(x, y - r() * 14, 1.2, 0, 7);
        g.fill();
      }
    });
    g.globalCompositeOperation = 'source-over';
  },
  skin(g, p, d, W, H) {
    // On a back, from the neck to the belt.
    const tone = d.skin;
    g.fillStyle = css(mix(d.manner.hues[0], 0xffffff, 0.4));
    g.fillRect(0, 0, W, H);
    g.beginPath();
    g.moveTo(W * 0.42, 0);
    g.quadraticCurveTo(W * 0.42, H * 0.14, W * 0.16, H * 0.18);
    g.quadraticCurveTo(W * 0.05, H * 0.24, W * 0.1, H);
    g.lineTo(W * 0.9, H);
    g.quadraticCurveTo(W * 0.95, H * 0.24, W * 0.84, H * 0.18);
    g.quadraticCurveTo(W * 0.58, H * 0.14, W * 0.58, 0);
    g.closePath();
    g.fillStyle = css(tone);
    g.fill();
    const back = d.manner.hues[0];
    const [w, h] = [W * 0.56, H * 0.66];
    grid(p, w, h, 1.4, (x, y, c) => {
      const k = Math.sqrt(far(c, back)) / 260;
      if (k < 0.16) return;
      g.fillStyle = css(mix(c, 0x24304a, 0.55), Math.min(0.75, k));
      g.fillRect(W * 0.22 + x, H * 0.25 + y, 1.5, 1.5);
    });
  },
  pot(g, p, d, W, H) {
    const c = W / 2;
    const clay = mix(d.stuff, d.manner.hues[2], 0.25);
    const shape = () => {
      g.beginPath();
      g.moveTo(c - H * 0.17, H * 0.05);
      g.quadraticCurveTo(c - H * 0.1, H * 0.16, c - H * 0.14, H * 0.22);
      g.quadraticCurveTo(c - H * 0.52, H * 0.42, c - H * 0.36, H * 0.7);
      g.quadraticCurveTo(c - H * 0.26, H * 0.9, c - H * 0.16, H * 0.96);
      g.lineTo(c + H * 0.16, H * 0.96);
      g.quadraticCurveTo(c + H * 0.26, H * 0.9, c + H * 0.36, H * 0.7);
      g.quadraticCurveTo(c + H * 0.52, H * 0.42, c + H * 0.14, H * 0.22);
      g.quadraticCurveTo(c + H * 0.1, H * 0.16, c + H * 0.17, H * 0.05);
      g.closePath();
    };
    g.save();
    shape();
    g.clip();
    g.fillStyle = css(clay);
    g.fillRect(0, 0, W, H);
    pots(p, d.manner.hues, 0.9);
    g.save();
    g.beginPath();
    g.rect(0, H * 0.33, W, H * 0.38);
    g.clip();
    g.translate(c - H * 0.46, H * 0.33);
    put(g, p, H * 0.92, H * 0.38);
    g.restore();
    const hues = d.manner.hues;
    [0.12, 0.24, 0.29, 0.73, 0.79, 0.88].forEach((y, i) => {
      g.fillStyle = css(hues[1 + (i % (hues.length - 1))]);
      if (i % 2) for (let x = 0; x < W; x += 9) g.fillRect(x, H * y, 5, H * 0.03);
      else g.fillRect(0, H * y, W, H * 0.025);
    });
    const v = g.createLinearGradient(c - H * 0.45, 0, c + H * 0.45, 0);
    v.addColorStop(0, 'rgba(20,12,6,.45)');
    v.addColorStop(0.35, 'rgba(255,250,230,.22)');
    v.addColorStop(1, 'rgba(20,12,6,.5)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);
    g.restore();
  },
};
/** The same colour with more of itself in it. */
function boost(c: number) {
  const l = lum(c) * 255;
  const q = (s: number) => Math.max(0, Math.min(255, Math.round(l + (((c >> s) & 255) - l) * 1.55)));
  return (q(16) << 16) | (q(8) << 8) | q(0);
}
