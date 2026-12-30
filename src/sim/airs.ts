// The air and the sea in motion. Warm air rises at the equator and sinks in belts, which gives every turning world its trade
// winds and its westerlies. The winds drag the sea round in great wheels, squeezed against western shores because the world
// turns. The water carries warmth, the air carries rain, and ships carry whatever pays. Nothing here is drawn by hand: on
// the map of the Earth the same rules give the same currents that sailors know.
import { shorter } from './around';
import { clamp, sq } from './dmath';
import { along, type Planet } from './planet';
import { northAt } from './earth';
import type { StaticMap } from './terrain';

export interface Airs {
  /** Wind through the year, east and down the map, about 1 at its strongest. */ wx: Float32Array;
  wy: Float32Array;
  /** The sea's own movement, the same way. */ cx: Float32Array;
  cy: Float32Array;
  /** How much warmer the water is than its latitude would have it, on the scale of m.temp. */ gift: Float32Array;
  /** How little the sea has to say here: 0 on the water, 1 deep inland on the lee side. */ inland: Float32Array;
}
/** Share of the way from the equator to a pole, then wind towards the east, and wind towards the equator. */
const EAST = [
  [0, -0.45],
  [0.15, -1],
  [0.33, 0],
  [0.5, 1],
  [0.72, 0],
  [0.85, -0.55],
  [1, -0.2],
] as const;
const INWARD = [
  [0, 0],
  [0.12, 0.55],
  [0.33, 0],
  [0.5, -0.35],
  [0.72, 0],
  [0.85, 0.35],
  [1, 0],
] as const;
const AIRS = {
  /** How far the wheels of the sea are pushed west against how much they rub, and rounds of working them out. */
  turn: 0.55,
  rounds: 220,
  haste: 1.6,
  /** Only this share of the sea is slower than the currents that count as quick. */ quick: 0.96,
  /** Part of the wind that the surface follows directly. */ drag: 0.22,
  /** Steps that water is followed, and how fast it forgets where it came from. */ carried: 90,
  forgets: 0.035,
};
/** 0 at the equator, 1 at a pole. */
const fromEquator = (m: StaticMap, y: number) =>
  m.cfg.shape === 'earth' ? Math.abs(northAt((y + 0.5) / m.h)) / 90 : Math.abs(y / (m.h - 1) - 0.5) * 2;
/** Below 1 on the northern half of the map, where the equator lies further down. */
const downhill = (m: StaticMap, y: number) =>
  m.cfg.shape === 'earth' ? (northAt((y + 0.5) / m.h) > 0 ? 1 : -1) : y < m.h / 2 ? 1 : -1;
