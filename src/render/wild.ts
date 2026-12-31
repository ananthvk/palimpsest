// What lives where people are few: herds that graze, shoals that turn and scatter, great beasts of the sea that come up to
// breathe, and birds. Kinds are the ones of this world. Where each one lives is settled by the place, so they do not flicker.
import { column } from '../sim/around';
import type { StaticMap } from '../sim/terrain';
import type { Beast } from '../sim/life';
import { nature } from '../game/nature';
import { natureKey } from '../sim/nature';
import { things, type Scene } from '../ui/layers';

type G = CanvasRenderingContext2D;
/** How many, how fast and from how near. */
export const WILD = {
  /** Share of empty land, sea and coast that is somebody's home. */ herds: 0.06,
  shoals: 0.03,
  birds: 0.012,
  /** Zoom at which each begins to show. */ landFrom: 16,
  seaFrom: 12,
  skyFrom: 11,
  /** Length of a fish, a great sea beast, a land beast and half a bird, in provinces. */ fish: 0.1,
  great: 0.85,
  beast: 0.7,
  bird: 0.1,
  /** Seconds for a shoal to swim one round, and for a great beast between two breaths. */ round: 12,
  breath: 15,
  /** Seconds between two frights. */ fright: 8,
};
let art: typeof import('./life') | null = null;
let asked = false;
let ready = () => {};
/** Tells the map to draw again once the pictures of beasts can be made. */
export const whenAlive = (f: () => void) => {
  ready = f;
};
const cache = new Map<string, HTMLCanvasElement>();
const SW = 120;
const SH = 92;
const TURN = Math.PI * 2;
export const h2 = (a: number, b: number) => {
  let h = Math.imul(a ^ 0x5bd1e995, 0x2c1b3c6d) ^ Math.imul(b + 7, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
/** The picture of a beast from the encyclopedia, made small. Null until the drawing code has arrived. */
export function sprite(m: StaticMap, x: Beast): HTMLCanvasElement | null {
  if (!art) {
    if (!asked) {
      asked = true;
      void import('./life').then(a => {
        art = a;
        ready();
      });
    }
    return null;
  }
  const k = `${natureKey(m.cfg)}|${x.id}`;
  let c = cache.get(k);
  if (!c) {
    if (cache.size > 90) cache.clear();
    c = document.createElement('canvas');
    c.width = SW * 2;
    c.height = SH * 2;
    const g = c.getContext('2d')!;
    g.scale(2, 2);
    art.beast(g, x, SW, SH);
    cache.set(k, c);
  }
  return c;
}

interface Home {
  /** The cell, which also seeds everything about it. */ i: number;
  x: number;
  y: number;
  /** How far it may roam without leaving its country. */ r: number;
  beast: Beast;
}
interface Homes {
  sea: Home[];
  sky: Home[];
}
const homes = new WeakMap<StaticMap, Homes>();
/** Distance from a cell to the nearest land, up to `most`. */
function openWater(m: StaticMap, i: number, most: number): number {
  const x = i % m.w;
  const y = Math.floor(i / m.w);
  for (let r = 1; r <= most; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const X = column(m, x + dx);
        const Y = y + dy;
        if (X < 0 || Y < 0 || Y >= m.h || m.land[Y * m.w + X]) return r - 1;
      }
    }
  }
  return most;
}
const wild = (b: Beast) => !b.died && !b.monster && b.folk === undefined;
/** Finds out once for each map who lives where in the sea and in the air. */
function settle(m: StaticMap): Homes {
  const had = homes.get(m);
  if (had) return had;
  const all = nature(m).beasts.filter(wild);
  const fish = all.filter(b => b.sea);
  const birds = all.filter(b => !b.sea && b.body.wings > 0.6 && b.size > 0.15);
  const out: Homes = { sea: [], sky: [] };
  for (let i = 0; i < m.n; i++) {
    const at = { i, x: m.sx[i], y: m.sy[i] };
    if (!m.land[i] && h2(i, 1) < WILD.shoals) {
      const here = fish.filter(b => b.biomes.includes(m.biome[i]));
      const r = openWater(m, i, 3);
      if (!here.length || r < 1) continue;
      const beast = here[Math.floor(h2(i, 2) * here.length)];
      out.sea.push({ ...at, r: r - 0.35, beast });
    } else if (h2(i, 11) < WILD.birds) {
      const here = birds.filter(b => b.biomes.includes(m.biome[i]));
      if (here.length) {
        out.sky.push({ ...at, r: 4 + 3 * h2(i, 12), beast: here[Math.floor(h2(i, 13) * here.length)] });
      }
    }
  }
  homes.set(m, out);
  return out;
}
const say = (b: Beast) => () => [
  ...b.ways.slice(0, 2),
  `Eats ${b.diet === 'plants' ? 'plants' : b.diet === 'meat' ? 'other animals' : b.diet === 'drift' ? 'whatever drifts by' : 'anything'}`,
];
const seen = (s: Scene, x: number, y: number, by: number) =>
  x > -by && y > -by && x < s.W + by && y < s.H + by;
