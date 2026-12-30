// The rich look close up: the real plants of each country, as the encyclopedia draws them, and houses by age, climate and
// people. Everything is drawn once and kept as a small picture.
import type { StaticMap } from '../sim/terrain';
import type { Plant } from '../sim/life';
import { nature } from '../game/nature';
import { hash } from '../sim/rng';
import { B } from '../sim/kinds';

type G = CanvasRenderingContext2D;
const PLANT = 132;
const HOUSE = 96;
let art: typeof import('./life') | null = null;
let asked = false;
let ready = () => {};
/** Tells the map to draw again once the plant pictures can be made. */
export const whenGrown = (f: () => void) => {
  ready = f;
};
const kept = new Map<string, HTMLCanvasElement>();
function picture(key: string, size: number, f: (g: G) => void): HTMLCanvasElement {
  let c = kept.get(key);
  if (!c) {
    if (kept.size > 400) kept.clear();
    c = document.createElement('canvas');
    c.width = c.height = size;
    f(c.getContext('2d')!);
    kept.set(key, c);
  }
  return c;
}
/** Plants that make a country look the way it does from the air, most of it first. */
const TALL = new Set(['tree', 'fir', 'palm', 'cap', 'cactus']);
const LOW = new Set(['bush', 'fern', 'cactus', 'flower', 'grass']);
const byBiome = new WeakMap<StaticMap, Map<number, Plant[]>>();
function growing(m: StaticMap, biome: number): Plant[] {
  let all = byBiome.get(m);
  if (!all) byBiome.set(m, (all = new Map()));
  let here = all.get(biome);
  if (!here) {
    const local = nature(m).plants.filter(p => p.biomes.includes(biome));
    const tall = local.filter(p => TALL.has(p.form) && p.height > 1);
    here = tall.length ? tall : local.filter(p => LOW.has(p.form));
    all.set(biome, here);
  }
  return here;
}
/** How many plants to a province. Open country has a few, scattered. */
export const THICK: Partial<Record<number, number>> = {
  [B.Taiga]: 2.6,
  [B.Forest]: 2.8,
  [B.Jungle]: 3.6,
  [B.Mediterranean]: 1.4,
  [B.Savanna]: 0.6,
  [B.Marsh]: 0.8,
  [B.Steppe]: 0.12,
  [B.Grass]: 0.25,
  [B.Desert]: 0.14,
  [B.Mountain]: 0.5,
};
/** A picture of what grows in a place, and how large to draw it. `u` picks among the kinds there. */
export function growth(m: StaticMap, biome: number, u: number): [HTMLCanvasElement, number] | null {
  if (!art) {
    if (!asked) {
      asked = true;
      void import('./life').then(a => {
        art = a;
        ready();
      });
    }
    return null;
  }
  const here = growing(m, biome);
  if (!here.length) return null;
  // The first kinds of a country are its common ones.
  const p = here[Math.floor(u * u * here.length)];
  const pic = picture(`${m.cfg.seed}|${m.cfg.nature ?? ''}|${p.id}`, PLANT, g => {
    g.translate(-PLANT * 0.15, -PLANT * 0.18);
    g.scale(1.3, 1.3);
    art!.plant(g, p, PLANT, PLANT * 0.98);
  });
  return [pic, 0.62 + Math.min(0.5, Math.sqrt(p.height) * 0.09)];
}

const shade = (c: string, by: number) => {
  const n = parseInt(c.slice(1), 16);
  const f = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * by)));
  return `rgb(${f(16)},${f(8)},${f(0)})`;
};
/** What walls are made of, by the country around: planks, stone, mud, reed. */
const WALLS: Record<string, string[]> = {
  cold: ['#b08a62', '#9c7650', '#c2a27c'],
  mild: ['#efe5cf', '#e4d2b2', '#d9c3a0'],
  dry: ['#ead2a4', '#dcbf8b', '#e6c795'],
  wet: ['#cdb488', '#bfa274', '#d8c49c'],
};
const climate = (b: number) =>
  b === B.Tundra || b === B.Taiga || b === B.Ice || b === B.Mountain
    ? 'cold'
    : b === B.Desert || b === B.Steppe || b === B.Savanna || b === B.Mediterranean
      ? 'dry'
      : b === B.Jungle || b === B.Marsh
        ? 'wet'
        : 'mild';