/** A slow world has few belts and a quick one has more. Past the last belt they start again. */
const belted = (share: number, belts: number) => {
  const k = share * belts;
  return k > 1 ? 1 - ((k - 1) % 1) : k;
};
/** Reads a field between the cells. */
export function sample(m: StaticMap, a: Float32Array, x: number, y: number): number {
  const X = m.round ? ((x % m.w) + m.w) % m.w : clamp(x, 0, m.w - 1.001);
  const Y = clamp(y, 0, m.h - 1.001);
  const [i, j] = [Math.floor(X), Math.floor(Y)];
  const [u, v] = [X - i, Y - j];
  const k = j * m.w + i;
  const e = i + 1 < m.w ? k + 1 : k + 1 - m.w;
  return (a[k] * (1 - u) + a[e] * u) * (1 - v) + (a[k + m.w] * (1 - u) + a[e + m.w] * u) * v;
}
/** Winds and currents. Needs heights only. */
export function blow(m: StaticMap, planet: Planet): Airs {
  const { w, h, n } = m;
  const f = () => new Float32Array(n);
  const a: Airs = { wx: f(), wy: f(), cx: f(), cy: f(), gift: f(), inland: f() };
  for (let y = 0; y < h; y++) {
    const at = belted(fromEquator(m, y), planet.belts);
    const [east, inward] = [along(EAST, at), along(INWARD, at)];
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const held = 1 / (1 + 2.2 * Math.max(0, m.elev[i]));
      a.wx[i] = east * held;
      a.wy[i] = inward * downhill(m, y) * held;
    }
  }
  wheels(m, a);
  carry(m, a);
  recede(m, a);
  return a;
}
/** The places east and west of one. Past the edge of a flat world there is only the edge itself. */
const beside = (m: StaticMap, x: number, i: number): [east: number, west: number] => [
  x + 1 < m.w ? i + 1 : m.round ? i + 1 - m.w : i,
  x ? i - 1 : m.round ? i - 1 + m.w : i,
];
/** The great wheels of the sea: what the wind twists, friction and the turning of the world must undo. */
function wheels(m: StaticMap, a: Airs) {
  const { w, h, n } = m;
  // A flat world has a wall of nothing round it. A round one only has poles.
  const side = m.round ? 0 : 1;
  const flow = new Float32Array(n);
  const twist = new Float32Array(n);
  const wet = new Uint8Array(n);
  for (let y = 1; y < h - 1; y++) {
    for (let x = side; x < w - side; x++) {
      const i = y * w + x;
      if (m.land[i]) continue;
      wet[i] = 1;
      // Winds are read from the belts, not from the coast, so that one mountain does not turn an ocean.
      twist[i] = (a.wx[i + w] - a.wx[i - w]) / 2;
    }
  }
  const [east, west] = [1 + AIRS.turn, 1 - AIRS.turn];
  for (let round = 0; round < AIRS.rounds; round++) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = side; x < w - side; x++) {
        const i = y * w + x;
        if (!wet[i]) continue;
        const [e, o] = beside(m, x, i);
        const want = (flow[e] * east + flow[o] * west + flow[i + w] + flow[i - w] - twist[i]) / 4;
        flow[i] += (want - flow[i]) * AIRS.haste;
      }
    }
  }
  const speeds: number[] = [];
  for (let y = 1; y < h - 1; y++) {
    for (let x = side; x < w - side; x++) {
      const i = y * w + x;
      if (!wet[i]) continue;
      a.cx[i] = (flow[i + w] - flow[i - w]) / 2;
      const [e, o] = beside(m, x, i);
      a.cy[i] = -(flow[e] - flow[o]) / 2;
      speeds.push(Math.sqrt(sq(a.cx[i]) + sq(a.cy[i])));
    }
  }
  speeds.sort((p, q) => p - q);
  const most = speeds[Math.floor(speeds.length * AIRS.quick)] || 1;
  for (let i = 0; i < n; i++) {
    if (!wet[i]) continue;
    // Roots bring the slow middle of an ocean nearer to its quick edge, as an atlas does.
    const speed = Math.sqrt(sq(a.cx[i]) + sq(a.cy[i])) / most;
    const k = speed ? Math.min(1.2, Math.sqrt(speed)) / speed / most : 0;
    a.cx[i] = a.cx[i] * k + a.wx[i] * AIRS.drag;
    a.cy[i] = a.cy[i] * k + a.wy[i] * AIRS.drag;
  }
}
const sunshine = (at: number) => 0.99 - at * at * 0.62 - at * 0.38;
/** Water keeps for a while the warmth of where it has been. Shores feel it. */
function carry(m: StaticMap, a: Airs) {
  const { w, h, n } = m;
  let heat = new Float32Array(n);
  const own = new Float32Array(n);
  for (let i = 0; i < n; i++) own[i] = sunshine(fromEquator(m, Math.floor(i / w)));
  heat.set(own);
  for (let step = 0; step < AIRS.carried; step++) {
    const next = new Float32Array(n);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const [px, py] = [x - a.cx[i], y - a.cy[i]];
        const from =
          Math.round(clamp(py, 0, h - 1)) * w +
          (m.round ? (Math.round(px) + w) % w : Math.round(clamp(px, 0, w - 1)));
        const came = m.land[i] || m.land[from] ? heat[i] : sample(m, heat, px, py);
        next[i] = came + (own[i] - came) * AIRS.forgets;
      }
    }
    heat = next;
  }
  for (let i = 0; i < n; i++) a.gift[i] = m.land[i] ? 0 : heat[i] - own[i];
  // The wind takes it ashore, a little less with every province.
  for (let step = 0; step < 7; step++) {
    for (const i of m.land.keys()) {
      if (!m.land[i]) continue;
      let [s, c] = [0, 0];
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j < 0) continue;
        s += a.gift[j];
        c++;
      }
      a.gift[i] = (s / Math.max(1, c)) * 0.86;
    }
  }
}
/** Air that has crossed much land has forgotten the sea: hot in summer, bitter in winter. */
function recede(m: StaticMap, a: Airs) {
  const { w, h, n } = m;
  const each = 6.5 / h;
  let far = new Float32Array(n);
  for (let step = 0; step < 50; step++) {
    const next = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      if (!m.land[i]) continue;
      const x = i % w;
      const y = Math.floor(i / w);
      const speed = Math.max(0.25, Math.sqrt(sq(a.wx[i]) + sq(a.wy[i])));
      const wind = sample(m, far, x - a.wx[i] / speed, y - a.wy[i] / speed) + each;
      let near = 1;
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j >= 0) near = Math.min(near, m.land[j] ? far[j] + each : 0);
      }
      next[i] = Math.min(1, wind * 0.55 + near * 0.45);
    }
    far = next;
  }
  a.inland = far;
}
/** Rain that falls where the wind takes it: it drinks from the sea and pays on what rises. */
export function rains(m: StaticMap, a: Airs): Float32Array {
  const { w, n } = m;
  let air = new Float32Array(n).fill(0.7);
  const wet = new Float32Array(n);
  for (let step = 0; step < 110; step++) {
    const next = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = i % w;
      const y = Math.floor(i / w);
      const speed = Math.max(0.3, Math.sqrt(sq(a.wx[i]) + sq(a.wy[i])));
      const [px, py] = [x - a.wx[i] / speed, y - a.wy[i] / speed];
      const q = !m.round && (px < 0 || px > w - 1) ? 0.7 : sample(m, air, px, py);
      if (!m.land[i]) {
        // Cold water gives little. That is why some deserts have a view of the sea.
        next[i] = Math.min(1, q + 0.09 * Math.max(0.1, 0.4 + m.temp[i] + a.gift[i] * 6));
        wet[i] = 1;
        continue;
      }
      const up = Math.max(0, m.elev[i] - Math.max(0, sample(m, m.elev, px, py)));
      const rain = clamp(q * (0.055 + up * 2.6), 0, q);
      next[i] = Math.min(1, q - rain + 0.022);
      wet[i] = rain * 9;
    }
    air = next;
  }
  return wet;
}
/** How much easier or harder it is to sail from one place to the next: above 1 against wind and water. */
export function headway(m: StaticMap, from: number, to: number): number {
  const a = m.airs;
  if (!a) return 1;
  const dx = shorter(m, (to % m.w) - (from % m.w));
  const dy = Math.floor(to / m.w) - Math.floor(from / m.w);
  const long = Math.sqrt(dx * dx + dy * dy) || 1;
  const push = ((a.wx[to] + a.cx[to]) * dx + (a.wy[to] + a.cy[to]) * dy) / long;
  return clamp(1 - 0.32 * push, 0.62, 1.5);
}
