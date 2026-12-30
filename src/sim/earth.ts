// The real Earth, as a place for other peoples. Coasts and heights come packed in earth-data.ts, which is only loaded when
// someone asks for this map. Climate, plates and ores come from earth-facts.ts. The seed decides everything else, so each
// Earth has the same land and another history.
import { clamp, datan, dcos, dpow, dsin, sq } from './dmath';
import { R } from './kinds';
import { CLIMATE, GOODS, PLATES } from './earth-facts';
import { along } from './planet';
import { closed } from './around';
import type { Noise } from './noise';
import type { MapConfig, StaticMap } from './terrain';

const RAD = 0.017453292519943295;
// Gall's projection, cut at 75 north and 56 south, with the seam in the Bering Strait. Must agree with scripts/earth.py.
const WEST = -169.3;
const TOP = 0.7673269879789604;
const BOTTOM = -0.5317094316614788;
/** Metres that count as height 1, and how the scale bends so that hills still show. */
const PEAK = 3600;
const BEND = 0.75;
const bent = (x: number) => Math.sqrt(x) * Math.sqrt(Math.sqrt(x)); // x to the power BEND, cheaply

interface Pack {
  w: number;
  h: number;
  level: Uint8Array;
  rivers: string;
}
let pack: Pack | null = null;
/** Must have finished before buildMap is asked for the real Earth. Does nothing for other maps. */
export async function ready(c: MapConfig): Promise<void> {
  if (c.shape !== 'earth' || pack) return;
  const d = await import('./earth-data');
  pack = { w: d.EARTH_W, h: d.EARTH_H, level: unpack(d.GROUND, d.EARTH_W, d.EARTH_H), rivers: d.RIVERS };
}
export const needsLoading = (c: MapConfig) => c.shape === 'earth' && !pack;
const earth = () => {
  if (!pack) throw new Error('Call ready() before building the real Earth.');
  return pack;
};

/** Undoes the range coder of scripts/earth.py. Whole numbers only, so it gives the same land everywhere. */
function unpack(text: string, W: number, H: number): Uint8Array {
  const raw = atob(text);
  let at = 1;
  const next = () => (at < raw.length ? raw.charCodeAt(at++) : 0);
  let range = 0xffffffff;
  let code = 0;
  for (let i = 0; i < 4; i++) code = ((code << 8) | next()) >>> 0;
  const chances = new Uint16Array(18 * 16).fill(2048);
  const bit = (k: number) => {
    const p = chances[k];
    const bound = (range >>> 12) * p;
    let b = 0;
    if (code < bound) {
      range = bound;
      chances[k] = p + ((4096 - p) >> 5);
    } else {
      code -= bound;
      range -= bound;
      chances[k] = p - (p >> 5);
      b = 1;
    }
    while (range < 0x1000000) {
      range = (range << 8) >>> 0;
      code = ((code << 8) | next()) >>> 0;
    }
    return b;
  };
  const q = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const l = x ? q[i - 1] : 0;
      const u = y ? q[i - W] : 0;
      const k = x && y ? q[i - W - 1] : 0;
      const r = y && x < W - 1 ? q[i - W + 1] : u;
      const guess = k >= Math.max(l, u) ? Math.min(l, u) : k <= Math.min(l, u) ? Math.max(l, u) : l + u - k;
      const busy = Math.min(5, (Math.abs(l - k) + Math.abs(u - k) + Math.abs(r - u) + 1) >> 1);
      const c = (busy * 3 + (guess < 4 ? 0 : guess < 8 ? 1 : 2)) * 16;
      let d = 0;
      if (bit(c)) {
        const less = bit(c + 1);
        d = 1;
        while (bit(c + 1 + Math.min(d, 9))) d++;
        if (less) d = -d;
      }
      q[i] = guess + d;
    }
  }
  return q;
}

/** Degrees north for a height on the map, 0 at the top and 1 at the bottom. */
export const northAt = (y: number) => (2 * datan(TOP - y * (TOP - BOTTOM))) / RAD;
/** Degrees east for a place across the map, 0 at the left and 1 at the right. */
export const eastAt = (x: number) => {
  const l = WEST + x * 360;
  return l > 180 ? l - 360 : l;
};
export const mapX = (lon: number) => ((((lon - WEST) % 360) + 360) % 360) / 360;
export const mapY = (lat: number) => (TOP - dsin(lat * RAD) / (1 + dcos(lat * RAD))) / (TOP - BOTTOM);
/** 0 at the equator, 1 at a pole. */
export const latitudeAt = (y: number) => Math.abs(northAt(y)) / 90;

