// The sky over a world: stars, the pale band, moons, wandering stars, comets and the shadows moons throw. All of it follows
// from the settings and the date, so nothing here is stored, and what is seen tonight can be worked out by anyone, also
// by the astronomers inside the world. Angles are in turns (0 to 1) unless a name says degrees.
import { isStrange } from './nature';
import { dcos, dlog, dpow, dsin } from './dmath';
import { hue } from './life';
import { skyOf, natureKey } from './nature';
import { chance, hash, hash01, pick, rint, rnd } from './rng';
import { EARTH_STARS } from './stars';
import type { MapConfig } from './terrain';

/** The numbers of the sky that a world builder may want to turn. */
export const SKY = {
  /** Bright stars made for a world that is not the Earth. */ stars: 230,
  /** Width of the shadow of a moon, as a share of the height of the map. */ shadow: 0.022,
  /** How far along the map the shadow runs, as a share of its width. */ track: 0.42,
  /** Years between unforetold comets that everyone sees, on average. */ comet: 34,
  /** Years between new stars, on average. */ guest: 260,
};
const TAU = 6.283185307179586;
const DEG = TAU / 360;
export type Vec = [number, number, number];
export interface Star {
  /** Where it stands, as a unit vector. The third number points to the north pole of the sky. */ v: Vec;
  /** Brightness. Smaller is brighter, as astronomers insist. */ mag: number;
  color: number;
}
export interface Wanderer {
  /** Years to go round. */ year: number;
  /** Distance from the sun, with this world at 1. */ far: number;
  at: number;
  lean: number;
  node: number;
  color: number;
  mag: number;
  word: string;
  ring?: boolean;
}
export interface Moon {
  name: string;
  color: number;
  size: number;
  /** Days from new moon to new moon. */ month: number;
  at: number;
  /** Lean of its path in degrees, and how many years its crossing point takes to go round. */ lean: number;
  swing: number;
  node: number;
}
export interface Comet {
  /** Years between visits. */ every: number;
  at: number;
  bright: number;
  color: number;
}
export type Oddity = 'hole' | 'thread' | 'ember' | 'ring' | 'twin';
export interface Heavens {
  key: string;
  earth: boolean;
  stars: Star[];
  /** The pale band: the pole it circles, and where it is brightest. */ band: {
    pole: Vec;
    heart: Vec;
    strength: number;
    color: number;
  };
  /** Glowing clouds: place, size in degrees, colour. */ clouds: { v: Vec; r: number; color: number }[];
  moons: Moon[];
  wanderers: Wanderer[];
  comets: Comet[];
  odd: { kind: Oddity; v: Vec; say: string }[];
  /** Days in a year, with the part of a day that spoils every simple calendar. */ year: number;
  day: number;
  tilt: number;
  sun: number;
  suns: number;
  /** Dark noons in a year, anywhere in the world, and years between two meetings of the slowest wandering stars. */ dark: number;
  meet: number;
}

