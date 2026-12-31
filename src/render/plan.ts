// Draws the still part of a city from above, in two sheets: the ground with its water, and everything that stands on it.
// The living part (render/city/crowd.ts, air.ts) moves between and above them. All drawing is in the units of the plan.
import { isStrange, hasMana } from '../sim/nature';
import { alive, len, near, type House, type Plan, type Pt, type Use, type Ward } from '../game/plan';
import { lookOf, painted, type Look } from '../game/looks';
import { STUFF } from '../sim/building/stuff';
import type { CityLife } from '../game/citylife';
import { quarters, type Quarter } from '../game/places';
import { shops, thenOf, type Shop, type Then } from '../game/trades';
import { crown, orchard, species, type Species } from './city/crowns';
import { palace, station, temple, work, yard } from './city/landmarks';
import { roof, shapeOf, stuffOf, styleOf, trace, type G2, type Stuff, type Style } from './city/roofs';
import { cover } from './city/roofing';
import { paintSolid } from './city/solid';
import { lay, project, span, within } from './city/tilt';
import { css, grain, hex, mix, rgb, shade, type RGB } from './city/tint';

export const USE: Record<Use, string> = {
  market: 'The market',
  palace: 'The seat of the ruler',
  temple: 'A temple and its yard',
  wonder: 'A great work',
  harbour: 'Warehouses and quays',
  rich: 'Large houses near the seat',
  homes: 'Homes',
  crafts: 'Workshops by the water',
  outskirts: 'Huts outside the wall',
  works: 'Factories',
  station: 'The railway station',
  towers: 'Towers',
  park: 'A park',
  fields: 'Fields',
};
const INK = hex('#16313b');
const SEA = hex('#7fa9b4');
const DEEP = hex('#5d90a1');
const AWNING = ['#a8324a', '#d9a322', '#2b6f73', '#efe6cf', '#c9713f', '#5f7f9c'];

/** Which quarters lie burnt this year, and since when. Fire starts somewhere and spreads from there, and people rebuild over fifty years. */
export function burnt(p: Plan, year: number): (i: number) => [number, number, string] | null {
  const live = (p.in.scars ?? []).filter(s => s[0] <= year && year - s[0] < 50 * (0.4 + s[1])).reverse();
  if (!live.length) return () => null;
  const h = (a: number) => {
    const s = Math.sin(a * 12.9898 + (p.in.seed % 997)) * 43758.5453;
    return s - Math.floor(s);
  };
  return i => {
    const v = p.wards[i].p;
    for (const s of live) {
      const a = h(s[0]) * 6.283;
      const d = Math.abs(((Math.atan2(v[1], v[0]) - a + 9.425) % 6.283) - 3.1416) / 3.1416;
      if (d * 0.75 + h(i * 7 + s[0]) * 0.25 < s[1] * (1 - (year - s[0]) / (50 * (0.4 + s[1])))) return s;
    }
    return null;
  };
}
/** Where one looks: the middle of the picture, and pixels to a unit. */
export interface Eye {
  x: number;
  y: number;
  z: number;
}
export interface View extends Eye {
  W: number;
  H: number;
  /** Device pixels to one pixel. */ k: number;
  /** Seen at an angle instead of from above. */ tilt?: boolean;
}
export const enter = (g: G2, v: View) => {
  if (v.tilt) return lay(g, v);
  g.setTransform(v.k * v.z, 0, 0, v.k * v.z, v.k * (v.W / 2 - v.x * v.z), v.k * (v.H / 2 - v.y * v.z));
};