/** Metres above the sea for each packed level. The first four are sea, from deep to shore. */
const METRES = Array.from({ length: 32 }, (_, v) =>
  v < 4 ? [-4500, -1800, -500, -60][v] : v === 4 ? 6 : 5800 * sq((v - 4) / 27),
);
export function earthHeights(hm: Float32Array, hw: number, hh: number, sea: number, N: Noise) {
  const { w, h, level } = earth();
  const at = (x: number, y: number) => METRES[level[clamp(y, 0, h - 1) * w + ((x + w) % w)]];
  const crags = closed({ w: hw, round: true }, (x, y) => N.fbm(x * 0.07, y * 0.07, 3));
  for (let y = 0; y < hh; y++) {
    const fy = ((y + 0.5) / hh) * h - 0.5;
    const y0 = Math.floor(fy);
    const ty = fy - y0;
    for (let x = 0; x < hw; x++) {
      const fx = ((x + 0.5) / hw) * w - 0.5;
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      let m =
        (at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) +
        (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty -
        sea;
      if (m > 0) m *= 1 + 0.3 * crags(x, y);
      hm[y * hw + x] = m > 0 ? Math.min(1.15, bent(m / PEAK)) : Math.max(-1, m / 1500);
    }
  }
}

const numbers = (s: string) => s.trim().split(/\s+/).map(Number);
const groups = (s: string) => s.trim().split(/[|\n]/).map(numbers);

/** Degrees to the scale of warmth, and rain over what the sun takes back to the scale of moisture. */
export const WARM_FOR = [
  [-22, 0],
  [-14, 0.1],
  [-4, 0.22],
  [4, 0.38],
  [16, 0.68],
  [28, 0.93],
  [34, 1],
] as const;
export const RAIN_FOR = [
  [0, 0.02],
  [0.35, 0.17],
  [0.75, 0.3],
  [1.2, 0.46],
  [1.9, 0.63],
  [3, 0.85],
  [5, 1],
] as const;
export function earthClimate(m: StaticMap, N: Noise, temp: number, wet: number) {
  const places = groups(CLIMATE);
  const warmer = closed(m, (x, y) => N.fbm(x * 0.09, y * 0.09, 2));
  const wetter = closed(m, (x, y) => N.fbm(x * 0.11 + 50, y * 0.11, 3));
  for (let y = 0; y < m.h; y++) {
    const lat = northAt((y + 0.5) / m.h);
    const shrink = dcos(lat * RAD);
    for (let x = 0; x < m.w; x++) {
      const i = y * m.w + x;
      const lon = eastAt((x + 0.5) / m.w);
      let s = 0;
      let t = 0;
      let r = 0;
      for (const [la, lo, warm, rain] of places) {
        let d = Math.abs(lo - lon);
        if (d > 180) d = 360 - d;
        const k = 1 / sq(sq(la - lat) + sq(d * shrink) + 3);
        s += k;
        t += k * warm;
        r += k * rain;
      }
      const km = (PEAK / 1000) * dpow(Math.max(0, m.elev[i]), 1 / BEND);
      const deg = t / s - 5.8 * km + warmer(x, y) * 1.5;
      const thirst = Math.max(150, 20 * deg + 280);
      m.temp[i] = clamp(along(WARM_FOR, deg) + temp);
      m.moist[i] = clamp(along(RAIN_FOR, r / s / thirst) + wetter(x, y) * 0.07 + wet);
    }
  }
}

/** Water too small to be a sea. Rivers run through it, not into it. The Caspian is the smallest that keeps what it gets. */
function lakes(m: StaticMap): Uint8Array {
  const lake = new Uint8Array(m.n);
  const seen = new Uint8Array(m.n);
  const least = (m.n / 31250) * 13;
  for (let s = 0; s < m.n; s++) {
    if (m.land[s] || seen[s]) continue;
    const water = [s];
    seen[s] = 1;
    for (let q = 0; q < water.length; q++) {
      for (let d = 0; d < 8; d++) {
        const j = m.nb[water[q] * 8 + d];
        if (j >= 0 && !m.land[j] && !seen[j]) {
          seen[j] = 1;
          water.push(j);
        }
      }
    }
    if (water.length < least) for (const i of water) lake[i] = 1;
  }
  return lake;
}
/** The heights that water sees, and the places that may not drain into the sea next to them. */
export interface Beds {
  bed: Float32Array;
  banked?: Uint8Array;
}
/**
 * The land with the beds of the great rivers cut down to the sea, so that water finds the way it really takes. A river that
 * passes close to a coast on its way to another one, as the Nile does, is banked there.
 */
export const earthRivers = (m: StaticMap): Beds =>
  cutBeds(
    m,
    earth()
      .rivers.split(';')
      .map(line => {
        const p = line.split(',').map(Number);
        const course: [number, number][] = [];
        for (let k = 1; k < p.length; k += 2) course.push([mapX(p[k - 1] / 10) * m.w, mapY(p[k] / 10) * m.h]);
        return course;
      }),
  );
/** Cuts the beds of rivers given as lines of places on the map, in provinces, each from one end to the other. */
export function cutBeds(m: StaticMap, courses: (readonly [number, number])[][]): Beds {
  const bed = m.elev.slice();
  const banked = new Uint8Array(m.n);
  const mouths = new Set<number>();
  const lake = lakes(m);
  const sea = (i: number) => i >= 0 && !m.land[i] && !lake[i];
  for (const p of courses) {
    for (let k = 1; k < p.length; k++) {
      const [x0, y0] = p[k - 1];
      const [x1, y1] = p[k];
      const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 3) + 1;
      if (n > m.w) continue;
      let was = -1;
      for (let q = 0; q <= n; q++) {
        const x = Math.floor(x0 + ((x1 - x0) * q) / n);
        const y = Math.floor(y0 + ((y1 - y0) * q) / n);
        if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
        const i = y * m.w + x;
        if (m.land[i]) {
          bed[i] = Math.min(bed[i], 0.002);
          banked[i] = 1;
          if (sea(was)) mouths.add(i);
        } else if (sea(i) && was >= 0 && m.land[was]) mouths.add(was);
        was = i;
        // The course ends one step short of the water.
        const last = (k === 1 && !q) || (k === p.length - 1 && q === n);
        if (last && m.land[i] && m.elev[i] < 0.12) {
          for (let d = 0; d < 8; d++) if (sea(m.nb[i * 8 + d])) mouths.add(i);
        }
      }
    }
  }
  for (const i of mouths) banked[i] = 0;
  return { bed, banked };
}

