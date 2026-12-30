// A map the player drew. The drawing is a small grid of land and sea, packed six squares to a letter so that it fits in a
// link. The simulation lays its own hills, coasts and rivers over it.
import { clamp } from './dmath';

export const DRAWN_W = 80;
export const DRAWN_H = 50;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const N = DRAWN_W * DRAWN_H;

/** Rows of 0 and 1 to letters. Runs of the same letter are written once with a count. */
export function packDrawn(grid: ArrayLike<number>): string {
  let s = '';
  for (let i = 0; i < N; i += 6) {
    let v = 0;
    for (let k = 0; k < 6; k++) v = v * 2 + (grid[i + k] ? 1 : 0);
    s += LETTERS[v];
  }
  return s.replace(/(.)\1{3,}/g, (run, c: string) => `${c}.${run.length}.`);
}
export function unpackDrawn(text: string): Uint8Array {
  const grid = new Uint8Array(N);
  const all = text.replace(/(.)\.(\d{1,4})\./g, (_, c: string, n: string) => c.repeat(Math.min(N, +n)));
  for (let i = 0; i * 6 < N && i < all.length; i++) {
    const v = Math.max(0, LETTERS.indexOf(all[i]));
    for (let k = 0; k < 6; k++) if (i * 6 + k < N) grid[i * 6 + k] = (v >> (5 - k)) & 1;
  }
  return grid;
}
export const cleanDrawn = (x: unknown) =>
  typeof x === 'string' && x.length < 900 && /^[\w\-.]+$/.test(x) ? x : undefined;

/** Ground above or below the sea for any place on the map, 0 to 1 each way. Inland rises gently, so rivers know where to go. */
export function drawnBase(text: string, round: boolean): (x: number, y: number) => number {
  const grid = unpackDrawn(text);
  let f = Float32Array.from(grid, v => (v ? 1 : -1));
  // Blurred twice: a little for the shore, a lot for the slope of the land behind it.
  const near = blur(f, 1, round);
  for (let k = 0; k < 5; k++) f = blur(f, 1, round);
  const at = (x: number, y: number) => {
    const col = round ? (x + DRAWN_W) % DRAWN_W : clamp(x, 0, DRAWN_W - 1);
    const i = clamp(y, 0, DRAWN_H - 1) * DRAWN_W + col;
    return near[i] * 0.42 + f[i] * 0.3;
  };
  return (x, y) => {
    const fx = x * DRAWN_W - 0.5;
    const fy = y * DRAWN_H - 0.5;
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const tx = fx - x0;
    const ty = fy - y0;
    return (
      (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) +
      (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty
    );
  };
}
function blur(f: Float32Array, r: number, round: boolean) {
  const o = new Float32Array(N);
  for (let y = 0; y < DRAWN_H; y++) {
    for (let x = 0; x < DRAWN_W; x++) {
      let s = 0;
      let c = 0;
      for (let b = -r; b <= r; b++) {
        for (let a = -r; a <= r; a++) {
          const X = round ? (x + a + DRAWN_W) % DRAWN_W : x + a;
          const Y = y + b;
          c++;
          s += X < 0 || Y < 0 || X >= DRAWN_W || Y >= DRAWN_H ? -1 : f[Y * DRAWN_W + X];
        }
      }
      o[y * DRAWN_W + x] = s / c;
    }
  }
  return o;
}