/** Everything that is settled about a city in one year, before the first line is drawn. */
export interface Show {
  p: Plan;
  l: CityLife;
  t: Then;
  /** Quarters built. */ n: number;
  /** Of those, quarters with people in them. */ living: number;
  shops: Shop[];
  names: Quarter[];
  style: Style;
  trees: Species[];
  fruit: Species;
  /** What a quarter is built of and in which style. */ look: (w: Ward) => Look;
  ash: Map<number, [number, number, string]>;
  under: Plan | null;
  ground: RGB;
}
export function show(
  p: Plan,
  l: CityLife,
  year: number,
  under: Plan | null = null,
  names = quarters(p, l),
): Show {
  const t = thenOf(p, l, year);
  const n = p.size(year);
  const fire = burnt(p, year);
  const ash = new Map<number, [number, number, string]>();
  if (!t.dead) {
    for (const w of p.wards) {
      const f = w.i < n && !w.wonder ? fire(w.i) : null;
      if (f) ash.set(w.i, f);
    }
  }
  const wild = isStrange(l.nature);
  const leaf = species(l)[0].leaf;
  const base = hex(p.in.dry ? '#e6d5a8' : (p.in.green ?? 0) > 0.6 ? '#d3dbb8' : '#dedcb9');
  return {
    p,
    l,
    t,
    n,
    living: t.dead ? 0 : year >= p.in.now ? alive(p.in) : n,
    shops: shops(p, l, t).filter(s => !ash.has(s.ward)),
    names,
    style: styleOf(l, t, p.in.dry, p.in.seed),
    trees: species(l),
    fruit: orchard(l),
    look: w => lookIn(p, w, t),
    ash,
    under,
    ground: wild ? mix(base, rgb(leaf), 0.22) : base,
  };
}
/** What a quarter looks like in the year that is shown, by the tools of the time when it was last built. */
function lookIn(p: Plan, w: Ward, t: Then): Look {
  const ageOf = (y: number) => {
    let era = p.in.rings[0]?.[2] ?? t.era;
    for (const r of p.in.rings) if (r[0] <= y) era = r[2];
    return era;
  };
  const l = lookOf(p.in.build, w, t.year, ageOf);
  if (w.use !== 'towers' || t.era < 7 || STUFF[l.stuff].frame || !p.in.build) return l;
  // Towers only stand because of steel, whatever the houses around them are made of.
  const frames = (p.in.build?.log ?? []).filter(e => e[0] <= t.year && STUFF[e[2]].frame).map(e => e[2]);
  const stuff = frames.length ? frames[w.i % frames.length] : 'concrete';
  return { ...l, stuff, wall: painted(stuff, l) };
}
/** Roofs from above, by what a town is built of. Null leaves it to the age. */
const ABOVE: Record<string, Stuff[]> = {
  hide: ['hut'],
  reed: ['thatch'],
  mud: ['mud'],
  wood: ['wood', 'thatch', 'wood'],
  concrete: ['deck'],
  glass: ['glass', 'deck'],
  framed: ['deck', 'tile', 'deck'],
  pressed: ['deck', 'wood'],
  printed: ['mud', 'deck'],
  crystal: ['glass'],
  living: ['thatch'],
};
function above(s: Show, w: Ward, k: number, l: Look): [string, Stuff] {
  const kinds = s.p.in.build ? ABOVE[l.stuff] : undefined;
  const c = cover(l, s.style.tint.tile ?? hex('#c26a49'));
  const flat = l.genes.roof === 'flat' || s.p.in.dry;
  return [
    `#${c.map(x => Math.round(x).toString(16).padStart(2, '0')).join('')}`,
    kinds ? kinds[k % kinds.length] : s.p.in.build ? (flat ? 'mud' : 'tile') : stuffOf(s.style, w, k),
  ];
}
export const empty = (s: Show, w: Ward) => s.t.dead || w.i >= s.living;
const raised = (s: Show, w: Ward) => !w.wonder || w.wonder.y <= s.t.year;
const fallen = (s: Show, w: Ward) => !!w.wonder?.gone && w.wonder.gone <= s.t.year;
/** Is there still a roof on it? Empty quarters lose about half, and the railway took some. */
export const stands = (s: Show, w: Ward, h: House, k: number) =>
  !(h.cut && h.cut <= s.t.year) && !(empty(s, w) && (w.i * 31 + k * 17) % 10 < 5);
/** Quarters drawn as one great building instead of houses. */
const GRAND: Use[] = ['palace', 'temple', 'wonder', 'station'];
export const grand = (w: Ward) => GRAND.includes(w.use);
const seen = within;

