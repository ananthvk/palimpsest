// Draws a legendary thing: its shape from the kind of thing it is, its proportions and ornament from its own seed, its
// colours from the metal and the people who made it.
import type { RelicShown } from '../game/relics';
import type { FormKey } from '../sim/relics/forms';
import { css, dice, mix, type G } from './art/scene';

interface Brush {
  g: G;
  /** Chance, always the same for one thing. */ r: () => number;
  metal: number;
  dark: number;
  light: number;
  grip: number;
  gem: number | null;
}
type Pt = [number, number];
const LINE = 0x2a241d;
/** A shape with an outline, lit from the upper left. */
function shape(b: Brush, f: (g: G) => void, color = b.metal, wide = 1.4) {
  const { g } = b;
  g.beginPath();
  f(g);
  const s = g.createLinearGradient(-60, -120, 60, 120);
  s.addColorStop(0, css(mix(color, 0xffffff, 0.4)));
  s.addColorStop(0.45, css(color));
  s.addColorStop(1, css(mix(color, 0x101018, 0.35)));
  g.fillStyle = s;
  g.fill();
  g.strokeStyle = css(LINE);
  g.lineWidth = wide;
  g.stroke();
}
const poly = (a: Pt[]) => (g: G) => {
  a.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
};
/** The same points on both sides of the middle. */
const both = (a: Pt[]): Pt[] => [...a, ...[...a].reverse().map(([x, y]) => [-x, y] as Pt)];
const disc = (x: number, y: number, r: number) => (g: G) => {
  g.moveTo(x + r, y);
  g.arc(x, y, r, 0, 7);
};
function stone(b: Brush, x: number, y: number, r: number) {
  if (b.gem === null) return shape(b, disc(x, y, r * 0.7), b.dark, 1);
  shape(b, disc(x, y, r), b.gem, 1.2);
  b.g.fillStyle = 'rgba(255,255,255,.7)';
  b.g.beginPath();
  b.g.arc(x - r * 0.3, y - r * 0.35, r * 0.25, 0, 7);
  b.g.fill();
}
/** A line of small signs, as they look from arm's length. The words are read on the page. */
function signs(b: Brush, x: number, y: number, dx: number, dy: number, n: number, size: number) {
  const { g } = b;
  g.save();
  g.strokeStyle = css(mix(b.metal, 0x0c0c14, 0.62));
  g.lineWidth = 1.1;
  for (let k = 0; k < n; k++) {
    g.beginPath();
    for (let s = 0; s < 2; s++) {
      g.moveTo(x + dx * k + (b.r() - 0.5) * size, y + dy * k + (b.r() - 0.5) * size);
      g.lineTo(x + dx * k + (b.r() - 0.5) * size, y + dy * k + (b.r() - 0.5) * size);
    }
    g.stroke();
  }
  g.restore();
}
function grip(b: Brush, x: number, y0: number, y1: number, wide: number) {
  shape(b, g => g.rect(x - wide / 2, y0, wide, y1 - y0), b.grip);
  b.g.strokeStyle = css(mix(b.grip, 0x000000, 0.4));
  b.g.lineWidth = 1;
  for (let y = y0 + 4; y < y1 - 2; y += 5) {
    b.g.beginPath();
    b.g.moveTo(x - wide / 2, y + 2);
    b.g.lineTo(x + wide / 2, y - 2);
    b.g.stroke();
  }
}
const DRAW: Record<FormKey, (b: Brush) => void> = {
  sword(b) {
    const w = 8 + b.r() * 7;
    const waist = 0.7 + b.r() * 0.4;
    const curve = b.r() < 0.4 ? 14 * (b.r() - 0.5) * 2 : 0;
    const top = -112;
    shape(b, g => {
      g.moveTo(-w, 44);
      g.quadraticCurveTo(-w * waist + curve, -30, curve, top);
      g.quadraticCurveTo(w * waist + curve, -30, w, 44);
      g.closePath();
    });
    b.g.strokeStyle = css(b.dark, 0.8);
    b.g.beginPath();
    b.g.moveTo(0, 40);
    b.g.quadraticCurveTo(curve * 0.6, -30, curve, top + 26);
    b.g.stroke();
    signs(b, 0, 30, curve * 0.05, -11, 8, 7);
    const guard = 26 + b.r() * 16;
    const droop = (b.r() - 0.5) * 22;
    shape(
      b,
      poly([
        [-guard, 46 + droop],
        [0, 42],
        [guard, 46 + droop],
        [guard, 52 + droop],
        [0, 54],
        [-guard, 52 + droop],
      ]),
      b.dark,
    );
    grip(b, 0, 53, 92, 9);
    shape(b, disc(0, 99, 9), b.dark);
    stone(b, 0, 99, 5);
  },
  spear(b) {
    const w = 11 + b.r() * 9;
    const long = 58 + b.r() * 26;
    grip(b, 0, -60 + long * 0.2, 118, 6);
    shape(
      b,
      poly(
        both([
          [0, -118],
          [w, -118 + long * 0.55],
          [w * 0.4, -118 + long],
        ]),
      ),
    );
    if (b.r() < 0.5) {
      shape(
        b,
        poly(
          both([
            [4, -58],
            [20, -74],
            [16, -52],
            [4, -46],
          ]),
        ),
        b.dark,
      );
    }
    signs(b, 0, -118 + long * 0.42, 0, 7, 4, 6);
    stone(b, 0, -46, 5);
  },
  axe(b) {
    const twin = b.r() < 0.45;
    const reach = 40 + b.r() * 22;
    grip(b, 0, -96, 116, 8);
    const blade = (s: number) =>
      shape(b, g => {
        g.moveTo(s * 4, -84);
        g.quadraticCurveTo(s * reach * 0.5, -78, s * reach, -106);
        g.quadraticCurveTo(s * (reach + 16), -62, s * reach, -18);
        g.quadraticCurveTo(s * reach * 0.5, -46, s * 4, -40);
        g.closePath();
      });
    blade(1);
    if (twin) blade(-1);
    else {
      shape(
        b,
        poly([
          [-4, -72],
          [-26, -64],
          [-4, -54],
        ]),
        b.dark,
      );
    }
    signs(b, reach * 0.62, -84, 0, 11, 5, 8);
    stone(b, 0, -62, 6);
  },
  helm(b) {
    const tall = 74 + b.r() * 20;
    const horn = b.r();
    if (horn < 0.4) {
      for (const s of [-1, 1]) {
        shape(
          b,
          g => {
            g.moveTo(s * 44, -20);
            g.quadraticCurveTo(s * 96, -24, s * 84, -92);
            g.quadraticCurveTo(s * 72, -44, s * 38, -44);
            g.closePath();
          },
          0xd9cdb0,
        );
      }
    }
    shape(b, g => {
      g.moveTo(-52, 62);
      g.lineTo(-52, 0);
      g.bezierCurveTo(-52, -tall, 52, -tall, 52, 0);
      g.lineTo(52, 62);
      g.quadraticCurveTo(30, 74, 18, 40);
      g.lineTo(14, 14);
      g.lineTo(-14, 14);
      g.lineTo(-18, 40);
      g.quadraticCurveTo(-30, 74, -52, 62);
      g.closePath();
    });
    for (const s of [-1, 1]) shape(b, g => g.ellipse(s * 25, 10, 13, 6, s * 0.15, 0, 7), 0x17151a, 1);
    shape(
      b,
      poly(
        both([
          [4, -tall * 0.74],
          [5, 34],
          [0, 40],
        ]),
      ),
      b.dark,
    );
    shape(b, g => g.rect(-53, -14, 106, 9), b.dark, 1);
    signs(b, -44, -10, 10, 0, 10, 6);
    stone(b, 0, -28, 7);
    if (horn > 0.75) {
      shape(
        b,
        g => {
          g.moveTo(-6, -tall * 0.72);
          g.quadraticCurveTo(0, -tall - 46, 46, -tall * 0.6);
          g.quadraticCurveTo(14, -tall * 0.8, 6, -tall * 0.72);
          g.closePath();
        },
        b.grip,
      );
    }
  },
  shield(b) {
    const round = b.r() < 0.5;
    const body = (k: number) => (g: G) => {
      if (round) return disc(0, 0, 84 * k)(g);
      g.moveTo(-68 * k, -84 * k);
      g.quadraticCurveTo(0, -100 * k, 68 * k, -84 * k);
      g.quadraticCurveTo(76 * k, 40 * k, 0, 104 * k);
      g.quadraticCurveTo(-76 * k, 40 * k, -68 * k, -84 * k);
      g.closePath();
    };
    shape(b, body(1), b.dark);
    shape(b, body(0.86), b.grip);
    const n = 3 + Math.floor(b.r() * 6);
    for (let k = 0; k < n; k++) {
      const t = (k / n) * Math.PI * 2 - Math.PI / 2;
      shape(
        b,
        poly([
          [0, 0],
          [Math.cos(t - 0.16) * 60, Math.sin(t - 0.16) * 60],
          [Math.cos(t) * 68, Math.sin(t) * 68],
          [Math.cos(t + 0.16) * 60, Math.sin(t + 0.16) * 60],
        ]),
        b.metal,
        1,
      );
    }
    shape(b, disc(0, 0, 21), b.metal);
    stone(b, 0, 0, 9);
    for (let k = 0; k < 18; k++) {
      const t = (k / 18) * Math.PI * 2;
      if (round) signs(b, Math.cos(t) * 78, Math.sin(t) * 78, 0, 0, 1, 7);
    }
    if (!round) signs(b, -50, -80, 11, 0, 10, 7);
  },
  crown(b) {
    const n = 5 + 2 * Math.floor(b.r() * 3);
    const high = 40 + b.r() * 34;
    const soft = b.r() < 0.5;
    shape(b, g => g.ellipse(0, 38, 66, 15, 0, 0, 7), mix(b.metal, 0x000000, 0.45));
    shape(b, g => {
      g.moveTo(-68, 34);
      for (let k = 0; k < n; k++) {
        const x = -72 + ((k + 0.5) / n) * 144;
        const y = -high * (0.6 + 0.5 * (1 - Math.abs(k - (n - 1) / 2) / n));
        const next = -72 + ((k + 1) / n) * 144;
        if (soft) g.quadraticCurveTo(x - 8, 0, x, y);
        else g.lineTo(x, y);
        if (soft) g.quadraticCurveTo(x + 8, 0, next, 4);
        else g.lineTo(next, 4);
      }
      g.lineTo(68, 38);
      g.quadraticCurveTo(0, 72, -68, 38);
      g.closePath();
    });
    for (let k = 0; k < n; k++) {
      const x = -72 + ((k + 0.5) / n) * 144;
      const mid = 1 - Math.abs(k - (n - 1) / 2) / n;
      stone(b, x, -high * (0.6 + 0.5 * mid), 4 + mid * 3);
    }
    signs(b, -54, 37, 10, 0, 6, 8);
    signs(b, 10, 46, 9, -1, 6, 8);
  },
  ring(b) {
    b.g.lineWidth = 1;
    shape(b, g => {
      g.arc(0, 24, 58, 0, 7);
      g.moveTo(42, 24);
      g.arc(0, 24, 42, 7, 0, true);
    });
    for (let k = 0; k < 15; k++) {
      const t = Math.PI * (0.02 + (k / 15) * 0.98);
      signs(b, Math.cos(t) * 50, 24 + Math.sin(t) * 50, 0, 0, 1, 7);
    }
    const s = 15 + b.r() * 8;
    shape(
      b,
      poly(
        both([
          [s + 6, -30],
          [s, -52],
          [s * 0.4, -60],
        ]),
      ),
      b.dark,
    );
    stone(b, 0, -48, s * 0.8);
  },
  cup(b) {
    const wide = 38 + b.r() * 22;
    const deep = 46 + b.r() * 20;
    shape(
      b,
      poly(
        both([
          [6, 4],
          [5, 60],
          [16, 74],
          [38, 84],
          [38, 92],
        ]),
      ),
      b.dark,
    );
    shape(b, g => {
      g.moveTo(-wide, -deep);
      g.bezierCurveTo(-wide, 14, -14, 18, 0, 18);
      g.bezierCurveTo(14, 18, wide, 14, wide, -deep);
      g.closePath();
    });
    shape(b, g => g.ellipse(0, -deep, wide, 9, 0, 0, 7), mix(b.metal, 0x000000, 0.4));
    if (b.r() < 0.5) {
      for (const s of [-1, 1]) {
        b.g.strokeStyle = css(b.dark);
        b.g.lineWidth = 5;
        b.g.beginPath();
        b.g.arc(s * (wide + 4), -deep * 0.5, 16, s > 0 ? -1.6 : 1.4, s > 0 ? 1.6 : 4.9);
        b.g.stroke();
      }
    }
    signs(b, -wide * 0.72, -deep * 0.45, wide * 0.18, 0, 9, 8);
    stone(b, 0, 34, 7);
  },
  bell(b) {
    const wide = 54 + b.r() * 16;
    shape(
      b,
      g => {
        g.arc(0, -78, 12, 0, 7);
        g.moveTo(6, -78);
        g.arc(0, -78, 6, 7, 0, true);
      },
      b.dark,
    );
    shape(b, disc(0, 72, 13), b.dark);
    shape(b, g => {
      g.moveTo(-20, -66);
      g.bezierCurveTo(-46, -50, -34, 30, -wide, 62);
      g.quadraticCurveTo(0, 82, wide, 62);
      g.bezierCurveTo(34, 30, 46, -50, 20, -66);
      g.closePath();
    });
    for (const y of [-34, 44]) {
      b.g.strokeStyle = css(b.dark, 0.9);
      b.g.lineWidth = 2;
      b.g.beginPath();
      const x = y < 0 ? 36 : wide - 10;
      b.g.moveTo(-x, y);
      b.g.quadraticCurveTo(0, y + 10, x, y);
      b.g.stroke();
    }
    signs(b, -28, 4, 8, 0.4, 8, 9);
  },
  staff(b) {
    grip(b, 0, -56, 120, 7);
    const head = b.r();
    if (head < 0.4) {
      shape(b, g => {
        g.arc(0, -82, 30, 0.9, 5.4);
        g.arc(6, -84, 21, 5.2, 1.1, true);
        g.closePath();
      });
    } else if (head < 0.7) {
      shape(
        b,
        poly(
          both([
            [4, -54],
            [22, -78],
            [12, -112],
            [8, -84],
          ]),
        ),
      );
    } else {
      shape(b, g => {
        g.arc(0, -82, 28, 0, 7);
        g.moveTo(18, -82);
        g.arc(0, -82, 18, 7, 0, true);
      });
    }
    stone(b, 0, -82, 11);
    shape(b, g => g.rect(-7, -58, 14, 12), b.dark);
    signs(b, 0, -36, 0, 9, 9, 6);
  },
  mirror(b) {
    const tall = 1 + b.r() * 0.3;
    shape(b, g => g.ellipse(0, -34, 54, 54 * tall, 0, 0, 7), b.dark);
    shape(b, g => g.ellipse(0, -34, 42, 42 * tall, 0, 0, 7), mix(b.metal, 0xdfeef2, 0.6));
    b.g.strokeStyle = 'rgba(255,255,255,.75)';
    b.g.lineWidth = 3;
    b.g.beginPath();
    b.g.arc(0, -34, 32, 3.5, 4.5);
    b.g.stroke();
    for (let k = 0; k < 20; k++) {
      const t = (k / 20) * Math.PI * 2;
      signs(b, Math.cos(t) * 48, -34 + Math.sin(t) * 48 * tall, 0, 0, 1, 6);
    }
    grip(b, 0, -34 + 54 * tall, 110, 10);
    stone(b, 0, -34 + 54 * tall, 7);
  },
};
/** Draws the thing into a box of W by H, on the plain ground of a museum case. */
export function drawRelic(g: G, d: RelicShown, W: number, H: number) {
  const r = dice(d.seed + 11);
  const back = g.createRadialGradient(W / 2, H * 0.42, 8, W / 2, H * 0.45, W * 0.75);
  back.addColorStop(0, css(mix(d.colors[0], 0xf6f2e6, 0.82)));
  back.addColorStop(1, css(mix(d.colors[0], 0xb9b3a2, 0.72)));
  g.fillStyle = back;
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, H / 2);
  g.scale(H / 270, H / 270);
  // Long things lie at a slant, as they do in a case.
  if (['sword', 'spear', 'axe', 'staff'].includes(d.form)) g.rotate(0.5);
  g.shadowColor = 'rgba(30,24,18,.35)';
  g.shadowBlur = 8;
  g.shadowOffsetY = 5;
  const metal = mix(d.metal, 0xffffff, 0.08 + 0.12 * d.shine);
  DRAW[d.form]({
    g,
    r,
    metal,
    dark: mix(d.metal, 0x2a2018, 0.38),
    light: mix(d.metal, 0xffffff, 0.5),
    grip: mix(d.colors[0], 0x4a2f1c, 0.55),
    gem: d.gem ? [0xa3243b, 0x1f6fa8, 0x2a8a5a, 0x7a3a9a, 0xd8a021][Math.floor(r() * 5)] : null,
  });
  g.restore();
}
