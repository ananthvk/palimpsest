// The night drawn as a dome seen from below: the zenith in the middle, the horizon round the edge, east on the left hand
// as it is when one lies on one's back. Everything stands where sky.ts says it stands at that moment.
import {
  decOf,
  dot,
  heavensOf,
  moonAt,
  onPath,
  phaseOf,
  place,
  raOf,
  sightsIn,
  sunAt,
  visit,
  wandererAt,
  type Heavens,
  type Vec,
} from '../sim/sky';
import { hash, hash01 } from '../sim/rng';
import type { MapConfig } from '../sim/terrain';

type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
export interface DomeFigure {
  id: number;
  name: string;
  gloss: string;
  lines: [number, number][];
}
export interface Dome {
  cfg: MapConfig;
  /** Whole year of the world, and the share of it that has passed. */ year: number;
  season: number;
  /** Time of night in turns: 0 is midnight, -0.25 is six hours before it on Earth. */ night: number;
  lat: number;
  figures: DomeFigure[];
  moons: string[];
  wanderers: string[];
  band: string;
  pick: number;
  names: boolean;
  /** Middle of the view in dome units, and how close it is. */ x: number;
  y: number;
  zoom: number;
  /** Seconds, for things that breathe. */ now: number;
  /** Changes the hills on the horizon from people to people. */ seed: number;
}
/** A place on the dome: -1 to 1 across, and how high it stands (1 is the zenith, 0 the horizon). */
type Spot = [number, number, number];
export class Look {
  private z: Vec;
  private n: Vec;
  private e: Vec;
  constructor(d: Pick<Dome, 'year' | 'season' | 'night' | 'lat'>, h: Heavens) {
    const sun = onPath(h, sunAt(d.season));
    const over = raOf(sun) + 0.5 + d.night;
    this.z = place(over, d.lat);
    this.n = place(over + (d.lat >= 0 ? 0.5 : 0), 90 - Math.abs(d.lat));
    if (d.lat < 0) this.n = place(over, 90 + d.lat);
    const { z, n } = this;
    this.e = [n[1] * z[2] - n[2] * z[1], n[2] * z[0] - n[0] * z[2], n[0] * z[1] - n[1] * z[0]];
  }
  at(v: Vec): Spot {
    const up = dot(v, this.z);
    const k = 1 / (1 + Math.max(-0.96, up));
    return [-dot(v, this.e) * k, -dot(v, this.n) * k, up];
  }
}
const css = (c: number, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
const mix = (a: number, b: number, t: number) => {
  const q = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s;
  return q(16) | q(8) | q(0);
};

/** The dust of the band and the thousands of faint stars. Worked out once for each sky. */
interface Dust {
  key: string;
  points: { v: Vec; r: number; a: number; c: number }[];
  puffs: { v: Vec; r: number; a: number }[];
}
let dust: Dust | null = null;
function dustOf(h: Heavens): Dust {
  if (dust?.key === h.key) return dust;
  const { pole, heart } = h.band;
  const s = hash(h.key.length, h.key.charCodeAt(h.key.length >> 1), 5);
  const third: Vec = [
    pole[1] * heart[2] - pole[2] * heart[1],
    pole[2] * heart[0] - pole[0] * heart[2],
    pole[0] * heart[1] - pole[1] * heart[0],
  ];
  const on = (along: number, off: number): Vec => {
    const [c, q] = [Math.cos(off), Math.sin(off)];
    const [x, y] = [Math.cos(along) * c, Math.sin(along) * c];
    return [0, 1, 2].map(i => heart[i] * x + third[i] * y + pole[i] * q) as Vec;
  };
  const bump = (i: number, k: number) => hash01(s, i, k) + hash01(s, i, k + 1) + hash01(s, i, k + 2) - 1.5;
  // Lumps and dark lanes, as a slow wave along the band.
  const lane = (a: number) => 0.055 * Math.sin(a * 2 + s) + 0.03 * Math.sin(a * 5 + 1);
  const points: Dust['points'] = [];
  for (let i = 0; i < 2600; i++) {
    const band = i % 5 !== 0;
    const along = hash01(s, i, 1) * TAU;
    const near = 0.5 + 0.5 * Math.cos(along);
    if (band && hash01(s, i, 2) > 0.35 + 0.65 * near) continue;
    const off = band ? bump(i, 3) * (0.14 + 0.09 * near) : Math.asin(hash01(s, i, 3) * 2 - 1);
    const gap = Math.abs(off - lane(along)) / 0.03;
    if (band && near > 0.25 && gap < 1 && hash01(s, i, 9) > gap * 0.6) continue;
    const f = hash01(s, i, 7);
    points.push({
      v: on(along, off),
      r: 0.35 + f * f * 0.65,
      a: 0.18 + f * 0.42,
      c: mix(h.band.color, hash01(s, i, 8) > 0.6 ? 0xffe2c0 : 0xc8d8ff, 0.5),
    });
  }
  const puffs: Dust['puffs'] = [];
  for (let i = 0; i < 260; i++) {
    const along = (i / 260) * TAU + hash01(s, i, 21) * 0.05;
    const near = 0.5 + 0.5 * Math.cos(along);
    const side = i % 2 ? 1 : -1;
    const off = lane(along) + side * (0.05 + 0.05 * near + hash01(s, i, 22) * 0.06);
    puffs.push({
      v: on(along, off),
      r: 0.07 + 0.09 * near * hash01(s, i, 23) + 0.05 * hash01(s, i, 24),
      a: h.band.strength * (0.035 + 0.085 * near * near) * (0.5 + hash01(s, i, 25)),
    });
  }
  return (dust = { key: h.key, points, puffs });
}
/** A soft round glow, kept as a small picture because it is drawn hundreds of times. */
const glows = new Map<number, HTMLCanvasElement>();
function glow(c: number): HTMLCanvasElement {
  let o = glows.get(c);
  if (!o) {
    if (glows.size > 400) glows.clear();
    o = document.createElement('canvas');
    o.width = o.height = 64;
    const g = o.getContext('2d')!;
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, css(c, 1));
    r.addColorStop(0.18, css(c, 0.5));
    r.addColorStop(0.45, css(c, 0.14));
    r.addColorStop(1, css(c, 0));
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    glows.set(c, o);
  }
  return o;
}

