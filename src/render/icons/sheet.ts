// Icons ready to use. The standard ones come from one picture that was baked beforehand (see handbook/interface.md), so
// showing one is a single copy. Those that carry the colour of a realm are put together once for each colour and kept.
import picture from './sheet.webp';
import type { Place } from './bake';
import { nearestSize } from './sizes';
import { TABLE } from './table';

type G = CanvasRenderingContext2D;
interface Icon {
  from: HTMLCanvasElement;
  at: Place;
}

// ---- the baked sheet
let sheet: HTMLCanvasElement | null = null;
let asked = false;
const waiting: (() => void)[] = [];
/** How often a picture that did not arrive is asked for again, and the milliseconds before the first time. */
const TRIES = 6;
const PATIENCE = 700;

function paper(w: number, h: number): G {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d')!;
}
function fetchSheet(tried = 0) {
  const im = new Image();
  im.onload = () => {
    const g = paper(im.width, im.height);
    g.drawImage(im, 0, 0);
    sheet = g.canvas;
    for (const f of waiting.splice(0)) f();
  };
  im.onerror = () => {
    if (tried < TRIES) setTimeout(() => fetchSheet(tried + 1), PATIENCE * 2 ** tried);
  };
  im.src = picture;
}
/** Fetches the icons, and tells when they are there. Until then `stamp` draws nothing. */
export function whenBaked(f: () => void) {
  if (sheet) {
    f();
    return;
  }
  waiting.push(f);
  if (!asked) fetchSheet();
  asked = true;
}

// ---- icons in the colours of realms
/**
 * Coloured icons kept, in two halves. When the young half is full the old one goes, so that nothing in use is thrown away.
 * Each has a small canvas of its own. One large page for all was slower: a canvas that is drawn from and then written to
 * has to be copied whole.
 */
let young = new Map<string, Icon>();
let old = new Map<string, Icon>();
const KEPT = 700;

function keep(key: string, icon: Icon) {
  if (young.size > KEPT) {
    old = young;
    young = new Map();
  }
  young.set(key, icon);
  return icon;
}
/** Lays a colour over the part of an icon that takes one. */
function colour(at: Place, part: Place, tint: string): Icon {
  const [x, y, w, h, footX, footY, scale] = at;
  const [px, py, pw, ph, partX, partY] = part;
  const flat = paper(pw, ph);
  flat.drawImage(sheet!, px, py, pw, ph, 0, 0, pw, ph);
  flat.globalCompositeOperation = 'source-in';
  flat.fillStyle = tint;
  flat.fillRect(0, 0, pw, ph);
  const g = paper(w, h);
  g.drawImage(sheet!, x, y, w, h, 0, 0, w, h);
  g.globalCompositeOperation = 'source-atop';
  g.drawImage(flat.canvas, footX - partX, footY - partY);
  return { from: g.canvas, at: [0, 0, w, h, footX, footY, scale] };
}
/** Null for a name that was never baked. tests/icons.test.ts sees to it that nobody asks for one. */
function find(name: string, tint: string | null): Icon | null {
  const entry = TABLE[name];
  if (!entry) return null;
  if (!tint || !entry.tint) return { from: sheet!, at: entry.at };
  const key = `${name}|${tint}`;
  return young.get(key) ?? keep(key, old.get(key) ?? colour(entry.at, entry.tint, tint));
}

// ---- drawing
/** Draws an icon with its foot on x, y. `k` is the size of one unit of its drawing. `flip` lets it face the other way. */
export function stamp(
  g: G,
  name: string,
  x: number,
  y: number,
  k: number,
  tint: string | null = null,
  flip = false,
) {
  if (!sheet) return;
  const icon = find(name, tint);
  if (!icon) return;
  const { from, at } = icon;
  const [sx, sy, w, h, footX, footY, scale] = at;
  const q = k / scale;
  if (!flip) {
    g.drawImage(from, sx, sy, w, h, x - footX * q, y - footY * q, w * q, h * q);
    return;
  }
  g.save();
  g.translate(x, y);
  g.scale(-1, 1);
  g.drawImage(from, sx, sy, w, h, -footX * q, -footY * q, w * q, h * q);
  g.restore();
}
/** The same for icons that are baked at several sizes, so that their outline stays even. `s` is the size in pixels. */
export function stampSized(
  g: G,
  name: string,
  sizes: number[],
  x: number,
  y: number,
  s: number,
  tint: string | null = null,
) {
  const size = nearestSize(sizes, s);
  stamp(g, `${name} @${size}`, x, y, s / size, tint);
}
