// The living part of a city plan: people on errands, carts, trams, trains, boats, soldiers, birds and smoke. Who is out
// and how they travel follows the tools of the year, and errands lead to trades that really stand there. Nothing here
// touches the simulation. It is a picture of an ordinary day, and is never the same twice.
import type { Corner, Pt } from '../../game/plan';
import type { Shop } from '../../game/trades';
import { len } from '../../game/plan';
import { within } from './tilt';
import { enter, offset, tram, type Show, type View } from '../plan';
import { css, hex, rgb, shade } from './tint';
import { wheel } from './landmarks';
import type { G2 } from './roofs';

const CLOTH = ['#b5523f', '#3f6f8a', '#d9b765', '#6f7f4f', '#efe3c8', '#8a5a7a', '#4f5a66', '#c98a54'];
const COATS = ['#b8342f', '#2f5f8a', '#e4e0d2', '#3f4a50', '#d9a322', '#6f8f7f'];
const any = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];
/** Units of the plan a person walks in a second. */
const PACE = 0.55;

type Sort = 'walker' | 'cart' | 'rider' | 'car' | 'golem';
interface Mover {
  sort: Sort;
  from: number;
  to: number;
  /** Corners still to come, the next one last. */ way: number[];
  /** Distance gone along the present street. */ at: number;
  pace: number;
  side: number;
  cloth: string;
  skin: string;
  name: string;
  /** What this one is doing, for whoever asks. */ errand: string;
  /** Seconds left at the door. */ rest: number;
}
interface Loop {
  path: Pt[];
  long: number;
  at: number;
  pace: number;
  /** 1 forwards, -1 back again. */ way: number;
}
interface Puff {
  x: number;
  y: number;
  t: number;
  dark: boolean;
}
export interface Met {
  name: string;
  errand: string;
}
const lengthOf = (l: Pt[]) =>
  l.reduce((a, v, i) => (i ? a + len([v[0] - l[i - 1][0], v[1] - l[i - 1][1]]) : 0), 0);
/** Where a distance along a line lies, and which way it runs there. */
function along(l: Pt[], d: number): { p: Pt; a: number } {
  for (let i = 1; i < l.length; i++) {
    const [a, b] = [l[i - 1], l[i]];
    const n = len([b[0] - a[0], b[1] - a[1]]);
    if (d <= n || i === l.length - 1) {
      const t = Math.max(0, Math.min(1, d / (n || 1)));
      return {
        p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
        a: Math.atan2(b[1] - a[1], b[0] - a[0]),
      };
    }
    d -= n;
  }
  return { p: l[0] ?? [0, 0], a: 0 };
}

export class Crowd {
  private movers: Mover[] = [];
  private trams: Loop[] = [];
  private train: Loop | null = null;
  private boats: Loop[] = [];
  private column: Loop | null = null;
  private birds: { x: number; y: number; a: number; r: number; s: number }[] = [];
  private smoke: Puff[] = [];
  private stacks: { p: Pt; dark: boolean }[] = [];
  private open: number[] = [];
  private doors: { corner: number; shop: Shop }[] = [];
  private turn = 0;
  private plane: { x: number; y: number; a: number } | null = null;

