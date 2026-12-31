// Where coal and oil come from. Before year 0 there were hundreds of millions of years in which the sea came and went,
// the land drifted through other climates, and forests and small sea creatures lived, died and were covered. This walks
// through that time once, when a map is made. Coal is a wet forest that the sea or the mud closed over. Oil is a warm,
// still, shallow sea full of life, buried deep enough to cook and not so deep that it boiled away.
import { clamp } from './dmath';
import { closed } from './around';
import { Noise } from './noise';
import { skyOf } from './nature';
import { hash, hash01 } from './rng';
import type { StaticMap } from './terrain';

/** How one kind of fuel lies under each province. */
export interface Bed {
  /** How much there is. About 1 is a usual amount for the whole map. */ much: Float32Array;
  /** What lies on top of it, from 0 (shows at the surface) up to 3 and more. */ cover: Float32Array;
  /** When most of it was laid down, in millions of years before year 0. */ age: Uint16Array;
}
export interface OldWorld {
  coal: Bed;
  oil: Bed;
  /** Provinces where the greatest beasts of a world with magic went to die. */ graves?: Uint8Array;
}
export const OLD = {
  /** How far back this looks, and in what steps, in millions of years. */ from: 560,
  step: 35,
  /** The first forests. Before them there is nothing to make coal of. */ forests: 380,
  /** How far the seas rose and fell against today, in units of height. */ tides: 0.13,
  /** The sea stood higher than today for most of that time. */ higher: 0.05,
  /** How much of the shape of the land has changed since the beginning. */ changed: 0.3,
  /** Water no deeper than this is full of light, and so of life. */ shallow: 0.16,
  /** Ground no higher than this above the sea is swamp when it rains enough. */ low: 0.1,
  /** Cover laid by a sea in one step, and taken off by weather from high ground. */ mud: 0.28,
  worn: 0.45,
  /** One grave of great beasts for so many provinces of land. */ grave: 260,
  /** How far a world may be richer or poorer than usual: 1 as it comes, 0 all the same. */ luck: 0.5,
  /** The usual amounts, measured over many maps. */ coal: 0.5,
  oil: 0.3,
};
const newBed = (n: number): Bed => ({
  much: new Float32Array(n),
  cover: new Float32Array(n),
  age: new Uint16Array(n),
});
/** Lays a little more on a bed, and moves its age towards today by as much as the new part weighs. */
function lay(bed: Bed, i: number, more: number, age: number) {
  const all = bed.much[i] + more;
  bed.age[i] = Math.round((bed.age[i] * bed.much[i] + age * more) / all);
  bed.much[i] = all;
}
/** Mud adds to what lies on top. Weather takes it off again, and then takes the bed itself. */
function bury(bed: Bed, i: number, mud: number) {
  if (!bed.much[i]) return;
  bed.cover[i] += mud;
  if (bed.cover[i] >= 0) return;
  bed.much[i] *= Math.max(0, 1 + bed.cover[i] * 2);
  bed.cover[i] = 0;
}
/** Warm at 1, ice at 0, for a distance from the equator that may have gone over a pole. */
function warmth(north: number): number {
  const away = Math.abs(north) % 2;
  return 1 - (away > 1 ? 2 - away : away);
}
function level(bed: Bed, cells: Int32Array, usual: number) {
  let sum = 0;
  for (const i of cells) sum += bed.much[i];
  const mean = sum / Math.max(1, cells.length);
  const by = 1 / (usual * OLD.luck + mean * (1 - OLD.luck));
  for (const i of cells) bed.much[i] *= by;
}
const known = new WeakMap<StaticMap, OldWorld>();
/** The fuel under a map, worked out once. */
export function oldWorld(m: StaticMap): OldWorld {
  let o = known.get(m);
  if (!o) known.set(m, (o = walk(m)));
  return o;
}
function walk(m: StaticMap): OldWorld {
  const { w, h, n } = m;
  const { seed } = m.cfg;
  const N = new Noise(hash(seed, 560, 7) | 0);
  const coal = newBed(n);
  const oil = newBed(n);
  const cells: number[] = [];
  for (let i = 0; i < n; i++) if (m.land[i]) cells.push(i);
  const land = Int32Array.from(cells);
  // Which part of the crust a province drifted in on.
  const drift = closed(m, (x, y) => N.at(x * 0.018 + 40, y * 0.018) * 0.7);
  const crust = new Float32Array(land.length);
  for (let k = 0; k < land.length; k++) crust[k] = drift(land[k] % w, Math.floor(land[k] / w));
  for (let ago = OLD.from; ago > 0; ago -= OLD.step) {
    const t = ago / OLD.from;
    const sea = OLD.higher + OLD.tides * N.at(ago * 0.011, 3.7) * 1.6;
    const wander = (hash01(seed, 17, 5) - 0.5) * 2.4 * t;
    const shift = ago * 0.021;
    const shape = closed(m, (x, y) => N.fbm(x * 0.045 + shift, y * 0.045 - shift * 0.7, 2));
    const rains = closed(m, (x, y) => N.at(x * 0.03 - shift, y * 0.03 + shift + 90));
    for (let k = 0; k < land.length; k++) {
      const i = land[k];
      const x = i % w;
      const y = Math.floor(i / w);
      // Mountains are young. Most of them were not there yet.
      const young = clamp(m.fault[i] * 1.4) * t;
      const high = m.elev[i] * (1 - 0.85 * young) + shape(x, y) * OLD.changed * (0.35 + 0.65 * t) - sea;
      const warm = warmth(((y + 0.5) / h - 0.5) * 2 + wander + crust[k] * t);
      const mud = high < 0 ? OLD.mud : high < 0.12 ? OLD.mud * 0.3 : -OLD.worn * clamp((high - 0.2) * 2);
      bury(coal, i, mud);
      bury(oil, i, mud);
      if (high < 0) {
        const light = clamp(1 + high / OLD.shallow);
        const life = light * clamp((warm - 0.35) / 0.3);
        if (life > 0.05) lay(oil, i, life, ago);
      } else if (high < OLD.low && ago <= OLD.forests) {
        const wet = clamp((rains(x, y) + 0.25) / 0.4) * clamp((warm - 0.15) / 0.2);
        if (wet > 0.05) lay(coal, i, wet, ago);
      }
    }
  }
  // Where plates push hard the beds were folded: the coal comes up on end, the oil is gone.
  for (const i of land) {
    const folded = clamp((m.fault[i] - 0.25) / 0.5);
    oil.much[i] *= (1 - 0.92 * folded) * clamp(oil.cover[i] / 0.5) * clamp((4.2 - oil.cover[i]) / 1.2);
    coal.much[i] *= (1 - 0.6 * folded) * clamp(coal.cover[i] / 0.2);
    coal.cover[i] *= 1 - 0.8 * folded;
  }
  level(coal, land, OLD.coal);
  level(oil, land, OLD.oil);
  const old: OldWorld = { coal, oil };
  if (skyOf(m.cfg).mana) old.graves = graves(m, land, oil);
  return old;
}
/** Great beasts walk to the same few places to die, for ages. What is left of them is not oil, but it burns like it. */
function graves(m: StaticMap, land: Int32Array, oil: Bed): Uint8Array {
  const g = new Uint8Array(m.n);
  const count = Math.max(2, Math.round(land.length / OLD.grave));
  for (let k = 0; k < count; k++) {
    const i = land[hash(m.cfg.seed, k, 641) % land.length];
    const age = 60 + (hash(m.cfg.seed, k, 642) % 200);
    const put = (j: number, much: number, cover: number) => {
      if (j < 0 || !m.land[j]) return;
      g[j] = 1;
      oil.age[j] = age;
      oil.much[j] = Math.max(oil.much[j], much);
      oil.cover[j] = cover;
    };
    put(i, 16, 0.4);
    for (let d = 0; d < 8; d++) put(m.nb[i * 8 + d], 7, 1);
  }
  return g;
}
/** The share of a bed that can be found without digging: a black streak in a bank, or a puddle that burns. */
export const shows = (bed: Bed, i: number) => bed.much[i] * clamp((1.6 - bed.cover[i]) / 1);
/** The share that waits for somebody who can look deeper. */
export const hides = (bed: Bed, i: number) => bed.much[i] * clamp((bed.cover[i] - 0.4) / 0.8);
