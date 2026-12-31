// Great works, drawn by rule. The name says what it is, the seed decides its proportions, and time decides how much is left.
import { WORK } from '../sim/words/names';
type G = CanvasRenderingContext2D;
export interface Work {
  seed: number;
  name: string;
  /** Fallen, so draw what is left of it. */ gone: boolean;
  sea: boolean;
  /** Colour of the faith or realm it was raised for. */ flag: string;
}
const dice = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const INK = '#16313b';
const STONES: [string, string, string][] = [
  ['#e9dcbc', '#cbb78c', '#a08a62'],
  ['#e6cdb4', '#c79f7f', '#96705a'],
  ['#dfe2da', '#b5bdb6', '#868f8b'],
  ['#ead3a0', '#cfa869', '#99773f'],
];
const LEAF = ['#5f8a5a', '#7ba06a', '#46714f'];
/** Draws in a box of its own: x runs from -100 to 100, y goes up from the ground at 0. */
export function drawWork(g: G, W: number, H: number, q: Work) {
  const r = dice(q.seed);
  const U = Math.min(W / 230, H / 172);
  const foot = H * 0.82;
  const kind = q.name.replace(/ of [^ ]+$/, '');
  const wet = /Lighthouse|Colossus|Canal|Bridge/.test(q.name);
  const dusk = r() < 0.4;
  const [lit, mid, dark] = STONES[Math.floor(r() * STONES.length)];
  const sky = g.createLinearGradient(0, 0, 0, foot);
  sky.addColorStop(0, dusk ? '#7d9fb0' : '#a9c8cf');
  sky.addColorStop(1, dusk ? '#f0d9b4' : '#e8efe4');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  g.fillStyle = dusk ? '#9fb0a8' : '#bccfc4';
  for (let k = 0; k < 2; k++) {
    g.beginPath();
    g.moveTo(0, foot);
    const a = r() * 9;
    const b = 0.012 + r() * 0.01;
    for (let x = 0; x <= W; x += 6) {
      g.lineTo(
        x,
        foot - H * (0.1 - k * 0.04) - Math.sin(x * b + a) * H * 0.045 - Math.sin(x * b * 2.7 + a) * H * 0.02,
      );
    }
    g.lineTo(W, foot);
    g.fill();
    g.fillStyle = dusk ? '#8ba38f' : '#a7bf9f';
  }
  g.fillStyle = wet || q.sea ? '#c6bd97' : '#b4bf8d';
  g.fillRect(0, foot, W, H - foot);
  if (wet) {
    g.fillStyle = '#5f93a3';
    g.fillRect(0, foot + 4 * U, W, H);
    g.strokeStyle = '#8fb8c2';
    g.lineWidth = U * 0.7;
    for (let k = 0; k < 26; k++) {
      const x = r() * W;
      const y = foot + 8 * U + r() * (H - foot);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (4 + r() * 10) * U, y);
      g.stroke();
    }
  }
  // The work itself goes on a sheet of its own, so that a ruin can be made by taking pieces away.
  const sh = document.createElement('canvas');
  const D = g.getTransform().a || 1;
  sh.width = W * D;
  sh.height = H * D;
  const c = sh.getContext('2d')!;
  c.scale(D, D);
  c.translate(W / 2, foot);
  c.scale(U, U);
  c.lineJoin = 'round';
  c.lineWidth = 0.7;
  c.strokeStyle = INK;
  const poly = (p: number[], f: string, line = true) => {
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], -p[i + 1]);
    c.closePath();
    c.fillStyle = f;
    c.fill();
    if (line) c.stroke();
  };
  const box = (x: number, y: number, w: number, h: number, f = lit, side = mid) => {
    poly([x, y, x + w, y, x + w, y + h, x, y + h], f);
    poly([x + w * 0.72, y, x + w, y, x + w, y + h, x + w * 0.72, y + h], side, false);
  };
  const arch = (x: number, y: number, w: number, h: number, f = '#4a4038') => {
    c.beginPath();
    c.moveTo(x, -y);
    c.lineTo(x, -(y + h - w / 2));
    c.arc(x + w / 2, -(y + h - w / 2), w / 2, Math.PI, 0);
    c.lineTo(x + w, -y);
    c.closePath();
    c.fillStyle = f;
    c.fill();
  };
  const col = (x: number, y: number, w: number, h: number) => {
    box(x - w * 0.7, y, w * 1.4, h * 0.05);
    box(x - w / 2, y + h * 0.05, w, h * 0.88);
    box(x - w * 0.8, y + h * 0.93, w * 1.6, h * 0.07);
  };
  const steps = (w: number, n: number, h: number, y = 0) => {
    for (let k = 0; k < n; k++) box(-w / 2 + k * h * 1.3, y + k * h, w - k * h * 2.6, h);
    return y + n * h;
  };
  const dome = (x: number, y: number, R: number, f: string, tall = 1) => {
    c.beginPath();
    c.ellipse(x, -y, R, R * tall, 0, Math.PI, 0);
    c.closePath();
    c.fillStyle = f;
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(22,49,59,.16)';
    c.beginPath();
    c.ellipse(x, -y, R, R * tall, 0, -Math.PI / 2, 0);
    c.ellipse(x, -y, R * 0.45, R * tall, 0, 0, -Math.PI / 2, true);
    c.fill();
  };
  const flag = (x: number, y: number) => {
    c.beginPath();
    c.moveTo(x, -y);
    c.lineTo(x, -y - 12);
    c.stroke();
    poly([x, y + 12, x + 9, y + 9.5, x, y + 7], q.flag);
  };
  const bush = (x: number, y: number, s: number) => {
    for (let k = 0; k < 4; k++) {
      c.fillStyle = LEAF[k % 3];
      c.beginPath();
      c.arc(x + (r() - 0.5) * s * 1.6, -y - r() * s * 0.6, s * (0.4 + r() * 0.35), 0, 7);
      c.fill();
    }
  };
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const gold = '#e0b13c';
  const win = '#5b4d3e';
  switch (kind) {
    case WORK.sunTemple: {
      const y = steps(170, int(3, 5), 4);
      const n = int(6, 9);
      const h = 38 + r() * 12;
      poly([-62, y, 62, y, 62, y + h, -62, y + h], dark);
      for (let k = 0; k < n; k++) col(-62 + (124 * k) / (n - 1), y, 7, h);
      box(-72, y + h, 144, 8);
      poly([-74, y + h + 8, 74, y + h + 8, 0, y + h + 34], lit);
      c.strokeStyle = gold;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 6.283;
        c.beginPath();
        c.moveTo(Math.cos(a) * 7, -(y + h + 18) + Math.sin(a) * 7);
        c.lineTo(Math.cos(a) * 11, -(y + h + 18) + Math.sin(a) * 11);
        c.stroke();
      }
      c.strokeStyle = INK;
      c.fillStyle = gold;
      c.beginPath();
      c.arc(0, -(y + h + 18), 6, 0, 7);
      c.fill();
      c.stroke();
      break;
    }
    case WORK.silentCathedral: {
      const h = 46 + r() * 10;
      const t = h + 22 + r() * 14;
      box(-40, 0, 80, h);
      poly([-44, h, 44, h, 0, h + 28], '#6f7f86');
      for (const s of [-1, 1]) {
        box(s * 52 - 13, 0, 26, t);
        poly([s * 52 - 15, t, s * 52 + 15, t, s * 52, t + 42], '#6f7f86');
        for (let k = 0; k < 4; k++) arch(s * 52 - 4, 8 + k * (t / 4.4), 8, t / 6.5, win);
      }
      arch(-10, 0, 20, 26);
      c.fillStyle = q.flag;
      c.beginPath();
      c.arc(0, -(h - 6), 9, 0, 7);
      c.fill();
      c.stroke();
      for (let k = 0; k < 8; k++) {
        c.beginPath();
        c.moveTo(0, -(h - 6));
        c.lineTo(Math.cos(k * 0.785) * 9, -(h - 6) + Math.sin(k * 0.785) * 9);
        c.stroke();
      }
      break;
    }
    case WORK.goldenDome: {
      const R = 36 + r() * 8;
      const y = steps(180, 2, 4);
      box(-78, y, 156, 26);
      for (let k = 0; k < 9; k++) arch(-72 + k * 16.4, y, 11, 20, win);
      box(-R, y + 26, R * 2, 14);
      for (let k = 0; k < 7; k++) arch(-R + 4 + (k * (R * 2 - 13)) / 6, y + 28, 5, 10, win);
      for (const s of [-1, 1]) dome(s * 62, y + 26, 13, gold, 1.1);
      dome(0, y + 40, R, gold, 1 + r() * 0.2);
      flag(0, y + 40 + R * 1.1);
      break;
    }
    case WORK.blackPyramid: {
      const h = 92 + r() * 20;
      const w = 84 + r() * 10;
      poly([-w, 0, w * 0.35, 0, 0, h], '#4b555b');
      poly([w * 0.35, 0, w, 0, 0, h], '#2b353b');
      c.strokeStyle = 'rgba(210,225,225,.22)';
      for (let y = 7; y < h; y += 7) {
        const k = 1 - y / h;
        c.beginPath();
        c.moveTo(-w * k, -y);
        c.lineTo(w * 0.35 * k, -y);
        c.lineTo(w * k, -y);
        c.stroke();
      }
      c.strokeStyle = INK;
      poly([-6, h * 0.87, 6 * 0.9, h * 0.87, 0, h], gold);
      arch(-w * 0.38 - 7, 0, 14, 20, '#12191d');
      for (const s of [-1, 1]) {
        box(-w * 0.38 + s * 16 - 3, 0, 6, 18);
      }
      break;
    }
    case WORK.stairOfPrayers: {
      const n = int(16, 22);
      const h = 80;
      poly([-100, 0, 100, 0, 46, h, -30, h], '#9aa77e');
      for (let k = 0; k < n; k++) {
        const u = k / n;
        const w = 30 - 17 * u;
        const y = u * h;
        poly([-w, y, w, y, w * 0.98, y + h / n, -w * 0.98, y + h / n], k % 2 ? lit : mid);
        if (k % 3 === 0) {
          for (const s of [-1, 1]) {
            c.fillStyle = gold;
            c.beginPath();
            c.arc(s * (w + 4), -y - 5, 1.8, 0, 7);
            c.fill();
            box(s * (w + 4) - 1, y, 2, 4);
          }
        }
      }
      for (let k = 0; k < 14; k++) {
        const u = r() * 0.8;
        const s = r() < 0.5 ? -1 : 1;
        bush(s * (36 + (1 - u) * 34 * r()), u * h, 6);
      }
      box(-15, h, 30, 16);
      arch(-5, h, 10, 12);
      poly([-21, h + 16, 21, h + 16, 0, h + 31], q.flag);
      break;
    }
    case WORK.whitePagoda: {
      const n = int(5, 8);
      const f = '#eef0ea';
      let y = steps(110, 2, 4);
      let w = 58;
      const h = 96 / n;
      for (let k = 0; k < n; k++) {
        box(-w / 2, y, w, h * 0.62, f, '#c9d0cb');
        for (let j = 0; j < 3; j++) arch(-w / 2 + w * (0.14 + j * 0.29), y, w * 0.15, h * 0.46, win);
        y += h * 0.62;
        c.beginPath();
        c.moveTo(-w * 0.78, -y - 3);
        c.quadraticCurveTo(-w * 0.5, -y, -w * 0.4, -y - h * 0.38);
        c.lineTo(w * 0.4, -y - h * 0.38);
        c.quadraticCurveTo(w * 0.5, -y, w * 0.78, -y - 3);
        c.closePath();
        c.fillStyle = k % 2 ? '#55707a' : '#48626a';
        c.fill();
        c.stroke();
        y += h * 0.38;
        w *= 0.88;
      }
      box(-1.5, y, 3, 14, gold, gold);
      break;
    }
    case WORK.greatLibrary: {
      const y = steps(180, 3, 3.4);
      for (let f = 0; f < 2; f++) {
        const w = 82 - f * 12;
        const z = y + f * 36;
        poly([-w, z, w, z, w, z + 30, -w, z + 30], mid);
        const n = 11 - f * 2;
        for (let k = 0; k < n; k++) {
          const x = -w + 6 + (k * (w * 2 - 12)) / (n - 1);
          if (k < n - 1) {
            arch(x + 3, z, (w * 2 - 12) / (n - 1) - 6, 24, '#6b4d33');
            for (let j = 0; j < 4; j++) {
              c.fillStyle = ['#a8324a', '#2b6f73', '#d9a322', '#e1eae6'][int(0, 3)];
              c.fillRect(x + 4 + j * 2.2, -z - 9 - j, 1.6, 7);
            }
          }
          col(x, z, 4, 30);
        }
        box(-w - 4, z + 30, w * 2 + 8, 6);
      }
      dome(0, y + 72, 24, '#7c9a94');
      flag(0, y + 95);
      break;
    }
    case WORK.starTower: {
      const h = 98 + r() * 14;
      const w = 19;
      box(-44, 0, 88, 14);
      poly([-w, 14, w, 14, w * 0.6, h, -w * 0.6, h], lit);
      poly([w * 0.35, 14, w, 14, w * 0.6, h, w * 0.2, h], mid, false);
      for (let k = 0; k < 8; k++) arch(-3 + (k % 2 ? 4 : -4), 20 + k * 9.6, 4.5, 6.5, win);
      box(-w, h, w * 2, 5);
      c.lineWidth = 1.6;
      c.strokeStyle = gold;
      for (const a of [0.35, -0.5, 1.4]) {
        c.beginPath();
        c.ellipse(0, -h - 19, 14, 5 + r() * 4, a, 0, 7);
        c.stroke();
      }
      c.lineWidth = 0.7;
      c.strokeStyle = INK;
      c.fillStyle = '#2b6f73';
      c.beginPath();
      c.arc(0, -h - 19, 4, 0, 7);
      c.fill();
      c.stroke();
      arch(-6, 0, 12, 12);
      break;
    }
    case WORK.moonObservatory: {
      const R = 42 + r() * 6;
      box(-72, 0, 144, 24);
      for (let k = 0; k < 8; k++) arch(-66 + k * 17, 3, 9, 15, win);
      box(-R - 3, 24, R * 2 + 6, 8);
      dome(0, 32, R, '#cfd9d8');
      c.save();
      c.rotate(0.35);
      c.fillStyle = INK;
      c.fillRect(-5, -32 - R + 7, 10, R * 0.75);
      c.fillStyle = gold;
      c.fillRect(-2.5, -32 - R - 10, 5, 34);
      c.strokeRect(-2.5, -32 - R - 10, 5, 34);
      c.restore();
      c.fillStyle = '#f6efd2';
      c.beginPath();
      c.arc(-74, -96, 9, 0, 7);
      c.fill();
      break;
    }
    case WORK.houseOfQuestions: {
      const n = int(5, 7);
      for (let k = 0; k < n; k++) {
        const x = -88 + (176 * k) / n;
        const w = 176 / n;
        const h = 26 + r() * 40;
        box(x, 0, w, h, [lit, mid, '#efe6cf'][k % 3]);
        for (let y = 0; y < h - 16; y += 17) {
          for (let j = 0; j < 2; j++) {
            arch(x + 4 + j * (w / 2 - 1), y, w / 3.4, 12, [win, '#2b6f73', '#a8324a', '#48626a'][int(0, 3)]);
          }
        }
        r() < 0.5
          ? dome(x + w / 2, h, w * 0.4, '#8aa8a0')
          : poly([x - 2, h, x + w + 2, h, x + w / 2, h + 14], '#b8653f');
      }
      break;
    }
    case WORK.hangingTerraces: {
      const n = int(5, 6);
      const h = 17;
      for (let k = 0; k < n; k++) {
        const w = 92 - k * (76 / n);
        const y = k * h;
        box(-w, y, w * 2, h);
        for (let x = -w + 5; x < w - 9; x += 14) arch(x, y, 8, 11, win);
      }
      for (let k = 0; k < n; k++) {
        const w = 92 - k * (76 / n);
        const y = (k + 1) * h;
        for (let x = -w; x < w; x += 7) {
          bush(x, y, 4.5);
          if (r() < 0.5) {
            c.strokeStyle = LEAF[int(0, 2)];
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(x, -y);
            c.quadraticCurveTo(x + 3, -y + 6, x + 1, -y + 7 + r() * 8);
            c.stroke();
          }
        }
      }
      c.lineWidth = 0.7;
      c.strokeStyle = INK;
      for (let k = 0; k < 3; k++) {
        const x = -10 + k * 10;
        const y = n * h;
        c.fillStyle = '#7a5b3c';
        c.fillRect(x - 0.8, -y - 12, 1.6, 12);
        bush(x, y + 11, 6);
      }
      break;
    }
    case WORK.gardenOfGlass: {
      for (let k = 0; k < 12; k++) {
        const x = -76 + k * 14;
        c.fillStyle = '#6d7b4c';
        {
          const t = 22 + r() * 20;
          c.fillRect(x, -t, 1.6, t);
        }
        bush(x, 14 + r() * 30, 9);
        if (r() < 0.6) {
          c.fillStyle = ['#a8324a', '#d9a322', '#e8d2dc'][int(0, 2)];
          c.beginPath();
          c.arc(x + 4, -18 - r() * 22, 2.4, 0, 7);
          c.fill();
        }
      }
      const pane = (x: number, y: number, R: number, t: number) => {
        c.fillStyle = 'rgba(190,222,224,.42)';
        c.beginPath();
        c.ellipse(x, -y, R, R * t, 0, Math.PI, 0);
        c.fill();
        c.strokeStyle = '#48727a';
        for (let k = 0; k <= 8; k++) {
          c.beginPath();
          c.ellipse(
            x,
            -y,
            Math.abs(R * Math.cos((k / 8) * Math.PI)),
            R * t,
            0,
            k < 4 ? Math.PI : -Math.PI / 2,
            k < 4 ? 1.5 * Math.PI : 0,
          );
          c.stroke();
        }
        for (const u of [0.35, 0.7]) {
          const w = R * Math.sqrt(1 - u * u);
          c.beginPath();
          c.moveTo(x - w, -y - R * t * u);
          c.lineTo(x + w, -y - R * t * u);
          c.stroke();
        }
      };
      for (const s of [-1, 1]) pane(s * 56, 6, 34, 1.1);
      pane(0, 6, 44, 1.75 + r() * 0.3);
      c.strokeStyle = INK;
      box(-94, 0, 188, 6);
      break;
    }
    case WORK.thousandFountains: {
      const n = 4;
      for (let k = 0; k < n; k++) {
        const w = 92 - k * 23;
        const y = k * 13;
        box(-w, y, w * 2, 10);
        c.fillStyle = '#8fc0cb';
        c.beginPath();
        c.ellipse(0, -y - 10, w - 2, 3, 0, 0, 7);
        c.fill();
        c.stroke();
      }
      c.strokeStyle = 'rgba(240,250,250,.9)';
      c.lineWidth = 1.1;
      for (let k = 0; k < n; k++) {
        const w = 92 - k * 23;
        const y = k * 13 + 10;
        for (let x = -w + 6; x < w; x += 10) {
          const s = x < 0 ? -1 : 1;
          const h = 9 + r() * 7;
          c.beginPath();
          c.moveTo(x, -y);
          c.quadraticCurveTo(x + s * 3, -y - h * 1.7, x + s * 7, -y + 1);
          c.stroke();
        }
      }
      for (let a = -3; a <= 3; a++) {
        c.beginPath();
        c.moveTo(0, -49);
        c.quadraticCurveTo(a * 5, -112, a * 9, -50);
        c.stroke();
      }
      c.strokeStyle = INK;
      break;
    }
    case WORK.lighthouse: {
      const h = 90 + r() * 16;
      poly([-60, -6, 60, -6, 44, 8, -40, 8], '#8b8a7c');
      box(-26, 8, 52, 24);
      box(-18, 32, 36, h - 60);
      box(-12, h - 28, 24, 24);
      for (let k = 0; k < 5; k++) arch(-3, 36 + k * ((h - 66) / 5), 5, 8, win);
      box(-15, h - 4, 30, 4);
      poly([-60, h + 26, -60, h - 14, -5, h + 5], 'rgba(255,236,170,.4)', false);
      poly([100, h + 30, 100, h - 20, 5, h + 5], 'rgba(255,236,170,.4)', false);
      box(-8, h, 16, 12, '#ffe9a0', '#ffd45e');
      dome(0, h + 12, 10, '#a8324a');
      arch(-6, 8, 12, 17);
      break;
    }
    case WORK.colossus: {
      for (const s of [-1, 1]) box(s * 24 - 15, -8, 30, 18);
      const b = '#b98a4b';
      const d = '#8f6733';
      const leg = (s: number) => poly([s * 17, 10, s * 31, 10, s * 21, 58, s * 1, 58], s > 0 ? d : b);
      leg(-1);
      leg(1);
      poly([-22, 48, 22, 48, 17, 66, -17, 66], q.flag);
      poly([-17, 64, 17, 64, 25, 94, -25, 94], b);
      poly([6, 64, 17, 64, 25, 94, 9, 94], d, false);
      poly([-25, 94, -17, 90, -26, 62, -33, 64], b);
      poly([25, 94, 17, 88, 34, 104, 40, 124, 46, 122, 40, 98], d);
      c.fillStyle = b;
      c.beginPath();
      c.ellipse(0, -104, 8, 10, 0, 0, 7);
      c.fill();
      c.stroke();
      for (let k = -3; k <= 3; k++) {
        poly([k * 2.6 - 1, 111, k * 2.6 + 1, 111, k * 4.6, 121 - Math.abs(k)], gold);
      }
      c.fillStyle = '#ffd45e';
      c.beginPath();
      c.ellipse(43, -130, 4.5, 8, 0, 0, 7);
      c.fill();
      c.stroke();
      break;
    }
    case WORK.canalOfKings: {
      poly([-100, 0, 100, 0, 100, 16, -100, 16], mid);
      poly([-62, -26, 62, -26, 9, 16, -9, 16], '#6fa3b2');
      for (const s of [-1, 1]) {
        for (let k = 4; k >= 0; k--) {
          const u = k / 4.6;
          const x = s * (72 - 56 * u);
          const z = 1 - 0.72 * u;
          const y = -8 + 24 * u;
          box(x - 8 * z, y, 16 * z, 12 * z);
          poly(
            [x - 6 * z, y + 12 * z, x + 6 * z, y + 12 * z, x + 4.5 * z, y + 44 * z, x - 4.5 * z, y + 44 * z],
            lit,
          );
          c.fillStyle = lit;
          c.beginPath();
          c.arc(x, -(y + 50 * z), 5 * z, 0, 7);
          c.fill();
          c.stroke();
          poly(
            [
              x - 5 * z,
              y + 54 * z,
              x + 5 * z,
              y + 54 * z,
              x + 6 * z,
              y + 60 * z,
              x,
              y + 56 * z,
              x - 6 * z,
              y + 60 * z,
            ],
            gold,
          );
        }
      }
      poly([-7, -13, 9, -13, 12, -8, -10, -8], '#7a5b3c');
      poly([1, -7, 1, 12, 12, -6], '#eef0ea');
      break;
    }
    case WORK.hallOfAThousandPillars: {
      const y = steps(190, 2, 4);
      const h = 52 + r() * 8;
      poly([-86, y, 86, y, 86, y + h, -86, y + h], '#5f5344');
      for (let row = 2; row >= 0; row--) {
        const n = 9 + row * 4;
        const z = 1 - row * 0.13;
        c.globalAlpha = 1;
        for (let k = 0; k < n; k++) {
          const x = -82 * z + (164 * z * k) / (n - 1);
          if (row) {
            c.fillStyle = row > 1 ? '#7d6f5b' : '#a3917a';
            c.fillRect(x - 2.4 * z, -(y + h), 4.8 * z, h);
          } else col(x, y, 8, h);
        }
      }
      box(-94, y + h, 188, 9);
      for (let x = -88; x < 88; x += 9) {
        c.fillStyle = q.flag;
        c.fillRect(x, -(y + h + 6), 4, 3.4);
      }
      box(-86, y + h + 9, 172, 5);
      break;
    }
    case WORK.labyrinth: {
      const n = int(5, 6);
      const S = 0.52;
      const P = (x: number, y: number): [number, number] => [x, 34 + y * S * 0.9];
      poly([-98, -14, 98, -14, 82, 84, -82, 84], '#c9c3a0');
      const wall = (x0: number, y0: number, x1: number, y1: number) => {
        const sx = (y: number) => 0.92 - y / 900;
        const a = P(x0 * sx(y0), y0);
        const b = P(x1 * sx(y1), y1);
        poly([a[0], a[1], b[0], b[1], b[0], b[1] + 8, a[0], a[1] + 8], Math.abs(x0 - x1) < 1 ? mid : lit);
      };
      const rings = Array.from({ length: n }, (_, k) => ({ a: 92 - k * (80 / n), g: int(0, 3) }));
      for (const { a, g: hole } of rings) {
        const cut = a * 0.22;
        if (hole === 0) {
          wall(-a, a, -cut, a);
          wall(cut, a, a, a);
        } else wall(-a, a, a, a);
      }
      for (const { a, g: hole } of rings) {
        for (const s of [-1, 1]) {
          if (hole === (s < 0 ? 1 : 2)) {
            wall(s * a, a, s * a, a * 0.25);
            wall(s * a, -a * 0.2, s * a, -a);
          } else wall(s * a, a, s * a, -a);
        }
      }
      for (const { a, g: hole } of [...rings].reverse()) {
        const cut = a * 0.22;
        if (hole === 3 || a > 91) {
          wall(-a, -a, -cut, -a);
          wall(cut, -a, a, -a);
        } else wall(-a, -a, a, -a);
      }
      box(-3, 31, 6, 14, gold, '#b8872a');
      break;
    }
    case WORK.longBridge: {
      const n = int(5, 7);
      const w = 210 / n;
      for (let k = 0; k < n; k++) {
        const x = -105 + k * w;
        c.beginPath();
        c.moveTo(x, 12);
        c.lineTo(x, -34);
        c.lineTo(x + w, -34);
        c.lineTo(x + w, 12);
        c.lineTo(x + w - 4, 12);
        c.arc(x + w / 2, -4, w / 2 - 4, 0, Math.PI, true);
        c.lineTo(x + 4, 12);
        c.closePath();
        c.fillStyle = lit;
        c.fill();
        c.stroke();
        poly([x - 5, -12, x + 5, -12, x + 4, 8, x - 4, 8], mid);
        if (k) box(x - 5, 34, 10, 16 + (k % 2) * 7);
      }
      box(-105, 34, 210, 6);
      for (let k = 0; k < 9; k++) {
        const x = -90 + r() * 180;
        c.fillStyle = [q.flag, INK, '#7a5b3c'][k % 3];
        c.fillRect(x, -47, 2.4, 6);
        c.beginPath();
        c.arc(x + 1.2, -48.5, 1.5, 0, 7);
        c.fill();
      }
      break;
    }
    case WORK.bronzeGate: {
      const h = 70 + r() * 12;
      for (const s of [-1, 1]) {
        box(s * 82 - 22, 0, 44, 34);
        box(s * 47 - 17, 0, 34, h + 14);
        for (let k = 0; k < 4; k++) box(s * 47 - 17 + k * 9.4, h + 14, 5.4, 6);
        flag(s * 47, h + 20);
      }
      box(-30, 0, 60, h);
      arch(-24, 0, 48, h - 8, '#7c5a2c');
      for (const s of [-1, 1]) {
        for (let y = 4; y < h - 30; y += 11) {
          for (let j = 0; j < 2; j++) {
            c.fillStyle = '#c4934a';
            c.fillRect(s < 0 ? -21 + j * 10 : 3 + j * 10, -y - 8, 8, 8);
            c.fillStyle = '#e4bd74';
            c.beginPath();
            c.arc((s < 0 ? -17 : 7) + j * 10, -y - 4, 2, 0, 7);
            c.fill();
          }
        }
      }
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -h + 8);
      c.stroke();
      break;
    }
    case WORK.tombOfKings: {
      c.beginPath();
      c.moveTo(-104, 0);
      let x = -104;
      while (x < 104) {
        c.lineTo(x, -(70 + 38 * Math.cos(x / 70) + r() * 9));
        x += 9;
      }
      c.lineTo(104, 0);
      c.closePath();
      c.fillStyle = dark;
      c.fill();
      c.stroke();
      poly([-46, 0, 46, 0, 46, 74, -46, 74], lit);
      for (let k = 0; k < 6; k++) if (k !== 2 && k !== 3) col(-40 + k * 16, 0, 6, 44);
      arch(-10, 0, 20, 36, '#1d2427');
      box(-48, 44, 96, 6);
      for (const s of [-1, 0, 1]) {
        const X = s * 26;
        poly([X - 7, 50, X + 7, 50, X + 5, 64, X - 5, 64], mid);
        c.fillStyle = mid;
        c.beginPath();
        c.arc(X, -67, 4, 0, 7);
        c.fill();
        c.stroke();
      }
      poly([-50, 74, 50, 74, 0, 94], lit);
      for (let k = 0; k < 7; k++) bush(-90 + k * 30, 60 + 38 * Math.cos((-90 + k * 30) / 70), 5);
      break;
    }
    default: {
      const y = steps(150, 4, 5);
      box(-40, y, 80, 50);
      arch(-9, y, 18, 30);
      flag(0, y + 50);
    }
  }
  if (q.gone) {
    c.globalCompositeOperation = 'destination-out';
    let x = -120;
    let h = 26 + r() * 20;
    c.beginPath();
    c.moveTo(-120, -170);
    while (x < 122) {
      c.lineTo(x, -h);
      x += 5 + r() * 10;
      c.lineTo(x, -h + (r() - 0.5) * 5);
      h = Math.min(74, Math.max(9, h + (r() - 0.5) * 38));
    }
    c.lineTo(122, -170);
    c.fill();
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(92,110,84,.3)';
    c.fillRect(-130, -170, 260, 200);
    c.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 30; k++) {
      const a = -98 + r() * 196;
      const s = 2 + r() * 6;
      if (wet && r() < 0.6) continue;
      poly(
        [a, -4 - r() * 6, a + s, -5 - r() * 5, a + s * 0.9, s * 0.4, a + s * 0.2, s * 0.6],
        [lit, mid, dark][k % 3],
      );
    }
    for (let k = 0; k < 11; k++) bush(-95 + r() * 190, 0, 3 + r() * 4);
  }
  g.drawImage(sh, 0, 0, W, H);
  // Someone to measure it against.
  g.save();
  g.translate(W / 2 + (q.seed % 2 ? 1 : -1) * 84 * U, foot + (wet ? 3 : 9) * U);
  for (let k = 0; k < (q.gone ? 1 : 3); k++) {
    g.fillStyle = [q.flag, INK, '#7a5b3c'][k];
    g.fillRect(k * 4 * U, -5 * U, 1.9 * U, 5 * U);
    g.beginPath();
    g.arc((k * 4 + 0.95) * U, -6 * U, 1.2 * U, 0, 7);
    g.fill();
  }
  g.restore();
}
