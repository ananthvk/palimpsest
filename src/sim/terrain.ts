import { sq, clamp, dsin, lerp, smooth, dexp } from './dmath';
import { Noise } from './noise';
import { natureOf, skyOf, type Nature, type Sky } from './nature';
import { hash01, rnd, rint, range } from './rng';
import { B, R } from './kinds';
export * from './kinds';

/** Value of each resource to trade and to a treasury. */
export const RES_VALUE = [0, 1, 1.2, 3, 2.2, 1, 1.2, 2.6, 2, 2.6, 1, 1.3, 1.4, 1, 1.5, 0.9];

export type Shape = 'continents' | 'pangaea' | 'archipelago' | 'inland sea' | 'two worlds';
export interface MapConfig {
  seed: number;
  w: number;
  h: number;
  shape: Shape;
  land: number;
  /** Rules of money and trade that differ from the usual. See economy/rules.ts. */ economy?: Partial<import('./economy/rules').EconomyRules>;
  /** Absent means Earth. See nature.ts. */ nature?: 'magic' | 'wild';
  /** Switches, see STILL and the others below. Absent means none. */ off?: number;
}

export const S = 6; // height samples per cell side
export interface StaticMap {
  w: number;
  h: number;
  n: number;
  cfg: MapConfig;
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
  rough: Float32Array;
  res: Uint8Array;
  coast: Uint8Array;
  nb: Int32Array;
  link: Int32Array;
  linkd: Uint8Array;
  mass: Uint16Array;
  massSize: number[];
  landCells: Int32Array;
  fault: Float32Array;
  /** Strength of the magic in the ground, where there is any. */ mana?: Float32Array;
  /** What lives and lies here. Absent on Earth, where the tables in life.ts hold. */ nat?: Nature;
}
export const NL = 6; // sea links per coastal cell

const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DY = [0, 1, 1, 1, 0, -1, -1, -1];

export function buildMap(cfg: MapConfig): StaticMap {
  const { w, h, seed } = cfg;
  const n = w * h;
  const hw = w * S;
  const hh = h * S;
  const g = { rng: seed | 0 };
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
  if (cfg.shape === 'pangaea') {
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

  const hm = new Float32Array(hw * hh);
  // Slow fields are computed once per cell corner and interpolated.
  const cw = w + 1;
  const ch = h + 1;
  const base = new Float32Array(cw * ch);
  const ridge = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const wx = x + N2.fbm(x * 0.045, y * 0.045, 3) * 14;
      const wy = y + N3.fbm(x * 0.045, y * 0.045, 3) * 14;
      let d1 = 1e9;
      let d2 = 1e9;
      let a = 0;
      let b = 0;
      for (let i = 0; i < np; i++) {
        const p = plates[i];
        const d = (p.x - wx) * (p.x - wx) + (p.y - wy) * (p.y - wy);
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
      let ex = pb.x - pa.x;
      let ey = pb.y - pa.y;
      const el = Math.sqrt(ex * ex + ey * ey) || 1;
      ex /= el;
      ey /= el;
      const conv = (pa.vx - pb.vx) * ex + (pa.vy - pb.vy) * ey;
      const edge = (d2 - d1) / (2 * el);
      let c = -0.35;
      for (const q of blobs) {
        const d = ((q.x - wx) * (q.x - wx) + (q.y - wy) * (q.y - wy)) / (q.r * q.r);
        c += q.a * dexp(-d * 1.6);
      }
      c += (pa.c - 0.5) * 0.12;
      const ed = Math.min(x, w - x) / (w * 0.07);
      const ey2 = Math.min(y, h - y) / (h * 0.07);
      c -= (1 - smooth(0, 1, ed)) * 1.2 + (1 - smooth(0, 1, ey2)) * 1.0;
      base[y * cw + x] = c;
      ridge[y * cw + x] = clamp(conv, -0.6, 1.5) * dexp(-(edge * edge) / 14);
    }
  }
  for (const f of [base, ridge]) {
    for (let p = 0; p < 2; p++) {
      const s = f.slice();
      for (let y = 1; y < ch - 1; y++) {
        for (let x = 1; x < cw - 1; x++) {
          const k = y * cw + x;
          f[k] =
            (s[k] * 4 +
              (s[k - 1] + s[k + 1] + s[k - cw] + s[k + cw]) * 2 +
              s[k - cw - 1] +
              s[k - cw + 1] +
              s[k + cw - 1] +
              s[k + cw + 1]) /
            16;
        }
      }
    }
  }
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
      const f = N1.fbm(fx * 0.055, fy * 0.055, 6);
      let e = c + f * 0.62;
      if (r > 0) e += r * (0.25 + 0.75 * N2.ridge(fx * 0.11, fy * 0.11, 4)) * 0.75;
      else e += r * 0.12;
      hm[y * hw + x] = e;
    }
  }
  // Sea level sits wherever the requested share of land is dry.
  const sample = new Float32Array(Math.floor(hm.length / 7));
  for (let i = 0; i < sample.length; i++) sample[i] = hm[i * 7];
  sample.sort();
  const sea = sample[Math.floor(sample.length * (1 - cfg.land))];
  const top = sample[Math.floor(sample.length * 0.9985)];
  for (let i = 0; i < hm.length; i++) {
    const e = hm[i] - sea;
    hm[i] = e > 0 ? Math.min(1.15, e / (top - sea)) : Math.max(-1, e * 1.1);
  }

  const f32 = () => new Float32Array(n);
  const m: StaticMap = {
    w,
    h,
    n,
    cfg,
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
      m.fault[i] = Math.abs(ridge[y * cw + x]);
      for (let d = 0; d < 8; d++) {
        const X = x + DX[d];
        const Y = y + DY[d];
        if (X >= 0 && Y >= 0 && X < w && Y < h) m.nb[i * 8 + d] = Y * w + X;
      }
    }
  }
  const sky = skyOf(cfg);
  climate(m, N3, sky);
  rivers(m);
  soils(m, N2, g, sky.res);
  if (sky.mana) m.mana = leys(m, sky.mana);
  if (cfg.nature) {
    m.nat = natureOf(cfg, m);
    if (!m.nat.mount) for (const i of m.landCells) if (m.res[i] === R.Horses) m.res[i] = 0;
  }
  seaLinks(m);
  return m;
}

