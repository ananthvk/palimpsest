// A picture of a city that is not on the ground: in the sky, under it, on a back, in trees, in ice or below the sea.
import type { HighKind } from '../sim/heights';
import type { Beast, Plant } from '../sim/life';
import { beast, plant } from './life';

export interface HeightView {
  kind: HighKind;
  seed: number;
  /** People, in thousands. */ size: number;
  deep: number;
  flag: number;
  beast?: Beast;
  tree?: Plant;
}
type G = CanvasRenderingContext2D;
type Dice = () => number;
const W = 344;
const H = 200;
const INK = '#16313b';

/** A stream of chances that is always the same for the same city. */
function dice(seed: number): Dice {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
function shape(g: G, pts: number[], fill: string | CanvasGradient, line = INK, width = 0.9) {
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (width) {
    g.strokeStyle = line;
    g.lineWidth = width;
    g.stroke();
  }
}
function wash(g: G, top: string, bottom: string) {
  const q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, top);
  q.addColorStop(1, bottom);
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
}
function glow(g: G, x: number, y: number, r: number, colour: string) {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, colour);
  q.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = q;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
const WALLS = ['#efe5cf', '#e2d3b4', '#d8c49c', '#cdb894'];
const ROOFS = ['#a8553f', '#8c4a3c', '#5f6f7d', '#7a5a49'];

/** One house standing on (x, y). Bigger places grow towers. */
function house(g: G, r: Dice, x: number, y: number, k: number, flag: number, lit = 0.35) {
  const w = (7 + r() * 6) * k;
  const tall = r() < 0.22 ? 2.4 : 1;
  const h = (8 + r() * 7) * k * tall;
  shape(g, [x - w / 2, y, x + w / 2, y, x + w / 2, y - h, x - w / 2, y - h], WALLS[(r() * 4) | 0]);
  const roof = r() < 0.18 ? css(flag) : ROOFS[(r() * 4) | 0];
  shape(
    g,
    [x - w / 2 - 1.4 * k, y - h, x, y - h - (tall > 1 ? 11 : 6) * k, x + w / 2 + 1.4 * k, y - h],
    roof,
  );
  g.fillStyle = r() < lit ? '#ffd873' : '#4b5f66';
  for (let q = y - 4 * k; q > y - h + 3 * k; q -= 5 * k) g.fillRect(x - 1 * k, q - 1.5 * k, 2 * k, 2.6 * k);
  if (tall > 1) {
    g.strokeStyle = INK;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(x, y - h - 11 * k);
    g.lineTo(x, y - h - 18 * k);
    g.stroke();
    shape(g, [x, y - h - 18 * k, x + 7 * k, y - h - 16 * k, x, y - h - 14 * k], css(flag), INK, 0.6);
  }
}
/** Houses in rows along a line from x0 to x1, the far ones first. */
function town(
  g: G,
  r: Dice,
  v: HeightView,
  x0: number,
  x1: number,
  y: (x: number) => number,
  k = 1,
  lit?: number,
) {
  const n = Math.min(34, Math.max(5, Math.round((x1 - x0) / 13 + Math.sqrt(v.size) * 1.1)));
  for (let row = 1; row >= 0; row--) {
    for (let i = 0; i < n / 2; i++) {
      const x = x0 + ((i + 0.3 + r() * 0.4) / (n / 2)) * (x1 - x0);
      house(g, r, x, y(x) - row * 5 * k, k * (row ? 0.8 : 1), v.flag, lit);
    }
  }
}
function clouds(g: G, r: Dice, y: number, n: number, a: number) {
  g.fillStyle = `rgba(255,255,255,${a})`;
  for (let i = 0; i < n; i++) {
    const x = r() * W;
    const cy = y + (r() - 0.5) * 26;
    for (let q = 0; q < 5; q++) {
      g.beginPath();
      g.ellipse(
        x + (q - 2) * 11,
        cy - (2 - Math.abs(q - 2)) * 3,
        13,
        6 + (2 - Math.abs(q - 2)) * 2.4,
        0,
        0,
        7,
      );
      g.fill();
    }
  }
}

