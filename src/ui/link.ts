// A world is its seed plus what was done to it, so a whole history fits in a link.
import type { Mode, Save } from '../protocol';
import type { Shape } from '../sim/terrain';
import { PW, type PowerKey } from '../sim/powers';
export const SHAPES: { key: Shape; name: string }[] = [
  { key: 'continents', name: 'Continents' },
  { key: 'pangaea', name: 'One great land' },
  { key: 'archipelago', name: 'Islands' },
  { key: 'inland sea', name: 'Inland sea' },
  { key: 'two worlds', name: 'Two worlds' },
];
export const SIZES = [
  { key: 'small', name: 'Small', w: 136, h: 86 },
  { key: 'medium', name: 'Medium', w: 176, h: 110 },
  { key: 'large', name: 'Large', w: 224, h: 140 },
];
/** By number in a link, so the order never changes. */
const MODES: Mode[] = ['sandbox', 'oracle', 'pantheon', 'gods'];
/** Acts that are not powers. */
const OTHER = new Set<string>(['luck', 'law', 'pact', 'heaven']);
const b64 = (s: string) =>
  btoa(unescape(encodeURIComponent(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const unb = (s: string) => {
  const t = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  try {
    return decodeURIComponent(escape(t));
  } catch {
    return t;
  }
};
export function encode(s: Save): string {
  const c = s.cfg;
  return b64(
    JSON.stringify([
      1,
      c.seed,
      SHAPES.findIndex(x => x.key === c.shape),
      c.w,
      c.h,
      Math.round(c.land * 100),
      s.year,
      MODES.indexOf(s.mode),
      s.mode !== 'oracle' ? s.acts.map(a => [a.y, a.k, a.c, a.a ?? 0, a.b ?? 0]) : [],
      s.hard ?? 0,
      s.pick ?? 0,
      c.nature === 'magic' ? 1 : c.nature === 'wild' ? 2 : 0,
      c.off ?? 0,
      s.wise ? 1 : 0,
    ]),
  );
}
export function decode(t: string): Save | null {
  try {
    const a = JSON.parse(unb(t));
    const int = (x: unknown) => (Number.isInteger(x) ? (x as number) : -1);
    const cells = a[3] * a[4];
    if (
      a[0] !== 1 ||
      int(a[3]) < 0 ||
      int(a[4]) < 0 ||
      !SHAPES[a[2]] ||
      !(a[3] >= 60 && a[3] <= 260) ||
      !(a[4] >= 40 && a[4] <= 170)
    ) {
      return null;
    }
    const mode = MODES[a[7]] ?? 'oracle';
    return {
      v: 1,
      cfg: {
        seed: a[1] >>> 0,
        shape: SHAPES[a[2]].key,
        w: a[3],
        h: a[4],
        land: Math.min(0.6, Math.max(0.2, a[5] / 100)),
        ...(a[11] === 1 || a[11] === 2 ? { nature: (['magic', 'wild'] as const)[a[11] - 1] } : {}),
        ...(a[12] > 0 && a[12] < 16 ? { off: a[12] | 0 } : {}),
      },
      pick:
        Array.isArray(a[10]) && (a[10][0] > 0 || (mode === 'gods' && a[10][0] === 0))
          ? [a[10][0] | 0, String(a[10][1]).slice(0, 18)]
          : undefined,
      year: mode === 'oracle' ? 0 : Math.max(0, Math.min(20000, a[6] | 0)),
      mode,
      hard: a[9] > 0.3 && a[9] < 3 ? a[9] : undefined,
      wise: a[13] === 1 || undefined,
      acts:
        mode === 'oracle'
          ? []
          : (a[8] as [number, PowerKey, number, number, number][])
              .filter(
                x =>
                  Array.isArray(x) &&
                  (Object.hasOwn(PW, x[1]) || OTHER.has(x[1])) &&
                  int(x[0]) >= 0 &&
                  int(x[2]) >= 0 &&
                  ((x[1] as string) === 'luck' || x[2] < cells) &&
                  int(x[3] ?? 0) >= 0 &&
                  int(x[4] ?? 0) >= 0,
              )
              .map(x => ({ y: x[0], k: x[1], c: x[2], a: x[3] || undefined, b: x[4] || undefined })),
    };
  } catch {
    return null;
  }
}
