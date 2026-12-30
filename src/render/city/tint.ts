// Small colour helpers for the city plan. Everything there is a plain [red, green, blue], mixed at drawing time.
export type RGB = [number, number, number];
export const rgb = (n: number): RGB => [(n >> 16) & 255, (n >> 8) & 255, n & 255];
export const hex = (s: string): RGB => rgb(parseInt(s.slice(1), 16));
export const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const WHITE: RGB = [255, 250, 235];
const INKY: RGB = [28, 40, 52];
/** Above 0 towards the light, below 0 into shade. */
export const shade = (c: RGB, k: number): RGB => (k >= 0 ? mix(c, WHITE, k) : mix(c, INKY, -k));
/** A number from 0 to 1 that belongs to a place on the plan. */
export const grain = (a: number, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
