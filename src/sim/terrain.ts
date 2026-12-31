import { sq, clamp, dsin, lerp, smooth, dexp } from './dmath';
import { Noise } from './noise';
import { closed, column, isRound, shorter } from './around';
import { natureOf, skyOf, type Nature, type NatureKind, type Sky } from './nature';
import { hash01, rnd, rint, range } from './rng';
import { B, R } from './kinds';
export * from './kinds';

/** Value of each resource to trade and to a treasury. */
export const RES_VALUE = [0, 1, 1.2, 3, 2.2, 1, 1.2, 2.6, 2, 2.6, 1, 1.3, 1.4, 1, 1.5, 0.9, 2, 2.2];

import { asked, dial, type Make } from './make';
import { PLANET, easeAt, planetOf, type Planet } from './planet';
import { blow, rains, type Airs } from './airs';
import {
  earthClimate,
  earthFault,
  earthGoods,
  earthHeights,
  earthRivers,
  latitudeAt,
  type Beds,
} from './earth';
import { groundOf, type Ground } from './ground';
import { oldWorld, shows } from './oldworld';
import { drawnBase } from './drawn';
import { packOf } from './fiction';
import { mountainAt, planClimate, planGoods, planHeights, planRivers } from './fiction/land';

/** 'earth' is the real one, see earth.ts. 'drawn' is the player's own, see drawn.ts. */
export type Shape =
  'continents' | 'pangaea' | 'archipelago' | 'inland sea' | 'two worlds' | 'earth' | 'drawn';
export interface MapConfig {
  seed: number;
  w: number;
  h: number;
  shape: Shape;
  land: number;
  /** Laws of the world that begin changed. See rules/list.ts. */ rules?: Record<string, number>;
  /** Who tells the history. Absent means nobody. See tellers.ts. */ teller?: import('./tellers').TellerKey;
  /** Rules of money and trade that differ from the usual. See economy/rules.ts. */ economy?: Partial<
    import('./economy/rules').EconomyRules
  >;
  /** Absent means Earth. See nature.ts. */ nature?: NatureKind;
  /** Real peoples, realms, cities and faiths on the real Earth. See real/index.ts. */ real?: boolean;
  /** Switches, see STILL and the others below. Absent means none. */ off?: number;
  /** Settings of the world builder. Absent means everything as usual. See make.ts. */ make?: Make;
  /** Where knowledge stops, or the road it takes. Absent means neither. See ages.ts. */ age?: import('./ages').Age;
  /** A world out of a book, by its key in the list of fiction/index.ts. */ fiction?: import('./fiction').FictionKey;
  /** The land and sea of a drawn map, packed. See drawn.ts. */ drawn?: string;
  /** How stories about the beginning are made. See mythsettings.ts. */ myth?: Partial<
    import('./mythsettings').MythSettings
  >;
}

export const S = 6; // height samples per cell side
export interface StaticMap {
  w: number;
  h: number;
  n: number;
  cfg: MapConfig;
  /** The east and west edges are the same place. See around.ts. */ round: boolean;
  hm: Float32Array;
  hw: number;
  hh: number;
  sx: Float32Array;
  sy: Float32Array;
  elev: Float32Array;
  temp: Float32Array;
  moist: Float32Array;
  land: Uint8Array;
  biome: Uint8Array;
  flux: Float32Array;
  down: Int32Array;
  fert: Float32Array;
  /** What the ground does to people. See ground.ts. */ rough: Float32Array;
  trees: Float32Array;
  graze: Float32Array;
  sick: Float32Array;
  toil: Float32Array;
  thin: Float32Array;
  tinder: Float32Array;
  res: Uint8Array;
  coast: Uint8Array;
  nb: Int32Array;
  link: Int32Array;
  linkd: Uint8Array;
  mass: Uint16Array;
  massSize: number[];
  landCells: Int32Array;
  fault: Float32Array;
  /** How well people can live here apart from the soil. Only with planet settings. */ ease?: Float32Array;
  /** Winds and currents. See airs.ts. */ airs?: Airs;
  /** Strength of the magic in the ground, where there is any. */ mana?: Float32Array;
  /** What lives and lies here. Absent on Earth, where the tables in life.ts hold. */ nat?: Nature;
}
export const NL = 6; // sea links per coastal cell

const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DY = [0, 1, 1, 1, 0, -1, -1, -1];

