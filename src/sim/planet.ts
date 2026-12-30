// From settings to causes. A heavy planet has low mountains and tired walkers, thick air keeps the poles warm, a world
// without a moon cannot keep its seasons steady. Every number here is a multiplier or a shift that is neutral when the
// setting was not touched.
import { clamp, dlog, dpow, smooth } from './dmath';
import { hash } from './rng';
import { R } from './kinds';
import { hue, wordsmith } from './life';
import { asked, dial, makeKey, type Dial } from './make';
import type { MapConfig } from './terrain';
import type { Sky } from './nature';

const log2 = (x: number) => dlog(x) / 0.6931471805599453;
/** Reads a value off a line drawn through points. */
export function along(points: readonly (readonly [number, number])[], x: number): number {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    if (x > x1) continue;
    const [x0, y0] = points[i - 1];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return points[points.length - 1][1];
}

/** Tunable strengths, in one place. */
export const PLANET = {
  /** Warmth is kept on a scale from 0 to 1. One degree is this much of it. */ degree: 0.0222,
  /** Bigger planets are also wider, so weight grows slower than mass. */ weight: 0.46,
  /** Warmth of a middling latitude: what the poles and the equator are far from. */ middle: 0.69,
  /** How well people breathe, by how much oxygen reaches the lungs compared with here. */
  breath: [
    [0, 0.02],
    [0.3, 0.12],
    [0.5, 0.55],
    [0.75, 0.93],
    [1, 1],
    [1.7, 1],
    [2.6, 0.75],
    [6, 0.4],
  ],
  /** How much colder poles are than the equator, by tilt. Past 54 degrees the poles get more sun than the equator. */
  slope: [
    [0, 1.25],
    [23, 1],
    [54, 0.1],
    [90, -0.35],
  ],
  /** What each colour of light, red to blue, does: warmth, growth, how often it flares. */
  light: [
    { word: 'red', color: 0xf08a5a, leaf: 0, temp: -0.05, crop: 0.84, flare: 2 },
    { word: 'orange', color: 0xf6b36a, leaf: 0.12, temp: -0.02, crop: 0.95, flare: 1.2 },
    { word: 'yellow', color: 0xffe9a8, leaf: 0.27, temp: 0, crop: 1, flare: 1 },
    { word: 'white', color: 0xf4f6ff, leaf: 0.5, temp: 0.03, crop: 1.04, flare: 0.8 },
    { word: 'blue', color: 0xbcd4ff, leaf: 0.78, temp: 0.06, crop: 1.02, flare: 1.4 },
  ],
} as const;

export interface Planet {
  /** Height of the land after gravity and the mountain setting. */ relief: number;
  /** How far walking uphill or through wild country tires people. */ toil: number;
  /** Cold of the poles against the equator, below 0 when turned round. */ slope: number;
  /** Shift in warmth everywhere. */ warm: number;
  /** Shift in rain everywhere. */ wet: number;
  /** How wide the belts of wind and rain are. A slow world has few and wide ones. */ belts: number;
  /** Food from the same field, under this light. */ crop: number;
  /** How strong the seasons are, 1 here. */ seasons: number;
  /** How far the climate swings over centuries. */ swing: number;
  /** Years of ours in one year there. Children per year rise with it, years in a life fall. */ years: number;
  /** Solar storms, 0 behind a good shield. */ storms: number;
  /** Fires, 0 at our share of oxygen. */ fires: number;
  /** How hot a fire can be made, which is what metal needs. */ forge: number;
}
const FAMOUS: Dial[] = ['mass', 'air', 'oxygen', 'tilt', 'day', 'year', 'moons', 'suns', 'star', 'shield'];

let memo: { k: string; p: Planet } | null = null;
export function planetOf(c: MapConfig): Planet {
  const k = `${c.nature ?? ''}${makeKey(c.make)}`;
  if (memo?.k !== k) memo = { k, p: work(c) };
  return memo.p;
}
function work(c: MapConfig): Planet {
  const pull = pullOf(c);
  const air = dial(c, 'air');
  const thick = asked(c, 'air') ? log2(air) : 0;
  const light = PLANET.light[Math.round(dial(c, 'star'))];
  const starred = asked(c, 'star');
  const years = asked(c, 'year', 'day') ? clamp((dial(c, 'year') * (dial(c, 'day') / 24)) / 365, 0.25, 4) : 1;
  const suns = Math.round(dial(c, 'suns'));
  const moons = Math.round(dial(c, 'moons'));
  const rain = dial(c, 'rain');
  const bare = Math.max(0, 1 - dial(c, 'shield'));
  return {
    relief: clamp(dpow(dial(c, 'mountains'), 0.6) / dpow(pull, 0.7), 0.1, 1.6),
    toil: (0.6 + 0.4 * pull) * (0.5 + 0.5 * dial(c, 'rough')),
    slope: along(PLANET.slope, dial(c, 'tilt')) * clamp(1 - 0.16 * thick, 0.45, 1.5),
    warm:
      dial(c, 'warmth') * PLANET.degree +
      clamp(0.045 * thick, -0.16, 0.12) +
      (starred ? light.temp : 0) +
      0.04 * (suns - 1),
    wet: (rain - 1) * (rain < 1 ? 0.35 : 0.16) + 0.04 * thick,
    belts: clamp(dpow(24 / dial(c, 'day'), 0.4), 0.42, 1.5),
    crop: starred ? light.crop : 1,
    seasons: asked(c, 'tilt', 'year') ? (dial(c, 'tilt') / 23) * Math.sqrt(years) : 1,
    swing: asked(c, 'moons') && !moons ? 1.8 : 1,
    years,
    storms: (starred ? light.flare : 1) * bare,
    fires: Math.max(0, dial(c, 'oxygen') - 25) / 15,
    forge: along(
      [
        [8, 0.08],
        [14, 0.3],
        [18, 0.8],
        [21, 1],
        [40, 1.35],
      ],
      dial(c, 'oxygen'),
    ),
  };
}
const pullOf = (c: MapConfig) => (asked(c, 'mass') ? dpow(dial(c, 'mass'), PLANET.weight) : 1);

