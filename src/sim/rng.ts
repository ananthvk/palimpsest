export interface HasRng {
  rng: number;
}
/** mulberry32 whose whole state is one integer on the world, so a snapshot carries it. */
export function rnd(w: HasRng): number {
  w.rng = (w.rng + 0x6d2b79f5) | 0;
  let t = w.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rint = (w: HasRng, n: number) => Math.floor(rnd(w) * n);
/** How likely chance is made by the law that is running. See rules/index.ts. */
export const chances = { by: 1 };
/** Only what is rare gets rarer or likelier. A coin that has to land somewhere stays a fair coin. */
const RARE = 0.4;
export const chance = (w: HasRng, p: number) =>
  rnd(w) < (chances.by === 1 || p > RARE ? p : Math.min(0.9, p * chances.by));
export const pick = <T>(w: HasRng, a: readonly T[]): T => a[Math.floor(rnd(w) * a.length)];
export const range = (w: HasRng, a: number, b: number) => a + (b - a) * rnd(w);
/** Roughly normal, mean 0, sd 1. */
export const gauss = (w: HasRng) => (rnd(w) + rnd(w) + rnd(w) + rnd(w) + rnd(w) + rnd(w) - 3) * 1.414;
export function wpick<T>(w: HasRng, a: readonly T[], f: (t: T) => number): T | undefined {
  let s = 0;
  for (const x of a) s += Math.max(0, f(x));
  if (s <= 0) return undefined;
  let r = rnd(w) * s;
  for (const x of a) {
    r -= Math.max(0, f(x));
    if (r <= 0) return x;
  }
  return a[a.length - 1];
}
export function hash(a: number, b = 0, c = 0): number {
  let h =
    Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^
    Math.imul(b + 0x7f4a7c15, 0xc2b2ae35) ^
    Math.imul(c + 0x165667b1, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
export const hash01 = (a: number, b = 0, c = 0) => hash(a, b, c) / 4294967296;
export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