export function buildMap(cfg: MapConfig): StaticMap {
  const { w, h, seed } = cfg;
  const hw = w * S;
  const hh = h * S;
  const g = { rng: seed | 0 };
  const round = isRound(cfg);
  const lie = { w, round };
  const N1 = new Noise(seed);
  const N2 = new Noise(seed + 101);
  const N3 = new Noise(seed + 202);
  // Plates: drifting cells of crust. Mountains rise where two of them push together.
  const np = 13 + rint(g, 6);
  const plates: { x: number; y: number; vx: number; vy: number; c: number }[] = [];
  for (let i = 0; i < np; i++) {
    plates.push({
      x: rnd(g) * w,
      y: rnd(g) * h,
      vx: range(g, -1, 1),
      vy: range(g, -1, 1),
      c: rnd(g) < 0.5 ? 1 : 0,
    });
  }
  const blobs: { x: number; y: number; r: number; a: number }[] = [];
  const blob = (x: number, y: number, r: number, a: number) =>
    blobs.push({ x: x * w, y: y * h, r: r * h, a });
  if (asked(cfg, 'continents')) {
    // So many centres, as far from each other as they can be.
    const k = Math.round(dial(cfg, 'continents'));
    const r = clamp(0.62 / Math.sqrt(k), 0.16, 0.5);
    const at: [number, number][] = [];
    for (let i = 0; i < k; i++) {
      let best: [number, number] = [0.5, 0.5];
      let far = -1;
      for (let t = 0; t < 24; t++) {
        const p: [number, number] = [range(g, 0.12, 0.88), range(g, 0.16, 0.84)];
        const d =
          k < 2
            ? 1 - sq(p[0] - 0.5) - sq(p[1] - 0.5)
            : Math.min(9, ...at.map(q => sq((q[0] - p[0]) * 1.6) + sq(q[1] - p[1])));
        if (d > far) {
          far = d;
          best = p;
        }
      }
      at.push(best);
      blob(best[0], best[1], r * range(g, 0.85, 1.15), 1);
    }
  } else if (cfg.shape === 'pangaea') {
    blob(0.5, 0.5, 0.52, 1);
    for (let i = 0; i < 5; i++) blob(range(g, 0.25, 0.75), range(g, 0.25, 0.75), 0.3, 0.5);
  } else if (cfg.shape === 'two worlds') {
    blob(0.24, 0.5, 0.42, 1);
    blob(0.77, 0.5, 0.42, 1);
    for (let i = 0; i < 4; i++) {
      blob(rnd(g) < 0.5 ? range(g, 0.1, 0.35) : range(g, 0.65, 0.9), range(g, 0.2, 0.8), 0.24, 0.5);
    }
    blob(0.505, 0.5, 0.2, -0.9);
  } else if (cfg.shape === 'inland sea') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + rnd(g) * 0.4;
      blob(0.5 + 0.33 * dsin(a + 1.571), 0.5 + 0.34 * dsin(a), 0.3, 0.75);
    }
    blob(0.5, 0.5, 0.24, -1.1);
  } else if (cfg.shape === 'archipelago') {
    for (let i = 0; i < 26; i++) blob(range(g, 0.06, 0.94), range(g, 0.1, 0.9), range(g, 0.06, 0.17), 0.7);
  } else {
    const k = 5 + rint(g, 3);
    for (let i = 0; i < k; i++) {
      blob(range(g, 0.13, 0.87), range(g, 0.17, 0.83), range(g, 0.2, 0.36), range(g, 0.7, 1));
    }
  }

  const islands = dial(cfg, 'islands');
  for (let i = 0; i < Math.round((islands - 1) * 24); i++) {
    blob(range(g, 0.05, 0.95), range(g, 0.08, 0.92), range(g, 0.025, 0.07), 0.8);
  }
  const mountains = dial(cfg, 'mountains');
  const rough = dial(cfg, 'rough');
  const ragged = dial(cfg, 'coast');
  const drawn = cfg.shape === 'drawn' ? drawnBase(cfg.drawn ?? '', round) : null;

  const hm = new Float32Array(hw * hh);
  /** How much of each height is mountain, and the rest is the slow swell of a continent. */
  const lift = new Float32Array(hw * hh);
  // Slow fields are computed once per cell corner and interpolated.
  const cw = w + 1;
  const ch = h + 1;
  const base = new Float32Array(cw * ch);
  const ridge = new Float32Array(cw * ch);
  const pushX = closed(lie, (x, y) => N2.fbm(x * 0.045, y * 0.045, 3));
  const pushY = closed(lie, (x, y) => N3.fbm(x * 0.045, y * 0.045, 3));
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const wx = x + pushX(x, y) * 14 * ragged;
      const wy = y + pushY(x, y) * 14 * ragged;
      let d1 = 1e9;
      let d2 = 1e9;
      let a = 0;
      let b = 0;
      for (let i = 0; i < np; i++) {
        const p = plates[i];
        const d = sq(shorter(lie, p.x - wx)) + sq(p.y - wy);
        if (d < d1) {
          d2 = d1;
          b = a;
          d1 = d;
          a = i;
        } else if (d < d2) {
          d2 = d;
          b = i;
        }
      }
      const pa = plates[a];
      const pb = plates[b];
      let ex = shorter(lie, pb.x - pa.x);
      let ey = pb.y - pa.y;
      const el = Math.sqrt(ex * ex + ey * ey) || 1;
      ex /= el;
      ey /= el;
      const conv = (pa.vx - pb.vx) * ex + (pa.vy - pb.vy) * ey;
      const edge = (d2 - d1) / (2 * el);
      let c = -0.35;
      for (const q of blobs) {
        const d = (sq(shorter(lie, q.x - wx)) + sq(q.y - wy)) / (q.r * q.r);
        c += q.a * dexp(-d * 1.6);
      }
      c += (pa.c - 0.5) * 0.12;
      const ed = Math.min(x, w - x) / (w * 0.07);
      const ey2 = Math.min(y, h - y) / (h * 0.07);
      // A round world likes some sea at the seam, so that the first view of it is not cut in half. A flat one ends in water.
      c -= (1 - smooth(0, 1, ed)) * (round ? 0.3 : 1.2) + (1 - smooth(0, 1, ey2)) * 1.0;
      base[y * cw + x] = drawn ? drawn((x + 0.5) / cw, (y + 0.5) / ch) : c;
      ridge[y * cw + x] = clamp(conv, -0.6, 1.5) * dexp(-(edge * edge) / 14);
    }
  }
  for (const f of [base, ridge]) {
    for (let p = 0; p < 2; p++) {
      const s = f.slice();
      for (let y = 1; y < ch - 1; y++) {
        for (let x = round ? 0 : 1; x < (round ? cw : cw - 1); x++) {
          const k = y * cw + x;
          // The first and the last column are the same one on a round world.
          const o = x ? k - 1 : k + w - 1;
          const e = x < w ? k + 1 : k - w + 1;
          f[k] =
            (s[k] * 4 +
              (s[o] + s[e] + s[k - cw] + s[k + cw]) * 2 +
              s[o - cw] +
              s[e - cw] +
              s[o + cw] +
              s[e + cw]) /
            16;
        }
      }
    }
  }
  /** Slow fields, noise and mountain chains, added up for every sample. */
  const raise = () => {
    const swell = closed(lie, (x, y) => N1.fbm(x * 0.055, y * 0.055, 6));
    const chain = closed(lie, (x, y) => N2.ridge(x * 0.11, y * 0.11, 4));
    const nicks = closed(lie, (x, y) => N1.fbm(x * 0.23 + 7, y * 0.23, 3));
    const lumps = closed(lie, (x, y) => N2.fbm(x * 0.4 + 31, y * 0.4, 3));
    for (let y = 0; y < hh; y++) {
      const fy = y / S;
      const y0 = Math.floor(fy);
      const ty = fy - y0;
      for (let x = 0; x < hw; x++) {
        const fx = x / S;
        const x0 = Math.floor(fx);
        const tx = fx - x0;
        const k = y0 * cw + x0;
        const c = lerp(lerp(base[k], base[k + 1], tx), lerp(base[k + cw], base[k + cw + 1], tx), ty);
        const r = lerp(lerp(ridge[k], ridge[k + 1], tx), lerp(ridge[k + cw], ridge[k + cw + 1], tx), ty);
        const f = swell(fx, fy);
        let e = c + f * (drawn ? 0.3 : 0.62);
        if (r > 0) {
          const up = r * (0.25 + 0.75 * chain(fx, fy)) * 0.75 * mountains;
          lift[y * hw + x] = up;
          e += up;
        } else e += r * 0.12;
        if (ragged !== 1) e += (ragged - 1) * 0.16 * nicks(fx, fy);
        if (rough !== 1) e += (rough - 1) * 0.14 * lumps(fx, fy);
        hm[y * hw + x] = e;
      }
    }
  };
  const plan = packOf(cfg)?.land;
  if (cfg.shape !== 'earth' && !plan) raise();
  const planet = planetOf(cfg);
  if (plan) planHeights(plan, hm, hw, hh, seed);
  else if (cfg.shape === 'earth') earthHeights(hm, hw, hh, dial(cfg, 'sea'), N1);
  else seaLevel(hm, lift, drawn ? null : cfg.land);
  if (cfg.make) {
    if (planet.relief !== 1) {
      for (let i = 0; i < hm.length; i++) if (hm[i] > 0) hm[i] = Math.min(1.15, hm[i] * planet.relief);
    }
    if (islands < 1) drown(hm, hw, round, (1 - islands) * hm.length * 0.012);
  }

  const fault = (x: number, y: number) =>
    plan
      ? mountainAt(plan, ((x + 0.5) * plan.width) / w, ((y + 0.5) * plan.height) / h)
      : cfg.shape === 'earth'
        ? earthFault(x / w, y / h)
        : Math.abs(ridge[y * cw + x]);
  return lay(cfg, hm, fault, g);
}
/** The same world with other heights. What lies in the old ground stays where it is, and new ground gets its own. */
export function reshaped(old: StaticMap, hm: Float32Array, luck: number): StaticMap {
  return lay(old.cfg, hm, (x, y) => old.fault[y * old.w + x], { rng: luck | 0 }, old);
}
/** Everything that follows from the heights: shores, winds, rain, rivers, soils and what lies in them. */
function lay(
  cfg: MapConfig,
  hm: Float32Array,
  fault: (x: number, y: number) => number,
  g: { rng: number },
  old?: StaticMap,
): StaticMap {
  const { w, h, seed } = cfg;
  const n = w * h;
  const hw = w * S;
  const hh = h * S;
  const round = isRound(cfg);
  const lie = { w, round };
  const planet = planetOf(cfg);
  const f32 = () => new Float32Array(n);
  const m: StaticMap = {
    w,
    h,
    n,
    cfg,
    round,
    hm,
    hw,
    hh,
    sx: f32(),
    sy: f32(),
    elev: f32(),
    temp: f32(),
    moist: f32(),
    land: new Uint8Array(n),
    biome: new Uint8Array(n),
    flux: f32(),
    down: new Int32Array(n).fill(-1),
    fert: f32(),
    rough: f32(),
    trees: f32(),
    graze: f32(),
    sick: f32(),
    toil: f32(),
    thin: f32(),
    tinder: f32(),
    res: new Uint8Array(n),
    coast: new Uint8Array(n),
    nb: new Int32Array(n * 8).fill(-1),
    link: new Int32Array(n * NL).fill(-1),
    linkd: new Uint8Array(n * NL),
    mass: new Uint16Array(n),
    massSize: [0],
    landCells: new Int32Array(0),
    fault: f32(),
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      m.sx[i] = x + 0.5 + (hash01(seed, i, 1) - 0.5) * 0.74;
      m.sy[i] = y + 0.5 + (hash01(seed, i, 2) - 0.5) * 0.74;
      let s = 0;
      let c = 0;
      let wet = 0;
      for (let b = 0; b < S; b += 1) {
        for (let a = 0; a < S; a += 1) {
          const v = hm[(y * S + b) * hw + x * S + a];
          s += v;
          c++;
          if (v > 0) wet++;
        }
      }
      m.elev[i] = s / c;
      m.land[i] = wet / c > 0.5 ? 1 : 0;
      if (m.land[i]) m.elev[i] = Math.max(0.004, m.elev[i]);
      m.fault[i] = fault(x, y);
      for (let d = 0; d < 8; d++) {
        const X = column(lie, x + DX[d]);
        const Y = y + DY[d];
        if (X >= 0 && Y >= 0 && Y < h) m.nb[i * 8 + d] = Y * w + X;
      }
    }
  }
  const sky = skyOf(cfg);
  climate(m, new Noise(seed + 202), sky, planet);
  const plan = packOf(cfg)?.land;
  rivers(m, plan ? planRivers(m, plan) : cfg.shape === 'earth' ? earthRivers(m) : { bed: m.elev });
  const flow = dial(cfg, 'rivers');
  if (flow !== 1) for (const i of m.flux.keys()) m.flux[i] *= flow;
  soils(m, new Noise(seed + 101), g, sky.res, planet);
  if (plan) planGoods(m, plan);
  if (old) for (const i of m.landCells) if (old.land[i]) m.res[i] = old.res[i];
  if (sky.mana) m.mana = leys(m, sky.mana);
  if (cfg.nature || cfg.make) {
    m.nat = old?.nat ?? natureOf(cfg, m);
    if (!m.nat.mount) for (const i of m.landCells) if (m.res[i] === R.Horses) m.res[i] = 0;
  }
  seaLinks(m);
  return m;
}