  constructor(
    private s: Show,
    /** How many may be out at once. */ private most: number,
  ) {
    if (s.t.dead) {
      this.flock(3);
      return;
    }
    this.open = s.p.net.map((c, i) => (this.streets(c).length ? i : -1)).filter(i => i >= 0);
    for (const q of s.shops) {
      const corner = this.nearest(q.p);
      if (corner >= 0) this.doors.push({ corner, shop: q });
      if (q.t.look === 'forge' || q.t.look === 'kiln') this.stacks.push({ p: q.p, dark: false });
      if (q.t.look === 'stack') this.stacks.push({ p: q.p, dark: true });
    }
    this.fill();
    this.lines();
    this.flock(4 + Math.min(8, Math.round(s.living / 12)));
  }
  private streets(c: Corner) {
    return c.to.filter(e => e.ward < this.s.living && !this.s.ash.has(e.ward));
  }
  private nearest(p: Pt): number {
    let best = -1;
    let far = 1e9;
    for (const i of this.open) {
      const v = this.s.p.net[i].p;
      const d = len([v[0] - p[0], v[1] - p[1]]);
      if (d < far) {
        far = d;
        best = i;
      }
    }
    return best;
  }
  /** People in the streets, in proportion to the people in the houses. Sickness and sieges keep them in. */
  private fill() {
    const { s } = this;
    if (!this.open.length) return;
    const quiet = s.t.sick ? 0.3 : s.t.siege ? 0.5 : 1;
    const n = Math.min(this.most, Math.round((14 + s.living * 4.2) * quiet));
    for (let k = 0; k < n; k++) {
      const m = this.born(k);
      if (m) this.movers.push(m);
    }
  }
  private sortFor(k: number): Sort {
    const { t, l } = this.s;
    const r = k % 12;
    if (t.has('golem') && r === 5) return 'golem';
    if (t.has('flight') && (r === 2 || r === 7 || r === 10)) return 'car';
    if (!t.has('flight') && t.has('wheel') && l.herd + l.mount && r === 2) return 'cart';
    if (!t.has('flight') && t.has('riding') && l.mount && r === 7) return 'rider';
    return 'walker';
  }
  private born(k: number): Mover | null {
    const from = any(this.open);
    const m: Mover = {
      sort: this.sortFor(k),
      from,
      to: from,
      way: [],
      at: 0,
      pace: 1,
      side: 0,
      cloth: any(CLOTH),
      skin: css(rgb(any(this.s.l.skins))),
      name: any(this.s.l.people),
      errand: '',
      rest: Math.random() * 3,
    };
    if (m.sort === 'car') m.cloth = any(COATS);
    m.pace =
      PACE * { walker: 1, golem: 0.6, cart: 1.3, rider: 2.4, car: 4 }[m.sort] * (0.8 + Math.random() * 0.4);
    m.side = m.sort === 'walker' ? (Math.random() - 0.5) * 0.7 : 0.35;
    return m;
  }
  /** Gives someone a reason to cross the town, and the shortest way there. */
  private send(m: Mover) {
    const door = this.doors.length && Math.random() < 0.6 ? any(this.doors) : null;
    const goal = door ? door.corner : any(this.open);
    const w = this.s.names[this.s.p.net[goal]?.to[0]?.ward ?? 0];
    m.errand = door
      ? ({ cart: 'with a load for', golem: 'sent to' }[m.sort as 'cart'] ?? 'on the way to')
      : 'going home to';
    m.errand += ` ${door ? door.shop.name.replace(/^The /, 'the ') : (w?.name ?? 'the old town')}`;
    m.way = this.route(m.from, goal, m.sort !== 'walker');
    m.rest = m.way.length ? 0 : 1 + Math.random() * 4;
    if (m.way.length) m.to = m.way.pop()!;
    m.at = 0;
  }
  private route(a: number, b: number, wide: boolean): number[] {
    if (a === b) return [];
    const net = this.s.p.net;
    const cost = new Map([[a, 0]]);
    const back = new Map<number, number>();
    const edge = [a];
    while (edge.length) {
      let k = 0;
      for (let i = 1; i < edge.length; i++) if (cost.get(edge[i])! < cost.get(edge[k])!) k = i;
      const c = edge.splice(k, 1)[0];
      if (c === b) break;
      for (const e of this.streets(net[c])) {
        const v = cost.get(c)! + e.len * (e.main ? 0.7 : wide ? 1.6 : 1);
        if (v < (cost.get(e.k) ?? 1e9)) {
          if (!cost.has(e.k)) edge.push(e.k);
          cost.set(e.k, v);
          back.set(e.k, c);
        }
      }
    }
    if (!back.has(b)) return [];
    const way = [b];
    for (let c = back.get(b)!; c !== a; c = back.get(c)!) way.push(c);
    return way;
  }
  /** Things that keep to one line: trams, trains, boats and an army on the march. */
  private lines() {
    const { p, t } = this.s;
    const loop = (path: Pt[], pace: number, at = Math.random()): Loop => {
      const long = lengthOf(path);
      return { path, long, at: at * long, pace, way: Math.random() < 0.5 ? 1 : -1 };
    };
    if (t.has('electric') && !t.has('towers')) {
      for (const q of tram(p)) {
        for (let k = 0; k < 3; k++) this.trams.push(loop(q, 2.2, k / 3));
      }
    }
    if (p.rail && p.rail.y <= t.year) this.train = loop(p.rail.p, 5);
    if (t.has('boats')) {
      if (p.river) {
        for (let k = 0; k < 4; k++) {
          this.boats.push(loop(offset(p.river, (k % 2 ? 0.22 : -0.22) * p.rw), 0.7 + Math.random() * 0.5));
        }
      }
      if (p.shore && p.in.sea !== null) {
        for (let k = 0; k < 5; k++) {
          const d = 6 + k * 4;
          const a = p.in.sea;
          this.boats.push(
            loop(
              p.shore.map(q => [q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d] as Pt),
              0.8 + Math.random() * 0.8,
            ),
          );
        }
      }
    }
    const road = p.streets[0]?.p;
    if (t.war && road) this.column = loop(road, 0.9);
  }
  private flock(n: number) {
    const { r } = this.s.p;
    const x = (Math.random() - 0.5) * r;
    const y = (Math.random() - 0.5) * r;
    this.birds = Array.from({ length: n }, () => ({
      x,
      y,
      a: Math.random() * 6.28,
      r: 6 + Math.random() * 10,
      s: 0.25 + Math.random() * 0.2,
    }));
  }