let plates: number[][] | null = null;
/** How near a place is to where plates meet: 1 on the line. */
export function earthFault(x: number, y: number): number {
  plates ??= groups(PLATES);
  const lat = northAt(y);
  const lon = eastAt(x);
  const shrink = dcos(lat * RAD);
  let best = 1e9;
  for (const p of plates) {
    for (let k = 2; k < p.length; k += 2) {
      const ay = p[k - 2] - lat;
      const ax = around(p[k - 1] - lon) * shrink;
      const by = p[k] - lat;
      const bx = around(p[k + 1] - lon) * shrink;
      if (Math.abs(bx - ax) > 90) continue;
      const len = sq(bx - ax) + sq(by - ay) || 1;
      const t = clamp(-(ax * (bx - ax) + ay * (by - ay)) / len);
      best = Math.min(best, sq(ax + (bx - ax) * t) + sq(ay + (by - ay) * t));
    }
  }
  return 1 / (1 + best / 6);
}
const around = (d: number) => (d > 180 ? d - 360 : d < -180 ? d + 360 : d);

const KEY: Partial<Record<R, string>> = {
  [R.Copper]: 'copper',
  [R.Iron]: 'iron',
  [R.Gold]: 'gold',
  [R.Silver]: 'silver',
  [R.Horses]: 'horses',
  [R.Salt]: 'salt',
  [R.Spice]: 'spice',
  [R.Dyes]: 'dyes',
  [R.Gems]: 'gems',
  [R.Marble]: 'marble',
  [R.Furs]: 'furs',
  [R.Wine]: 'wine',
  [R.Coal]: 'coal',
  [R.Oil]: 'oil',
  [R.Heavy]: 'uranium',
  [R.Rare]: 'rare',
  [R.Fish]: 'fish',
};
let famous: Map<R, [number, number[][]]> | null = null;
/** How much more common a good is in a place than on an unnamed world. */
export function earthGoods(r: R, x: number, y: number): number {
  famous ??= new Map(
    (Object.keys(KEY) as unknown as R[]).map(k => {
      const [least, where] = GOODS[KEY[+k as R]!];
      return [+k as R, [least, where ? groups(where) : []]];
    }),
  );
  const [least, spots] = famous.get(r)!;
  const lat = northAt(y);
  const lon = eastAt(x);
  const shrink = dcos(lat * RAD);
  let more = least;
  for (const [la, lo, reach, much] of spots) {
    const d = (sq(la - lat) + sq(around(lo - lon) * shrink)) / sq(reach);
    if (d < 1) more = Math.max(more, least + (much - least) * Math.min(1, 1.6 * (1 - d)));
  }
  return more;
}