/** The shape of dry land. Most of a continent lies low, and only chains where plates meet stand high. */
const LAND = {
  /** The most that a plain far from the sea can rise, and how quickly it does. */ swell: 0.42,
  ease: 0.55,
  /** Share of the height that mountains add. */ chains: 0.86,
  /** A chain fades out over this much height above the shore. */ foot: 0.12,
};
/** The sea rises until the wanted share of the map is dry. Without a share, zero is the shore. */
function seaLevel(hm: Float32Array, lift: Float32Array, share: number | null) {
  const nth = (of: Float32Array, part: number) => {
    const some = new Float32Array(Math.floor(of.length / 7));
    for (let i = 0; i < some.length; i++) some[i] = of[i * 7];
    some.sort();
    return some[Math.floor(some.length * part)];
  };
  const sea = share === null ? 0 : nth(hm, 1 - share);
  const peak = Math.max(0.3, nth(lift, 0.9965));
  for (let i = 0; i < hm.length; i++) {
    const e = hm[i] - sea;
    if (e <= 0) {
      hm[i] = Math.max(-1, e * 1.1);
      continue;
    }
    const plain = Math.max(0, e - lift[i]);
    const low = (LAND.swell * plain) / (plain + LAND.ease);
    const high = (LAND.chains * lift[i]) / peak;
    hm[i] = Math.min(1.15, 0.0005 + low + high * Math.min(1, e / LAND.foot));
  }
}
/** Islands smaller than so many samples go under. The greatest land always stays. */
function drown(hm: Float32Array, hw: number, round: boolean, least: number) {
  const seen = new Uint8Array(hm.length);
  const lands: number[][] = [];
  for (let s = 0; s < hm.length; s++) {
    if (seen[s] || hm[s] <= 0) continue;
    const land = [s];
    seen[s] = 1;
    for (let q = 0; q < land.length; q++) {
      const i = land[q];
      const x = i % hw;
      const go = (j: number) => {
        if (j >= 0 && j < hm.length && !seen[j] && hm[j] > 0) {
          seen[j] = 1;
          land.push(j);
        }
      };
      if (x || round) go(x ? i - 1 : i + hw - 1);
      if (x < hw - 1 || round) go(x < hw - 1 ? i + 1 : i - hw + 1);
      go(i - hw);
      go(i + hw);
    }
    lands.push(land);
  }
  lands.sort((a, b) => b.length - a.length);
  for (const l of lands.slice(1)) if (l.length < least) for (const i of l) hm[i] = -0.04;
}
/** How far from the equator a row of the map lies: 0 there, 1 at a pole. */
const latitude = (m: StaticMap, y: number) =>
  m.cfg.shape === 'earth' ? latitudeAt((y + 0.5) / m.h) : Math.abs(y / (m.h - 1) - 0.5) * 2;