/** Mana runs in lines, and pools where lines cross. */
function leys(m: StaticMap, k: number): Float32Array {
  const A = new Noise(m.cfg.seed + 303);
  const C = new Noise(m.cfg.seed + 404);
  const o = new Float32Array(m.n);
  const line = (N: Noise, x: number, y: number) => {
    const v = Math.abs(N.fbm(x * 0.028, y * 0.028, 2));
    return clamp(1 - v * 13);
  };
  for (const i of m.landCells) {
    const x = i % m.w;
    const y = Math.floor(i / m.w);
    const a = line(A, x, y);
    const b = line(C, x + 90, y);
    o[i] = clamp((Math.max(a, b) * 0.6 + a * b * 1.6 + (m.res[i] === R.Gems ? 0.3 : 0)) * k);
  }
  return o;
}
function climate(m: StaticMap, N: Noise, sky: Sky) {
  const { w, h, n } = m;
  for (let i = 0; i < n; i++) {
    const y = Math.floor(i / w);
    const x = i % w;
    const lat = Math.abs(y / (h - 1) - 0.5) * 2;
    m.temp[i] = clamp(
      0.99 -
        lat * lat * 0.62 -
        lat * 0.38 +
        N.fbm(x * 0.03, y * 0.03, 3) * 0.13 -
        Math.max(0, m.elev[i]) * 0.42 +
        sky.temp,
    );
  }
  // Air crosses the map with the wind, drinks from the sea and rains on what rises.
  const wet = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    const lat = Math.abs(y / (h - 1) - 0.5) * 2;
    const west = lat < 0.33 || lat > 0.78; // trade winds blow from the east, mid latitudes from the west
    let q = 0.7;
    for (let k = 0; k < w; k++) {
      const x = west ? w - 1 - k : k;
      const i = y * w + x;
      const px = west ? x + 1 : x - 1;
      if (!m.land[i]) {
        q = Math.min(1, q + 0.09 * (0.4 + m.temp[i]));
        wet[i] = 1;
        continue;
      }
      const up = Math.max(0, m.elev[i] - (k ? Math.max(0, m.elev[y * w + px]) : 0));
      const rain = clamp(q * (0.055 + up * 2.6), 0, q);
      q = Math.min(1, q - rain + 0.022);
      wet[i] = rain * 9;
    }
  }
  let a = wet;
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
    const lat = Math.abs(y / (h - 1) - 0.5) * 2;
    const belt =
      lat < 0.2 ? 0.28 * (1 - lat / 0.2) : lat < 0.52 ? -0.2 * (1 - Math.abs(lat - 0.36) / 0.16) : 0.05;
    m.moist[i] = clamp(0.07 + a[i] * 0.9 + belt + N.fbm(x * 0.06 + 50, y * 0.06, 4) * 0.4 + sky.wet);
  }
}