function sky(g: G, r: Dice, v: HeightView) {
  wash(g, '#8fb9cf', '#f0e9d2');
  // Fields far below, with the shadow of the city on them.
  shape(g, [0, 176, W, 170, W, H, 0, H], '#a9b982', INK, 0);
  for (let i = 0; i < 9; i++) {
    shape(
      g,
      [i * 40, 178, i * 40 + 34, 177, i * 40 + 30, H, i * 40 - 8, H],
      i % 2 ? '#b8c48c' : '#9aae78',
      INK,
      0,
    );
  }
  g.fillStyle = 'rgba(30,50,60,.28)';
  g.beginPath();
  g.ellipse(W / 2 + 16, 188, 88, 8, 0, 0, 7);
  g.fill();
  clouds(g, r, 56, 4, 0.55);
  const top = 98;
  const half = 96 + Math.min(30, Math.sqrt(v.size) * 2);
  glow(g, W / 2, 150, 60, 'rgba(120,96,210,.5)');
  const rock = [W / 2 - half, top];
  for (let i = 1; i < 14; i++) {
    const t = i / 14;
    const depth = (1 - Math.abs(t * 2 - 1) ** 1.4) * 62;
    rock.push(W / 2 - half + t * half * 2, top + 6 + depth * (0.75 + r() * 0.5));
  }
  rock.push(W / 2 + half, top);
  const stone = g.createLinearGradient(0, top, 0, top + 70);
  stone.addColorStop(0, '#8d7f6c');
  stone.addColorStop(1, '#5d5678');
  shape(g, rock, stone);
  g.strokeStyle = 'rgba(164,140,240,.9)';
  g.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) {
    let x = W / 2 + (r() - 0.5) * half;
    let y = top + 10;
    g.beginPath();
    g.moveTo(x, y);
    for (let q = 0; q < 4; q++) g.lineTo((x += (r() - 0.5) * 16), (y += 7 + r() * 5));
    g.stroke();
  }
  shape(
    g,
    [W / 2 - half - 3, top, W / 2 + half + 3, top, W / 2 + half - 6, top + 7, W / 2 - half + 6, top + 6],
    '#7d9f58',
  );
  town(g, r, v, W / 2 - half + 10, W / 2 + half - 10, () => top + 1);
  // Baskets on ropes are the only road.
  for (const side of [-1, 1]) {
    const x = W / 2 + side * half * 0.8;
    g.strokeStyle = INK;
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(x, top + 6);
    g.lineTo(x + side * 6, 178);
    g.stroke();
    shape(
      g,
      [x, 142 + side * 9, x + 9, 142 + side * 9, x + 7, 150 + side * 9, x + 2, 150 + side * 9],
      '#b98a4a',
    );
  }
  clouds(g, r, 148, 3, 0.75);
}
function below(g: G, r: Dice, v: HeightView) {
  wash(g, '#4b4038', '#1d1a22');
  g.fillStyle = '#9fc0cc';
  g.fillRect(0, 0, W, 24);
  shape(g, [0, 24, 60, 16, 130, 22, 190, 13, 270, 20, W, 17, W, 32, 0, 32], '#7d9f58');
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,240,210' : '0,0,0'},${0.05 + r() * 0.06})`;
    g.fillRect(r() * W, 34 + r() * 170, 2 + r() * 8, 1.5);
  }
  const levels = Math.min(5, Math.max(2, v.deep));
  const gap = (H - 44) / levels;
  for (let i = 0; i < levels; i++) {
    const y = 44 + (i + 1) * gap - 6;
    const x0 = 26 + r() * 34;
    const x1 = W - 26 - r() * 34;
    const roof = y - gap + 9;
    glow(g, (x0 + x1) / 2, y - 8, 120, 'rgba(255,196,96,.26)');
    g.beginPath();
    g.moveTo(x0, y);
    g.lineTo(x0, roof + 9);
    const arches = 5;
    for (let q = 0; q < arches; q++) {
      const a = x0 + (q / arches) * (x1 - x0);
      const b = x0 + ((q + 1) / arches) * (x1 - x0);
      g.quadraticCurveTo((a + b) / 2, roof - 7, b, roof + 9);
    }
    g.lineTo(x1, y);
    g.closePath();
    g.fillStyle = 'rgba(214,160,96,.32)';
    g.fill();
    g.strokeStyle = '#120f14';
    g.lineWidth = 1.2;
    g.stroke();
    town(g, r, { ...v, size: v.size / levels }, x0 + 10, x1 - 10, () => y, Math.min(0.85, gap / 40), 0.9);
    // Lamps, or something that grows and gives light.
    for (let q = 0; q < 5; q++) {
      const x = x0 + 8 + r() * (x1 - x0 - 16);
      const c = i % 2 ? '120,230,200' : '150,170,255';
      glow(g, x, y - 2, 9, `rgba(${c},.8)`);
      shape(g, [x - 3, y - 4, x, y - 8, x + 3, y - 4], `rgb(${c})`, INK, 0.5);
    }
    if (i < levels - 1) {
      const x = x0 + 20 + r() * (x1 - x0 - 40);
      g.strokeStyle = '#d8b27a';
      g.lineWidth = 1;
      for (let q = 0; q < gap; q += 4) {
        g.beginPath();
        g.moveTo(x - 4, y + q);
        g.lineTo(x + 4, y + q);
        g.stroke();
      }
    }
  }
}
function carried(g: G, r: Dice, v: HeightView) {
  wash(g, '#cfe1dc', '#efe6c4');
  shape(g, [0, 128, 90, 118, 190, 126, 270, 116, W, 124, W, H, 0, H], '#c7c98c', INK, 0);
  shape(g, [0, 166, W, 160, W, H, 0, H], '#a9b46f', INK, 0);
  const herd = [
    { x: 6, y: 62, s: 0.34 },
    { x: 214, y: 58, s: 0.36 },
    { x: 62, y: 52, s: 0.66 },
  ];
  for (const { x, y, s } of herd) {
    g.save();
    g.translate(x, y);
    if (v.beast) beast(g, { ...v.beast }, 330 * s, 210 * s, 0.86);
    g.restore();
    const mid = x + 165 * s;
    const back = y + 104 * s;
    const wide = 82 * s;
    shape(
      g,
      [mid - wide, back + 5, mid + wide, back + 5, mid + wide - 8, back + 13, mid - wide + 8, back + 13],
      '#8a6a45',
    );
    town(g, r, { ...v, size: v.size * s }, mid - wide + 6, mid + wide - 6, () => back + 5, 0.5 + s * 0.55);
  }
}
function treetops(g: G, r: Dice, v: HeightView) {
  wash(g, '#d6e6da', '#b9cfa6');
  shape(g, [0, 184, W, 180, W, H, 0, H], '#7f9860', INK, 0);
  const at = [28, 130, 236];
  for (const x of at) {
    g.save();
    g.translate(x - 26, -2);
    if (v.tree) plant(g, v.tree, 140, 192);
    g.restore();
  }
  const decks = at.map((x, i) => ({ x: x + 44, y: 118 + (i % 2) * 18 }));
  g.lineWidth = 1.2;
  g.strokeStyle = '#6b4d2f';
  for (let i = 0; i < 2; i++) {
    g.beginPath();
    g.moveTo(decks[i].x + 30, decks[i].y);
    g.quadraticCurveTo(
      (decks[i].x + decks[i + 1].x) / 2,
      Math.max(decks[i].y, decks[i + 1].y) + 13,
      decks[i + 1].x - 30,
      decks[i + 1].y,
    );
    g.stroke();
  }
  for (const { x, y } of decks) {
    for (const [dy, half] of [
      [0, 36],
      [-42, 24],
    ]) {
      shape(
        g,
        [x - half, y + dy, x + half, y + dy, x + half - 5, y + dy + 5, x - half + 5, y + dy + 5],
        '#9b7447',
      );
      town(g, r, { ...v, size: v.size / 8 }, x - half + 5, x + half - 5, () => y + dy, 0.66);
    }
  }
}
function inIce(g: G, r: Dice, v: HeightView) {
  wash(g, '#dcebf3', '#6f9dba');
  for (let i = 0; i < 16; i++) {
    const x = r() * W;
    const y = r() * H;
    shape(
      g,
      [x, y, x + 30 + r() * 40, y - 14, x + 60 + r() * 20, y + 30, x + 10, y + 40],
      `rgba(255,255,255,${0.08 + r() * 0.14})`,
      INK,
      0,
    );
  }
  for (const [y, x0, x1] of [
    [92, 60, 290],
    [172, 30, 316],
  ]) {
    glow(g, (x0 + x1) / 2, y - 14, 110, 'rgba(255,214,140,.55)');
    g.beginPath();
    g.moveTo(x0, y);
    g.bezierCurveTo(x0 + 10, y - 74, x1 - 10, y - 74, x1, y);
    g.closePath();
    g.fillStyle = 'rgba(36,78,112,.45)';
    g.fill();
    g.strokeStyle = '#eaf6fc';
    g.lineWidth = 2;
    g.stroke();
    town(g, r, { ...v, size: v.size / 2 }, x0 + 24, x1 - 24, () => y, 0.9, 0.8);
  }
}
function seabed(g: G, r: Dice, v: HeightView) {
  wash(g, '#5fa0ae', '#0f3446');
  g.fillStyle = 'rgba(255,255,255,.07)';
  for (let i = 0; i < 5; i++) {
    shape(
      g,
      [i * 76 + 10, 0, i * 76 + 44, 0, i * 76 + 4, H, i * 76 - 60, H],
      'rgba(255,255,255,.06)',
      INK,
      0,
    );
  }
  shape(g, [0, 176, 80, 170, 170, 178, 260, 169, W, 176, W, H, 0, H], '#a4946c', INK, 0);
  for (const [x, rad] of [
    [172, 74],
    [66, 42],
    [284, 40],
  ]) {
    glow(g, x, 160, rad, 'rgba(255,222,140,.55)');
    g.save();
    town(
      g,
      r,
      { ...v, size: (v.size * rad) / 90 },
      x - rad * 0.68,
      x + rad * 0.68,
      () => 176,
      rad / 74,
      0.95,
    );
    g.restore();
    g.beginPath();
    g.arc(x, 176, rad, Math.PI, 0);
    g.closePath();
    g.fillStyle = 'rgba(190,236,240,.16)';
    g.fill();
    g.strokeStyle = 'rgba(226,248,250,.9)';
    g.lineWidth = 1.6;
    g.stroke();
    g.beginPath();
    g.arc(x, 176, rad - 6, Math.PI * 1.15, Math.PI * 1.36);
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(255,255,255,.4)';
    g.stroke();
  }
  g.strokeStyle = 'rgba(230,250,250,.7)';
  g.lineWidth = 0.8;
  for (let i = 0; i < 24; i++) {
    g.beginPath();
    g.arc(172 + (r() - 0.5) * 220, r() * 150, 1 + r() * 2.4, 0, 7);
    g.stroke();
  }
}
const DRAW: Record<HighKind, (g: G, r: Dice, v: HeightView) => void> = {
  air: sky,
  under: below,
  back: carried,
  tree: treetops,
  ice: inIce,
  sea: seabed,
};

/** Draws the city into a canvas, at the size of the other city pictures. */
export function drawHeight(c: HTMLCanvasElement, v: HeightView) {
  const scale = Math.min(3, Math.max(2, devicePixelRatio || 1));
  c.width = W * scale;
  c.height = H * scale;
  const g = c.getContext('2d')!;
  g.scale(scale, scale);
  g.lineJoin = 'round';
  DRAW[v.kind](g, dice(v.seed), v);
}