/** Water that a province must carry before its river is trouble to cross, and before it is as wide as rivers get. */
const FORD = 12;
const BROAD = 60;
/** How much harder it is to take the next province because a river guards it. 1 where there is none, or along one river. */
export function bank(m: StaticMap, from: number, to: number): number {
  const river = m.flux[to];
  if (river < FORD || m.down[from] === to || m.down[to] === from) return 1;
  return 1.15 + 0.45 * smooth(FORD, BROAD, river);
}
/** Mana runs in lines, and pools where lines cross. */
function leys(m: StaticMap, k: number): Float32Array {
  const A = new Noise(m.cfg.seed + 303);
  const C = new Noise(m.cfg.seed + 404);
  const o = new Float32Array(m.n);
  const run = (N: Noise, off: number) => {
    const f = closed(m, (x, y) => N.fbm((x + off) * 0.028, y * 0.028, 2));
    return (x: number, y: number) => clamp(1 - Math.abs(f(x, y)) * 13);
  };
  const [first, second] = [run(A, 0), run(C, 90)];
  for (const i of m.landCells) {
    const x = i % m.w;
    const y = Math.floor(i / m.w);
    const a = first(x, y);
    const b = second(x, y);
    o[i] = clamp((Math.max(a, b) * 0.6 + a * b * 1.6 + (m.res[i] === R.Gems ? 0.3 : 0)) * k);
  }
  return o;
}
/** Warmth, rain and what the planet makes of them. */
function climate(m: StaticMap, N: Noise, sky: Sky, planet: Planet) {
  m.airs = blow(m, planet);
  const plan = packOf(m.cfg)?.land;
  if (plan) {
    planClimate(m, plan);
    return;
  }
  if (m.cfg.shape === 'earth') earthClimate(m, N, sky.temp, sky.wet);
  else weather(m, N, sky, planet);
  if (sky.mana && m.cfg.shape !== 'earth') unruly(m, sky.mana);
  if (m.cfg.make) remake(m, planet);
}
/** Where the ground hums, the weather does not ask how far it is to the pole. There are warm valleys in the snow. */
function unruly(m: StaticMap, k: number) {
  const [A, B] = [new Noise(m.cfg.seed + 505), new Noise(m.cfg.seed + 606)];
  const of = (N: Noise) => closed(m, (x, y) => N.fbm(x * 0.045, y * 0.045, 2));
  const [warm, wet] = [of(A), of(B)];
  const part = Math.min(1, k) * 0.75;
  for (let i = 0; i < m.n; i++) {
    const x = i % m.w;
    const y = Math.floor(i / m.w);
    m.temp[i] = clamp(m.temp[i] + warm(x, y) * part);
    if (m.land[i]) m.moist[i] = clamp(m.moist[i] + wet(x, y) * part * 0.7);
  }
}
/** The planet settings, laid over the climate the map would have had. */
function remake(m: StaticMap, p: Planet) {
  const { w, n, cfg } = m;
  const ease = (m.ease = new Float32Array(n));
  const cold = (dial(cfg, 'ice') - 1) * 0.13;
  const dry = (dial(cfg, 'desert') - 1) * 0.17;
  const warm = p.warm;
  for (let i = 0; i < n; i++) {
    const lat = latitude(m, Math.floor(i / w));
    // The part of the warmth that comes from latitude is stretched, squeezed or turned round.
    const share = 0.99 - lat * lat * 0.62 - lat * 0.38 - PLANET.middle;
    m.temp[i] = clamp(m.temp[i] + share * (p.slope - 1) + warm - cold * smooth(0.45, 1, lat));
    // Dry lands get drier the further the rain has to come.
    m.moist[i] = clamp(m.moist[i] + p.wet - dry * (1 - m.moist[i]) * (m.land[i] ? 1 : 0));
    ease[i] = easeAt(cfg, p, lat, m.elev[i]);
  }
}
function weather(m: StaticMap, N: Noise, sky: Sky, planet: Planet) {
  const { w, h, n } = m;
  const warmer = closed(m, (x, y) => N.fbm(x * 0.03, y * 0.03, 3));
  const wetter = closed(m, (x, y) => N.fbm(x * 0.06 + 50, y * 0.06, 4));
  for (let i = 0; i < n; i++) {
    const y = Math.floor(i / w);
    const x = i % w;
    const lat = Math.abs(y / (h - 1) - 0.5) * 2;
    m.temp[i] = clamp(
      0.99 - lat * lat * 0.62 - lat * 0.38 + warmer(x, y) * 0.13 - Math.max(0, m.elev[i]) * 0.42 + sky.temp,
    );
  }
  const airs = m.airs!;
  let a = rains(m, airs);
  for (let p = 0; p < 5; p++) {
    const b = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let s = a[i] * 2;
      let c = 2;
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j >= 0) {
          s += Math.min(1, a[j]);
          c++;
        }
      }
      b[i] = s / c;
    }
    a = b;
  }
  for (let i = 0; i < n; i++) {
    const y = Math.floor(i / w);
    const x = i % w;
    const lat = Math.abs(y / (h - 1) - 0.5) * 2 * planet.belts;
    const belt =
      lat < 0.2 ? 0.28 * (1 - lat / 0.2) : lat < 0.52 ? -0.2 * (1 - Math.abs(lat - 0.36) / 0.16) : 0.05;
    // Shores washed by warm water are warm and damp. Those washed by cold water are neither.
    m.temp[i] = clamp(m.temp[i] + airs.gift[i] * 0.8);
    m.moist[i] = clamp(0.07 + a[i] * 0.9 + belt + airs.gift[i] * 1.6 + wetter(x, y) * 0.4 + sky.wet);
  }
}