function rivers(m: StaticMap) {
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
      if (j < 0 || done[j]) continue;
      done[j] = 1;
      fill[j] = Math.max(m.elev[j], fill[i] + 1e-5);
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

function soils(m: StaticMap, N: Noise, g: { rng: number }, more: number[]) {
  const { w, n } = m;
  const lc: number[] = [];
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
  for (let i = 0; i < n; i++) {
    if (!m.land[i]) {
      m.biome[i] = m.elev[i] > -0.12 ? B.Shallows : B.Ocean;
      m.rough[i] = 1;
      continue;
    }
    lc.push(i);
    const mo = clamp(m.moist[i] + near[i] * 0.3);
    const t = m.temp[i];
    const e = m.elev[i];
    let b: B;
    if (t < 0.1) b = B.Ice;
    else if (e > 0.7) b = B.Mountain;
    else if (t < 0.22) b = B.Tundra;
    else if (t < 0.38) b = mo > 0.3 ? B.Taiga : B.Tundra;
    else if (t < 0.68) {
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
    const F = [0, 0, 0.005, 0.03, 0.14, 0.62, 0.8, 0.27, 0.035, 0.5, 0.36, 0.09, 0.3, 0.66][b];
    m.fert[i] = clamp(
      F * (0.75 + 0.5 * (0.5 + N.at((i % w) * 0.13, Math.floor(i / w) * 0.13))) +
        near[i] * (t > 0.3 ? 0.55 : 0.1) -
        e * 0.25,
      0.004,
      1.3,
    );
    m.rough[i] = 1 + e * 2.4 + [0, 0, 3, 0.8, 0.7, 0.4, 0, 0.1, 1.1, 0.15, 1.2, 1.8, 1, 0.15][b];
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && !m.land[j]) m.coast[i] = 1;
    }
    rnd(g); // Once used for moisture. The draw stays, or every old map would change.
    const r = rnd(g);
    const M = m.fault[i] > 0.2 || e > 0.35;
    const opt: [R, number][] = [
      [R.Copper, M ? 0.05 : 0.006],
      [R.Iron, M ? 0.06 : 0.02],
      [R.Gold, M ? 0.02 : 0.002],
      [R.Silver, M ? 0.022 : 0.001],
      [R.Gems, M ? 0.012 : b === B.Jungle ? 0.01 : 0],
      [R.Marble, M ? 0.02 : 0.004],
      [R.Horses, b === B.Steppe ? 0.16 : b === B.Grass ? 0.07 : 0],
      [R.Salt, b === B.Desert ? 0.05 : m.coast[i] ? 0.02 : 0.006],
      [R.Spice, b === B.Jungle ? 0.07 : 0],
      [R.Dyes, b === B.Savanna || b === B.Jungle ? 0.03 : 0],
      [R.Furs, b === B.Taiga ? 0.08 : b === B.Tundra ? 0.03 : 0],
      [R.Wine, b === B.Mediterranean ? 0.11 : 0],
      [R.Coal, b === B.Forest || b === B.Grass || b === B.Taiga ? 0.028 : 0.006],
      [R.Oil, b === B.Desert ? 0.05 : b === B.Tundra ? 0.03 : 0.005],
      [R.Fish, m.coast[i] ? 0.09 : 0],
    ];
    let acc = 0;
    for (const [k, p] of opt) {
      acc += more.length ? p * more[k] : p;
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
            const dx = (j % w) - x0;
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
      if (i < 0 || j < 0 || i >= m.w || j >= m.h) continue;
      const k = j * m.w + i;
      const d = sq(m.sx[k] - x) + sq(m.sy[k] - y);
      if (d < bd) {
        bd = d;
        b = k;
      }
    }
  }
  return b;
}