// ---- maths the browsers agree on
/** Inverse tangent of y over x, in turns from 0 to 1. */
export function turnOf(y: number, x: number): number {
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  if (ax + ay === 0) return 0;
  let q = ax > ay ? ay / ax : ax / ay;
  // Halve the angle twice, so that the series below settles quickly.
  q = q / (1 + Math.sqrt(1 + q * q));
  q = q / (1 + Math.sqrt(1 + q * q));
  const q2 = q * q;
  let t = q;
  let s = q;
  for (let i = 3; i < 24; i += 2) {
    t *= -q2;
    s += t / i;
  }
  let a = (4 * s) / TAU;
  if (ay > ax) a = 0.25 - a;
  if (x < 0) a = 0.5 - a;
  return y < 0 ? (1 - a) % 1 : a;
}
const frac = (x: number) => x - Math.floor(x);
/** Signed distance between two places on a circle, from -0.5 to 0.5. */
export const gap = (a: number, b: number) => frac(a - b + 0.5) - 0.5;
export const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (v: Vec): Vec => {
  const l = Math.sqrt(dot(v, v)) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
/** A place in the sky from its right ascension in turns and its declination in degrees. */
export const place = (ra: number, dec: number): Vec => {
  const c = dcos(dec * DEG);
  return [c * dcos(ra * TAU), c * dsin(ra * TAU), dsin(dec * DEG)];
};
export const raOf = (v: Vec) => turnOf(v[1], v[0]);
export const decOf = (v: Vec) => {
  const t = turnOf(v[2], Math.sqrt(v[0] * v[0] + v[1] * v[1]));
  return (t > 0.5 ? t - 1 : t) * 360;
};
/** A place given along the path of the sun, with a height above it in degrees. */
export function onPath(h: Pick<Heavens, 'tilt'>, along: number, above = 0): Vec {
  const [x, y, z] = place(along, above);
  const c = dcos(h.tilt * DEG);
  const s = dsin(h.tilt * DEG);
  return [x, y * c - z * s, y * s + z * c];
}
/** How far along the path of the sun a place is, in turns, and how high above it, in degrees. */
export function alongPath(h: Pick<Heavens, 'tilt'>, v: Vec): [number, number] {
  const c = dcos(h.tilt * DEG);
  const s = dsin(h.tilt * DEG);
  const q: Vec = [v[0], v[1] * c + v[2] * s, -v[1] * s + v[2] * c];
  return [raOf(q), decOf(q)];
}

// ---- making a sky
const TINTS: [number, number][] = [
  [-0.3, 0xa6c2ff],
  [0, 0xdce6ff],
  [0.4, 0xfff9ee],
  [0.8, 0xffe8c2],
  [1.2, 0xffd096],
  [1.9, 0xffa566],
];
export const blend = (a: number, b: number, t: number) => {
  const q = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s;
  return q(16) | q(8) | q(0);
};
/** Colour of a star from its colour index: blue is hot, red is old. */
function tint(bv: number): number {
  for (let i = 1; i < TINTS.length; i++) {
    const [b, c] = TINTS[i];
    const [a, d] = TINTS[i - 1];
    if (bv <= b) return blend(d, c, Math.max(0, (bv - a) / (b - a)));
  }
  return TINTS[TINTS.length - 1][1];
}
const EARTH_WANDERERS: Wanderer[] = [
  [0.2408, 0.387, 0.701, 7, 0.134, 0xe8d8c0, 0.4, 'quick'],
  [0.6152, 0.723, 0.505, 3.4, 0.213, 0xfffbe8, -4.1, 'bright'],
  [1.8809, 1.524, 0.987, 1.8, 0.138, 0xff9a6a, 0.2, 'red'],
  [11.862, 5.203, 0.095, 1.3, 0.279, 0xffeccb, -2.2, 'stately'],
  [29.457, 9.55, 0.139, 2.5, 0.316, 0xf2dba4, 0.6, 'slow'],
].map(([year, far, at, lean, node, color, mag, word]) => ({
  year,
  far,
  at,
  lean,
  node,
  color,
  mag,
  word,
})) as Wanderer[];

function earthStars(): Star[] {
  return EARTH_STARS.trim()
    .split(/[|\n]/)
    .map(s => {
      const [ra, dec, mag, bv] = s.split(' ').map(Number);
      return { v: place(ra / 24, dec), mag, color: tint(bv) };
    });
}
type Rng = { rng: number };
const anywhere = (g: Rng): Vec => {
  const z = rnd(g) * 2 - 1;
  const r = Math.sqrt(1 - z * z);
  const a = rnd(g) * TAU;
  return [r * dcos(a), r * dsin(a), z];
};
/** Somewhere near a place, thinning out over so many degrees. */
const near = (g: Rng, v: Vec, deg: number): Vec => {
  const q = deg * DEG * (rnd(g) + rnd(g) - 1);
  const r = deg * DEG * (rnd(g) + rnd(g) - 1);
  const s = deg * DEG * (rnd(g) + rnd(g) - 1);
  return unit([v[0] + q, v[1] + r, v[2] + s]);
};
/** Stars crowd towards the band, gather in clusters, and leave some regions nearly empty. */
function makeStars(g: Rng, pole: Vec, n: number, warm: number): Star[] {
  const o: Star[] = [];
  const knots = Array.from({ length: 3 + rint(g, 4) }, () => ({ v: anywhere(g), left: 4 + rint(g, 4) }));
  for (const k of knots) {
    k.v = unit([k.v[0] - pole[0] * dot(k.v, pole) * 0.7, k.v[1] - pole[1] * dot(k.v, pole) * 0.7, k.v[2]]);
  }
  for (let t = 0; o.length < n && t < n * 30; t++) {
    const knot = knots.find(k => k.left > 0);
    let v = anywhere(g);
    if (knot) {
      knot.left--;
      v = near(g, knot.v, 5);
    } else {
      const off = Math.abs(dot(v, pole));
      if (!chance(g, 0.3 + 0.7 * dpow(1 - off, 3))) continue;
    }
    // Few are bright and many are faint, in the proportion that space itself gives.
    const mag = Math.max(-1.4, 3.75 + (dlog(rnd(g) + 1e-6) / 2.302585) * 1.75) + (knot ? 0.3 : 0);
    if (!knot && o.some(s => dot(s.v, v) > (mag < 2 ? 0.996 : 0.9988))) continue;
    o.push({ v, mag: Math.round(mag * 100) / 100, color: tint(warm + rnd(g) * 1.9 - 0.3) });
  }
  return o;
}
function makeWanderers(g: Rng, n: number): Wanderer[] {
  const o: Wanderer[] = [];
  let far = 0.28 + rnd(g) * 0.2;
  for (let k = 0; k < n; k++) {
    if (far > 0.78 && far < 1.35) far = 1.35 + rnd(g) * 0.3;
    const big = far > 2.5 ? rnd(g) : rnd(g) * 0.4;
    o.push({
      year: dpow(far, 1.5),
      far,
      at: rnd(g),
      lean: rnd(g) * 5,
      node: rnd(g),
      color: hue(rnd(g), 0.25 + rnd(g) * 0.55, 0.78),
      mag: Math.min(2.4, -3.6 + Math.abs(far - 1) * 0.9 - big * 2.6 + rnd(g) * 2.5),
      word: '',
      ...(big > 0.7 ? { ring: true } : {}),
    });
    far *= 1.45 + rnd(g) * 0.75;
  }
  for (const p of o) {
    p.word = p.year < 0.45 ? 'quick' : p.year > 20 ? 'slow' : p.mag < -2 ? 'bright' : wordOf(p.color);
  }
  return o;
}
function wordOf(c: number): string {
  const r = (c >> 16) & 255;
  const g = (c >> 8) & 255;
  const b = c & 255;
  if (Math.max(r, g, b) - Math.min(r, g, b) < 40) return 'pale';
  if (r >= g && r >= b) return g > b + 30 ? 'golden' : b > g + 20 ? 'rose' : 'red';
  if (g >= b) return 'green';
  return r > g + 15 ? 'violet' : 'blue';
}
const ODD: Record<Oddity, string[]> = {
  hole: [
    'There is a place in the sky with no stars in it, and its edge is quite sharp',
    'One patch of the night is empty. Stars that drift to its edge are not seen on the other side',
  ],
  thread: [
    'A violet thread hangs across the night, over the strongest of the lines in the ground',
    'A line of light crosses the sky, as thin as a hair, and it hums on cold nights',
  ],
  ember: [
    'One violet star breathes, bright and faint, once in the time it takes to walk a mile',
    'One star is brighter when nobody has spoken of it for a while',
  ],
  ring: [
    'A pale ring stands over the world, from one horizon to the other, and throws a shadow of its own',
    'The ruins of an old moon circle the world as a ring of ice',
  ],
  twin: [
    'Two stars of the same violet stand side by side, and when one is hidden by cloud both go out',
    'A pair of violet stars circle each other in a single night',
  ],
};
function oddities(g: Rng, mana: boolean, wild: boolean): Heavens['odd'] {
  const o: Oddity[] = [];
  if (mana) o.push(pick(g, ['hole', 'thread', 'ember', 'twin'] as const));
  if (mana && chance(g, 0.35)) {
    o.push(
      pick(
        g,
        (['hole', 'thread', 'ember', 'twin'] as const).filter(x => x !== o[0]),
      ),
    );
  }
  if (wild && chance(g, 0.2)) o.push('ring');
  return o.map(kind => ({ kind, v: anywhere(g), say: pick(g, ODD[kind]) }));
}
type Raw = Omit<Heavens, 'dark' | 'meet'>;
function makeSky(c: MapConfig): Raw {
  const s = skyOf(c);
  const key = natureKey(c);
  if (!c.nature) {
    return {
      key,
      earth: true,
      stars: earthStars(),
      band: { pole: place(12.86 / 24, 27.1), heart: place(17.76 / 24, -29), strength: 1, color: 0xcfd8ee },
      clouds: [
        { v: place(5.59 / 24, -5.4), r: 1.6, color: 0xe59ab0 },
        { v: place(0.71 / 24, 41.3), r: 2, color: 0xcdd6ee },
        { v: place(5.4 / 24, -69), r: 5, color: 0xcdd6ee },
        { v: place(0.88 / 24, -72.8), r: 3, color: 0xcdd6ee },
        { v: place(3.78 / 24, 24.2), r: 1.6, color: 0x9ebcff },
        { v: place(10.75 / 24, -59.8), r: 2.4, color: 0xe8a0a8 },
      ],
      moons: [
        {
          ...s.moons[0],
          month: 29.530589,
          at: 0.19,
          lean: 5.14,
          swing: -18.61,
          node: 0.347,
        },
      ],
      wanderers: EARTH_WANDERERS,
      comets: [
        { every: 76, at: 0.21, bright: 0.7, color: 0xcfe0ff },
        { every: 155, at: 0.6, bright: 0.5, color: 0xdff0d8 },
        { every: 590, at: 0.34, bright: 1, color: 0xfff0d0 },
      ],
      odd: [],
      year: 365.2422,
      day: s.day,
      tilt: 23.44,
      sun: s.star.color,
      suns: 1,
    };
  }
  const g = { rng: hash(c.seed, 6161) | 0 };
  const wild = isStrange(c.nature);
  const pole = anywhere(g);
  const heart = unit(cross(pole, anywhere(g)));
  const stars = makeStars(g, pole, SKY.stars, wild ? (rnd(g) - 0.5) * 0.4 : -0.1);
  const clouds = Array.from({ length: 3 + rint(g, 5) }, () => {
    const v = anywhere(g);
    const d = dot(v, pole) * 0.75;
    return {
      v: unit([v[0] - pole[0] * d, v[1] - pole[1] * d, v[2] - pole[2] * d]),
      r: 1.5 + rnd(g) * 5,
      color: hue(rnd(g), 0.45, 0.75),
    };
  });
  const moons = s.moons.map((m, k) => ({
    ...m,
    // Small near moons run, large far ones stroll.
    month: Math.round((7 + rnd(g) * 16 + k * 14 + m.size * 9) * 1000) / 1000,
    at: rnd(g),
    lean: 1 + rnd(g) * 7,
    swing: (chance(g, 0.5) ? -1 : 1) * (5 + rnd(g) * 25),
    node: rnd(g),
  }));
  return {
    key,
    earth: false,
    stars,
    band: { pole, heart, strength: 0.6 + rnd(g) * 0.8, color: wild ? hue(rnd(g), 0.35, 0.82) : 0xd6d2f2 },
    clouds,
    moons,
    wanderers: makeWanderers(g, 4 + rint(g, 5)),
    comets: Array.from({ length: 1 + rint(g, 4) }, () => ({
      every: 25 + rint(g, 260),
      at: rnd(g),
      bright: 0.35 + rnd(g) * 0.65,
      color: hue(rnd(g), 0.5, 0.86),
    })),
    odd: oddities(g, !!s.mana, wild),
    year: s.year + Math.round((0.04 + rnd(g) * 0.92) * 10000) / 10000,
    day: s.day,
    tilt: s.tilt,
    sun: s.star.color,
    suns: s.suns,
  };
}
/** Counts how common its wonders are, because a wonder every spring is only weather. */
function measure(h: Heavens) {
  let n = 0;
  for (let y = 0; y < 60; y++) n += shadowsIn(h, y).length;
  h.dark = Math.max(0.02, n / 60);
  const [a, b] = h.wanderers.map(p => p.year).sort((p, q) => q - p);
  h.meet = b ? 1 / (1 / b - 1 / a) : 1000;
}
const kept = new Map<string, Heavens>();
/** The sky of a world. The same settings always give the same sky. */
export function heavensOf(c: MapConfig): Heavens {
  const k = `${natureKey(c)}|${skyOf(c).moons.length}|${skyOf(c).year}`;
  let h = kept.get(k);
  if (!h) {
    if (kept.size > 4) kept.clear();
    h = { ...makeSky(c), dark: 1, meet: 20 };
    measure(h);
    kept.set(k, h);
  }
  return h;
}

// ---- where things are. `t` is the year of the world with its fraction: 412.5 is the middle of year 412.
/** The world's year turns at the shortest day of the north. A quarter turn on the path of the sun is one season. */
export const sunAt = (t: number) => frac(t + 0.75);
/** 0 is a new moon and 0.5 a full one. */
export const phaseOf = (h: Heavens, m: Moon, t: number) => frac((t * h.year) / m.month + m.at);
export function moonAt(h: Heavens, m: Moon, t: number): Vec {
  const l = frac(sunAt(t) + phaseOf(h, m, t));
  return onPath(h, l, m.lean * dsin((l - frac(m.node + t / m.swing)) * TAU));
}
/** Where a wandering star stands against the others, seen from a world that is itself on the move. */
export function wandererAt(h: Heavens, p: Wanderer, t: number): Vec {
  const l = frac(p.at + t / p.year) * TAU;
  const e = frac(sunAt(t) + 0.5) * TAU;
  const x = p.far * dcos(l) - dcos(e);
  const y = p.far * dsin(l) - dsin(e);
  const z = p.far * dsin(p.lean * DEG) * dsin(l - p.node * TAU);
  const v = unit([x, y, z]);
  const c = dcos(h.tilt * DEG);
  const s = dsin(h.tilt * DEG);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
}
/** Days between two meetings of a wandering star with the sun, which is how long people take to see its pattern. */
export const roundOf = (h: Heavens, p: Wanderer) => h.year / Math.abs(1 / p.year - 1);
/** Height above the horizon as a sine, for someone at a latitude when a given right ascension is overhead. */
export function heightOf(v: Vec, lat: number, overhead: number): number {
  const z = place(overhead, lat);
  return dot(v, z);
}
/** Degrees north of the equator for a place on the map. */
export const latOf = (m: { w: number; h: number }, cell: number) =>
  (0.5 - Math.floor(cell / m.w) / (m.h - 1)) * 160;

// ---- what happens up there
export interface Shadow {
  kind: 'eclipse';
  /** Day of the year it falls on. */ day: number;
  moon: number;
  /** The track of the shadow across the map, in shares of its width and height. */ x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export type Sight =
  | Shadow
  | { kind: 'comet'; id: number; bright: number; day: number }
  | { kind: 'guest'; day: number; v: Vec }
  | { kind: 'meeting'; a: number; b: number; day: number }
  | { kind: 'moons'; day: number };

/** The days in a year when the shadow of a moon falls on the world, and where. */
export function shadowsIn(h: Heavens, year: number): Shadow[] {
  const o: Shadow[] = [];
  h.moons.forEach((m, k) => {
    if (m.size < 0.62) return; // a small moon only makes a dot on the sun
    const first = Math.ceil((year * h.year) / m.month + m.at);
    for (let n = first; ; n++) {
      const t = ((n - m.at) * m.month) / h.year;
      if (t >= year + 1) break;
      const high = m.lean * dsin((sunAt(t) - frac(m.node + t / m.swing)) * TAU);
      const miss = high / 0.95;
      if (miss > 0.97 || miss < -0.97) continue;
      // Only a moon near enough covers the whole sun. The others leave a burning ring, and no darkness.
      if (hash01(n, k, 71) > 0.45) continue;
      const day = (t - year) * h.year;
      const x0 = frac(day) * 1.3 - 0.4;
      const y = 0.5 - miss * 0.5;
      const slope = (hash01(n, k, 72) - 0.5) * 0.3;
      o.push({
        kind: 'eclipse',
        day: Math.floor(day),
        moon: k,
        x0,
        y0: y - slope,
        x1: x0 + SKY.track,
        y1: y + slope,
      });
    }
  });
  return o;
}
/** Is a place, given in shares of the map, inside the shadow? */
export function shaded(s: Shadow, x: number, y: number, wide = SKY.shadow): boolean {
  if (x < s.x0 || x > s.x1) return false;
  const at = s.y0 + ((x - s.x0) / (s.x1 - s.x0)) * (s.y1 - s.y0);
  return y > at - wide && y < at + wide;
}
/** Which visit of a returning comet falls in this year, or -1. */
export const visit = (c: Comet, year: number) => {
  const n = Math.floor((year + 1) / c.every + c.at);
  return n > Math.floor(year / c.every + c.at) ? n : -1;
};
/** The two slowest wandering stars meet rarely enough to be remembered. */
function meeting(h: Heavens, year: number): Sight | null {
  if (h.wanderers.length < 2) return null;
  const by = h.wanderers.map((p, i) => ({ p, i })).sort((a, b) => a.p.year - b.p.year);
  const [a, b] = by.slice(-2);
  const lead = (t: number) => a.p.at + t / a.p.year - b.p.at - t / b.p.year;
  const n = Math.floor(lead(year + 1));
  if (n === Math.floor(lead(year))) return null;
  const share = (n - lead(year)) / (lead(year + 1) - lead(year));
  return { kind: 'meeting', a: a.i, b: b.i, day: Math.floor(share * h.year) };
}
/** All moons full on one night. The slowest is asked first, so that this stays cheap. */
function allFull(h: Heavens, year: number): Sight | null {
  if (h.moons.length < 2) return null;
  const by = [...h.moons].sort((a, b) => b.month - a.month);
  const m = by[0];
  const often = h.year / m.month;
  const near = h.moons.length > 2 ? Math.sqrt(0.01 / often) : 0.016 / often;
  for (let n = Math.ceil(year * often + m.at - 0.5); ; n++) {
    const t = (n + 0.5 - m.at) / often;
    if (t >= year + 1) return null;
    if (t >= year && by.every(q => Math.abs(gap(phaseOf(h, q, t), 0.5)) <= near + 1e-9)) {
      return { kind: 'moons', day: Math.floor((t - year) * h.year) };
    }
  }
}
/** Everything in a year that would make a shepherd wake the village. */
export function sightsIn(h: Heavens, seed: number, year: number): Sight[] {
  const o: Sight[] = [...shadowsIn(h, year)];
  h.comets.forEach((c, i) => {
    if (visit(c, year) >= 0) {
      o.push({ kind: 'comet', id: i, bright: c.bright, day: Math.floor(h.year * 0.4) });
    }
  });
  if (hash01(seed, year, 81) < 1 / SKY.comet) {
    o.push({
      kind: 'comet',
      id: -1,
      bright: 0.3 + 0.7 * hash01(seed, year, 82),
      day: rint({ rng: year }, h.year | 0),
    });
  }
  if (hash01(seed, year, 83) < 1 / SKY.guest) o.push(guest(h, seed, year));
  const a = meeting(h, year);
  if (a) o.push(a);
  const b = allFull(h, year);
  if (b) o.push(b);
  return o;
}
/** Stars die in the band, where most of them live. */
function guest(h: Heavens, seed: number, year: number): Sight {
  const g = { rng: hash(seed, year, 84) | 0 };
  const v = anywhere(g);
  const d = dot(v, h.band.pole) * 0.9;
  const p = h.band.pole;
  return {
    kind: 'guest',
    day: rint(g, h.year | 0),
    v: unit([v[0] - p[0] * d, v[1] - p[1] * d, v[2] - p[2] * d]),
  };
}