/** On the real Earth the great rivers have their beds cut for them. */
function rivers(m: StaticMap, { bed, banked }: Beds) {
  // Fill hollows from the sea inward, so that every drop has a way down.
  const { n } = m;
  const fill = new Float32Array(n).fill(9);
  const heap: number[] = [];
  const done = new Uint8Array(n);
  const less = (a: number, b: number) => fill[a] < fill[b] || (fill[a] === fill[b] && a < b);
  const push = (v: number) => {
    let i = heap.length;
    heap.push(v);
    while (i) {
      const p = (i - 1) >> 1;
      if (!less(heap[i], heap[p])) break;
      const t = heap[i];
      heap[i] = heap[p];
      heap[p] = t;
      i = p;
    }
  };
  const pop = () => {
    const r = heap[0];
    const l = heap.pop()!;
    if (heap.length) {
      heap[0] = l;
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++;
        if (!less(heap[c], heap[i])) break;
        const t = heap[i];
        heap[i] = heap[c];
        heap[c] = t;
        i = c;
      }
    }
    return r;
  };
  for (let i = 0; i < n; i++) {
    if (!m.land[i]) {
      fill[i] = Math.min(0, m.elev[i]);
      let c = false;
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j >= 0 && m.land[j]) c = true;
      }
      done[i] = 1;
      if (c) push(i);
    }
  }
  const order: number[] = [];
  while (heap.length) {
    const i = pop();
    order.push(i);
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j < 0 || done[j] || (banked?.[j] && !m.land[i])) continue;
      done[j] = 1;
      fill[j] = Math.max(bed[j], fill[i] + 1e-5);
      m.down[j] = i;
      push(j);
    }
  }
  for (let i = 0; i < n; i++) m.flux[i] = m.land[i] ? 0.12 + m.moist[i] : 0;
  for (let k = order.length - 1; k >= 0; k--) {
    const i = order[k];
    const d = m.down[i];
    if (m.land[i] && d >= 0) m.flux[d] += m.flux[i];
  }
}

