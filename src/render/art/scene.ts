// What a piece of art shows, before anybody worries what it is made of: the subject, set the way its school sets things.
import type { Sitting } from '../../game/shapes';
import type { Shown } from '../../game/art';
import { B } from '../../sim/kinds';
import { figure } from '../figure';
import { idol } from '../idol';
import { beast, plant } from '../life';

export type G = CanvasRenderingContext2D;
export const css = (c: number, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
export const dice = (seed: number) => {
  let s = seed | 0 || 7;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9;
    s ^= s >>> 13;
    return (s >>> 0) / 4294967296;
  };
};
export const mix = (a: number, b: number, t: number) => {
  const q = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (q(16) << 16) | (q(8) << 8) | q(0);
};
const light = (c: number) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;

/** One person, bent to the taste of the school. */
function someone(g: G, d: Shown, s: Sitting, x: number, base: number, size: number) {
  const body = d.manner.body;
  g.save();
  g.translate(x, base);
  if (body === 'long') g.scale(0.7, 1.22);
  if (body === 'round') g.scale(1.4, 0.86);
  figure(g, s, 0, 0, size);
  g.restore();
}
/** Takes a picture apart and puts it back wrong. */
function shatter(g: G, r: () => number, x: number, y: number, w: number, h: number) {
  const c = g.canvas;
  const t = document.createElement('canvas');
  t.width = c.width;
  t.height = c.height;
  t.getContext('2d')!.drawImage(c, 0, 0);
  const k = c.width / d0(g);
  for (let i = 0; i < 16; i++) {
    const [a, b] = [x + r() * w, y + r() * h];
    const q = w * (0.14 + r() * 0.16);
    g.save();
    g.beginPath();
    for (let n = 0; n < 4; n++) {
      const v = n * 1.57 + r() * 1.1;
      g.lineTo(a + Math.cos(v) * q, b + Math.sin(v) * q);
    }
    g.clip();
    g.translate(a, b);
    g.rotate((r() - 0.5) * 1.1);
    g.scale(1 + r() * 0.35, 1 + r() * 0.35);
    g.drawImage(t, -a + (r() - 0.5) * q * 1.1, -b + (r() - 0.5) * q * 0.7, t.width / k, t.height / k);
    g.restore();
  }
}
const d0 = (g: G) => g.canvas.width / g.getTransform().a;

