// Metals as numbers. A metal is nothing but its row here: how hard, how tough, how heavy, how hot it melts, how it rusts
// and how rare it is. Nothing else in the game says what a metal is good for. That is worked out in uses.ts from the row.
// Earth has the true values. Other worlds roll theirs.
import { clamp } from '../dmath';
import { R } from '../kinds';
import { EARTH_MATTER, hue, wordsmith } from '../life';
import { isStrange } from '../nature';
import { hash, hash01, rnd } from '../rng';
import type { StaticMap } from '../terrain';

export interface Metal {
  name: string;
  color: number;
  /** The mineral on the map it comes from. 0 lies here and there and is on no map. */ res: number;
  /** 0 to 10. */ hard: number;
  /** 0 brittle, 1 bends and comes back. */ tough: number;
  /** Times the weight of water. */ heavy: number;
  /** Degrees. */ melt: number;
  /** Degrees a furnace needs to win it from the ore. */ smelt: number;
  /** 0 never, 1 within a winter. */ rust: number;
  /** 0 to 1. */ rare: number;
  /** The size of its smallest part. Two that differ make a hard alloy, because the layers can no longer slide. */
  grain: number;
  /** How well lightning runs through it. */ wire: number;
  shine: number;
  /** How much mana it holds, and how much of what gods are made of. */ mana: number;
  holy: number;
}
const M = (
  name: string,
  color: number,
  res: number,
  v: [hard: number, tough: number, heavy: number, melt: number, smelt: number],
  o: [rust: number, rare: number, grain: number, wire: number, shine: number],
): Metal => ({
  name,
  color,
  res,
  hard: v[0],
  tough: v[1],
  heavy: v[2],
  melt: v[3],
  smelt: v[4],
  rust: o[0],
  rare: o[1],
  grain: o[2],
  wire: o[3],
  shine: o[4],
  mana: 0,
  holy: 0,
});
/** Not a metal, but a pinch of it changes one. */
export const CHARCOAL = M('Charcoal', 0x2a2a2c, 0, [10, 0, 2, 3500, 400], [0, 0, 0.77, 0, 0]);
export const EARTH: Metal[] = [
  CHARCOAL,
  M('Copper', 0xc07a4a, R.Copper, [3, 0.8, 8.96, 1085, 1150], [0.15, 0.25, 1.28, 0.97, 0.8]),
  M('Iron', 0x6d6f73, R.Iron, [4, 0.7, 7.87, 1538, 1250], [0.9, 0.05, 1.26, 0.17, 0.5]),
  M('Gold', 0xe0b040, R.Gold, [2.5, 0.9, 19.3, 1064, 1064], [0, 0.9, 1.44, 0.7, 1]),
  M('Silver', 0xc8ccd2, R.Silver, [2.7, 0.85, 10.5, 962, 1000], [0.08, 0.7, 1.44, 1, 0.95]),
  M('Tin', 0xc9cbc6, 0, [1.6, 0.5, 7.3, 232, 900], [0.04, 0.5, 1.45, 0.15, 0.6]),
  M('Lead', 0x5b6068, 0, [1.5, 0.6, 11.3, 327, 800], [0.08, 0.3, 1.75, 0.08, 0.2]),
  M('Zinc', 0xa9b2b8, 0, [2.5, 0.35, 7.1, 420, 1180], [0.2, 0.35, 1.34, 0.28, 0.45]),
  M('Nickel', 0xb8b59f, 0, [4, 0.8, 8.9, 1455, 1500], [0.03, 0.5, 1.24, 0.22, 0.8]),
  M('Aluminium', 0xd3d8db, 0, [2.8, 0.7, 2.7, 660, 2400], [0.02, 0.1, 1.43, 0.6, 0.8]),
  M('Titanium', 0xa7a9ac, 0, [6, 0.9, 4.5, 1668, 2600], [0, 0.4, 1.47, 0.04, 0.6]),
  M('Tungsten', 0x7d8286, 0, [7.5, 0.3, 19.3, 3422, 2600], [0.02, 0.7, 1.39, 0.3, 0.5]),
  M('Uranium', 0x6f7a62, R.Heavy, [6, 0.5, 19, 1132, 2200], [0.7, 0.8, 1.56, 0.05, 0.3]),
  M('Rare earths', 0x9a8f98, R.Rare, [2.6, 0.4, 7, 1020, 2400], [0.7, 0.8, 1.82, 0.02, 0.4]),
];
/** The names that Earth gave to mixtures. Order does not matter. */
export const KNOWN: Record<string, string> = {
  'Copper+Tin': 'Bronze',
  'Copper+Zinc': 'Brass',
  'Charcoal+Iron': 'Steel',
  'Gold+Silver': 'Electrum',
  'Lead+Tin': 'Pewter',
  'Copper+Nickel': 'White copper',
  'Copper+Gold': 'Rose gold',
  'Copper+Silver': 'Coin silver',
  'Iron+Nickel': 'Nickel iron',
  'Nickel+Steel': 'Nickel steel',
  'Steel+Tungsten': 'Tungsten steel',
  'Aluminium+Copper': 'Hard aluminium',
  'Aluminium+Titanium': 'Light titanium',
};
const cache = new WeakMap<StaticMap, Metal[]>();
/** The pure metals of a world. Number 0 is always charcoal. */
export function elements(m: StaticMap): Metal[] {
  const old = cache.get(m);
  if (old) return old;
  const matter = m.nat?.matter ?? EARTH_MATTER;
  const mana = m.nat?.mana ?? 0;
  let all: Metal[];
  if (!m.nat || !isStrange(m.nat.kind)) {
    all = EARTH.map(x => ({ ...x }));
    if (mana) all.push(...strange(m, 2, mana));
  } else {
    all = [CHARCOAL];
    for (const q of matter) {
      if (q.kind !== 'metal') continue;
      const v = (k: number) => hash01(m.cfg.seed, q.role, 700 + k);
      all.push({
        name: q.name,
        color: q.color,
        res: q.role,
        hard: clamp(q.hard, 1, 9.5),
        tough: 0.3 + v(1) * 0.6,
        heavy: 2 + v(2) * 18,
        melt: q.heat,
        smelt: Math.round(clamp(0.6 * q.heat + 350 + v(3) * 200, 500, 2600)),
        rust: v(4) * v(4),
        rare: clamp(1 - Math.sqrt(q.common) * 0.8),
        grain: 1.1 + v(5) * 0.7,
        wire: v(6) * v(6),
        shine: q.shine,
        mana: mana ? clamp(v(7) * 1.3 - 0.75) * mana : 0,
        holy: 0,
      });
    }
    all.push(...strange(m, 5, mana));
  }
  cache.set(m, all);
  return all;
}
/** Metals that no map shows, because nobody knew where to look. */
function strange(m: StaticMap, n: number, mana: number): Metal[] {
  const g = { rng: hash(m.cfg.seed, 5151) | 0 };
  const word = wordsmith(m.cfg.seed + 5);
  return Array.from({ length: n }, (_, k) => {
    const holds = mana && k < 2 ? 0.5 + rnd(g) * 0.5 : 0;
    const melt = Math.round(300 + rnd(g) * (k === 1 ? 2600 : 1500));
    return {
      name: word(g, 2),
      color: hue(rnd(g), 0.2 + rnd(g) * 0.5, 0.4 + rnd(g) * 0.35),
      res: 0,
      hard: 1.5 + rnd(g) * 7,
      tough: 0.2 + rnd(g) * 0.75,
      heavy: 1.5 + rnd(g) * 18,
      melt,
      smelt: Math.round(clamp(melt * 0.7 + 300, 500, 2600)),
      rust: rnd(g) * rnd(g),
      rare: 0.3 + rnd(g) * 0.6,
      grain: 1.05 + rnd(g) * 0.8,
      wire: rnd(g) * rnd(g),
      shine: rnd(g),
      mana: holds,
      holy: 0,
    };
  });
}
const fields = new WeakMap<StaticMap, Uint8Array>();
/** Which of the metals that are on no map lies in each province. 0 for none. */
export function hidden(m: StaticMap): Uint8Array {
  const old = fields.get(m);
  if (old) return old;
  const all = elements(m);
  const free = all.map((x, k) => (k && !x.res ? k : 0)).filter(Boolean);
  const o = new Uint8Array(m.n);
  for (const i of m.landCells) {
    // Mountains bring up what the plains keep below. Seams run on for a few provinces.
    const x = i % m.w;
    const y = Math.floor(i / m.w);
    const seam = hash01(m.cfg.seed, (x >> 1) * 977 + (y >> 1), 8811);
    if (seam > 0.03 + 0.09 * clamp(m.rough[i] - 0.8)) continue;
    const k = free[hash(m.cfg.seed, (x >> 1) * 31 + (y >> 1), 8812) % free.length];
    if (hash01(m.cfg.seed, i, 8813) < 1.1 - all[k].rare) o[i] = k;
  }
  fields.set(m, o);
  return o;
}
/** What comes out when `y` parts of `b` are melted into `a`. Unlike sizes lock the layers, and lower the melting point. */
export function blend(a: Metal, b: Metal, y: number, ring = 0): Omit<Metal, 'name'> {
  const mid = (
    k: 'hard' | 'tough' | 'heavy' | 'melt' | 'rust' | 'wire' | 'shine' | 'grain' | 'mana' | 'holy',
  ) => a[k] * (1 - y) + b[k] * y;
  const lock = (Math.abs(a.grain - b.grain) / a.grain) * Math.sqrt(y * (1 - y));
  const small = y < 0.05;
  const tint = (s: number) => Math.round(((a.color >> s) & 255) * (1 - y) + ((b.color >> s) & 255) * y);
  return {
    color: (tint(16) << 16) | (tint(8) << 8) | tint(0),
    res: 0,
    hard: clamp((small ? a.hard : mid('hard')) + 60 * lock, 0.5, 10),
    tough: clamp((small ? a.tough : mid('tough')) - 3 * lock, 0.05, 1),
    heavy: mid('heavy'),
    melt: Math.round((small ? a.melt : mid('melt')) - 900 * lock),
    smelt: 0,
    rust: clamp(small ? a.rust : Math.min(mid('rust'), 0.4 * a.rust + 0.7 * b.rust)),
    rare: clamp(0.95 * (a.rare * (1 - y) + b.rare * y)),
    grain: mid('grain'),
    wire: mid('wire') * (1 - 4 * lock),
    shine: mid('shine'),
    mana: clamp(mid('mana') + ring * Math.sqrt(y * (1 - y)) * 2),
    holy: mid('holy'),
  };
}
