// Paints every drawing once and packs them onto one sheet. Runs in the browser that scripts/bake-icons.mjs opens, never
// in the game.
import { PAPER, type Drawing, type G } from './drawings/brush';
import { DRAWINGS } from './drawings';

/** Where an icon lies on the sheet: left, top, width, height, then its foot from the left and top, and pixels to a unit. */
export type Place = [number, number, number, number, number, number, number];
export interface Entry {
  at: Place;
  /** The part that takes the colour of a realm or a faith, if there is one. */ tint?: Place;
}
interface Picture {
  data: ImageData;
  /** The foot of the drawing in the picture. */ foot: [number, number];
  scale: number;
}
const SHEET = 1024;
/** Empty pixels between icons, so that a neighbour never shines through. */
const GAP = 2;

function paper(w: number, h: number): G {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d', { willReadFrequently: true })!;
}
/** A pale edge all round, made of ten copies of the outline moved outwards. */
function rimmed(raw: G, rim: number): G {
  const { width, height } = raw.canvas;
  const outline = paper(width, height);
  outline.drawImage(raw.canvas, 0, 0);
  outline.globalCompositeOperation = 'source-in';
  outline.fillStyle = PAPER;
  outline.fillRect(0, 0, width, height);
  const out = paper(width, height);
  for (let k = 0; k < 10; k++) {
    out.drawImage(outline.canvas, Math.cos(k * 0.6283) * rim, Math.sin(k * 0.6283) * rim);
  }
  out.drawImage(raw.canvas, 0, 0);
  return out;
}
function paint(d: Drawing, tint: string): ImageData {
  const half = Math.ceil(d.reach * d.scale);
  const g = paper(half * 2, half * 2);
  g.translate(half, half);
  g.scale(d.scale, d.scale);
  if (d.rim) g.lineJoin = g.lineCap = 'round';
  d.draw(g, tint);
  return (d.rim ? rimmed(g, d.rim * d.scale) : g).getImageData(0, 0, half * 2, half * 2);
}
/**
 * Splits a drawing into what is always the same and what takes a colour. A pixel is part of the coloured area as far as it
 * changes between black and white. Laying the colour over the rest with that strength gives the drawing back exactly.
 */
function split(d: Drawing): { still: ImageData; tint: ImageData | null } {
  const still = paint(d, '#000000');
  const white = paint(d, '#ffffff');
  const tint = new ImageData(still.width, still.height);
  let coloured = false;
  for (let i = 0; i < still.data.length; i += 4) {
    const change = [0, 1, 2].reduce((t, k) => t + white.data[i + k] - still.data[i + k], 0) / 3 / 255;
    if (change < 0.02) continue;
    coloured = true;
    for (let k = 0; k < 3; k++) {
      still.data[i + k] = change > 0.99 ? 0 : Math.min(255, still.data[i + k] / (1 - change));
      tint.data[i + k] = 255;
    }
    tint.data[i + 3] = Math.round(change * 255);
  }
  return { still, tint: coloured ? tint : null };
}
/** Cuts off the empty edges. */
function trim(all: ImageData, d: Drawing): Picture {
  const { width, height, data } = all;
  let [l, t, r, b] = [width, height, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!data[(y * width + x) * 4 + 3]) continue;
      l = Math.min(l, x);
      r = Math.max(r, x + 1);
      t = Math.min(t, y);
      b = Math.max(b, y + 1);
    }
  }
  if (r <= l) throw new Error(`The icon "${d.name}" is empty`);
  if (!l || !t || r === width || b === height) throw new Error(`The icon "${d.name}" reaches too far`);
  const g = paper(width, height);
  g.putImageData(all, 0, 0);
  return { data: g.getImageData(l, t, r - l, b - t), foot: [width / 2 - l, height / 2 - t], scale: d.scale };
}
const sameKey = (p: Picture) => `${p.data.width}|${p.foot}|${p.scale}|${p.data.data.join()}`;

/**
 * Soft edges take a little less care: their see-through pixels are rounded, which nobody can see and which halves the file.
 */
function lighten(all: ImageData) {
  const { data } = all;
  const round = (v: number, step: number) => Math.min(255, Math.round(v / step) * step);
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 255) continue;
    const step = data[i + 3] > 128 ? 8 : 32;
    for (let k = 0; k < 3; k++) data[i + k] = round(data[i + k], step);
    data[i + 3] = round(data[i + 3], 8);
  }
  return all;
}

/** The sheet as a picture, and where everything lies on it. */
export function bake(): { sheet: string; table: Record<string, Entry> } {
  const pictures = new Map<string, Picture>();
  const wanted = DRAWINGS.map(d => {
    const { still, tint } = split(d);
    const keys = [still, tint].map(part => {
      if (!part) return '';
      const p = trim(lighten(part), d);
      // Steps of a figure that does not move its legs are the same picture.
      const key = sameKey(p);
      pictures.set(key, p);
      return key;
    });
    return { name: d.name, keys };
  });
  const places = new Map<string, Place>();
  const tallest = [...pictures].sort((a, b) => b[1].data.height - a[1].data.height);
  let [x, y, row] = [GAP, GAP, 0];
  for (const [key, p] of tallest) {
    const { width, height } = p.data;
    if (x + width + GAP > SHEET) {
      x = GAP;
      y += row + GAP;
      row = 0;
    }
    places.set(key, [x, y, width, height, ...p.foot, p.scale]);
    x += width + GAP;
    row = Math.max(row, height);
  }
  const g = paper(SHEET, y + row + GAP);
  for (const [key, p] of pictures) {
    const [left, top] = places.get(key)!;
    g.putImageData(p.data, left, top);
  }
  const table: Record<string, Entry> = {};
  for (const { name, keys } of wanted) {
    if (table[name]) throw new Error(`Two icons are called "${name}"`);
    table[name] = { at: places.get(keys[0])!, ...(keys[1] ? { tint: places.get(keys[1])! } : {}) };
  }
  // Chrome writes WebP without any loss when asked for full quality.
  return { sheet: g.canvas.toDataURL('image/webp', 1), table };
}