  tick(dt: number) {
    this.turn += dt;
    for (const m of this.movers) this.move(m, dt);
    for (const q of [...this.trams, ...this.boats, this.train, this.column]) {
      if (!q) continue;
      q.at += q.pace * q.way * dt;
      if (q.at < -8 || q.at > q.long + 8) q.way = q.at < 0 ? 1 : -1;
    }
    for (const b of this.birds) b.a += b.s * dt;
    if (Math.random() < dt * 5 && this.stacks.length) {
      const c = any(this.stacks);
      this.smoke.push({ x: c.p[0], y: c.p[1], t: 0, dark: c.dark });
    }
    for (const q of this.smoke) q.t += dt / 5;
    this.smoke = this.smoke.filter(q => q.t < 1);
    this.fly(dt);
  }
  private move(m: Mover, dt: number) {
    if (m.rest > 0) {
      m.rest -= dt;
      if (m.rest <= 0) this.send(m);
      return;
    }
    const [a, b] = [this.s.p.net[m.from].p, this.s.p.net[m.to].p];
    m.at += m.pace * dt;
    if (m.at < len([b[0] - a[0], b[1] - a[1]])) return;
    m.at = 0;
    m.from = m.to;
    if (m.way.length) m.to = m.way.pop()!;
    else m.rest = 1 + Math.random() * 5;
  }
  private fly(dt: number) {
    if (!this.s.t.has('flight') || this.s.t.dead) return;
    const far = this.s.p.r + 60;
    if (!this.plane && Math.random() < dt * 0.06) {
      const a = Math.random() * 6.28;
      this.plane = { x: -Math.cos(a) * far, y: -Math.sin(a) * far, a: a + (Math.random() - 0.5) * 0.5 };
    }
    const q = this.plane;
    if (!q) return;
    q.x += Math.cos(q.a) * 14 * dt;
    q.y += Math.sin(q.a) * 14 * dt;
    if (len([q.x, q.y]) > far * 1.1) this.plane = null;
  }
  private spot(m: Mover): { p: Pt; a: number } {
    const [a, b] = [this.s.p.net[m.from].p, this.s.p.net[m.to].p];
    const n = len([b[0] - a[0], b[1] - a[1]]) || 1;
    const t = m.rest > 0 ? 0 : Math.min(1, m.at / n);
    const u: Pt = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
    return {
      p: [a[0] + (b[0] - a[0]) * t - u[1] * m.side, a[1] + (b[1] - a[1]) * t + u[0] * m.side],
      a: Math.atan2(u[1], u[0]),
    };
  }
  /** Whoever stands within reach of a point, for someone who wants to know. */
  meet(at: Pt, reach: number): Met | null {
    let best: Mover | null = null;
    let d = reach;
    for (const m of this.movers) {
      const { p } = this.spot(m);
      const q = len([p[0] - at[0], p[1] - at[1]]);
      if (q < d) {
        d = q;
        best = m;
      }
    }
    if (!best) return null;
    const { l, t } = this.s;
    const who = {
      walker: best.name,
      cart: `${best.name}, driving a cart${l.herd || l.mount ? ` behind a ${l.herd || l.mount}` : ''}`,
      rider: `${best.name}, riding a ${l.mount}`,
      car: `${best.name}, at the wheel`,
      golem: `A ${t.has('golem') ? (l.called.golem ?? 'golem') : 'golem'} that answers to ${best.name}`,
    }[best.sort];
    return { name: who, errand: best.rest > 0 && !best.errand ? 'looking at the weather' : best.errand };
  }