const INK = 'rgba(20,52,68,.72)';

/** One fish as a leaf with a tail that swings. Added to the path, so a whole shoal is filled at once. */
function fish(g: G, x: number, y: number, a: number, l: number, swing: number) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const at = (u: number, v: number): [number, number] => [x + (u * c - v * s) * l, y + (u * s + v * c) * l];
  g.moveTo(...at(0.5, 0));
  g.quadraticCurveTo(...at(0.12, -0.26), ...at(-0.3, swing * 0.1));
  g.lineTo(...at(-0.58, -0.2 + swing * 0.3));
  g.lineTo(...at(-0.47, swing * 0.2));
  g.lineTo(...at(-0.58, 0.2 + swing * 0.3));
  g.lineTo(...at(-0.3, swing * 0.1));
  g.quadraticCurveTo(...at(0.12, 0.26), ...at(0.5, 0));
}
/** Where a shoal is on its round, and which way it swims. A loop like a loose eight, so it keeps turning. */
function round(q: Home, t: number): [number, number, number] {
  const p = h2(q.i, 4) * TURN;
  const dir = h2(q.i, 5) < 0.5 ? -1 : 1;
  const x = Math.cos(t * dir + p) * q.r;
  const y = Math.sin(2 * (t * dir + p)) * q.r * 0.42;
  const dx = -Math.sin(t * dir + p) * dir * q.r;
  const dy = Math.cos(2 * (t * dir + p)) * 2 * dir * q.r * 0.42;
  return [q.x + x, q.y + y, Math.atan2(dy, dx)];
}
/** 0 most of the time, then up to 1 and slowly back: something frightened them. */
function fright(i: number, sec: number): number {
  const t = (sec / WILD.fright + h2(i, 6)) % 1;
  return t < 0.05 ? t / 0.05 : Math.max(0, 1 - (t - 0.05) / 0.3);
}
function shoal(s: Scene, q: Home, sec: number) {
  const { g, cam } = s;
  const pace = TURN / (WILD.round * (0.8 + 0.5 * h2(q.i, 7)));
  const [cx, cy, way] = round(q, sec * pace);
  const X = s.X(cx);
  const Y = s.Y(cy);
  if (!seen(s, X, Y, cam.z * 2)) return;
  const n = 5 + Math.round(q.beast.herd * 9);
  const len = Math.max(2.2, cam.z * WILD.fish * Math.min(1.7, Math.max(0.75, Math.sqrt(q.beast.size) * 1.5)));
  const fear = s.calm ? 0 : fright(q.i, sec);
  g.beginPath();
  for (let k = 0; k < n; k++) {
    // Each keeps its own place in the shoal, a little behind or ahead on the same road, and darts off when frightened.
    const late = (h2(q.i, 20 + k) - 0.5) * 0.55;
    const [x, y, a] = round(q, sec * pace + late);
    const off = (h2(q.i, 50 + k) - 0.5) * len * 2.6;
    const away = h2(q.i, 80 + k) * TURN;
    const flee = fear * len * (1.2 + 2 * h2(q.i, 90 + k));
    const sway = Math.sin(sec * 2 + k) * len * 0.25;
    fish(
      g,
      s.X(x) - Math.sin(a) * (off + sway) + Math.cos(away) * flee,
      s.Y(y) + Math.cos(a) * (off + sway) + Math.sin(away) * flee,
      a + fear * Math.sin(away - a) * 1.3,
      len,
      Math.sin(sec * (9 + 6 * fear) + k * 1.7),
    );
  }
  g.fillStyle = INK;
  g.fill();
  // Turning sides catch the light.
  const flash = Math.max(0, Math.sin(sec * 1.3 + q.i)) ** 6;
  if (flash > 0.05) {
    g.fillStyle = `rgba(232,246,246,${(0.5 * flash).toFixed(2)})`;
    g.fill();
  }
  const [hx, hy] = [Math.cos(way) * len, Math.sin(way) * len];
  things.push({
    id: `f${q.i}`,
    x: X + hx,
    y: Y + hy,
    r: Math.max(13, len * 2.4),
    name: `Shoal of ${q.beast.name.toLowerCase()}`,
    lines: say(q.beast),
    at: [cx, cy],
  });
}
/** Up for air, a cloud of breath, and down again. */
function great(s: Scene, q: Home, sec: number) {
  const { g, m, cam } = s;
  const pic = sprite(m, q.beast);
  if (!pic) return;
  const [cx, cy, way] = round(q, (sec * TURN) / (WILD.round * 2.4));
  const X = s.X(cx);
  const Y = s.Y(cy);
  const w = cam.z * WILD.great * Math.min(1.5, Math.max(0.6, Math.sqrt(q.beast.size) * 0.45));
  if (!seen(s, X, Y, w * 2)) return;
  const breathes = q.beast.size > 6;
  const t = s.calm ? 0.2 : (sec / WILD.breath + h2(q.i, 8)) % 1;
  const depth = breathes ? Math.min(1, Math.max(0, Math.min(t / 0.08, (0.55 - t) / 0.12))) : 0.85;
  const face = Math.max(-1, Math.min(1, Math.cos(way) * 2.6));
  g.save();
  g.globalAlpha *= 0.28 + 0.72 * depth;
  g.translate(X, Y + (1 - depth) * w * 0.12);
  g.rotate(Math.sin(way) * 0.32 * Math.sign(face));
  g.scale(face || 0.1, 1 + 0.03 * Math.sin(sec * 3));
  g.drawImage(pic, -w / 2, -(w * SH) / SW / 2, w, (w * SH) / SW);
  g.restore();
  if (breathes && t > 0.1 && t < 0.34 && !s.calm) {
    blow(g, X + face * w * 0.3, Y - w * 0.12, w, (t - 0.1) / 0.24);
  }
  things.push({
    id: `f${q.i}`,
    x: X,
    y: Y,
    r: Math.max(13, w * 0.42),
    name: q.beast.name,
    lines: say(q.beast),
    at: [cx, cy],
  });
}
function blow(g: G, x: number, y: number, w: number, t: number) {
  const up = Math.min(1, t * 2.4);
  g.fillStyle = `rgba(244,252,252,${(0.85 * (1 - t)).toFixed(2)})`;
  g.beginPath();
  for (let k = 0; k < 9; k++) {
    const a = (k / 8 - 0.5) * 1.1;
    const l = w * 0.42 * up * (0.6 + 0.4 * Math.cos(a * 2));
    const r = w * (0.022 + 0.035 * t);
    const px = x + Math.sin(a) * l;
    const py = y - Math.cos(a) * l + t * t * w * 0.18;
    g.moveTo(px + r, py);
    g.arc(px, py, r, 0, TURN);
  }
  g.fill();
}
function flock(s: Scene, q: Home, sec: number) {
  const { g, cam } = s;
  const [cx, cy, way] = round(q, (sec * TURN) / (WILD.round * 2.6));
  const X = s.X(cx);
  const Y = s.Y(cy);
  if (!seen(s, X, Y, cam.z * 2)) return;
  const n = 1 + Math.round(q.beast.herd * 8 + h2(q.i, 14) * 1.4);
  const w = Math.max(1.8, Math.min(7, cam.z * WILD.bird));
  const bird = (x: number, y: number, k: number) => {
    const f = Math.sin(sec * 7 + k * 1.9) * (Math.sin(sec * 0.9 + k) > -0.2 ? 1 : 0.15);
    g.moveTo(x - w, y - f * w * 0.55);
    g.quadraticCurveTo(x - w * 0.4, y - w * 0.32, x, y);
    g.quadraticCurveTo(x + w * 0.4, y - w * 0.32, x + w, y - f * w * 0.55);
  };
  const all = (dx: number, dy: number) => {
    g.beginPath();
    for (let k = 0; k < n; k++) {
      const row = Math.ceil(k / 2) * w * 1.9;
      const side = (k % 2 ? 1 : -1) * row * 0.75;
      bird(
        X - Math.cos(way) * row - Math.sin(way) * side + dx,
        Y - Math.sin(way) * row + Math.cos(way) * side + dy,
        k,
      );
    }
    g.stroke();
  };
  g.lineCap = 'round';
  g.lineWidth = Math.max(1.1, w * 0.2);
  g.strokeStyle = 'rgba(22,49,59,.16)';
  all(w * 1.2, w * 2.6);
  g.strokeStyle = 'rgba(22,40,48,.85)';
  all(0, 0);
  things.push({
    id: `b${q.i}`,
    x: X,
    y: Y,
    r: 13,
    name: n > 1 ? `Flock of ${q.beast.name.toLowerCase()}` : q.beast.name,
    lines: say(q.beast),
    at: [cx, cy],
  });
}
function herds(s: Scene, pop: Uint8Array) {
  const { g, m, cam, W, H, now, calm } = s;
  const all = nature(m).beasts.filter(b => wild(b) && !b.sea && b.size > 0.08);
  const x0 = Math.max(0, Math.floor(cam.x - W / 2 / cam.z));
  const x1 = Math.min(m.w - 1, Math.ceil(cam.x + W / 2 / cam.z));
  const y0 = Math.max(0, Math.floor(cam.y - H / 2 / cam.z));
  const y1 = Math.min(m.h - 1, Math.ceil(cam.y + H / 2 / cam.z));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * m.w + x;
      if (!m.land[i] || h2(i, 1) > WILD.herds || pop[i] > 52 || m.elev[i] > 0.75) continue;
      const here = all.filter(b => b.biomes.includes(m.biome[i]));
      if (!here.length) continue;
      const b = here[Math.floor(h2(i, 2) * here.length)];
      const pic = sprite(m, b);
      if (!pic) return;
      const n = 1 + Math.floor(b.herd * 4 * h2(i, 3));
      const w = cam.z * WILD.beast * Math.min(1.8, Math.max(0.55, Math.sqrt(b.size) * 0.62));
      const h = (w * SH) / SW;
      for (let k = 0; k < n; k++) {
        // They graze: a slow walk, with rests.
        const t = calm ? 0 : now / (5200 + 3000 * h2(i, 9 + k)) + h2(i, 4 + k) * TURN;
        const walk = t + 0.8 * Math.sin(t * 1.9);
        const going = Math.max(0, 1 + 1.5 * Math.cos(t * 1.9));
        const px = s.X(m.sx[i] + Math.sin(walk) * 0.4 + (k % 2 ? 0.26 : -0.1) * k * 0.6);
        const py = s.Y(m.sy[i] + Math.cos(walk * 0.7) * 0.22 + k * 0.14);
        g.save();
        g.translate(px, py - Math.abs(Math.sin(now / 170 + k)) * Math.min(1, going) * w * 0.025);
        if (Math.cos(walk) < 0) g.scale(-1, 1);
        g.drawImage(pic, -w / 2, -h, w, h);
        g.restore();
      }
      things.push({
        id: `h${i}`,
        x: s.X(m.sx[i]),
        y: s.Y(m.sy[i]) - h * 0.4,
        r: Math.max(12, w * 0.45),
        name: n > 1 ? `Herd of ${b.name.toLowerCase()}` : b.name,
        lines: say(b),
        at: [m.sx[i], m.sy[i]],
      });
    }
  }
}
export function wildlife(s: Scene, pop: Uint8Array) {
  const { g, m, cam } = s;
  const all = settle(m);
  const sec = s.calm ? 0 : s.now / 1000;
  const fade = (from: number, over: number) => Math.min(1, Math.max(0, (cam.z - from) / over));
  g.save();
  if (cam.z > WILD.seaFrom) {
    g.globalAlpha = 0.35 + 0.65 * fade(WILD.seaFrom, 4);
    for (const q of all.sea) {
      if (q.beast.size < 1.5) shoal(s, q, sec);
      else great(s, q, sec);
    }
  }
  if (cam.z > WILD.landFrom) {
    g.globalAlpha = fade(WILD.landFrom, 3);
    herds(s, pop);
  }
  if (cam.z > WILD.skyFrom && !s.calm) {
    g.globalAlpha = fade(WILD.skyFrom, 3);
    for (const q of all.sky) flock(s, q, sec);
  }
  g.restore();
}
/** Cracks run through land that has failed. */
export function cracks(s: Scene, soil: Uint8Array) {
  const { g, m, cam, W, H, X, Y } = s;
  if (cam.z <= 9) return;
  const x0 = Math.max(0, Math.floor(cam.x - W / 2 / cam.z));
  const x1 = Math.min(m.w - 1, Math.ceil(cam.x + W / 2 / cam.z));
  const y0 = Math.max(0, Math.floor(cam.y - H / 2 / cam.z));
  const y1 = Math.min(m.h - 1, Math.ceil(cam.y + H / 2 / cam.z));
  g.strokeStyle = 'rgba(94,66,38,.5)';
  g.lineWidth = Math.max(0.8, cam.z * 0.045);
  g.beginPath();
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * m.w + x;
      if (soil[i] < 250) continue;
      const cx = m.sx[i];
      const cy = m.sy[i];
      for (let k = 0; k < 3; k++) {
        const a = h2(i, k) * 6.28 + k * 2.1;
        const l = 0.25 + h2(i, k + 5) * 0.3;
        const b = a + h2(i, k + 9) - 0.5;
        g.moveTo(X(cx), Y(cy));
        g.lineTo(X(cx + Math.cos(a) * l), Y(cy + Math.sin(a) * l));
        g.lineTo(X(cx + (Math.cos(a) + Math.cos(b)) * l), Y(cy + (Math.sin(a) + Math.sin(b)) * l));
      }
    }
  }
  g.stroke();
}
