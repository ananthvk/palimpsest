// Draws one piece of art: the scene first, then the same scene as its material would show it.
import type { Shown } from '../../game/art';
import { css, dice, mix, scene, subject, type G } from './scene';
import { SURFACES, carve, type Pix } from './surface';

const blank = (w: number, h: number): G => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d', { willReadFrequently: true })!;
};
const read = (g: G): Pix => {
  const { width: w, height: h } = g.canvas;
  return { data: g.getImageData(0, 0, w, h).data, w, h };
};
export function drawPiece(g: G, d: Shown, W: number, H: number) {
  if (d.surface === 'statue') return statue(g, d, W, H);
  const t = blank(W, H);
  scene(t, d, W, H);
  g.save();
  g.beginPath();
  g.rect(0, 0, W, H);
  g.clip();
  SURFACES[d.surface](g, read(t), d, W, H, dice(d.seed + 5));
  g.restore();
}
/** A statue stands on a block, with nothing behind it but the room. */
export function statue(g: G, d: Shown, W: number, H: number, bare = false) {
  const t = blank(W * 2, H * 2);
  t.scale(2, 2);
  t.translate(0, bare ? 0 : H * 0.02);
  subject(t, d, W, H * (bare ? 0.86 : 0.82));
  const p = read(t);
  // Shadows on the ground are the painter's, not the sculptor's.
  for (let i = 3; i < p.data.length; i += 4) if (p.data[i] < 90) p.data[i] = 0;
  carve(p, d.stuff, 1.1, d.seed);
  t.putImageData(new ImageData(p.data as Uint8ClampedArray<ArrayBuffer>, p.w, p.h), 0, 0);
  if (!bare) {
    const back = g.createRadialGradient(W / 2, H * 0.4, 5, W / 2, H * 0.4, W * 0.7);
    back.addColorStop(0, css(mix(d.manner.hues[0], 0xffffff, 0.45)));
    back.addColorStop(1, css(mix(d.manner.hues[0], 0x8a8272, 0.5)));
    g.fillStyle = back;
    g.fillRect(0, 0, W, H);
  }
  const y = H * (bare ? 0.85 : 0.83);
  const w = W * (d.beast || d.topic === 'people' ? 0.66 : 0.4);
  const stone = 0xa9a08c;
  g.fillStyle = css(mix(stone, 0x1c1712, 0.12));
  g.fillRect(W / 2 - w / 2, y, w, H * 0.11);
  g.fillStyle = css(mix(stone, 0xffffff, 0.35));
  g.fillRect(W / 2 - w / 2 - 3, y - 3, w + 6, 5);
  g.fillStyle = css(mix(stone, 0x1c1712, 0.35));
  g.fillRect(W / 2 - w / 2 - 3, y + H * 0.11, w + 6, H * 0.04);
  g.drawImage(t.canvas, 0, bare ? 0 : 0, W, H);
}