/** How far the ground tilts, 0 on a plain and 1 in the worst of the mountains. */
function slopeAt(m: StaticMap, i: number) {
  let most = 0;
  for (let d = 0; d < 8; d++) {
    const j = m.nb[i * 8 + d];
    if (j >= 0) most = Math.max(most, Math.abs(m.elev[i] - Math.max(0, m.elev[j])));
  }
  return clamp(most * 2.2);
}
/** How near the water of a river is: 1 beside a large one, 0 where there is none. */
function byRiver(m: StaticMap): Float32Array {
  const { n } = m;
  const near = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (m.land[i]) {
      const f = clamp((m.flux[i] - 5) / 30);
      near[i] = Math.max(near[i], f);
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j >= 0) near[j] = Math.max(near[j], f * 0.6);
      }
    }
  }
  return near;
}
/** What kind of country a province is and what grows in it, from its warmth, its water and its height. */
function furnish(m: StaticMap, i: number, near: number, N: Noise, planet: Planet): Ground {
  const real = m.cfg.shape === 'earth';
  const rich = dial(m.cfg, 'soil');
  const fierce = 0.3 * (dial(m.cfg, 'wildness') - 1);
  const { w } = m;
  const mo = clamp(m.moist[i] + near * 0.3);
  const t = m.temp[i];
  const e = m.elev[i];
  let b: B;
  if (t < 0.1) b = B.Ice;
  else if (e > 0.7) b = B.Mountain;
  else if (t < 0.22) b = B.Tundra;
  else if (t < 0.38) b = mo > 0.3 ? B.Taiga : B.Tundra;
  else if (t < 0.68 || (real && t < 0.79 && mo > 0.46 && latitude(m, Math.floor(i / w)) > 0.25)) {
    b =
      mo > 0.8 && e < 0.08
        ? B.Marsh
        : mo > 0.46
          ? B.Forest
          : mo > 0.31
            ? B.Grass
            : mo > 0.17
              ? B.Steppe
              : B.Desert;
  } else {
    b =
      mo > 0.64
        ? B.Jungle
        : mo > 0.42
          ? B.Savanna
          : mo > 0.27
            ? t < 0.8
              ? B.Mediterranean
              : B.Savanna
            : mo > 0.19
              ? B.Steppe
              : B.Desert;
  }
  m.biome[i] = b;
  const g1 = groundOf({ warm: t, wet: mo, river: near, high: Math.max(0, e), slope: slopeAt(m, i) });
  m.trees[i] = g1.trees;
  m.graze[i] = g1.graze;
  m.sick[i] = g1.sick;
  m.toil[i] = g1.toil;
  m.thin[i] = g1.thin;
  m.tinder[i] = g1.tinder;
  m.fert[i] = clamp(
    g1.fert * (0.75 + 0.5 * (0.5 + N.at((i % w) * 0.13, Math.floor(i / w) * 0.13))),
    0.004,
    1.3,
  );
  if (rich !== 1) m.fert[i] = clamp(m.fert[i] * rich, 0.004, 1.6);
  m.rough[i] = g1.rough;
  if (planet.toil !== 1) m.rough[i] = 1 + (m.rough[i] - 1) * planet.toil;
  if (fierce) m.rough[i] = Math.max(0.7, m.rough[i] + fierce * (0.3 + g1.trees + 0.5 * g1.mud));
  return g1;
}
/** A river that has left its bed: from this province on it runs to that one, since this year. */
export type Course = [from: number, to: number, year: number];
/** Whether water that is let into `from` ever comes past `past`. */
export function runsPast(m: StaticMap, from: number, past: number): boolean {
  for (let i = from, k = 0; i >= 0 && k < m.n; i = m.down[i], k++) if (i === past) return true;
  return false;
}
/** The same land with some rivers in other beds. Only the water and what lives by it are new, the rest is shared. */
export function rechannelled(old: StaticMap, courses: Course[]): StaticMap {
  const m: StaticMap = { ...old };
  for (const key of [
    'flux',
    'down',
    'biome',
    'trees',
    'graze',
    'sick',
    'toil',
    'thin',
    'tinder',
    'fert',
    'rough',
  ] as const) {
    (m[key] as Float32Array) = (old[key] as Float32Array).slice();
  }
  const pour = (from: number, much: number) => {
    for (let i = from; i >= 0; i = m.down[i]) m.flux[i] = Math.max(0, m.flux[i] + much);
  };
  for (const [from, to] of courses) {
    // The ground may have been moved by hand since. A river does not run into the sea bed of a hill, or in a ring.
    if (!m.land[from] || !m.land[to] || m.down[from] === to || runsPast(m, to, from)) continue;
    const much = m.flux[from];
    pour(m.down[from], -much);
    m.down[from] = to;
    pour(to, much);
  }
  const N = new Noise(m.cfg.seed + 101);
  const planet = planetOf(m.cfg);
  const [was, now] = [byRiver(old), byRiver(m)];
  for (const i of m.landCells) if (was[i] !== now[i]) furnish(m, i, now[i], N, planet);
  return m;
}
function soils(m: StaticMap, N: Noise, g: { rng: number }, more: number[], planet: Planet) {
  const real = m.cfg.shape === 'earth';
  const { w, n } = m;
  const lc: number[] = [];
  const before = real ? null : oldWorld(m);
  const near = byRiver(m);
  for (let i = 0; i < n; i++) {
    if (!m.land[i]) {
      m.biome[i] = m.elev[i] > -0.12 ? B.Shallows : B.Ocean;
      m.rough[i] = 1;
      continue;
    }
    lc.push(i);
    const g1 = furnish(m, i, near[i], N, planet);
    const mo = clamp(m.moist[i] + near[i] * 0.3);
    const t = m.temp[i];
    const e = m.elev[i];
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && !m.land[j]) m.coast[i] = 1;
    }
    rnd(g); // Once used for moisture. The draw stays, or every old map would change.
    const r = rnd(g);
    const M = m.fault[i] > 0.2 || e > 0.35;
    // Every good has a cause: a cold coat, a long dry summer, an old swamp, a sea that dried up.
    const cold = clamp((0.42 - t) / 0.08) * clamp((t - 0.08) / 0.06);
    const hot = clamp((t - 0.62) / 0.12);
    const mild = clamp((0.8 - t) / 0.12) * clamp((t - 0.3) / 0.1);
    const parched = clamp((0.2 - mo) / 0.06);
    const sunny =
      clamp((t - 0.62) / 0.08) *
      clamp((0.84 - t) / 0.06) *
      clamp((mo - 0.24) / 0.05) *
      clamp((0.46 - mo) / 0.06);
    const bogs =
      clamp((mo - 0.3) / 0.12) * clamp((0.7 - t) / 0.06) * clamp((t - 0.2) / 0.08) * clamp(1 - e / 0.4);
    const basin = parched * clamp((0.4 - e) / 0.2) + 0.55 * cold * (1 - g1.trees);
    const opt: [R, number][] = [
      [R.Copper, M ? 0.05 : 0.006],
      [R.Iron, M ? 0.06 : 0.02],
      [R.Gold, M ? 0.02 : 0.002],
      [R.Silver, M ? 0.022 : 0.001],
      [R.Gems, M ? 0.012 : 0.01 * hot * g1.trees],
      [R.Marble, M ? 0.02 : 0.004],
      [R.Horses, 0.21 * g1.graze * mild],
      [R.Salt, (m.coast[i] ? 0.02 : 0.006) + 0.045 * parched],
      [R.Spice, 0.07 * hot * g1.trees],
      [R.Dyes, 0.03 * hot * (1 - parched)],
      [R.Furs, 0.03 * cold + 0.09 * cold * g1.trees],
      [R.Wine, 0.11 * sunny],
      // On the Earth we know where they are. Elsewhere they lie where the old swamps and seas were.
      [R.Coal, before ? Math.min(0.1, 0.01 * shows(before.coal, i)) : 0.006 + 0.024 * bogs],
      [R.Oil, before ? Math.min(0.12, 0.034 * shows(before.oil, i)) : 0.005 + 0.045 * basin],
      [R.Fish, m.coast[i] ? 0.09 : 0],
    ];
    let acc = 0;
    for (const [k, p] of opt) {
      acc +=
        p * (more.length ? more[k] : 1) * (real ? earthGoods(k, (i % w) / w, Math.floor(i / w) / m.h) : 1);
      if (r < acc) {
        m.res[i] = k;
        break;
      }
    }
  }
  m.landCells = Int32Array.from(lc);
  for (const s of lc) {
    if (!m.mass[s]) {
      const id = m.massSize.length;
      const st = [s];
      let c = 0;
      m.mass[s] = id;
      while (st.length) {
        const i = st.pop()!;
        c++;
        for (let d = 0; d < 8; d++) {
          const j = m.nb[i * 8 + d];
          if (j >= 0 && m.land[j] && !m.mass[j]) {
            m.mass[j] = id;
            st.push(j);
          }
        }
      }
      m.massSize.push(c);
    }
  }
}