function pattern(g: G, d: Shown, r: () => number, x: number, y: number, w: number, h: number) {
  const hues = d.manner.hues;
  const n = 3 + Math.floor(r() * 4);
  const s = Math.max(w, h) / n;
  const kind = Math.floor(r() * 4);
  const turn = r() < 0.5;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.lineWidth = s * 0.07;
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      g.save();
      g.translate(x + (i + (turn && j % 2 ? 0.5 : 0)) * s, y + (j + 0.5) * s * 0.9);
      const c = hues[1 + ((i + j) % (hues.length - 1))];
      g.fillStyle = css(c);
      g.strokeStyle = css(hues[1 + ((i + j * 2 + 1) % (hues.length - 1))]);
      for (const k of [0.46, 0.28, 0.12]) {
        g.beginPath();
        const sides = kind === 0 ? 4 : kind === 1 ? 8 : kind === 2 ? 6 : 24;
        for (let v = 0; v < sides; v++) {
          const q = kind === 1 && v % 2 ? 0.5 : 1;
          g.lineTo(Math.cos((v * 6.2832) / sides) * s * k * q, Math.sin((v * 6.2832) / sides) * s * k * q);
        }
        g.closePath();
        if (k !== 0.28) g.fill();
        g.stroke();
      }
      g.restore();
    }
  }
  g.restore();
}
const WET = (b: number) => b === B.Ocean;
function country(g: G, d: Shown, r: () => number, W: number, H: number, line: number) {
  const [, , a, b, c] = d.manner.hues;
  const cold = d.biome === B.Tundra || d.biome === B.Ice;
  const dry = d.biome === B.Desert;
  const ground = cold ? 0xe6ebe8 : dry ? 0xd9b878 : mix(c ?? a, 0x6f8f4a, 0.45);
  const high = d.biome === B.Mountain || d.rough > 0.6 ? 0.3 : 0.1;
  const deep = d.manner.space === 'deep' ? 4 : 2;
  for (let k = 0; k < deep; k++) {
    const y = line - H * high * (1 - k / deep) * 0.9;
    g.fillStyle = css(mix(mix(b, ground, k / deep), d.manner.hues[0], 0.45 * (1 - k / deep)));
    g.beginPath();
    g.moveTo(0, H);
    let h = 0;
    for (let x = 0; x <= W; x += W / 14) {
      h = h * 0.4 + (r() - 0.5) * H * high * (1.3 - k / deep);
      g.lineTo(x, y + h);
    }
    g.lineTo(W, H);
    g.fill();
  }
  g.fillStyle = css(ground);
  g.fillRect(0, line + H * 0.04, W, H);
  if (d.wet || WET(d.biome)) {
    g.fillStyle = css(mix(0x3f7f94, d.manner.hues[0], 0.25));
    g.beginPath();
    g.moveTo(W * 0.35, line + H * 0.05);
    g.quadraticCurveTo(W * 0.8, line + H * 0.14, W * 0.3, H);
    g.lineTo(W * 0.95, H);
    g.quadraticCurveTo(W * 0.95, line + H * 0.12, W * 0.42, line + H * 0.05);
    g.fill();
  }
  if (d.tree && !dry) {
    for (let i = 0; i < 6; i++) {
      const y = line + H * (0.08 + (0.3 * i) / 6);
      const s = H * (0.16 + 0.05 * i);
      g.save();
      g.translate(r() * W - s / 2, y - s);
      plant(g, d.tree, s, s + 16);
      g.restore();
    }
  }
}
function town(g: G, d: Shown, r: () => number, W: number, line: number, H: number) {
  const hues = d.manner.hues;
  for (let row = 0; row < 3; row++) {
    for (let x = -10; x < W;) {
      const w = W * (0.06 + r() * 0.07);
      const tower = r() < 0.12;
      const h = H * (tower ? 0.4 : 0.1 + r() * 0.1);
      const y = line + row * H * 0.1;
      g.fillStyle = css(mix(hues[0], hues[3], 0.25 + r() * 0.3 + row * 0.08));
      g.fillRect(x, y - h, w, h + H * 0.1);
      g.fillStyle = css(mix(hues[2], hues[1], r() * 0.35));
      g.beginPath();
      g.moveTo(x - 2, y - h);
      if (d.flatRoofs) g.rect(x - 2, y - h - 3, w + 4, 5);
      else {
        g.lineTo(x + w / 2, y - h - w * (tower ? 1.3 : 0.6));
        g.lineTo(x + w + 2, y - h);
      }
      g.fill();
      g.fillStyle = css(hues[1]);
      g.fillRect(x + w * 0.4, y - h * 0.5, w * 0.18, h * 0.22);
      x += w * (1.02 + r() * 0.25);
    }
  }
}
function battle(g: G, d: Shown, r: () => number, W: number, H: number, base: number) {
  const [a, b] = [d.sitters[0], d.sitters[1] ?? d.sitters[0]];
  const size = H * 0.42;
  for (let i = 0; i < 12; i++) {
    const side = i % 2;
    const s = side ? b : a;
    const x = side ? W * (0.97 - 0.16 * (i >> 2) - r() * 0.05) : W * (0.03 + 0.16 * (i >> 2) + r() * 0.05);
    const y = base - H * 0.12 * (1 - i / 12);
    const c = d.colors[side] ?? d.manner.hues[2];
    const down = r() < 0.25;
    g.save();
    g.translate(x, y);
    if (down) g.rotate(side ? 1.4 : -1.4);
    someone(g, d, { ...s, seed: d.seed + i }, 0, 0, size);
    g.strokeStyle = css(d.manner.hues[1]);
    g.lineWidth = 2.2;
    g.beginPath();
    const t = side ? -1 : 1;
    g.moveTo(-t * size * 0.2, -size * 0.35);
    g.lineTo(t * size * 0.85, -size * (0.6 + r() * 0.4));
    g.stroke();
    if (!down) {
      g.fillStyle = css(c);
      g.beginPath();
      g.ellipse(t * size * 0.12, -size * 0.42, size * 0.13, size * 0.18, 0, 0, 7);
      g.fill();
      g.stroke();
    }
    g.restore();
  }
}
/** The one thing the piece is about, alone, for statues. It fills a box and stands on its lower edge. */
export function subject(g: G, d: Shown, W: number, H: number) {
  const r = dice(d.seed);
  const base = H - 4;
  if (d.idol) return idol(g, { ...d.idol, color: d.stuff || d.idol.color }, W, H + 8);
  if (d.beast) {
    g.save();
    g.translate(0, H * 0.12);
    beast(g, d.beast, W, H * 0.9);
    g.restore();
    return;
  }
  const n = d.topic === 'people' ? d.sitters.length : 1;
  for (let i = 0; i < n; i++) {
    const x = W * (n === 1 ? 0.5 : 0.25 + (0.5 * i) / (n - 1));
    if (d.sitters[i]) someone(g, d, d.sitters[i], x, base, H * (n > 1 ? 0.62 : 0.74));
  }
  if (d.manner.body === 'broken') shatter(g, r, W * 0.2, H * 0.1, W * 0.6, H * 0.6);
}
/** The whole picture, edge to edge. */
export function scene(g: G, d: Shown, W: number, H: number) {
  const r = dice(d.seed);
  const { manner: m, topic } = d;
  const hues = m.hues;
  g.fillStyle = css(hues[0]);
  g.fillRect(0, 0, W, H);
  if (
    topic === 'pattern' ||
    (m.body === 'none' && topic !== 'land' && topic !== 'town' && topic !== 'plant')
  ) {
    pattern(g, d, r, 0, 0, W, H);
    if (topic !== 'pattern') {
      // No face, but everybody knows who is meant.
      g.fillStyle = css(hues[0]);
      g.beginPath();
      g.arc(W / 2, H / 2, H * 0.3, 0, 7);
      g.fill();
      g.lineWidth = 5;
      g.strokeStyle = css(hues[2]);
      g.stroke();
      g.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        g.beginPath();
        const x = W / 2 - H * 0.16 + (i * H * 0.32) / 3;
        g.moveTo(x, H * (0.36 + r() * 0.1));
        g.quadraticCurveTo(x + (r() - 0.5) * 40, H * 0.5, x + (r() - 0.5) * 24, H * (0.55 + r() * 0.1));
        g.stroke();
      }
    }
    return;
  }
  const outdoors = ['land', 'town', 'battle', 'beast', 'plague'].includes(topic);
  const line = H * (outdoors ? 0.55 : 0.66);
  if (m.space === 'deep' || topic === 'land') {
    const s = g.createLinearGradient(0, 0, 0, line);
    s.addColorStop(0, css(mix(hues[4] ?? hues[3], hues[0], 0.35)));
    s.addColorStop(1, css(mix(hues[0], 0xffffff, 0.35)));
    g.fillStyle = s;
    g.fillRect(0, 0, W, line + 4);
    country(g, d, r, W, H, line);
  } else if (m.space === 'gold') {
    g.fillStyle = css(mix(0xe6b545, hues[0], 0.15));
    g.fillRect(0, 0, W, H);
    g.fillStyle = css(mix(0xf6dc8a, hues[0], 0.2));
    for (let i = 0; i < 24; i += 2) {
      g.beginPath();
      g.moveTo(W / 2, H * 0.36);
      g.arc(W / 2, H * 0.36, W, (i * 6.2832) / 24, ((i + 1) * 6.2832) / 24);
      g.fill();
    }
  } else if (m.space === 'crowd') {
    pattern(g, { ...d, manner: { ...m, hues: hues.map(c => mix(c, hues[0], 0.6)) } }, r, 0, 0, W, H);
  } else if (m.space === 'rows') {
    for (let k = 1; k < 4; k++) {
      g.fillStyle = css(hues[1]);
      g.fillRect(0, (H * k) / 4, W, 2);
    }
    // The same people again and again in the upper rows, doing the same thing with great patience.
    if (d.sitters.length) {
      for (let i = 0; i < 9; i++) {
        someone(
          g,
          d,
          { ...d.sitters[i % d.sitters.length], seed: d.seed + i },
          W * (0.06 + i * 0.11),
          H / 4 - 1,
          H * 0.2,
        );
      }
    }
  }
  if (m.space !== 'deep' && outdoors && topic !== 'land') {
    g.fillStyle = css(mix(hues[3], hues[0], 0.3));
    g.fillRect(0, line + H * 0.14, W, H);
  }
  const base = H * 0.93;
  if (topic === 'town') town(g, d, r, W, line + H * 0.1, H);
  else if (topic === 'battle') battle(g, d, r, W, H, base);
  else if (topic === 'plant' && d.plant) {
    g.save();
    g.translate(W * 0.18, H * 0.02);
    plant(g, d.plant, W * 0.64, H * 0.86);
    g.restore();
    g.fillStyle = css(hues[2]);
    g.beginPath();
    g.moveTo(W * 0.36, H * 0.76);
    g.lineTo(W * 0.64, H * 0.76);
    g.quadraticCurveTo(W * 0.62, H * 0.95, W * 0.5, H * 0.95);
    g.quadraticCurveTo(W * 0.38, H * 0.95, W * 0.36, H * 0.76);
    g.fill();
  } else if (topic === 'plague') {
    if (m.space !== 'deep') {
      town(g, { ...d, manner: { ...m, hues: hues.map(c => mix(c, 0x555555, 0.5)) } }, r, W, line, H * 0.7);
    }
    if (d.sitters[0]) someone(g, d, d.sitters[0], W * 0.62, base, H * 0.34);
    g.strokeStyle = css(hues[1]);
    g.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const [x, y] = [r() * W, r() * H * 0.3 + 8];
      g.beginPath();
      g.moveTo(x - 7, y - 4);
      g.quadraticCurveTo(x - 3, y - 5, x, y);
      g.quadraticCurveTo(x + 3, y - 5, x + 7, y - 4);
      g.stroke();
    }
  } else if (topic === 'land') {
    if (d.sitters[0] && d.seed % 2) someone(g, d, d.sitters[0], W * 0.7, base, H * 0.2);
  } else {
    // Whoever rules is shown in front of their own colours, and gods with a light behind the head.
    if (topic === 'ruler' && d.colors.length) {
      g.fillStyle = css(d.colors[0]);
      g.fillRect(W * 0.3, 0, W * 0.4, H * 0.8);
      g.fillStyle = css(mix(d.colors[0], light(d.colors[0]) > 120 ? 0x222222 : 0xffffff, 0.35));
      for (const x of [0.3, 0.68]) g.fillRect(W * x, 0, W * 0.02, H * 0.8);
    }
    if (topic === 'god') {
      g.fillStyle = css(mix(0xf4d67a, hues[0], 0.2));
      g.beginPath();
      g.arc(W / 2, H * 0.36, H * 0.29, 0, 7);
      g.fill();
    }
    g.save();
    g.translate(W * 0.1, H * 0.05);
    subject(g, d, W * 0.8, H * 0.9);
    g.restore();
  }
  if (m.body === 'broken') shatter(g, r, W * 0.15, H * 0.1, W * 0.7, H * 0.75);
}