const COVER: Record<string, string[]> = {
  cold: ['#5f7470', '#7a5a44', '#4f6a62'],
  mild: ['#b35a45', '#8b5a48', '#6d7f86'],
  dry: ['#d6b47c', '#c08a56', '#b8674a'],
  wet: ['#a98a55', '#7f8a4c', '#9a6b48'],
};
type Shape = 'gable' | 'hip' | 'round' | 'flat' | 'steep' | 'curved';
/** Roofs suit the weather first: steep where snow lies, flat where it never rains. The people choose among what is left. */
const ROOFS: Record<string, Shape[]> = {
  cold: ['steep', 'gable', 'steep', 'hip'],
  mild: ['gable', 'hip', 'curved', 'steep'],
  dry: ['flat', 'round', 'flat', 'hip'],
  wet: ['steep', 'curved', 'round', 'hip'],
};
const box = (g: G, x: number, y: number, w: number, h: number, fill: string) => {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
  g.strokeRect(x, y, w, h);
};
const shape = (g: G, p: number[], fill: string) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.stroke();
};
function roof(g: G, kind: Shape, w: number, y: number, c: string) {
  const dark = shade(c, 0.78);
  if (kind === 'flat') {
    box(g, -w - 1.5, y - 4, 2 * w + 3, 4, dark);
    return;
  }
  if (kind === 'round') {
    g.beginPath();
    g.ellipse(0, y, w + 1, w * 0.95, 0, Math.PI, 0);
    g.closePath();
    g.fillStyle = c;
    g.fill();
    g.stroke();
    return;
  }
  if (kind === 'curved') {
    g.beginPath();
    g.moveTo(-w - 7, y - 1);
    g.quadraticCurveTo(-w * 0.5, y - 3, -w * 0.35, y - 15);
    g.lineTo(w * 0.35, y - 15);
    g.quadraticCurveTo(w * 0.5, y - 3, w + 7, y - 1);
    g.closePath();
    g.fillStyle = c;
    g.fill();
    g.stroke();
    return;
  }
  const tall = kind === 'steep' ? 23 : 14;
  const ridge = kind === 'hip' ? w * 0.45 : 0;
  shape(g, [-w - 4, y, -ridge, y - tall, ridge, y - tall, w + 4, y], c);
  shape(g, [ridge, y - tall, w + 4, y, w * 0.35, y], dark);
}
/** `age` as in folk.ts: 0 huts, 1 houses, 2 stone towns, 3 brick, 4 towers, 5 domes. `size` 0 or 1. */
export function dwelling(age: number, size: number, biome: number, people: number): HTMLCanvasElement {
  const land = climate(biome);
  const taste = hash(people, 5) % 4;
  const tone = hash(people, 6) % 3;
  return picture(`d${age}|${size}|${land}|${taste}|${tone}`, HOUSE, g => {
    g.translate(HOUSE / 2, HOUSE - 8);
    g.scale(1.7, 1.7);
    g.lineJoin = 'round';
    g.lineWidth = 1.3;
    g.strokeStyle = '#2a3b3a';
    g.fillStyle = 'rgba(20,40,44,.2)';
    g.beginPath();
    g.ellipse(3, 0, 16, 3.4, 0, 0, 7);
    g.fill();
    BUILD[age](g, size, WALLS[land][tone], COVER[land][tone], ROOFS[land][taste]);
  });
}
const window = (g: G, x: number, y: number, w = 2.4, h = 3.2) => {
  g.fillStyle = '#41545a';
  g.fillRect(x - w / 2, y, w, h);
};
const door = (g: G, h: number) => {
  g.fillStyle = '#4b3a33';
  g.fillRect(-2, -h, 4, h);
};
const BUILD: ((g: G, size: number, wall: string, cover: string, kind: Shape) => void)[] = [
  (g, size, wall, _cover, kind) => {
    const w = size ? 10 : 7.5;
    box(g, -w, -7, 2 * w, 7, wall);
    roof(g, kind === 'flat' ? 'round' : kind === 'curved' ? 'steep' : kind, w, -7, '#a98a55');
    door(g, 5);
  },
  (g, size, wall, cover, kind) => {
    const h = size ? 13 : 10;
    box(g, -9, -h, 18, h, wall);
    roof(g, kind, 9, -h, cover);
    door(g, 6.5);
    window(g, -5.4, -h + 3);
    window(g, 5.4, -h + 3);
  },
  (g, size, wall, cover, kind) => {
    const h = size ? 21 : 14;
    box(g, -9, -h, 18, h, wall);
    g.strokeStyle = 'rgba(42,59,58,.45)';
    for (let y = -h + 6; y < -4; y += 6) g.strokeRect(-9, y, 18, 0.1);
    g.strokeStyle = '#2a3b3a';
    roof(g, kind, 9, -h, cover);
    door(g, 6.5);
    for (let y = -h + 2; y < -8; y += 6) for (const x of [-5, 0, 5]) window(g, x, y, 2.2, 3);
  },
  (g, size, _wall, cover, kind) => {
    const h = size ? 22 : 15;
    box(g, -10, -h, 20, h, size ? '#b9705a' : '#c98f74');
    roof(g, kind === 'round' ? 'hip' : kind, 10, -h, shade(cover, 0.8));
    box(g, 5, -h - 14, 3.4, 9, '#8d5646');
    door(g, 6);
    for (let y = -h + 3; y < -8; y += 6.4) for (const x of [-6.4, -2, 2, 6.4]) window(g, x, y, 2, 3.4);
  },
  (g, size, wall) => {
    const h = size ? 40 : 21;
    const w = size ? 7 : 9;
    box(g, -w, -h, 2 * w, h, size ? '#c9d6da' : shade(wall, 0.98));
    g.fillStyle = 'rgba(30,60,72,.2)';
    g.fillRect(w * 0.35, -h, w * 0.65, h);
    for (let y = -h + 3; y < -4; y += 5) {
      for (let x = -w + 2.6; x < w - 1; x += 3.6) {
        g.fillStyle = (x * 7 + y * 3) % 5 < 2 ? '#f2dfa0' : '#567b8b';
        g.fillRect(x - 1, y, 2, 2.8);
      }
    }
    if (size) g.strokeRect(-0.1, -h - 5, 0.2, 5);
  },
  (g, size) => {
    if (size) {
      shape(g, [-5, 0, -3, -36, 0, -41, 3, -36, 5, 0], '#e6eef0');
      g.fillStyle = '#8fc7d0';
      for (let y = -32; y < -5; y += 5) g.fillRect(-1.6, y, 3.2, 2.4);
      return;
    }
    g.beginPath();
    g.arc(0, 0, 11, Math.PI, 0);
    g.closePath();
    g.fillStyle = 'rgba(190,228,230,.95)';
    g.fill();
    g.stroke();
    g.fillStyle = '#6f9152';
    g.beginPath();
    g.arc(-3, -2, 3.4, Math.PI, 0);
    g.arc(4, -2, 2.6, Math.PI, 0);
    g.fill();
    g.strokeStyle = '#ffffff';
    g.beginPath();
    g.arc(0, 0, 8, 3.7, 4.4);
    g.stroke();
  },
];
