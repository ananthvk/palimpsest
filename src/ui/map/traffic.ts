// Everything that travels: goods on the trade routes, aircraft, satellites, townsfolk, settlers and armies. Each one has a
// name that lasts, so that it can be pressed and followed.
import { PAGE } from '../../words/pages';
import { E } from '../engine';
import { things, type Scene, type Thing } from '../layers';
import { isPicked } from './pick';
import { CALLED, pulled, fig, handedDown, turned, vessel, type FigName } from '../../render/folk';
import { drawHosts, musters, type Host } from '../../render/armies';
import { css } from '../../render/paint';
import { MOST_TRAVELLERS, routeRef } from '../../game/refs';
import { eastOf, unrolled } from '../../sim/around';
import { cellAt, type StaticMap } from '../../sim/terrain';
import type { CityV, Frame } from '../../protocol';

/** How busy the roads look. None of this touches the simulation. */
export const TRAFFIC = {
  /** Milliseconds to cross one province. */ pace: 700,
  /** Provinces of route for each further traveller. */ apart: 14,
  /** Zoom from which carts and ships show, and people on foot. */ from: 6,
  onFoot: 11,
  /** A flight must be at least this many provinces, and takes this long for each. */ flight: 9,
  wing: 210,
  /** Years a new town still has settlers arriving. */ settling: 12,
  /** Milliseconds to fade in or out. */ fade: 350,
};
type Route = Frame['routes'][number];
const tagP = (id: number) => `[[p${id}|${E.polName(id)}]]`;
const tagT = (c: CityV) => `[[t${c.id}|${E.cityName(c)}]]`;
const colorOf = (pol: number) => css(E.pols.get(pol)?.color ?? 0x5f93a3);
const cityAt = (id: number) => E.cities.get(id);

const runs = new WeakMap<number[], number[]>();
/** How far east each step of a route lies, going on past the seam where the route does. */
function eastward(m: StaticMap, path: number[]): number[] {
  let l = runs.get(path);
  if (!l) runs.set(path, (l = unrolled(m, path)));
  return l;
}
/** The road as it is drawn: straight to the middle of each step, rounded at every place. */
function trace(s: Scene, path: number[]) {
  const { g, m, X, Y } = s;
  const k = path.length;
  const ex = eastward(m, path);
  g.beginPath();
  g.moveTo(X(ex[0]), Y(m.sy[path[0]]));
  for (let i = 1; i < k - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    g.quadraticCurveTo(X(ex[i]), Y(m.sy[a]), X((ex[i] + ex[i + 1]) / 2), Y((m.sy[a] + m.sy[b]) / 2));
  }
  g.lineTo(X(ex[k - 1]), Y(m.sy[path[k - 1]]));
}
/** A place on that same curve. `f` runs from 0 to the number of steps. Also which way it leads. */
function along(m: StaticMap, path: number[], f: number): [number, number, number, number] {
  const last = path.length - 1;
  const i = Math.max(0, Math.min(last, Math.round(f)));
  const u = f - i + 0.5; // 0 at the middle of the step before, 1 at the middle of the step after
  const ex = eastward(m, path);
  const [px, py] = [ex[i], m.sy[path[i]]];
  const before = Math.max(0, i - 1);
  const after = Math.min(last, i + 1);
  const [ax, ay] = [(px + ex[before]) / 2, (py + m.sy[path[before]]) / 2];
  const [bx, by] = [(px + ex[after]) / 2, (py + m.sy[path[after]]) / 2];
  const v = 1 - u;
  return [
    v * v * ax + 2 * u * v * px + u * u * bx,
    v * v * ay + 2 * u * v * py + u * u * by,
    v * (px - ax) + u * (bx - px),
    v * (py - ay) + u * (by - py),
  ];
}
export function routeLines(s: Scene) {
  const { g } = s;
  for (const r of E.f!.routes) {
    if (r.path.length < 2) continue;
    trace(s, r.path);
    g.strokeStyle = r.sea ? 'rgba(14,52,86,.85)' : 'rgba(110,62,24,.6)';
    g.lineWidth = Math.min(3, 0.8 + r.v * 0.25);
    g.setLineDash(r.sea ? [4, 5] : [6, 4]);
    g.stroke();
  }
  g.setLineDash([]);
}
/** Paving with nobody on it. It fades as the grass comes up. */
export function oldRoads(s: Scene) {
  const { g } = s;
  const w = Math.min(2.6, 0.9 + s.cam.z * 0.07);
  g.setLineDash([w * 2.2, w * 1.9]);
  for (const r of E.f!.roads!) {
    const on = 0.85 * (1 - (E.f!.year - r.used) / 760);
    trace(s, r.path);
    g.strokeStyle = `rgba(52,44,34,${on * 0.5})`;
    g.lineWidth = w + 1.4;
    g.stroke();
    g.strokeStyle = `rgba(238,230,208,${on})`;
    g.lineWidth = w;
    g.stroke();
  }
  g.setLineDash([]);
}

