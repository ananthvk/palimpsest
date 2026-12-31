import { PAGE } from '../words/pages';
import { SAY } from '../words/screen';
import { cleanTeller } from '../sim/tellers';
import { cleanRules } from '../sim/rules';
// A world is its seed plus what was done to it, so a whole history fits in a link.
import type { NatureKind } from '../sim/nature';
import type { Mode, Save } from '../protocol';
import { cleanAge } from '../sim/ages';
import { cleanMake } from '../sim/make';
import { cleanFiction } from '../sim/fiction';
import { cleanDrawn } from '../sim/drawn';
import { cleanEconomy } from '../sim/economy/rules';
import { cleanMyth } from '../sim/mythsettings';
import type { MapConfig, Shape } from '../sim/terrain';
import { PW, type PowerKey } from '../sim/powers';
export const SHAPES: { key: Shape; name: string }[] = [
  { key: 'continents', name: 'Continents' },
  { key: 'pangaea', name: 'One great land' },
  { key: 'archipelago', name: 'Islands' },
  { key: 'inland sea', name: 'Inland sea' },
  { key: 'two worlds', name: 'Two worlds' },
  { key: 'earth', name: PAGE.realEarth },
  { key: 'drawn', name: 'Drawn by you' },
];
export const SIZES = [
  { key: 'small', name: 'Small', w: 136, h: 86 },
  { key: 'medium', name: 'Medium', w: 176, h: 110 },
  { key: 'large', name: SAY.large, w: 224, h: 140 },
];
/** Least and most share of the map that can be land. */
export const LAND = [0.06, 0.85];
/** The real Earth is twice as wide as it is high, with about as many places on it. */
const EARTH_SIZES = [
  [152, 76],
  [196, 98],
  [250, 125],
];
export function measure(shape: Shape, size: number): { w: number; h: number } {
  const s = SIZES[size];
  return shape === 'earth' ? { w: EARTH_SIZES[size][0], h: EARTH_SIZES[size][1] } : { w: s.w, h: s.h };
}
/**
 * Optional fields of the map settings that travel in a link: a name, and what makes it safe to read from a stranger.
 * A system that adds a field to MapConfig adds one line here.
 */
export const FIELDS: Record<string, (v: unknown) => unknown> = {
  make: cleanMake,
  age: cleanAge,
  real: v => (v === true ? true : undefined),
  fiction: cleanFiction,
  drawn: cleanDrawn,
  economy: cleanEconomy,
  rules: cleanRules,
  teller: cleanTeller,
  myth: cleanMyth,
};
const packFields = (c: MapConfig) => {
  const from = c as unknown as Record<string, unknown>;
  const o = Object.fromEntries(
    Object.keys(FIELDS)
      .filter(k => from[k] !== undefined)
      .map(k => [k, from[k]]),
  );
  return Object.keys(o).length ? o : 0;
};
export const readFields = (x: unknown): Partial<MapConfig> =>
  x && typeof x === 'object'
    ? Object.fromEntries(
        Object.entries(FIELDS)
          .map(([k, clean]) => [k, clean((x as Record<string, unknown>)[k])] as const)
          .filter(([, v]) => v !== undefined),
      )
    : {};
/** By number in a link, so the order never changes. */
const MODES: Mode[] = ['sandbox', 'oracle', 'pantheon', 'gods'];
/** Acts that are not powers. */
const OTHER = new Set<string>([
  'luck',
  'law',
  'rule',
  'cheat',
  'pact',
  'heaven',
  'live',
  'turn',
  'follow',
  'gift',
  'again',
  'dig',
  'lay',
  'move',
]);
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
      s.mode !== 'oracle'
        ? s.acts.map(a => [a.y, a.k, a.c, a.a ?? 0, a.b ?? 0, ...(a.s || a.g ? [a.s ?? '', a.g ?? 0] : [])])
        : [],
      s.hard ?? 0,
      s.pick ?? 0,
      c.nature ? CODES.indexOf(c.nature) + 1 : 0,
      c.off ?? 0,
      (s.wise ? 1 : 0) + (s.fair ? 2 : 0),
      packFields(c),
    ]),
  );
}
/** Kinds of world by their number in a link. New ones go at the end. */
const CODES: NatureKind[] = ['magic', 'wild', 'fantasy', 'creatures'];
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
        land: Math.min(LAND[1], Math.max(LAND[0], a[5] / 100)),
        ...(CODES[int(a[11]) - 1] ? { nature: CODES[a[11] - 1] } : {}),
        ...(a[12] > 0 && a[12] < 16 ? { off: a[12] | 0 } : {}),
        ...readFields(a[14]),
      },
      pick: Array.isArray(a[10]) && a[10][0] > 0 ? [a[10][0] | 0, String(a[10][1]).slice(0, 18)] : undefined,
      year: mode === 'oracle' ? 0 : Math.max(0, Math.min(20000, a[6] | 0)),
      mode,
      hard: a[9] > 0.3 && a[9] < 3 ? a[9] : undefined,
      wise: (a[13] & 1) === 1 || undefined,
      fair: (a[13] & 2) === 2 || undefined,
      acts:
        mode === 'oracle'
          ? []
          : (a[8] as [number, PowerKey, number, number, number, string?, number?][])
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
              .map(x => ({
                y: x[0],
                k: x[1],
                c: x[2],
                a: x[3] || undefined,
                b: x[4] || undefined,
                ...(typeof x[5] === 'string' && x[5] ? { s: x[5].slice(0, 18) } : {}),
                ...(int(x[6]) > 0 ? { g: x[6] } : {}),
              })),
    };
  } catch {
    return null;
  }
}