/** How well people can live in a place, apart from its soil: breath, weight, long nights, hard winters, a bare sky. */
export function easeAt(c: MapConfig, p: Planet, lat: number, elev: number): number {
  let e = 1;
  if (asked(c, 'air', 'oxygen')) {
    const o = (dial(c, 'air') * dial(c, 'oxygen')) / 21;
    // Thin air is thinner on a mountain. Thick air is not a problem there.
    e *= along(PLANET.breath, o < 1 ? o * (1 - 0.35 * clamp(elev)) : o);
  }
  if (asked(c, 'mass')) e *= clamp(1.15 - 0.15 * pullOf(c), 0.6, 1.08);
  const day = dial(c, 'day');
  if (day > 30) e *= clamp(1 - 0.13 * log2(day / 30), 0.45, 1);
  else if (day < 10) e *= 0.92;
  if (p.seasons !== 1) e *= clamp(1 - 0.2 * (p.seasons - 1) * smooth(0.25, 0.9, lat), 0.35, 1.12);
  return e * p.crop * clamp(1 - 0.17 * p.storms, 0.5, 1);
}

/** Goods and the settings that make them common or rare. */
const LIES: [R, Dial][] = [
  [R.Copper, 'copper'],
  [R.Iron, 'iron'],
  [R.Gold, 'gold'],
  [R.Silver, 'silver'],
  [R.Gems, 'gems'],
  [R.Marble, 'stone'],
  [R.Salt, 'salt'],
  [R.Coal, 'coal'],
  [R.Oil, 'oil'],
  [R.Horses, 'mounts'],
];
/** The sky and the ground with the settings applied. */
export function alterSky(c: MapConfig, s: Sky): Sky {
  if (!c.make) return s;
  const o: Sky = { ...s, res: s.res.length ? [...s.res] : new Array(16).fill(1) };
  const word = wordsmith(c.seed + 21);
  const g = { rng: hash(c.seed, 2121) | 0 };
  if (asked(c, 'mass')) o.pull = Math.round(pullOf(c) * 100) / 100;
  if (asked(c, 'tilt')) o.tilt = dial(c, 'tilt');
  if (asked(c, 'day')) o.day = dial(c, 'day');
  if (asked(c, 'year')) o.year = dial(c, 'year');
  if (asked(c, 'suns')) o.suns = Math.round(dial(c, 'suns'));
  if (asked(c, 'star')) {
    const l = PLANET.light[Math.round(dial(c, 'star'))];
    o.star = { ...s.star, color: l.color, word: l.word };
    o.leaf = l.leaf;
    // The world's own star goes, and its warmth with it.
    o.temp -= PLANET.light.find(q => q.word === s.star.word)!.temp;
  }
  if (asked(c, 'moons')) {
    const n = Math.round(dial(c, 'moons'));
    o.moons = Array.from(
      { length: n },
      (_, i) =>
        s.moons[i] ?? {
          name: word(g, 1),
          color: hue((i * 0.37) % 1, 0.15, 0.75),
          size: 0.4 + ((i * 0.31) % 0.8),
        },
    );
    // Moons pull the tide over the flats, and the flats are where the fish are.
    o.res[R.Fish] *= 0.4 + 0.6 * Math.sqrt(n);
  }
  for (const [r, k] of LIES) o.res[r] *= dial(c, k);
  const lush = Math.sqrt(dial(c, 'abundance'));
  for (const r of [R.Furs, R.Spice, R.Dyes, R.Fish, R.Wine]) o.res[r] *= lush;
  if (asked(c, 'mana')) o.mana = dial(c, 'mana');
  if (c.make && FAMOUS.some(k => asked(c, k)) && !c.nature) o.world = word(g, 2);
  return o;
}
