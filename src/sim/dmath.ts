// Deterministic maths. Basic IEEE arithmetic and Math.sqrt give the same bits in every
// browser, but Math.exp, pow and sin do not have to. A shared world link must replay the
// same history everywhere, so the simulation uses only the versions below.
const LN2 = 0.6931471805599453;
export function dexp(x: number): number {
  if (x < -700) return 0;
  if (x > 700) x = 700;
  const k = Math.round(x / LN2);
  const r = x - k * LN2;
  let t = 1;
  let s = 1;
  for (let i = 1; i < 14; i++) {
    t *= r / i;
    s += t;
  }
  let p = 1;
  const n = k < 0 ? -k : k;
  const b = k < 0 ? 0.5 : 2;
  for (let i = 0; i < n; i++) p *= b;
  return s * p;
}
export function dlog(x: number): number {
  if (x <= 0) return -745;
  let k = 0;
  while (x > 1.5) {
    x *= 0.5;
    k++;
  }
  while (x < 0.75) {
    x *= 2;
    k--;
  }
  const y = (x - 1) / (x + 1);
  const y2 = y * y;
  let t = y;
  let s = 0;
  for (let i = 1; i < 24; i += 2) {
    s += t / i;
    t *= y2;
  }
  return 2 * s + k * LN2;
}
export const dpow = (a: number, b: number) => (a <= 0 ? 0 : dexp(b * dlog(a)));
const PI = 3.141592653589793;
const TAU = 6.283185307179586;
export function dsin(x: number): number {
  x = x - TAU * Math.floor(x / TAU);
  let sg = 1;
  if (x > PI) {
    x -= PI;
    sg = -1;
  }
  if (x > PI / 2) x = PI - x;
  const x2 = x * x;
  let t = x;
  let s = x;
  for (let i = 3; i < 18; i += 2) {
    t *= -x2 / (i * (i - 1));
    s += t;
  }
  return s * sg;
}
export const dcos = (x: number) => dsin(x + PI / 2);
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Squares by multiplying: the power operator may round differently from one browser to the next. */
export const sq = (x: number) => x * x;
/** Angle whose tangent is x. Halved twice first, so that the series is short. */
export function datan(x: number): number {
  const half = (t: number) => t / (1 + Math.sqrt(1 + t * t));
  const t = half(half(x));
  const t2 = t * t;
  let p = t;
  let s = t;
  for (let i = 3; i < 26; i += 2) {
    p *= -t2;
    s += p / i;
  }
  return 4 * s;
}