/** How far each traveller has faded in. Only for the eye. */
const shown = new Map<string, number>();
let before = 0;
let step = 0;
function visible(id: string, want: boolean, calm: boolean): number {
  const was = shown.get(id) ?? 0;
  const v = calm ? +want : Math.max(0, Math.min(1, was + (want ? step : -step)));
  if (v) shown.set(id, v);
  else shown.delete(id);
  return v;
}
const inside = (s: Scene, x: number, y: number, by = 34) =>
  x > -by && y > -by && x < s.W + by && y < s.H + by;
let sorted: { f: Frame | null; r: Route[] } = { f: null, r: [] };
/** Greater trade first, so that when roads are full the lesser carts are the ones left out. */
function byWorth(f: Frame): Route[] {
  if (sorted.f !== f) sorted = { f, r: f.routes.filter(r => r.path.length > 1).sort((a, b) => b.v - a.v) };
  return sorted.r;
}
/** A coarse grid of who already travels where, so that trunk roads do not clog. */
class Lanes {
  private taken = new Set<number>();
  constructor(private room: number) {}
  claim(x: number, y: number): boolean {
    const c = Math.floor(x / this.room);
    const r = Math.floor(y / this.room);
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) if (this.taken.has((r + j) * 4096 + c + i)) return false;
    }
    this.taken.add(r * 4096 + c);
    return true;
  }
}
/** Carts, pack trains, ships and trains, there and back again. */
export function traders(s: Scene) {
  const { m, cam, now, calm } = s;
  // The same moment may be drawn more than once, on either side of the seam.
  if (now !== before) step = Math.min(1, (now - before) / TRAFFIC.fade);
  before = now;
  const L = E.layers()!;
  const lanes = new Lanes(12 + cam.z * 0.45);
  const best = E.f!.cities.reduce((t, c) => (c.dead ? t : Math.max(t, L.tech[c.cell])), 0);
  for (const r of byWorth(E.f!)) {
    const steps = r.path.length - 1;
    const n = Math.min(MOST_TRAVELLERS, 1 + Math.floor((steps + 1) / TRAFFIC.apart));
    const ends: [number, number] = [r.path[0], r.path[steps]];
    // It belongs to the realm of its home port, whichever way it is going.
    const owner = L.own[ends[0]];
    const tech = handedDown(Math.max(L.tech[ends[0]], L.tech[ends[1]]), best);
    const hauls = cityAt(r.a)?.hauls ?? cityAt(r.b)?.hauls;
    for (let q = 0; q < n; q++) {
      const id = `r${r.a}.${r.b}.${q}`;
      const t = (now / (TRAFFIC.pace * (steps + 1)) + q / n + ends[0] * 0.37) % 2;
      const back = t > 1;
      const f = (back ? 2 - t : t) * steps;
      const [mx, my, dx] = along(m, r.path, f);
      const x = s.X(mx);
      const y = s.Y(my);
      const mine = isPicked(id);
      const on = inside(s, x, y);
      if (!on && !mine) continue;
      const alpha = visible(id, mine || lanes.claim(x, y), calm);
      if (!alpha) continue;
      const cell = r.path[Math.round(f)];
      const biome = m.biome[cell];
      const kind = m.land[cell] ? pulled(tech, biome === 8 || biome === 7, hauls) : vessel(tech);
      const size = Math.min(34, 14 + cam.z * 1.05);
      if (on) {
        s.g.globalAlpha = alpha;
        fig(s.g, kind, Math.floor(now / 260 + q) & 1, colorOf(owner), x, y, size, dx < 0 !== back);
        s.g.globalAlpha = 1;
      }
      things.push(trader(r, q, id, kind, owner, back, [x, y - size * 0.3], size * 0.5, [mx, my]));
    }
  }
}
function trader(
  r: Route,
  q: number,
  id: string,
  kind: FigName,
  owner: number,
  back: boolean,
  [x, y]: [number, number],
  size: number,
  at: [number, number],
): Thing {
  const what = CALLED[kind] ?? 'Traders';
  return {
    id,
    x,
    y,
    r: size,
    at,
    name: owner ? `${what} of ${E.pols.get(owner)?.stem ?? ''}` : what,
    ask: ['route', routeRef(r.a, r.b, q)],
    lines: () => journey(r, back, owner),
    page: owner ? { say: PAGE.itsRealm, sel: { kind: 'polity', id: owner } } : undefined,
  };
}
function journey(r: Route, back: boolean, owner: number): string[] {
  const a = cityAt(back ? r.b : r.a);
  const b = cityAt(back ? r.a : r.b);
  const out: string[] = [];
  if (a && b) out.push(`On the way from ${tagT(a)} to ${tagT(b)}`);
  const home = cityAt(r.a);
  if (home) out.push(owner ? `Home is ${tagT(home)} in ${tagP(owner)}` : `Home is ${tagT(home)}`);
  return out;
}
/** Where both ends know how to fly, long routes also go by air, straight from one town to the other. */
export function aircraft(s: Scene) {
  const { m, cam, now, W, H } = s;
  const L = E.layers()!;
  for (const r of byWorth(E.f!)) {
    if (!r.fly) continue;
    const [a, b] = [cityAt(r.a), cityAt(r.b)];
    if (!a || !b) continue;
    const [ax, ay, by] = [m.sx[a.cell], m.sy[a.cell], m.sy[b.cell]];
    const bx = ax + eastOf(m, b.cell, a.cell);
    const far = Math.hypot(bx - ax, by - ay);
    if (far < TRAFFIC.flight) continue;
    const id = `a${r.a}.${r.b}`;
    const t = (now / (TRAFFIC.wing * far + 2600) + a.id * 0.37) % 2;
    const back = t > 1;
    // Waits a moment on the ground at each end.
    const u = Math.max(0, Math.min(1, (t % 1) * 1.16 - 0.08));
    if (u === 0 || u === 1) continue;
    const f = back ? 1 - u : u;
    const [mx, my] = [ax + (bx - ax) * f, ay + (by - ay) * f];
    const high = Math.min(1, Math.min(f, 1 - f) * 6);
    const x = s.X(mx);
    const y = s.Y(my) - high * 12;
    if (!isPicked(id) && (x < -30 || y < -30 || x > W + 30 || y > H + 30)) continue;
    const turn = Math.atan2(by - ay, bx - ax) + (back ? Math.PI : 0);
    const size = Math.min(34, 17 + cam.z * 0.7) * (0.6 + 0.4 * high);
    const owner = L.own[a.cell];
    const craft = r.lifted ? 'airship' : 'plane';
    s.g.globalAlpha = 0.16 * high;
    turned(s.g, craft, '#16313b', x + 7 * high, y + 20 * high, size * 0.9, turn);
    s.g.globalAlpha = Math.min(1, high * 2);
    turned(s.g, craft, colorOf(owner), x, y, size, turn);
    s.g.globalAlpha = 1;
    things.push(trader(r, MOST_TRAVELLERS, id, craft, owner, back, [x, y], size * 0.5, [mx, my]));
  }
}
/** One slow star for each realm that can put things up there. */
export function satellites(s: Scene) {
  const { m, cam, now } = s;
  for (const q of E.f!.space ?? []) {
    const id = `s${q.pol}`;
    const p = E.pols.get(q.pol);
    if (!p) continue;
    const wide = m.round ? m.w : m.w + 16;
    const lap = 95000 + (q.pol % 7) * 9000;
    const u = (now / lap + q.pol * 0.377) % 1;
    const mx = m.round ? u * wide : u * wide - 8;
    const tilt = m.h * (0.18 + 0.05 * (q.pol % 5));
    const swing = u * Math.PI * 2 + q.pol;
    const my = m.h / 2 + Math.sin(swing) * tilt;
    const x = s.X(mx);
    const y = s.Y(my);
    if (!inside(s, x, y) && !isPicked(id)) continue;
    const kind = q.cities ? 'station' : 'satellite';
    const size = Math.min(36, 20 + cam.z * 0.5);
    const turn = Math.atan2((Math.cos(swing) * tilt * Math.PI * 2) / wide, 1);
    s.g.globalAlpha = 0.14;
    turned(s.g, kind, '#16313b', x + 16, y + 34, size * 0.8, turn);
    s.g.globalAlpha = 1;
    turned(s.g, kind, css(p.color), x, y, size, turn);
    things.push({
      id,
      x,
      y,
      r: size * 0.5,
      at: [mx, my],
      name: q.cities ? `Sky city of ${p.stem}` : `Satellite of ${p.stem}`,
      lines: () => [
        `Sent up by ${tagP(q.pol)}`,
        q.cities
          ? `This realm keeps ${q.cities === 1 ? 'one city' : `${q.cities} cities`} in orbit`
          : 'This realm has learned to fly in space, but nobody lives up there yet',
      ],
      page: { say: PAGE.itsRealm, sel: { kind: 'polity', id: q.pol } },
    });
  }
}
/** Close up, townsfolk walk out to the fields and home again. */
export function errands(s: Scene) {
  const { m, cam, now, calm, X, Y } = s;
  const L = E.layers()!;
  for (const c of E.f!.cities) {
    if (c.dead || !inside(s, X(m.sx[c.cell]), Y(m.sy[c.cell]), 80)) continue;
    const n = Math.min(5, 1 + Math.floor(Math.sqrt(c.pop) / 4));
    const hue = css(E.culs.get(L.cul[c.cell])?.color ?? 0x5f93a3);
    for (let k = 0; k < n; k++) {
      const a = c.cell * 1.7 + k * 2.4;
      const r = 0.9 + ((c.cell * 7 + k * 13) % 10) / 9;
      const tx = m.sx[c.cell] + Math.cos(a) * r * 1.3;
      const ty = m.sy[c.cell] + Math.sin(a) * r;
      if (!m.land[cellAt(m, tx, ty)]) continue;
      let t = calm ? 0.7 : (now / (9000 + r * 3000) + k * 0.31 + c.cell * 0.17) % 2;
      const back = t > 1;
      if (back) t = 2 - t;
      t = Math.min(1, t * 1.15);
      const mx = m.sx[c.cell] + (tx - m.sx[c.cell]) * t;
      const my = m.sy[c.cell] + (ty - m.sy[c.cell]) * t;
      const x = X(mx);
      const y = Y(my);
      const size = Math.min(30, 8 + cam.z * 0.75);
      const stride = calm || t >= 1 ? 0 : Math.floor(now / 220 + k) & 1;
      fig(s.g, back ? 'porter' : 'walker', stride, hue, x, y, size, Math.cos(a) < 0 !== back);
      things.push({
        id: `w${c.id}.${k}`,
        x,
        y: y - size * 0.3,
        r: size * 0.36,
        at: [mx, my],
        name: `Somebody from ${E.cityName(c)}`,
        lines: () =>
          folk(
            c,
            t >= 1 ? 'Busy outside the walls' : back ? 'Carrying things home' : 'Walking out to the fields',
          ),
        page: { say: PAGE.theCity, sel: { kind: 'city', id: c.id } },
      });
    }
  }
}
function folk(c: CityV, doing: string): string[] {
  const L = E.layers()!;
  const p = E.culs.get(L.cul[c.cell]);
  const r = E.rels.get(L.rel[c.cell]);
  const out = [`${doing}. Lives in ${tagT(c)}`];
  if (p) out.push(`Most people there are [[c${p.id}|${p.name}]]`);
  if (r) out.push(`Most of them keep [[r${r.id}|${r.name}]]`);
  return out;
}
/** A town that is only a few years old still has people arriving with all they own. */
export function settlers(s: Scene) {
  const { m, cam, now, calm } = s;
  const L = E.layers()!;
  for (const c of E.f!.cities) {
    const age = E.f!.year - c.founded;
    if (c.dead || age > TRAFFIC.settling || !c.founded) continue;
    const id = `n${c.id}`;
    const from = (c.cell * 2.4) % 6.28;
    const t = calm ? 0.6 : (now / 9000 + c.id * 0.31) % 1;
    const mx = m.sx[c.cell] + Math.cos(from) * 2.6 * (1 - t);
    const my = m.sy[c.cell] + Math.sin(from) * 1.8 * (1 - t);
    const x = s.X(mx);
    const y = s.Y(my);
    if (!inside(s, x, y) && !isPicked(id)) continue;
    if (!m.land[cellAt(m, mx, my)]) continue;
    const size = Math.min(32, 13 + cam.z * 0.9);
    const p = E.culs.get(L.cul[c.cell]);
    const left = Math.cos(from) > 0;
    const stride = Math.floor(now / 240) & 1;
    s.g.globalAlpha = Math.min(1, t * 5, (1 - t) * 5);
    fig(s.g, 'cart', stride, css(p?.color ?? 0x5f93a3), x, y, size, left);
    fig(
      s.g,
      'porter',
      1 - stride,
      css(p?.color ?? 0x5f93a3),
      x + (left ? 1 : -1) * size * 0.7,
      y,
      size * 0.8,
      left,
    );
    s.g.globalAlpha = 1;
    things.push({
      id,
      x,
      y: y - size * 0.3,
      r: size * 0.6,
      at: [mx, my],
      name: `Settlers of ${E.cityName(c)}`,
      lines: () => [
        `${tagT(c)} was founded ${age < 1 ? 'this year' : age === 1 ? 'a year ago' : `${age} years ago`}`,
        ...(p ? [`They are [[c${p.id}|${p.name}]]`] : []),
        ...(c.gloss ? [`They called the place ${c.gloss}`] : []),
      ],
      page: { say: PAGE.theCity, sel: { kind: 'city', id: c.id } },
    });
  }
}
/** Armies of the realms at war, each walking to the nearest of its fights. */
export function armies(s: Scene) {
  const { g, m, cam, W, H, now, calm } = s;
  musters(m, E.f!.year, E.f!.clash, id => E.pols.get(id), now, E.layers()!.tech);
  drawHosts(g, cam, W, H, now, E.speed < 1.5, calm, (id, h, x, y) => things.push(army(id, h, x, y)));
}
function army(id: number, h: Host, x: number, y: number): Thing {
  const p = E.pols.get(id);
  return {
    id: `m${id}`,
    x,
    y: y - 8,
    r: 17,
    at: [h.x, h.y],
    name: `Army of ${p?.stem ?? 'nobody'}`,
    ask: ['host', id],
    lines: () => [
      `${h.side < 0 ? 'Attacks' : 'Defends against'} ${tagP(h.foe)}`,
      ...(E.f!.clash.length ? [`${fights(id)} this year`] : []),
    ],
    page: { say: 'The realm', sel: { kind: 'polity', id } },
  };
}
function fights(id: number): string {
  const c = E.f!.clash;
  let n = 0;
  for (let k = 0; k < c.length; k += 3) if (c[k] === id || c[k + 1] === id) n++;
  return n === 1 ? 'One fight' : `${n || 'No'} fights`;
}