/** Every coastal cell learns the nearest foreign shores, at most one per compass sector. */
function seaLinks(m: StaticMap) {
  const { n, w } = m;
  const RANGE = 26;
  const dist = new Uint8Array(n);
  const stamp = new Int32Array(n).fill(-1);
  for (const s of m.landCells) {
    if (!m.coast[s]) continue;
    let q = [s];
    stamp[s] = s;
    dist[s] = 0;
    const sect = new Uint8Array(8);
    let found = 0;
    const x0 = s % w;
    const y0 = Math.floor(s / w);
    for (let r = 1; r <= RANGE && q.length && found < NL; r++) {
      const nx: number[] = [];
      for (const i of q) {
        for (let d = 0; d < 8 && found < NL; d++) {
          const j = m.nb[i * 8 + d];
          if (j < 0 || stamp[j] === s) continue;
          stamp[j] = s;
          if (m.land[j]) {
            if (r < 2 || i === s) continue;
            const dx = shorter(m, (j % w) - x0);
            const dy = Math.floor(j / w) - y0;
            if (m.mass[j] === m.mass[s] && (Math.abs(dx) + Math.abs(dy) < 4 || r > 8)) continue;
            const k = (dx > 0 ? 1 : 0) | (dy > 0 ? 2 : 0) | (Math.abs(dx) > Math.abs(dy) ? 4 : 0);
            if (sect[k]) continue;
            sect[k] = 1;
            m.link[s * NL + found] = j;
            m.linkd[s * NL + found] = r;
            found++;
          } else {
            dist[j] = r;
            nx.push(j);
          }
        }
      }
      q = nx;
    }
  }
}
export function cellAt(m: StaticMap, x: number, y: number): number {
  const X = Math.floor(x);
  const Y = Math.floor(y);
  let b = -1;
  let bd = 1e9;
  for (let j = Y - 1; j <= Y + 1; j++) {
    for (let i = X - 1; i <= X + 1; i++) {
      const col = column(m, i);
      if (col < 0 || j < 0 || j >= m.h) continue;
      const k = j * m.w + col;
      const d = sq(shorter(m, m.sx[k] - x)) + sq(m.sy[k] - y);
      if (d < bd) {
        bd = d;
        b = k;
      }
    }
  }
  return b;
}