function path(g: G2, s: Pt[]) {
  g.beginPath();
  for (const v of s) g.lineTo(v[0], v[1]);
}
function line(g: G2, s: Pt[], w: number, c: string, dash: number[] = []) {
  path(g, s);
  g.lineWidth = w;
  g.strokeStyle = c;
  g.setLineDash(dash);
  g.stroke();
  g.setLineDash([]);
}
/** Where a line through a convex shape goes in and comes out. */
function chord(s: Pt[], a: Pt, d: Pt): [Pt, Pt] | null {
  let lo = -1e9;
  let hi = 1e9;
  let turn = 0;
  for (let i = 0; i < s.length; i++) {
    const p = s[i];
    const q = s[(i + 1) % s.length];
    turn += p[0] * q[1] - q[0] * p[1];
  }
  const sign = turn > 0 ? 1 : -1;
  for (let i = 0; i < s.length; i++) {
    const p = s[i];
    const q = s[(i + 1) % s.length];
    const nx = (q[1] - p[1]) * sign;
    const ny = (p[0] - q[0]) * sign;
    const dn = nx * d[0] + ny * d[1];
    const off = nx * (p[0] - a[0]) + ny * (p[1] - a[1]);
    if (Math.abs(dn) < 1e-9) {
      if (off < 0) return null;
      continue;
    }
    if (dn > 0) hi = Math.min(hi, off / dn);
    else lo = Math.max(lo, off / dn);
  }
  return hi - lo > 0.2
    ? [
        [a[0] + d[0] * lo, a[1] + d[1] * lo],
        [a[0] + d[0] * hi, a[1] + d[1] * hi],
      ]
    : null;
}
const furrows = new WeakMap<object, [Pt, Pt][]>();
/** Rows of a crop, ploughed along the longer side of the field. */
function rows(h: { p: Pt[] }, gap: number): [Pt, Pt][] {
  let o = furrows.get(h);
  if (!o) {
    o = [];
    const f = shapeOf(h as House);
    for (let k = -f.wide / 2 + gap / 2; k < f.wide / 2; k += gap) {
      const c = chord(h.p, [f.m[0] - f.u[1] * k, f.m[1] + f.u[0] * k], f.u);
      if (c) o.push(c);
    }
    furrows.set(h, o);
  }
  return o;
}
const CROPS = ['#d9c878', '#c3c77f', '#cdb96c', '#a9ba74', '#e0d394', '#b39a6b'];
function fields(g: G2, s: Show, v: View) {
  const farm = s.t.has('farming');
  for (const w of s.p.wards) {
    if (w.i < s.n && w.use !== 'fields') continue;
    if (!seen(v, w.p, 16)) continue;
    if (w.wild === 'wood') {
      trace(g, w.poly);
      g.fillStyle = css(mix(s.ground, rgb(s.trees[0].leaf), 0.32));
      g.fill();
      continue;
    }
    if (w.wild === 'orchard' && farm) {
      trace(g, w.poly);
      g.fillStyle = css(mix(s.ground, hex('#a9bf83'), 0.5));
      g.fill();
      continue;
    }
    w.houses.forEach((h, k) => {
      if (w.use !== 'fields') return;
      const lies = grain(w.i, k + 3) < 0.16 || !farm;
      const c =
        s.t.dead || !farm
          ? mix(s.ground, hex('#93a676'), 0.25 * grain(w.i, k))
          : lies
            ? mix(s.ground, hex('#a9bd84'), 0.6)
            : mix(hex(CROPS[Math.floor(grain(w.i, k) * 6)]), s.ground, 0.28);
      trace(g, h.p);
      g.fillStyle = css(c);
      g.fill();
      if (s.t.dead || !farm) return;
      if (v.z > 2.6 && !lies) {
        g.beginPath();
        for (const [a, b] of rows(h, 0.55)) {
          g.moveTo(a[0], a[1]);
          g.lineTo(b[0], b[1]);
        }
        g.lineWidth = 0.16;
        g.strokeStyle = css(shade(c, grain(w.i, k + 8) < 0.5 ? -0.16 : 0.24), 0.75);
        g.stroke();
      }
      trace(g, h.p);
      g.lineWidth = 0.2;
      g.strokeStyle = css(mix(rgb(s.trees[0].leaf), s.ground, 0.35), 0.8);
      g.stroke();
    });
  }
}
function wards(g: G2, s: Show, v: View, pick: number) {
  const paved = s.t.era >= 3 && !s.p.in.dry;
  for (const w of s.p.wards) {
    if (w.i >= s.n || w.poly.length < 3 || !seen(v, w.p, 16)) continue;
    const f = s.ash.get(w.i);
    const green = w.use === 'park' || w.wonder?.kind === 'garden';
    let c = hex(w.use === 'works' ? '#cdc6b6' : paved ? '#dbd0b3' : '#dcc99c');
    if (green) c = mix(hex('#a3c08c'), rgb(s.trees[0].leaf), 0.15);
    else if (f) c = mix(hex('#8f877a'), c, Math.min(0.7, (s.t.year - f[0]) / 45));
    else if (empty(s, w)) c = mix(s.ground, hex('#96ad80'), 0.5);
    else if (w.use === 'rich') c = hex('#cfd0a6');
    trace(g, w.poly);
    g.fillStyle = css(c);
    g.fill();
    if (w.i === pick) {
      g.fillStyle = 'rgba(217,163,34,.3)';
      g.fill();
    }
    if (green) {
      // Gravel paths and a pond.
      const pond = w.poly.map(q => [w.p[0] + (q[0] - w.p[0]) * 0.28, w.p[1] + (q[1] - w.p[1]) * 0.24] as Pt);
      g.strokeStyle = '#e6dcbc';
      g.lineWidth = 0.55;
      g.beginPath();
      for (let i = 0; i < w.poly.length; i += 2) {
        g.moveTo(w.p[0], w.p[1]);
        g.lineTo(w.poly[i][0], w.poly[i][1]);
      }
      g.stroke();
      smooth(g, pond);
      g.fillStyle = css(SEA);
      g.strokeStyle = css(shade(DEEP, -0.2), 0.8);
      g.lineWidth = 0.2;
      g.fill();
      g.stroke();
    }
    if (f || empty(s, w)) continue;
    w.plots.forEach((q, k) => {
      const bedding = mix(hex('#a3b878'), c, 0.25);
      trace(g, q);
      g.fillStyle = css(bedding);
      g.fill();
      if (v.z > 5 && grain(w.i, k + 70) < 0.6) {
        g.beginPath();
        for (const [a, b] of rows({ p: q }, 0.36)) {
          g.moveTo(a[0], a[1]);
          g.lineTo(b[0], b[1]);
        }
        g.lineWidth = 0.14;
        g.strokeStyle = css(shade(bedding, -0.28), 0.7);
        g.stroke();
      }
    });
  }
}
function smooth(g: G2, p: Pt[]) {
  const n = p.length;
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = p[i % n];
    const b = p[(i + 1) % n];
    const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (i) g.quadraticCurveTo(a[0], a[1], m[0], m[1]);
    else g.moveTo(m[0], m[1]);
  }
}
function water(g: G2, s: Show, v: View) {
  const { p } = s;
  const px = 1 / v.z;
  if (p.river) {
    line(g, p.river, p.rw + 1.5, css(mix(s.ground, hex('#cbb98a'), 0.6)));
    line(g, p.river, p.rw + 0.5, css(shade(DEEP, -0.25)));
    line(g, p.river, p.rw, css(SEA));
    line(g, p.river, p.rw * 0.55, css(mix(SEA, DEEP, 0.45), 0.7));
  }
  if (p.shore) {
    const a = p.in.sea!;
    const push = (d: number) => p.shore!.map(q => [q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d] as Pt);
    line(g, push(-0.7), 2.6, css(mix(s.ground, hex('#e9dcb2'), 0.75)));
    const body = (d: number, c: string) => {
      const l = push(d);
      const f = (q: Pt): Pt => [q[0] + Math.cos(a) * 900, q[1] + Math.sin(a) * 900];
      trace(g, [...l, f(l[l.length - 1]), f(l[0])]);
      g.fillStyle = c;
      g.fill();
    };
    body(0, css(mix(SEA, hex('#a9cfc9'), 0.35)));
    body(3.5, css(SEA));
    body(11, css(mix(SEA, DEEP, 0.4)));
    body(24, css(mix(SEA, DEEP, 0.8)));
    body(46, css(shade(DEEP, -0.07)));
    line(g, p.shore, Math.max(0.25, 1.2 * px), css(shade(DEEP, -0.35), 0.8));
  }
}
function streets(g: G2, s: Show, v: View) {
  const { p, t } = s;
  const px = 1 / v.z;
  const tar = t.era >= 7 && !t.dead;
  const lane = t.dead
    ? css(mix(s.ground, hex('#d5c99e'), 0.4))
    : tar
      ? '#c9c7bd'
      : t.era >= 3
        ? '#ebe3cc'
        : '#e3d3a8';
  const road = t.dead
    ? css(mix(s.ground, hex('#d5c99e'), 0.7))
    : tar
      ? '#b2b2ab'
      : t.era >= 3
        ? '#f3ebd5'
        : '#ecdcb2';
  const edge = tar ? '#8f918c' : '#c3ae7d';
  g.beginPath();
  p.net.forEach((c, i) => {
    for (const e of c.to) {
      if (e.k < i || e.ward >= s.n || e.bridge) continue;
      g.moveTo(c.p[0], c.p[1]);
      g.lineTo(p.net[e.k].p[0], p.net[e.k].p[1]);
    }
  });
  g.lineWidth = 1.05;
  g.strokeStyle = lane;
  g.stroke();
  for (const q of p.streets) line(g, q.p, 1.95 + 1.4 * px, edge);
  for (const q of p.streets) line(g, q.p, 1.95, road);
  if (tar && v.z > 3) for (const q of p.streets) line(g, q.p, 0.1, '#f4f1e2', [0.9, 0.9]);
  if (t.has('electric') && !t.dead && !t.has('towers')) {
    for (const q of tram(p)) {
      for (const o of [-0.22, 0.22]) line(g, offset(q, o), Math.max(0.06, 0.6 * px), '#6c6a64');
    }
  }
  if (p.rail && p.rail.y <= t.year) {
    const l = p.rail.p;
    line(g, l, 1.5, t.dead ? '#b9b39a' : '#c7bda3');
    line(g, l, 0.95, '#6b5a48', [0.16, 0.42]);
    for (const o of [-0.27, 0.27]) {
      line(g, offset(l, o), Math.max(0.09, 0.8 * px), t.dead ? '#8a6a52' : '#47525a');
    }
  }
}
/** The tram line runs from the edge of the town in on one main road and out on the next. */
export function tram(p: Plan): Pt[][] {
  const inside = p.streets.map(q => q.p.filter(v => len(v) < p.r + 4));
  const [a, b] = inside.filter(q => q.length > 2);
  return a ? [b ? [...[...a].reverse(), ...b] : a] : [];
}
export function offset(l: Pt[], d: number): Pt[] {
  return l.map((v, i) => {
    const a = l[Math.max(0, i - 1)];
    const b = l[Math.min(l.length - 1, i + 1)];
    const n = len([b[0] - a[0], b[1] - a[1]]) || 1;
    return [v[0] - ((b[1] - a[1]) / n) * d, v[1] + ((b[0] - a[0]) / n) * d];
  });
}
/** The first sheet: land, fields, lanes and still water. */
export function paintGround(g: G2, s: Show, v: View, pick = -1) {
  g.setTransform(v.k, 0, 0, v.k, 0, 0);
  g.fillStyle = css(s.ground);
  g.fillRect(0, 0, v.W, v.H);
  enter(g, v);
  g.lineJoin = g.lineCap = 'round';
  speckle(g, s, v);
  fields(g, s, v);
  wards(g, s, v, pick);
  streets(g, s, v);
  water(g, s, v);
  if (s.under) ghost(g, s.under);
}
/** Tufts and stones, so that open land is not a flat colour. */
function speckle(g: G2, s: Show, v: View) {
  const step = v.z > 5 ? 2.6 : 5.2;
  if (v.z < 1.6) return;
  const [wide, high] = span(v);
  const x0 = Math.floor((v.x - wide / 2) / step);
  const y0 = Math.floor((v.y - high / 2) / step);
  const nx = Math.ceil(wide / step) + 1;
  const ny = Math.ceil(high / step) + 1;
  g.fillStyle = css(shade(s.ground, -0.12), 0.6);
  g.beginPath();
  for (let i = x0; i < x0 + nx; i++) {
    for (let j = y0; j < y0 + ny; j++) {
      const a = grain(i, j);
      const b = grain(j, i + 9);
      g.rect((i + a) * step, (j + b) * step, 0.1 + a * 0.3, 0.09 + b * 0.12);
    }
  }
  g.fill();
}
function ghost(g: G2, p: Plan) {
  g.save();
  g.globalAlpha = 0.5;
  g.lineWidth = 0.1;
  g.strokeStyle = '#7d5f30';
  const n = p.size(p.in.now);
  for (const w of p.wards) {
    if (w.i >= n) continue;
    for (const h of w.houses) {
      trace(g, h.p);
      g.stroke();
    }
  }
  for (const w of p.walls) for (const l of w.lines) line(g, l, 0.5, '#7d5f30', [1, 0.8]);
  g.restore();
}
function shadows(g: G2, s: Show, v: View) {
  g.fillStyle = 'rgba(38,46,56,.27)';
  for (const w of s.p.wards) {
    if (w.i >= s.n || grand(w) || s.ash.has(w.i) || empty(s, w) || !seen(v, w.p, 20)) continue;
    w.houses.forEach((h, k) => {
      if (!stands(s, w, h, k)) return;
      const t = h.tall * 0.36;
      g.beginPath();
      // The whole path the shadow covers, so tall towers do not float.
      for (const q of h.p) g.lineTo(q[0] + t, q[1] + t * 0.8);
      g.closePath();
      g.fill();
      if (h.tall > 2) {
        g.beginPath();
        for (const q of h.p) g.lineTo(q[0] + t * 0.5, q[1] + t * 0.4);
        g.closePath();
        g.fill();
      }
    });
  }
}
function ruin(g: G2, h: House, old: boolean, v: View) {
  trace(g, h.p);
  g.fillStyle = old ? 'rgba(197,190,164,.8)' : '#4d4843';
  g.fill();
  g.lineWidth = Math.max(0.14, 0.8 / v.z);
  g.strokeStyle = old ? '#8a8468' : '#2c2a28';
  g.setLineDash([0.8, 0.5]);
  g.stroke();
  g.setLineDash([]);
}
export const flagOf = (s: Show) => (s.t.faith && !s.t.faith.folk ? rgb(s.t.faith.color) : hex('#b8a26a'));
/** How far a great building is turned. */
export const facing = (w: Ward) => {
  const h = w.houses[0]?.p;
  return h ? Math.atan2(h[1][1] - h[0][1], h[1][0] - h[0][0]) : 0;
};
function grandly(g: G2, s: Show, w: Ward, v: View) {
  if (!raised(s, w)) return;
  if (w.use === 'temple' && !s.t.faith) return;
  if (s.ash.has(w.i) || fallen(s, w) || empty(s, w)) {
    for (const h of w.houses) ruin(g, h, !s.ash.has(w.i), v);
    return;
  }
  const a = facing(w);
  const m = w.houses.length ? shapeOf(w.houses[0]).m : w.p;
  g.save();
  g.translate(m[0], m[1]);
  g.rotate(a);
  g.lineWidth = Math.max(0.07, 0.7 / v.z);
  g.strokeStyle = css(INK, 0.85);
  if (w.use === 'palace') palace(g, a, s.t.era, s.style.tint.tile ?? hex('#c26a49'), css(flagOf(s)));
  else if (w.use === 'temple') temple(g, a, s.t.era, flagOf(s), s.t.faith!.color);
  else if (w.use === 'station') {
    if (s.t.has('railways')) station(g, a);
  } else work(g, a, w.wonder!.name);
  g.restore();
}
function market(g: G2, s: Show, w: Ward) {
  w.houses.forEach((h, k) => {
    if (!stands(s, w, h, k)) return;
    const f = shapeOf(h);
    const c = AWNING[Math.floor(grain(w.i + 5, k) * AWNING.length)];
    trace(g, h.p);
    g.fillStyle = c;
    g.fill();
    // Striped cloth.
    g.beginPath();
    for (const [a, b] of rows(h, 0.3)) {
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
    }
    g.lineWidth = 0.1;
    g.strokeStyle = 'rgba(255,250,235,.75)';
    g.stroke();
    g.beginPath();
    for (const q of h.p) g.lineTo(q[0], q[1]);
    g.closePath();
    g.lineWidth = 0.05;
    g.strokeStyle = css(INK, 0.7);
    g.stroke();
    void f;
  });
}
function houses(g: G2, s: Show, v: View) {
  const trades = new Map(s.shops.filter(q => q.house >= 0).map(q => [`${q.ward}.${q.house}`, q]));
  for (const w of s.p.wards) {
    if (w.i >= s.n || !seen(v, w.p, 18)) continue;
    if (grand(w)) {
      grandly(g, s, w, v);
      continue;
    }
    if (w.use === 'market') {
      if (!empty(s, w) && !s.ash.has(w.i)) market(g, s, w);
      continue;
    }
    const f = s.ash.get(w.i);
    const l = s.look(w);
    // Rebuilding starts from the edges: every year a few more roofs are whole again.
    const back = f ? (s.t.year - f[0]) / (50 * (0.4 + f[1])) : 1;
    w.houses.forEach((h, k) => {
      if (!stands(s, w, h, k)) return;
      if (f && grain(w.i, k + 31) > back * 1.15) {
        if (grain(w.i, k + 32) > 0.2) ruin(g, h, false, v);
        return;
      }
      if (empty(s, w)) return ruin(g, h, true, v);
      const q = trades.get(`${w.i}.${k}`);
      const [colour, stuff] = above(s, w, k, l);
      roof(
        g,
        h,
        w,
        k,
        s.style,
        v.z,
        q?.t.tint ?? (s.p.in.build ? colour : undefined),
        q?.t.look === 'big' || q?.t.look === 'columns' ? 'tile' : stuff,
      );
      if (q && v.z > 2) trade(g, q, h, v);
    });
  }
  for (const q of s.shops) if (q.house < 0 && seen(v, q.p, 12)) trade(g, q, null, v);
}
function trade(g: G2, q: Shop, h: House | null, v: View) {
  const f = h ? shapeOf(h) : null;
  const a = f ? Math.atan2(f.u[1], f.u[0]) : Math.atan2(q.p[1], q.p[0]) + 1.57;
  g.save();
  g.translate(f?.m[0] ?? q.p[0], f?.m[1] ?? q.p[1]);
  g.rotate(a);
  g.lineWidth = Math.max(0.05, 0.6 / v.z);
  g.strokeStyle = css(INK, 0.85);
  yard(g, q, a, f?.long ?? 4, f?.wide ?? 4);
  g.restore();
}
/** Wells stand where lanes meet, until water comes in pipes. */
export function wells(s: Show): Pt[] {
  if (s.t.dead || !s.t.has('farming') || s.t.has('electric')) return [];
  const o: Pt[] = [];
  for (const c of s.p.net) {
    const w = Math.max(-1, ...c.to.filter(e => e.ward < s.living).map(e => e.old));
    if (w < 0 || (w * 7 + c.to.length) % 5 || o.some(q => len([q[0] - c.p[0], q[1] - c.p[1]]) < 15)) continue;
    if (s.p.streets.some(q => near(c.p, q.p) < 0.8)) continue;
    o.push(c.p);
  }
  return o;
}
function trees(g: G2, s: Show, v: View) {
  const px = v.k * v.z;
  const all: [Pt, Species, number, boolean][] = [];
  for (const w of s.p.wards) {
    if (w.i >= s.n ? w.use !== 'fields' : w.use === 'fields') continue;
    if (!seen(v, w.p, 16) || (s.ash.has(w.i) && w.i % 3)) continue;
    const ripe = w.wild === 'orchard';
    if (ripe && !s.t.has('farming')) continue;
    w.trees.forEach((q, k) => {
      const r = grain(w.i, k + 90);
      all.push([
        q,
        ripe ? s.fruit : s.trees[Math.min(s.trees.length - 1, Math.floor(r * r * s.trees.length))],
        k,
        !ripe,
      ]);
    });
    if (w.i < s.n && empty(s, w)) {
      w.houses.forEach((h, k) => {
        if (!stands(s, w, h, k) && k % 3 === 0) all.push([h.p[0], s.trees[k % s.trees.length], k, true]);
      });
    }
  }
  g.fillStyle = 'rgba(38,46,56,.26)';
  for (const [q, t, k, free] of all) {
    const r = t.r * (free ? 0.75 + grain(k, 4) * 0.6 : 1);
    g.beginPath();
    g.ellipse(q[0] + r * 0.36, q[1] + r * 0.32, r * 0.95, r * 0.9, 0, 0, 7);
    g.fill();
  }
  for (const [q, t, k, free] of all) {
    const r = t.r * (free ? 0.75 + grain(k, 4) * 0.6 : 1);
    g.drawImage(crown(t, k % 5, r * 2 * px), q[0] - r, q[1] - r, r * 2, r * 2);
  }
}
/** The wall that stands, or what is left of older ones. Guns make all of them old. */
function walls(g: G2, s: Show, v: View) {
  const { p, t } = s;
  const px = 1 / v.z;
  const guns = t.has('rifles') || t.has('steam') || t.era >= 6;
  const c = mix(hex('#b9b3a0'), rgb(s.l.stone), isStrange(s.l.nature) ? 0.4 : 0.1);
  for (const w of p.walls) {
    if (w.y > t.year) continue;
    const old = t.year >= w.upto || guns || t.dead;
    for (const l of w.lines) {
      if (old) {
        line(g, l, Math.max(0.5, px), css(shade(c, -0.2), 0.75), [2.2, 1.7]);
        continue;
      }
      line(
        g,
        l.map(q => [q[0] + 0.7, q[1] + 0.6] as Pt),
        1.3,
        'rgba(38,46,56,.28)',
      );
      line(g, l, 1.25 + 1.2 * px, css(shade(c, -0.68)));
      line(g, l, 1.25, css(shade(c, -0.12)));
      line(g, l, 0.7, css(shade(c, 0.22)));
      if (v.z > 4) {
        for (const o of [-0.5, 0.5]) line(g, offset(l, o), 0.2, css(shade(c, -0.35)), [0.26, 0.26]);
      }
      for (const q of l) tower(g, q, 0.95, c, px);
    }
    if (old) continue;
    for (const q of w.gates) {
      g.save();
      g.translate(q.p[0], q.p[1]);
      g.rotate(q.a);
      g.fillStyle = '#efe4c6';
      g.fillRect(-1.5, -0.85, 3, 1.7);
      g.restore();
      for (const k of [-1, 1]) {
        tower(
          g,
          [q.p[0] - Math.sin(q.a) * 1.6 * k, q.p[1] + Math.cos(q.a) * 1.6 * k],
          0.85,
          shade(c, 0.1),
          px,
        );
      }
    }
  }
}
function tower(g: G2, q: Pt, r: number, c: RGB, px: number) {
  g.beginPath();
  g.arc(q[0], q[1], r, 0, 7);
  g.fillStyle = css(shade(c, -0.1));
  g.fill();
  g.lineWidth = Math.max(0.1, 0.8 * px);
  g.strokeStyle = css(shade(c, -0.68));
  g.stroke();
  g.beginPath();
  g.arc(q[0] - r * 0.08, q[1] - r * 0.1, r * 0.58, 0, 7);
  g.fillStyle = css(shade(c, 0.3));
  g.fill();
}
function crossings(g: G2, s: Show, v: View) {
  const { p, t } = s;
  const paint = (q: Pt, a: number, l: number, w: number, kind: 'stone' | 'wood' | 'iron') => {
    g.save();
    g.translate(q[0], q[1]);
    g.rotate(a);
    g.fillStyle = 'rgba(38,46,56,.25)';
    g.fillRect(-l / 2 + 0.5, -w / 2 + 0.5, l, w);
    g.fillStyle = kind === 'wood' ? '#b99a6a' : kind === 'iron' ? '#a7b0b1' : '#dfd3b4';
    g.fillRect(-l / 2, -w / 2, l, w);
    g.lineWidth = Math.max(0.12, 0.8 / v.z);
    g.strokeStyle = css(INK, 0.85);
    g.beginPath();
    for (const y of [-w / 2, w / 2]) {
      g.moveTo(-l / 2, y);
      g.lineTo(l / 2, y);
    }
    g.stroke();
    if (v.z > 3) {
      g.lineWidth = 0.06;
      g.strokeStyle = 'rgba(80,60,40,.5)';
      g.beginPath();
      for (let x = -l / 2; x < l / 2; x += kind === 'wood' ? 0.3 : 0.7) {
        g.moveTo(x, -w / 2);
        g.lineTo(x, w / 2);
      }
      g.stroke();
    }
    g.restore();
  };
  const kind = t.has('steel') && t.era >= 6 ? 'iron' : t.has('masonry') ? 'stone' : 'wood';
  for (const b of p.bridges) if (b.n <= s.n || len(b.p) > p.r) paint(b.p, b.a, b.l, 2.2, kind);
}
function piers(g: G2, s: Show, v: View) {
  for (const e of s.p.piers) {
    if (e.n >= s.n) continue;
    g.save();
    g.translate(e.p[0], e.p[1]);
    g.rotate(e.a);
    g.fillStyle = 'rgba(38,46,56,.22)';
    g.fillRect(0.4, -0.2, e.l, 1);
    g.fillStyle = s.t.dead ? '#9aa79a' : s.t.era >= 6 ? '#b9b6a8' : '#b99b6b';
    g.strokeStyle = css(INK, 0.85);
    g.lineWidth = Math.max(0.08, 0.7 / v.z);
    g.beginPath();
    g.rect(-0.6, -0.5, e.l + 0.6, 1);
    g.fill();
    g.stroke();
    if (v.z > 4) {
      g.beginPath();
      for (let x = 0; x < e.l; x += 0.36) {
        g.moveTo(x, -0.5);
        g.lineTo(x, 0.5);
      }
      g.lineWidth = 0.05;
      g.stroke();
    }
    g.restore();
  }
}
/** The second sheet: all that rises above the ground. It is clear where there is nothing, so boats can pass below it. */
export function paintBuilt(g: G2, s: Show, v: View) {
  g.setTransform(v.k, 0, 0, v.k, 0, 0);
  g.clearRect(0, 0, v.W, v.H);
  enter(g, v);
  g.lineJoin = g.lineCap = 'round';
  crossings(g, s, v);
  piers(g, s, v);
  if (v.tilt) return paintSolid(g, s, v);
  shadows(g, s, v);
  houses(g, s, v);
  for (const q of wells(s)) {
    if (!seen(v, q, 2) || v.z < 2.5) continue;
    g.beginPath();
    g.arc(q[0], q[1], 0.42, 0, 7);
    g.fillStyle = '#cfc6ac';
    g.fill();
    g.lineWidth = 0.09;
    g.strokeStyle = css(INK, 0.85);
    g.stroke();
    g.beginPath();
    g.arc(q[0], q[1], 0.24, 0, 7);
    g.fillStyle = '#3f6d7c';
    g.fill();
  }
  trees(g, s, v);
  walls(g, s, v);
}
/** The third sheet, for the night: windows, lamps and hearths, brighter as the ages pass. */
export function paintLights(g: G2, s: Show, v: View) {
  g.setTransform(v.k, 0, 0, v.k, 0, 0);
  g.clearRect(0, 0, v.W, v.H);
  if (s.t.dead) return;
  enter(g, v);
  const bright = s.t.has('electric') ? 1 : s.t.has('steam') ? 0.75 : s.t.has('pottery') ? 0.45 : 0.3;
  const lamp = (x: number, y: number, r: number, c: string, a: number) => {
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, `rgba(${c},${a})`);
    q.addColorStop(0.35, `rgba(${c},${a * 0.35})`);
    q.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = q;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const warm = hasMana(s.l.nature) && s.t.has('sight') ? '214,196,255' : '255,196,110';
  for (const w of s.p.wards) {
    if (w.i >= s.living || w.i >= s.n || s.ash.has(w.i) || !seen(v, w.p, 16)) continue;
    if (grand(w)) {
      if (raised(s, w) && !fallen(s, w)) lamp(w.p[0], w.p[1], 6, warm, 0.5 * bright + 0.2);
      continue;
    }
    w.houses.forEach((h, k) => {
      if (!stands(s, w, h, k) || grain(w.i + 40, k) > 0.22 + bright * 0.5) return;
      const f = shapeOf(h);
      const e = h.p[k % h.p.length];
      const x = f.m[0] * 0.25 + e[0] * 0.75;
      const y = f.m[1] * 0.25 + e[1] * 0.75;
      lamp(x, y, 1.1 + bright * 0.9, w.use === 'towers' ? '210,230,255' : warm, 0.35 + bright * 0.4);
      g.fillStyle = `rgba(255,232,180,${0.55 + bright * 0.45})`;
      g.fillRect(x - 0.12, y - 0.12, 0.24, 0.24);
    });
  }
  if (s.t.has('steam')) {
    for (const q of s.p.streets) {
      let left = 0;
      for (let i = 1; i < q.p.length; i++) {
        const [a, b] = [q.p[i - 1], q.p[i]];
        if (len(b) > s.p.r + 6) break;
        const d = len([b[0] - a[0], b[1] - a[1]]);
        for (; left < d; left += 4.2) {
          const t = left / (d || 1);
          lamp(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 2.4, '255,220,150', 0.6 * bright);
        }
        left -= d;
      }
    }
  }
  for (const q of s.shops) {
    if (q.t.look === 'forge') lamp(q.p[0], q.p[1], 2.6, '255,130,50', 0.8);
    if (q.t.key === 'inn' || q.t.key === 'hotel') lamp(q.p[0], q.p[1], 2.6, '255,190,90', 0.7);
    if (q.t.look === 'arch') lamp(q.p[0], q.p[1], 5, '170,150,255', 0.9);
  }
}
/** Names of roads, quarters and great works, drawn last and always upright. */
export function namePlan(g: G2, s: Show, v: View, font: string) {
  const { p, t } = s;
  const { W, H, z } = v;
  g.setTransform(v.k, 0, 0, v.k, 0, 0);
  const put: number[][] = [];
  const say = (text: string, x: number, y: number, ink: string, size = 13.5, hold = true, face = '600') => {
    g.font = `${face} ${size}px ${font}`;
    const w = g.measureText(text).width / 2 + 5;
    if (hold) {
      x = Math.max(w + 4, Math.min(W - w - 4, x));
      y = Math.max(12, Math.min(H - 12, y));
    }
    if (put.some(b => Math.abs(b[0] - x) < b[2] + w && Math.abs(b[1] - y) < 17)) return;
    put.push([x, y, w]);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 3.5;
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(241,236,220,.9)';
    g.strokeText(text, x, y);
    g.fillStyle = ink;
    g.fillText(text, x, y);
  };
  const X = (q: Pt) => project(v, q)[0];
  const Y = (q: Pt) => project(v, q)[1];
  for (const w of p.wards) {
    if (!w.wonder || w.i >= s.n || w.wonder.y > t.year || !seen(v, w.p, 6)) continue;
    const gone = w.wonder.gone && w.wonder.gone <= t.year;
    say(w.wonder.name, X(w.p), Y(w.p) - 4.6 * z - 8, gone ? '#6b6f68' : '#7a4a10', 14);
  }
  for (const q of p.streets) {
    if (!q.to) continue;
    let e: Pt | null = null;
    for (let i = 1; i < q.p.length; i++) {
      for (let k = 0; k <= 12; k++) {
        const c: Pt = [
          q.p[i - 1][0] + ((q.p[i][0] - q.p[i - 1][0]) * k) / 12,
          q.p[i - 1][1] + ((q.p[i][1] - q.p[i - 1][1]) * k) / 12,
        ];
        if (X(c) > 30 && Y(c) > 16 && X(c) < W - 30 && Y(c) < H - 16) e = [X(c), Y(c)];
      }
    }
    if (e) say(`To ${q.to}`, e[0], e[1], '#16313b');
  }
  // Quarter names come out as one comes closer.
  if (z > 5.5 && !t.dead) {
    for (const w of p.wards) {
      if (w.i < s.n && w.i > 0 && !w.wonder && seen(v, w.p, 0)) {
        say(s.names[w.i].name, X(w.p), Y(w.p), 'rgba(22,49,59,.82)', 12.5, false, 'italic 500');
      }
    }
  }
}
export { rows as rowsOf };
