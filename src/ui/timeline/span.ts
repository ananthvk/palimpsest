// Which years the timeline shows. Plain sums with no page in them, so the tests can check them.

/** The first year in view and how many years fit. Null means the whole history. */
export type Zoom = { from: number; wide: number } | null;

/** History is recorded every five years, so closer than this there is nothing more to see. */
const CLOSEST = 20;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Years across the whole timeline. It grows in jumps, so the picture does not creep while time runs. */
export function wholeSpan(year: number): number {
  let s = 600;
  while (s < year * 1.04) s = Math.ceil((s * 1.3) / 100) * 100;
  return s;
}
/** Room past the present: a little when close, and as much as the whole view has when far out, so zooming never jumps. */
function settle(from: number, wide: number, whole: number, year: number): Zoom {
  if (wide >= whole * 0.985) return null;
  const end = year + Math.max(wide * 0.1, (whole - year) * (wide / whole));
  return { from: clamp(from, 0, Math.max(0, end - wide)), wide };
}
/** Stretch or squeeze time. The year at `at`, from 0 at the left edge to 1 at the right, stays where it is. */
export function zoomAt(z: Zoom, factor: number, at: number, whole: number, year: number): Zoom {
  const { from, wide } = z ?? { from: 0, wide: whole };
  const w = clamp(wide * factor, CLOSEST, whole);
  return settle(from + at * (wide - w), w, whole, year);
}
export function panTo(z: Zoom, from: number, whole: number, year: number): Zoom {
  return z && settle(from, z.wide, whole, year);
}
/** When the playhead moves on its own and was in sight, the view goes with it. Someone looking elsewhere is left in peace. */
export function follow(z: Zoom, was: number, now: number): Zoom {
  if (!z || was === now || was < z.from || was > z.from + z.wide) return z;
  return reveal(z, now);
}
/** Moves the view just far enough that a year is in it, with a little room beside. */
export function reveal(z: Zoom, year: number): Zoom {
  if (!z) return z;
  const lo = z.from + z.wide * 0.04;
  const hi = z.from + z.wide * 0.93;
  if (year < lo) return { ...z, from: Math.max(0, year - z.wide * 0.04) };
  if (year > hi) return { ...z, from: Math.max(0, year - z.wide * 0.93) };
  return z;
}
const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
/** Years between two labels, so that labels stand at least `room` pixels apart. */
export const tickStep = (wide: number, px: number, room = 62) =>
  STEPS.find(s => (s / wide) * px > room) ?? 10000;