export interface Hit {
  x: number;
  y: number;
  r: number;
  fig: number;
}
interface Place {
  R: number;
  X: (s: Spot) => number;
  Y: (s: Spot) => number;
}
export const DOME_FONT = "'Alegreya Variable', Georgia, serif";

/** Draws the whole sky into a square and returns what can be pressed. */
export function drawDome(g: G, size: number, d: Dome): Hit[] {
  const h = heavensOf(d.cfg);
  const look = new Look(d, h);
  const t = d.year + d.season;
  const mid = size / 2;
  const R = (size / 2 - 23) * d.zoom;
  const p: Place = { R, X: s => mid + (s[0] - d.x) * R, Y: s => mid + (s[1] - d.y) * R };
  const sunSpot = look.at(onPath(h, sunAt(t)));
  // 0 in full night, 1 in full day. Stars go out in between, the faint ones first.
  const light = Math.min(1, Math.max(0, (sunSpot[2] + 0.26) / 0.34));
  g.clearRect(0, 0, size, size);
  g.save();
  g.beginPath();
  g.arc(p.X([0, 0, 1]), p.Y([0, 0, 1]), R, 0, TAU);
  g.clip();
  backdrop(g, size, p, h, sunSpot, light);
  const dark = 1 - light;
  if (dark > 0.02) {
    faint(g, size, p, h, look, dark);
    oddThings(g, p, h, look, dark, d.now, true);
    sunRoad(g, p, h, look, dark);
  }
  const hits = figures(g, size, p, h, look, d, Math.max(0.14, dark));
  if (dark > 0.02) {
    brightStars(g, p, h, look, dark, d);
    oddThings(g, p, h, look, dark, d.now, false);
    visitors(g, p, h, look, d, dark);
  }
  movers(g, p, h, look, d, sunSpot, dark);
  hills(g, p, d, light);
  g.restore();
  rim(g, size, p, d);
  return hits;
}
function backdrop(g: G, size: number, p: Place, h: Heavens, sun: Spot, light: number) {
  const cx = p.X([0, 0, 1]);
  const cy = p.Y([0, 0, 1]);
  const night = g.createRadialGradient(cx, cy, 0, cx, cy, p.R);
  night.addColorStop(0, css(mix(0x081520, 0x5f9fc0, light)));
  night.addColorStop(0.65, css(mix(0x0c1f2d, 0x86b9cc, light)));
  night.addColorStop(1, css(mix(0x1a3a49, 0xc4dcdc, light)));
  g.fillStyle = night;
  g.fillRect(0, 0, size, size);
  // Dusk and dawn colour the side of the sky where the sun has gone down.
  const dusk = 1 - Math.min(1, Math.abs(sun[2] + 0.06) / 0.3);
  if (dusk > 0) {
    const l = Math.hypot(sun[0], sun[1]) || 1;
    const k = Math.min(1.02, l) / l;
    const x = p.X([sun[0] * k, sun[1] * k, 0]);
    const y = p.Y([sun[0] * k, sun[1] * k, 0]);
    const q = g.createRadialGradient(x, y, 0, x, y, p.R * 1.15);
    q.addColorStop(0, css(mix(h.sun, 0xff9a5a, 0.55), 0.75 * dusk));
    q.addColorStop(0.22, css(0xd86a5a, 0.42 * dusk));
    q.addColorStop(0.55, css(0x7a5a8a, 0.2 * dusk));
    q.addColorStop(1, css(0x7a5a8a, 0));
    g.fillStyle = q;
    g.fillRect(0, 0, size, size);
  }
}
function faint(g: G, size: number, p: Place, h: Heavens, look: Look, dark: number) {
  const o = dustOf(h);
  g.globalCompositeOperation = 'lighter';
  const soft = glow(h.band.color);
  for (const q of o.puffs) {
    const s = look.at(q.v);
    if (s[2] < -0.1) continue;
    const r = (q.r * p.R * 2.1) / (1 + s[2]);
    g.globalAlpha = q.a * dark * dark;
    g.drawImage(soft, p.X(s) - r, p.Y(s) - r, r * 2, r * 2);
  }
  for (const c of h.clouds) {
    const s = look.at(c.v);
    if (s[2] < 0) continue;
    const r = ((c.r * Math.PI) / 180) * p.R * 2.2;
    g.globalAlpha = 0.5 * dark;
    const im = glow(c.color);
    g.drawImage(im, p.X(s) - r, p.Y(s) - r, r * 2, r * 2);
    g.globalAlpha = 0.3 * dark;
    g.drawImage(im, p.X(s) - r * 0.3, p.Y(s) - r * 0.9, r * 1.5, r * 1.3);
  }
  g.globalCompositeOperation = 'source-over';
  const k = Math.min(1.6, size / 620) * Math.sqrt(p.R / (size / 2));
  for (const q of o.points) {
    const s = look.at(q.v);
    if (s[2] < 0) continue;
    g.globalAlpha = q.a * dark * dark * Math.min(1, s[2] * 5);
    g.fillStyle = css(q.c);
    const r = q.r * k * 1.5;
    g.fillRect(p.X(s) - r / 2, p.Y(s) - r / 2, r, r);
  }
  g.globalAlpha = 1;
}
/** The path of the sun, as a row of fine dots. */
function sunRoad(g: G, p: Place, h: Heavens, look: Look, dark: number) {
  g.fillStyle = css(0xe9c46a, 0.38 * dark);
  for (let i = 0; i < 180; i++) {
    const s = look.at(onPath(h, i / 180));
    if (s[2] < 0) continue;
    g.beginPath();
    g.arc(p.X(s), p.Y(s), i % 15 ? 0.8 : 1.7, 0, TAU);
    g.fill();
  }
}
const sizeOf = (mag: number) => Math.max(0.75, 3.5 - mag * 0.78);
function brightStars(g: G, p: Place, h: Heavens, look: Look, dark: number, d: Dome) {
  const k = Math.min(1.25, Math.max(0.72, p.R / 300 / Math.sqrt(d.zoom))) * Math.sqrt(d.zoom);
  h.stars.forEach((o, i) => {
    const s = look.at(o.v);
    if (s[2] < 0) return;
    // Low stars flicker and redden, as they do.
    const low = Math.min(1, s[2] * 6);
    const beat = o.mag < 1.6 ? 1 + 0.06 * Math.sin(d.now * 3 + i * 1.7) : 1;
    const seen = Math.min(1, dark * 2.2 - Math.max(0, o.mag) * (1 - dark) * 0.6);
    if (seen <= 0) return;
    const x = p.X(s);
    const y = p.Y(s);
    const r = sizeOf(o.mag) * k * beat;
    const c = low < 1 ? mix(0xff9a60, o.color, low) : o.color;
    g.globalAlpha = seen * (0.35 + 0.65 * low);
    const q = r * (o.mag < 1.6 ? 5.2 : 3.6);
    g.drawImage(glow(c), x - q, y - q, q * 2, q * 2);
    g.fillStyle = css(mix(c, 0xffffff, 0.65));
    g.beginPath();
    g.arc(x, y, r * 0.62, 0, TAU);
    g.fill();
    if (o.mag < 0.9) {
      g.strokeStyle = css(c, 0.5);
      g.lineWidth = 0.7;
      g.beginPath();
      for (const [a, b] of [
        [1, 0],
        [0, 1],
      ]) {
        g.moveTo(x - a * r * 3.4, y - b * r * 3.4);
        g.lineTo(x + a * r * 3.4, y + b * r * 3.4);
      }
      g.stroke();
    }
  });
  g.globalAlpha = 1;
}
/** Lines stop short of the stars they join, as in old printed atlases. */
function figures(g: G, size: number, p: Place, h: Heavens, look: Look, d: Dome, seen: number): Hit[] {
  const hits: Hit[] = [];
  const boxes: [number, number, number, number][] = [];
  const order = [...d.figures].sort((a, b) => +(b.id === d.pick) - +(a.id === d.pick));
  for (const f of order) {
    const on = f.id === d.pick;
    const other = d.pick >= 0 && !on;
    g.strokeStyle = on ? css(0xf2c14e, 0.95 * seen) : css(0xa9d3d2, (other ? 0.26 : 0.5) * seen);
    g.lineWidth = on ? 1.9 : 1.15;
    let n = 0;
    let sx = 0;
    let sy = 0;
    let top = 1e9;
    let bottom = -1e9;
    let far = 0;
    const at: [number, number][] = [];
    g.beginPath();
    for (const [a, b] of f.lines) {
      const u = look.at(h.stars[a].v);
      const v = look.at(h.stars[b].v);
      if (u[2] < 0.02 && v[2] < 0.02) continue;
      const [x0, y0, x1, y1] = [p.X(u), p.Y(u), p.X(v), p.Y(v)];
      const l = Math.hypot(x1 - x0, y1 - y0) || 1;
      const ga = Math.min(l * 0.3, 4 + sizeOf(h.stars[a].mag) * 1.7);
      const gb = Math.min(l * 0.3, 4 + sizeOf(h.stars[b].mag) * 1.7);
      g.moveTo(x0 + ((x1 - x0) * ga) / l, y0 + ((y1 - y0) * ga) / l);
      g.lineTo(x1 - ((x1 - x0) * gb) / l, y1 - ((y1 - y0) * gb) / l);
      for (const [x, y] of [
        [x0, y0],
        [x1, y1],
      ]) {
        at.push([x, y]);
        sx += x;
        sy += y;
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
        n++;
      }
    }
    g.stroke();
    if (n < 4) continue;
    const x = sx / n;
    const y = sy / n;
    for (const [q, r] of at) far = Math.max(far, Math.hypot(q - x, r - y));
    if (x < 0 || y < 0 || x > size || y > size) continue;
    hits.push({ x, y, r: Math.max(18, far * 0.9), fig: f.id });
    if (d.names || on) label(g, size, f, on, other, x, top, bottom, seen, boxes);
  }
  return hits;
}
function label(
  g: G,
  size: number,
  f: DomeFigure,
  on: boolean,
  other: boolean,
  x: number,
  top: number,
  bottom: number,
  seen: number,
  boxes: [number, number, number, number][],
) {
  const s = on ? 17 : size < 460 ? 11.5 : 13;
  g.font = `italic ${on ? 700 : 500} ${s}px ${DOME_FONT}`;
  const wide = g.measureText(f.name).width;
  const cx = Math.min(size - wide / 2 - 8, Math.max(wide / 2 + 8, x));
  for (const y of [bottom + s + 5, top - 9, bottom + s * 2 + 6]) {
    const b: [number, number, number, number] = [cx - wide / 2 - 3, y - s, cx + wide / 2 + 3, y + 4];
    if (boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) && !on) continue;
    boxes.push(b);
    g.textAlign = 'center';
    g.lineWidth = 3;
    g.lineJoin = 'round';
    g.strokeStyle = css(0x0a1a26, 0.6 * seen);
    g.strokeText(f.name, cx, y);
    g.fillStyle = on ? css(0xffdf8e, Math.max(0.5, seen)) : css(0xd4e6e2, (other ? 0.4 : 0.85) * seen);
    g.fillText(f.name, cx, y);
    return;
  }
}
/** Sun, moons and wandering stars. */
function movers(g: G, p: Place, h: Heavens, look: Look, d: Dome, sun: Spot, dark: number) {
  const t = d.year + d.season;
  const k = Math.min(1.2, Math.max(0.75, p.R / 300));
  if (sun[2] > -0.05) {
    for (let i = 0; i < h.suns; i++) {
      const s = i ? look.at(onPath(h, sunAt(t) + 0.018 * Math.cos(t * 40), 5 * Math.sin(t * 40))) : sun;
      const r = (i ? 34 : 60) * k;
      const c = i ? mix(h.sun, 0xff7a4a, 0.5) : h.sun;
      g.drawImage(glow(c), p.X(s) - r, p.Y(s) - r, r * 2, r * 2);
      g.fillStyle = css(mix(c, 0xffffff, 0.6));
      g.beginPath();
      g.arc(p.X(s), p.Y(s), (i ? 6 : 11) * k, 0, TAU);
      g.fill();
    }
  }
  h.wanderers.forEach((w, i) => {
    const s = look.at(wandererAt(h, w, t));
    if (s[2] < 0 || dark < 0.2) return;
    const x = p.X(s);
    const y = p.Y(s);
    const r = Math.max(2, 3.6 - w.mag * 0.35) * k;
    g.globalAlpha = dark;
    g.drawImage(glow(w.color), x - r * 4, y - r * 4, r * 8, r * 8);
    g.fillStyle = css(mix(w.color, 0xffffff, 0.35));
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    if (w.ring) {
      g.strokeStyle = css(w.color, 0.8);
      g.lineWidth = 1;
      g.beginPath();
      g.ellipse(x, y, r * 2, r * 0.7, -0.4, 0, TAU);
      g.stroke();
    }
    if (d.names && d.pick < 0) tag(g, d.wanderers[i], x + r + 5, y + 4, w.color, 0.9 * dark);
    g.globalAlpha = 1;
  });
  h.moons.forEach((m, i) => {
    const s = look.at(moonAt(h, m, t));
    if (s[2] < -0.02) return;
    const r = (6 + 6 * Math.min(1.5, m.size)) * k;
    moon(g, p.X(s), p.Y(s), r, phaseOf(h, m, t), m.color, tiltTo(p, s, sun), 1 - dark * 0.0, dark);
    if (d.names && d.pick < 0) tag(g, d.moons[i], p.X(s) + r + 5, p.Y(s) + 4, m.color, 0.9);
  });
}
function tag(g: G, s: string | undefined, x: number, y: number, c: number, a: number) {
  if (!s) return;
  g.font = `600 12.5px ${DOME_FONT}`;
  g.textAlign = 'left';
  g.lineWidth = 3;
  g.strokeStyle = css(0x0a1a26, 0.6 * a);
  g.strokeText(s, x, y);
  g.fillStyle = css(mix(c, 0xffffff, 0.35), a);
  g.fillText(s, x, y);
}
/** The lit side of a moon faces the sun. */
const tiltTo = (p: Place, s: Spot, sun: Spot) => Math.atan2(p.Y(sun) - p.Y(s), p.X(sun) - p.X(s));
/** A moon with its phase. `turn` is the direction of the light. */
export function moon(
  g: G,
  x: number,
  y: number,
  r: number,
  phase: number,
  color: number,
  turn: number,
  alpha = 1,
  shine = 1,
) {
  const lit = (1 - Math.cos(phase * TAU)) / 2;
  g.save();
  g.translate(x, y);
  g.globalAlpha = alpha * (0.25 + 0.5 * lit) * shine;
  g.drawImage(glow(color), -r * 3.4, -r * 3.4, r * 6.8, r * 6.8);
  g.globalAlpha = alpha;
  g.rotate(turn);
  g.fillStyle = css(mix(0x1b2f3c, color, 0.14));
  g.beginPath();
  g.arc(0, 0, r, 0, TAU);
  g.fill();
  // Light comes along the x axis. The edge of the shadow is half an ellipse.
  const edge = Math.cos(phase * TAU) * r;
  g.fillStyle = css(mix(color, 0xffffff, 0.25));
  g.beginPath();
  g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  g.ellipse(0, 0, Math.abs(edge), r, 0, Math.PI / 2, -Math.PI / 2, edge > 0);
  g.fill();
  g.clip();
  g.fillStyle = css(mix(color, 0x3a4a55, 0.5), 0.35);
  for (const [a, b, q] of [
    [0.2, -0.35, 0.28],
    [0.45, 0.2, 0.2],
    [-0.15, 0.3, 0.3],
    [-0.4, -0.25, 0.2],
  ]) {
    g.beginPath();
    g.arc(a * r, b * r, q * r, 0, TAU);
    g.fill();
  }
  g.restore();
}
/** Comets and new stars of this year. */
function visitors(g: G, p: Place, h: Heavens, look: Look, d: Dome, dark: number) {
  const t = d.year + d.season;
  for (const q of sightsIn(h, d.cfg.seed, d.year)) {
    if (q.kind === 'guest') {
      const age = d.season - q.day / h.year;
      const s = look.at(q.v);
      if (age < 0 || age > 0.35 || s[2] < 0) continue;
      const r = 26 * (1 - age * 2);
      g.globalAlpha = dark;
      g.drawImage(glow(0xeef2ff), p.X(s) - r, p.Y(s) - r, r * 2, r * 2);
      g.globalAlpha = 1;
      tag(g, 'A new star', p.X(s) + 10, p.Y(s) + 4, 0xeef2ff, dark);
    } else if (q.kind === 'comet') {
      const age = (d.season - q.day / h.year) / 0.16;
      if (Math.abs(age) > 1) continue;
      const comet = h.comets[q.id];
      if (comet && visit(comet, d.year) < 0) continue;
      const c = comet?.color ?? 0xd8e6ff;
      const away = 0.11 + 0.06 * Math.abs(age);
      const s = look.at(onPath(h, sunAt(t) + (age < 0 ? away : -away), 24));
      const tip = look.at(onPath(h, sunAt(t) + (age < 0 ? away : -away) * 1.9, 34));
      if (s[2] < 0) continue;
      const power = q.bright * (1 - Math.abs(age) * 0.6) * dark;
      const [x, y, ex, ey] = [p.X(s), p.Y(s), p.X(tip), p.Y(tip)];
      const l = Math.hypot(ex - x, ey - y) || 1;
      for (let i = 0; i < 26; i++) {
        const w = i / 26;
        const r = 5 + w * 22;
        g.globalAlpha = power * 0.3 * (1 - w);
        g.drawImage(glow(c), x + (ex - x) * w - r, y + (ey - y) * w - r + (w * w * l) / 9, r * 2, r * 2);
      }
      g.globalAlpha = Math.min(1, power + 0.3);
      g.drawImage(glow(0xffffff), x - 13, y - 13, 26, 26);
      g.globalAlpha = 1;
      tag(g, 'A comet', x + 12, y + 14, c, dark);
    }
  }
}
/** What only some worlds have. */
function oddThings(g: G, p: Place, h: Heavens, look: Look, dark: number, now: number, back: boolean) {
  for (const o of h.odd) {
    const s = look.at(o.v);
    const x = p.X(s);
    const y = p.Y(s);
    if (o.kind === 'ring' && back) {
      for (let k = -4; k <= 4; k++) {
        g.strokeStyle = css(k % 3 ? 0xdfe6ea : 0x9fb3bd, (0.2 - Math.abs(k) * 0.028) * (0.4 + 0.6 * dark));
        g.lineWidth = p.R * 0.012;
        circle(g, p, look, a => place(a, k * 0.75));
      }
    } else if (o.kind === 'thread' && back) {
      g.strokeStyle = css(0xb79bff, 0.55 * dark);
      g.lineWidth = 1.1;
      const lean = 40 + 45 * Math.abs(decOf(o.v) / 90);
      circle(g, p, look, a => place(a, lean * Math.sin(a * TAU + o.v[0] * 3)));
    } else if (s[2] < 0) continue;
    else if (o.kind === 'hole' && !back) {
      const r = p.R * 0.075;
      const q = g.createRadialGradient(x, y, r * 0.86, x, y, r * 1.25);
      q.addColorStop(0, css(0x03060a, dark));
      q.addColorStop(0.35, css(0x8d7bd0, 0.4 * dark));
      q.addColorStop(1, css(0x8d7bd0, 0));
      g.fillStyle = q;
      g.beginPath();
      g.arc(x, y, r * 1.25, 0, TAU);
      g.fill();
      g.fillStyle = css(0x03060a, dark);
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    } else if (!back && (o.kind === 'ember' || o.kind === 'twin')) {
      const pair = o.kind === 'twin' ? [-1, 1] : [0];
      for (const q of pair) {
        const a = now * 0.4;
        const r = 17 + 6 * Math.sin(now * 0.9 + q);
        const [u, v] = [x + q * 7 * Math.cos(a), y + q * 7 * Math.sin(a)];
        g.globalAlpha = dark;
        g.drawImage(glow(0xb48cff), u - r, v - r, r * 2, r * 2);
        g.globalAlpha = 1;
      }
    }
  }
}
function circle(g: G, p: Place, look: Look, f: (a: number) => Vec) {
  let pen = false;
  g.beginPath();
  for (let i = 0; i <= 150; i++) {
    const s = look.at(f(i / 150));
    if (s[2] < -0.05) pen = false;
    else if (pen) g.lineTo(p.X(s), p.Y(s));
    else {
      g.moveTo(p.X(s), p.Y(s));
      pen = true;
    }
  }
  g.stroke();
}
/** The land one lies on, as a dark edge round the sky. */
function hills(g: G, p: Place, d: Dome, light: number) {
  const cx = p.X([0, 0, 1]);
  const cy = p.Y([0, 0, 1]);
  const s = hash01(d.seed, 1) * 40;
  for (const [deep, tint, k] of [
    [0.052, 0x14303a, 1],
    [0.03, 0x0b1e27, 2.3],
  ] as const) {
    g.fillStyle = css(mix(tint, 0x5e8a86, light * 0.8));
    g.beginPath();
    g.arc(cx, cy, p.R + 2, 0, TAU);
    for (let i = 360; i >= 0; i--) {
      const a = (i / 360) * TAU;
      const up =
        0.5 +
        0.26 * Math.sin(a * 3 + s * k) +
        0.16 * Math.sin(a * 7 * k + s) +
        0.09 * Math.sin(a * 19 + s * 3) +
        0.05 * Math.sin(a * 41 + s);
      const r = p.R * (1 - deep * Math.max(0.12, up));
      if (i === 360) g.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
      else g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    g.closePath();
    g.fill('evenodd');
  }
}
/** A printed ring with fine marks and the four directions. */
function rim(g: G, size: number, p: Place, d: Dome) {
  const cx = p.X([0, 0, 1]);
  const cy = p.Y([0, 0, 1]);
  g.strokeStyle = '#16313b';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(cx, cy, p.R + 1, 0, TAU);
  g.stroke();
  if (d.zoom > 1.02) return;
  g.lineWidth = 0.8;
  g.beginPath();
  g.arc(cx, cy, p.R + 20, 0, TAU);
  g.stroke();
  g.beginPath();
  for (let i = 0; i < 72; i++) {
    if (i % 18 === 0) continue;
    const a = (i / 72) * TAU;
    const l = i % 6 ? 4 : 8;
    g.moveTo(cx + (p.R + 2) * Math.cos(a), cy + (p.R + 2) * Math.sin(a));
    g.lineTo(cx + (p.R + 2 + l) * Math.cos(a), cy + (p.R + 2 + l) * Math.sin(a));
  }
  g.stroke();
  g.fillStyle = '#16313b';
  g.font = `700 15px ${DOME_FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [s, x, y] of [
    ['N', 0, -1],
    ['S', 0, 1],
    ['E', -1, 0],
    ['W', 1, 0],
  ] as const) {
    g.fillText(s, cx + x * (p.R + 11), cy + y * (p.R + 11) + 1);
  }
  g.textBaseline = 'alphabetic';
  void size;
}
/** Where the pole of the sky stands on the dome, around which everything turns. */
export function poleSpot(lat: number): [number, number] {
  const up = (Math.abs(lat) * Math.PI) / 180;
  const r = Math.cos(up) / (1 + Math.sin(up));
  return [0, lat >= 0 ? -r : r];
}
/** Middle of a figure on the dome, for looking closer. */
export function spotOf(
  d: Pick<Dome, 'cfg' | 'year' | 'season' | 'night' | 'lat'>,
  lines: [number, number][],
): Spot {
  const h = heavensOf(d.cfg);
  const look = new Look(d, h);
  let [x, y, z, n] = [0, 0, 0, 0];
  for (const l of lines) {
    for (const i of l) {
      const s = look.at(h.stars[i].v);
      x += s[0];
      y += s[1];
      z += s[2];
      n++;
    }
  }
  return [x / n, y / n, z / n];
}