  /** `night` runs from 0 at noon to 1 at midnight. */
  draw(g: G2, v: View, night: number) {
    enter(g, v);
    g.lineJoin = g.lineCap = 'round';
    const seen = (p: Pt, r = 2) => within(v, p, r);
    slant = v.tilt ? 1.263 : 0;
    this.water(g, v, seen);
    // Most people are asleep at midnight. The rest are bakers and thieves.
    const out = Math.ceil(this.movers.length * (1 - night * 0.8));
    const least = 1.1 / v.z;
    for (let i = 0; i < out; i++) {
      const m = this.movers[i];
      if (m.rest > 1.5 && m.sort === 'walker') continue;
      const { p, a } = this.spot(m);
      if (seen(p)) body(g, m, p, a, least, night, this.turn);
    }
    for (const q of this.trams) {
      const { p, a } = along(q.path, q.at);
      if (seen(p, 4)) box(g, p, a, 1.5, 0.62, '#b8483a', '#f3e6c4');
    }
    if (this.train) this.rail(g, this.train);
    if (this.column) this.army(g, this.column, least);
    for (const q of this.s.shops) {
      if ((q.t.look !== 'mill' && q.t.key !== 'windmill') || !seen(q.p)) continue;
      g.save();
      g.translate(q.p[0], q.p[1]);
      wheel(g, q.t.key === 'mill', this.turn * 0.7);
      g.restore();
    }
    for (const q of this.smoke) {
      const r = 0.35 + q.t * 1.8;
      g.fillStyle = q.dark ? `rgba(70,66,66,${0.4 * (1 - q.t)})` : `rgba(240,236,226,${0.5 * (1 - q.t)})`;
      g.beginPath();
      g.arc(q.x + q.t * 4, q.y - q.t * 2.6, r, 0, 7);
      g.fill();
    }
    if (night < 0.6) this.sky(g, v);
  }
  private water(g: G2, v: View, seen: (p: Pt, r?: number) => boolean) {
    const { t, p } = this.s;
    // Glints that drift with the current.
    g.strokeStyle = 'rgba(240,250,246,.5)';
    g.lineWidth = Math.max(0.08, 0.7 / v.z);
    g.beginPath();
    const glint = (l: Pt[], d: number, k: number) => {
      const n = lengthOf(l);
      const { p: q, a } = along(l, (k * 7.3 + this.turn * 0.8) % n);
      const o: Pt = [q[0] - Math.sin(a) * d, q[1] + Math.cos(a) * d];
      if (!seen(o)) return;
      g.moveTo(o[0], o[1]);
      g.lineTo(o[0] + Math.cos(a) * 1.1, o[1] + Math.sin(a) * 1.1);
    };
    if (p.river) for (let k = 0; k < 26; k++) glint(p.river, Math.sin(k * 5.1) * p.rw * 0.38, k);
    g.stroke();
    if (p.shore && p.in.sea !== null) {
      // Waves come in, and think better of it.
      for (let k = 0; k < 2; k++) {
        const q = (this.turn * 0.16 + k * 0.5) % 1;
        const d = 3.2 * (1 - q);
        g.strokeStyle = `rgba(247,250,244,${0.55 * Math.sin(q * 3.14)})`;
        g.beginPath();
        for (const c of p.shore) g.lineTo(c[0] + Math.cos(p.in.sea) * d, c[1] + Math.sin(p.in.sea) * d);
        g.stroke();
      }
    }
    for (const b of this.boats) {
      const { p: q, a } = along(b.path, b.at);
      if (!seen(q, 4)) continue;
      const way = b.way > 0 ? a : a + Math.PI;
      const steam = t.has('steam');
      hull(g, q, way, steam ? 3.2 : t.has('sailing') ? 2.3 : 1.5, steam, t.has('sailing'), v.z);
    }
  }
  private rail(g: G2, q: Loop) {
    const old = !this.s.t.has('electric');
    for (let k = 0; k < 6; k++) {
      const d = q.at - q.way * k * 2.35;
      if (d < 0 || d > q.long) continue;
      const { p, a } = along(q.path, d);
      box(g, p, a, 2.1, 0.8, k ? (old ? '#8a4a3a' : '#d8d4c6') : '#2f3b40', k ? '#efe0c0' : '#59666b');
      if (!k && old && Math.random() < 0.3) this.smoke.push({ x: p[0], y: p[1], t: 0.1, dark: true });
    }
  }
  private army(g: G2, q: Loop, least: number) {
    const cloth = shade(hex('#a83c32'), -0.05);
    for (let k = 0; k < 26; k++) {
      const { p, a } = along(q.path, q.at - q.way * (Math.floor(k / 2) * 0.75));
      const d = k % 2 ? 0.3 : -0.3;
      g.fillStyle = css(cloth);
      g.beginPath();
      g.arc(p[0] - Math.sin(a) * d, p[1] + Math.cos(a) * d, Math.max(0.2, least), 0, 7);
      g.fill();
    }
  }
  private sky(g: G2, v: View) {
    g.strokeStyle = 'rgba(30,40,48,.75)';
    g.lineWidth = Math.max(0.1, 1.1 / v.z);
    g.beginPath();
    for (const b of this.birds) {
      const x = b.x + Math.cos(b.a) * b.r;
      const y = b.y + Math.sin(b.a) * b.r * 0.7;
      const f = 0.35 + 0.18 * Math.sin(this.turn * 9 + b.r * 7);
      g.moveTo(x - 0.5, y - f);
      g.quadraticCurveTo(x - 0.2, y, x, y);
      g.quadraticCurveTo(x + 0.2, y, x + 0.5, y - f);
    }
    g.stroke();
    const q = this.plane;
    if (!q) return;
    for (const [d, c] of [
      [4, 'rgba(30,40,50,.2)'],
      [0, '#eceae0'],
    ] as const) {
      g.save();
      g.translate(q.x + d, q.y + d);
      g.rotate(q.a);
      g.fillStyle = c;
      g.fillRect(-2.6, -0.3, 5.2, 0.6);
      g.fillRect(-0.6, -2.9, 1.1, 5.8);
      g.fillRect(-2.6, -1, 0.7, 2);
      g.restore();
    }
  }
}
function box(g: G2, p: Pt, a: number, long: number, wide: number, c: string, top: string) {
  g.save();
  g.translate(p[0], p[1]);
  g.rotate(a);
  g.fillStyle = 'rgba(38,46,56,.28)';
  g.fillRect(-long / 2 + 0.18, -wide / 2 + 0.2, long, wide);
  g.fillStyle = c;
  g.fillRect(-long / 2, -wide / 2, long, wide);
  g.fillStyle = top;
  g.fillRect(-long * 0.32, -wide * 0.26, long * 0.64, wide * 0.52);
  g.restore();
}
function hull(g: G2, p: Pt, a: number, long: number, steam: boolean, sail: boolean, z: number) {
  g.save();
  g.translate(p[0], p[1]);
  g.rotate(a);
  g.beginPath();
  g.moveTo(long * 0.55, 0);
  g.quadraticCurveTo(long * 0.2, long * 0.24, -long * 0.5, long * 0.16);
  g.lineTo(-long * 0.5, -long * 0.16);
  g.quadraticCurveTo(long * 0.2, -long * 0.24, long * 0.55, 0);
  g.fillStyle = steam ? '#4a5257' : '#8a623f';
  g.fill();
  g.lineWidth = Math.max(0.05, 0.6 / z);
  g.strokeStyle = 'rgba(22,49,59,.8)';
  g.stroke();
  if (steam) {
    g.fillStyle = '#e9e2cf';
    g.fillRect(-long * 0.3, -long * 0.08, long * 0.45, long * 0.16);
    g.fillStyle = '#a8402f';
    g.fillRect(-long * 0.08, -long * 0.05, long * 0.1, long * 0.1);
  } else if (sail) {
    g.fillStyle = '#f4ecd6';
    g.beginPath();
    g.moveTo(long * 0.1, -long * 0.42);
    g.quadraticCurveTo(long * 0.34, 0, long * 0.1, long * 0.42);
    g.quadraticCurveTo(long * 0.12, 0, long * 0.1, -long * 0.42);
    g.fill();
    g.stroke();
  }
  g.restore();
}
/** Steps along the ground that look like one step up. Zero when seen from above. */
let slant = 0;
function body(g: G2, m: Mover, p: Pt, a: number, least: number, night: number, now: number) {
  if (m.sort === 'car') {
    if (night > 0.45) {
      g.fillStyle = 'rgba(255,238,180,.45)';
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.arc(p[0], p[1], 2.2, a - 0.25, a + 0.25);
      g.fill();
    }
    return box(g, p, a, 1.15, 0.6, m.cloth, '#cfdce0');
  }
  if (m.sort === 'cart') {
    box(g, p, a, 1.1, 0.7, '#8f6a44', '#d8c08a');
    beast(g, [p[0] + Math.cos(a) * 1.05, p[1] + Math.sin(a) * 1.05], a);
    return;
  }
  if (m.sort === 'rider') beast(g, p, a);
  const r = Math.max(m.sort === 'golem' ? 0.42 : 0.24, least);
  const sway = Math.sin(now * 8 + m.side * 30) * 0.03;
  g.fillStyle = 'rgba(38,46,56,.3)';
  g.beginPath();
  g.arc(p[0] + r * 0.6, p[1] + r * 0.5, r, 0, 7);
  g.fill();
  if (slant && r > least) {
    // Seen at an angle a person has a body, and a head on top of it.
    const h = r * 3 * slant;
    g.strokeStyle = m.sort === 'golem' ? '#8b8a94' : m.cloth;
    g.lineWidth = r * 1.5;
    g.beginPath();
    g.moveTo(p[0] - r, p[1] - r);
    g.lineTo(p[0] - h * 0.55, p[1] - h * 0.55);
    g.stroke();
    g.fillStyle = m.skin;
    g.beginPath();
    g.arc(p[0] - h * 0.8, p[1] - h * 0.8, r * 0.7, 0, 7);
    g.fill();
    return;
  }
  g.fillStyle = m.sort === 'golem' ? '#8b8a94' : m.cloth;
  g.beginPath();
  g.ellipse(p[0] + sway, p[1], r * 0.72, r, a, 0, 7);
  g.fill();
  g.fillStyle = m.sort === 'golem' ? '#b9a5ff' : m.skin;
  g.beginPath();
  g.arc(p[0] + sway, p[1], r * 0.5, 0, 7);
  g.fill();
}
function beast(g: G2, p: Pt, a: number) {
  g.fillStyle = '#6b4a34';
  g.beginPath();
  g.ellipse(p[0], p[1], 0.52, 0.22, a, 0, 7);
  g.fill();
  g.beginPath();
  g.arc(p[0] + Math.cos(a) * 0.55, p[1] + Math.sin(a) * 0.55, 0.15, 0, 7);
  g.fill();
}
