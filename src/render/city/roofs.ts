// Houses from above. A roof is made of what the country and the time offer: thatch, wood, clay, mud, slate, then flat
// decks. Its ridge runs along the longer side, and the sides that face away from the light are darker.
import { isStrange } from '../../sim/nature';
import type { CityLife } from '../../game/citylife';
import { area, cut, inset, len, middle, type House, type Pt, type Ward } from '../../game/plan';
import type { Then } from '../../game/trades';
import { css, grain, hex, mix, rgb, shade, type RGB } from './tint';

export type Stuff = 'hut' | 'thatch' | 'wood' | 'tile' | 'mud' | 'slate' | 'deck' | 'glass' | 'shed';
const COLOUR: Record<Stuff, string> = {
  hut: '#c4a566',
  thatch: '#c8a968',
  wood: '#96795a',
  tile: '#c26a49',
  mud: '#d6b98d',
  slate: '#74808b',
  deck: '#bcbeb6',
  glass: '#8db0bf',
  shed: '#8b8f8e',
};
/** The light comes from the upper left, as on every old map. */
const SUN: Pt = [-0.62, -0.78];
export type G2 = CanvasRenderingContext2D;
export const trace = (g: G2, s: Pt[]) => {
  g.beginPath();
  for (let i = 0; i < s.length; i++) g.lineTo(s[i][0], s[i][1]);
  g.closePath();
};
export interface Shape {
  m: Pt;
  /** Along the ridge. */ u: Pt;
  long: number;
  wide: number;
  faces: { p: Pt[]; lit: number }[];
  ridge: [Pt, Pt];
  size: number;
}
const known = new WeakMap<House, Shape>();
/** The faces of a roof over any lot. Four corners give a hipped roof, anything odder a plain ridge. */
export function shapeOf(h: House): Shape {
  const old = known.get(h);
  if (old) return old;
  const p = h.p;
  const n = p.length;
  let a = 0;
  let l = 0;
  for (let i = 0; i < n; i++) {
    const d = len([p[(i + 1) % n][0] - p[i][0], p[(i + 1) % n][1] - p[i][1]]);
    if (d > l) {
      l = d;
      a = i;
    }
  }
  const e = p[(a + 1) % n];
  const u: Pt = [(e[0] - p[a][0]) / (l || 1), (e[1] - p[a][1]) / (l || 1)];
  const v: Pt = [-u[1], u[0]];
  const m = middle(p);
  const on = (d: Pt) => p.map(q => (q[0] - m[0]) * d[0] + (q[1] - m[1]) * d[1]);
  const along = on(u);
  const across = on(v);
  const lo = Math.min(...along);
  const hi = Math.max(...along);
  const wide = Math.max(...across) - Math.min(...across);
  const c = (Math.max(...across) + Math.min(...across)) / 2;
  const at = (x: number): Pt => [m[0] + u[0] * x + v[0] * c, m[1] + u[1] * x + v[1] * c];
  const lit = (d: Pt) => d[0] * SUN[0] + d[1] * SUN[1];
  const faces: Shape['faces'] = [];
  const hip = Math.min(wide * 0.42, (hi - lo) * 0.3);
  const r1 = at(lo + hip);
  const r2 = at(hi - hip);
  const back: Pt = [-v[0], -v[1]];
  if (n === 4) {
    const q = [p[a], e, p[(a + 2) % 4], p[(a + 3) % 4]];
    const side = (q[0][0] - m[0]) * v[0] + (q[0][1] - m[1]) * v[1] > 0 ? v : back;
    const other: Pt = [-side[0], -side[1]];
    faces.push(
      { p: [q[0], q[1], r2, r1], lit: lit(side) },
      { p: [q[2], q[3], r1, r2], lit: lit(other) },
      { p: [q[1], q[2], r2], lit: lit(u) },
      { p: [q[3], q[0], r1], lit: lit([-u[0], -u[1]]) },
    );
  } else {
    const d = m[0] * v[0] + m[1] * v[1] + c;
    faces.push({ p: cut(p, v, d), lit: lit(back) }, { p: cut(p, back, -d), lit: lit(v) });
  }
  const s: Shape = {
    m,
    u,
    long: hi - lo,
    wide,
    faces,
    ridge: n === 4 ? [r1, r2] : [at(lo), at(hi)],
    size: Math.abs(area(p)),
  };
  known.set(h, s);
  return s;
}
export interface Style {
  then: Then;
  dry: boolean;
  /** What thatch, timber and clay look like in this country. */ tint: Partial<Record<Stuff, RGB>>;
  seed: number;
}
export function styleOf(l: CityLife, t: Then, dry: boolean, seed: number): Style {
  const tint: Style['tint'] = {};
  const wild = isStrange(l.nature);
  // Clay takes its colour from the local stone, straw from the local grass.
  const straw = l.plants.find(p => p.form === 'grass');
  const k = grain(seed % 1000, 3);
  tint.tile = mix(
    hex(COLOUR.tile),
    wild ? rgb(l.stone) : hex(k < 0.5 ? '#b4553f' : '#cf8a5a'),
    wild ? 0.5 : 0.35,
  );
  tint.mud = mix(hex(COLOUR.mud), rgb(l.stone), wild ? 0.4 : 0.12);
  if (straw) tint.thatch = tint.hut = mix(hex(COLOUR.thatch), rgb(straw.leaf), wild ? 0.5 : 0.15);
  if (wild) tint.wood = mix(hex(COLOUR.wood), rgb(l.stone), 0.3);
  return { then: t, dry, tint, seed };
}
/** What this house is roofed with. Old quarters are always an age or two behind. */
export function stuffOf(s: Style, w: Ward, k: number): Stuff {
  const r = grain(w.i * 7 + 1, k);
  const e = Math.max(0, s.then.era - (grain(w.i, 5) < 0.4 ? 2 : grain(w.i, 6) < 0.7 ? 1 : 0));
  const rich = w.use === 'rich' || w.use === 'palace' || w.use === 'temple';
  if (w.use === 'towers' && s.then.era >= 7) return r < 0.6 ? 'glass' : 'deck';
  if (w.use === 'works') return s.then.era >= 6 ? 'shed' : 'wood';
  if (e < 1 && s.then.era < 2) return s.dry ? 'mud' : 'hut';
  if (s.dry && s.then.era < 8) return r < (rich && e > 2 ? 0.35 : 0.84) ? 'mud' : 'tile';
  if (w.use === 'harbour') return e >= 6 ? 'slate' : 'wood';
  if (e <= 2) return r < (rich ? 0.2 : 0.62) ? 'thatch' : 'wood';
  if (e === 3) return rich || r < 0.45 ? 'tile' : r < 0.75 ? 'thatch' : 'wood';
  if (e <= 5) return r < 0.72 ? 'tile' : r < 0.9 ? 'wood' : 'thatch';
  if (e === 6) return r < 0.52 ? 'slate' : 'tile';
  return r < 0.36 ? 'deck' : r < 0.68 ? 'slate' : 'tile';
}
const FLAT: Stuff[] = ['mud', 'deck', 'glass', 'shed'];
/** One house. z is pixels to a unit, which decides how much is worth drawing. */
export function roof(
  g: G2,
  h: House,
  w: Ward,
  k: number,
  s: Style,
  z: number,
  colour?: string,
  stuff = stuffOf(s, w, k),
) {
  const f = shapeOf(h);
  const jitter = (grain(w.i + 3, k + 11) - 0.5) * 0.16;
  const c = shade(colour ? hex(colour) : (s.tint[stuff] ?? hex(COLOUR[stuff])), jitter);
  const ink = css(shade(c, -0.62), 0.9);
  g.lineWidth = Math.max(0.05, 0.55 / z);
  if (stuff === 'hut') return hut(g, f, c, z);
  if (FLAT.includes(stuff)) return flat(g, h, f, c, stuff, z, grain(w.i, k + 5));
  for (const q of f.faces) {
    trace(g, q.p);
    g.fillStyle = css(shade(c, q.lit * 0.2 - 0.03));
    g.fill();
  }
  if (z > 8) courses(g, f, c, stuff, z);
  g.beginPath();
  g.moveTo(...f.ridge[0]);
  g.lineTo(...f.ridge[1]);
  g.strokeStyle = css(shade(c, stuff === 'thatch' ? -0.3 : 0.28), 0.8);
  g.stroke();
  if (z > 2.4) {
    trace(g, h.p);
    g.strokeStyle = ink;
    g.stroke();
  }
  if (z > 5 && stuff !== 'thatch' && f.size > 1.2) chimney(g, f, z);
}
function chimney(g: G2, f: Shape, z: number) {
  const a = 0.13;
  const x = f.ridge[0][0] * 0.7 + f.ridge[1][0] * 0.3;
  const y = f.ridge[0][1] * 0.7 + f.ridge[1][1] * 0.3;
  g.fillStyle = 'rgba(28,40,52,.35)';
  g.fillRect(x - a + 0.1, y - a + 0.12, a * 2.4, a * 2.4);
  g.fillStyle = '#8c5a48';
  g.fillRect(x - a, y - a, a * 2, a * 2);
  if (z > 12) {
    g.fillStyle = '#2d2a2a';
    g.fillRect(x - a * 0.5, y - a * 0.5, a, a);
  }
}
/** Rows of tiles, boards or straw, running down from the ridge. */
function courses(g: G2, f: Shape, c: RGB, stuff: Stuff, z: number) {
  g.save();
  g.lineWidth = 0.5 / z;
  g.strokeStyle = css(shade(c, -0.35), 0.45);
  const v: Pt = [-f.u[1], f.u[0]];
  g.beginPath();
  if (stuff === 'thatch' || stuff === 'wood') {
    // Straw and boards fall across the ridge.
    const step = stuff === 'wood' ? 0.24 : 0.17;
    const [a, b] = f.ridge;
    const l = len([b[0] - a[0], b[1] - a[1]]);
    for (let x = 0; x <= l; x += step) {
      const q: Pt = [a[0] + f.u[0] * x, a[1] + f.u[1] * x];
      const w = f.wide * 0.42;
      g.moveTo(q[0] - v[0] * w, q[1] - v[1] * w);
      g.lineTo(q[0] + v[0] * w, q[1] + v[1] * w);
    }
  } else {
    // Tiles lie in rows along it.
    const [a, b] = f.ridge;
    for (let k = 1; k * 0.2 < f.wide / 2; k++) {
      const o = k * 0.2;
      const grow = o * 0.75;
      for (const s of [-1, 1]) {
        g.moveTo(a[0] + v[0] * o * s - f.u[0] * grow * 0.6, a[1] + v[1] * o * s - f.u[1] * grow * 0.6);
        g.lineTo(b[0] + v[0] * o * s + f.u[0] * grow * 0.6, b[1] + v[1] * o * s + f.u[1] * grow * 0.6);
      }
    }
  }
  g.stroke();
  g.restore();
}
function hut(g: G2, f: Shape, c: RGB, z: number) {
  const r = Math.max(0.45, Math.min(1.15, Math.sqrt(f.size / 3.1416)));
  const [x, y] = f.m;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fillStyle = css(shade(c, -0.2));
  g.fill();
  // The lit half of a cone.
  g.beginPath();
  g.moveTo(x, y);
  g.arc(x, y, r, 2.2, 5.5);
  g.fillStyle = css(shade(c, 0.16));
  g.fill();
  if (z > 5) {
    g.strokeStyle = css(shade(c, -0.45), 0.5);
    g.lineWidth = 0.5 / z;
    g.beginPath();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.2832;
      g.moveTo(x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25);
      g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    g.stroke();
  }
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.strokeStyle = css(shade(c, -0.6), 0.9);
  g.lineWidth = Math.max(0.05, 0.6 / z);
  g.stroke();
  g.beginPath();
  g.arc(x, y, r * 0.16, 0, 7);
  g.fillStyle = '#4a4038';
  g.fill();
}
function flat(g: G2, h: House, f: Shape, c: RGB, stuff: Stuff, z: number, r: number) {
  trace(g, h.p);
  g.fillStyle = css(shade(c, 0.14));
  g.fill();
  if (z > 2.4) {
    g.strokeStyle = css(shade(c, -0.6), 0.9);
    g.stroke();
  }
  const deck = inset(h.p, () => (stuff === 'glass' ? 0.3 : 0.16));
  if (deck.length < 3 || z < 2) return;
  trace(g, deck);
  g.fillStyle = css(shade(c, stuff === 'glass' ? -0.1 : -0.07));
  g.fill();
  if (z < 4.5) return;
  const v: Pt = [-f.u[1], f.u[0]];
  g.save();
  g.lineWidth = 0.5 / z;
  if (stuff === 'shed') {
    // Saw tooth roof lights.
    g.strokeStyle = css(shade(c, 0.45), 0.9);
    g.beginPath();
    for (let x = -f.long / 2 + 0.5; x < f.long / 2 - 0.3; x += 0.6) {
      const w = f.wide * 0.36;
      g.moveTo(f.m[0] + f.u[0] * x - v[0] * w, f.m[1] + f.u[1] * x - v[1] * w);
      g.lineTo(f.m[0] + f.u[0] * x + v[0] * w, f.m[1] + f.u[1] * x + v[1] * w);
    }
    g.lineWidth = 1.1 / z;
    g.stroke();
  } else if (stuff === 'mud') {
    // A stair hatch, and washing or mats drying on some roofs.
    const a = 0.17;
    g.fillStyle = css(shade(c, -0.5), 0.8);
    g.fillRect(f.m[0] - a + f.u[0] * f.long * 0.2, f.m[1] - a + f.u[1] * f.long * 0.2, a * 1.8, a * 1.8);
    if (r > 0.62) {
      g.translate(f.m[0] - f.u[0] * f.long * 0.18, f.m[1] - f.u[1] * f.long * 0.18);
      g.rotate(Math.atan2(f.u[1], f.u[0]));
      g.fillStyle = ['#a8564a', '#4f7f86', '#d2a83e', '#8a6f9c'][(r * 97) & 3];
      g.fillRect(-0.26, -0.17, 0.52, 0.34);
    }
  } else {
    // Vents and lift housings.
    g.fillStyle = css(shade(c, -0.32));
    g.translate(f.m[0], f.m[1]);
    g.rotate(Math.atan2(f.u[1], f.u[0]));
    g.fillRect(-f.long * 0.24, -f.wide * 0.16, f.long * 0.18, f.wide * 0.28);
    g.fillStyle = css(shade(c, 0.32));
    g.fillRect(f.long * 0.08, -f.wide * 0.05, f.long * 0.14, f.wide * 0.2);
  }
  g.restore();
}
