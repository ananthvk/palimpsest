// Puts a city plan on a canvas and keeps it there: still sheets that are painted once for each place one looks from, and
// people on top of them who move. The panel (CityMap.tsx) says what to show. This decides when to draw it.
import type { Mark } from '../../game/places';
import { Crowd } from '../../render/city/crowd';
import { namePlan, paintBuilt, paintGround, paintLights, type Show, type View } from '../../render/plan';
import type { Pt } from '../../game/plan';
import { ground, project } from '../../render/city/tilt';
import { look, on, still } from '../settings';

const FONT = "'Alegreya Sans', system-ui, sans-serif";
const CLOSEST = 26;
const HOW_MANY = { simple: 60, normal: 260, rich: 620 };
const sheet = () => document.createElement('canvas');

export interface Tap {
  /** Where on the plan. */ at: Pt;
  /** How far a finger is wide there. */ reach: number;
}
export class Stage {
  private eye = { x: 0, y: 0, z: 0 };
  /** Where the eye is being taken, when something in the panel was pressed. */
  private aim: { x: number; y: number; z: number } | null = null;
  private ground = sheet();
  private built = sheet();
  private lights = sheet();
  private painted = '';
  private lit = false;
  private night = 0;
  private slant = false;
  private wanted = 0;
  private s: Show | null = null;
  private crowd: Crowd | null = null;
  private marks: Mark[] = [];
  private chosen = '';
  private pick = -1;
  private version = 0;
  private last = 0;
  private run = 0;
  private seen = '';
  private off: (() => void)[] = [];

  constructor(
    private c: HTMLCanvasElement,
    private tapped: (t: Tap) => void,
  ) {
    this.listen();
    const frame = (now: number) => {
      this.run = requestAnimationFrame(frame);
      this.frame(now);
    };
    this.run = requestAnimationFrame(frame);
  }
  stop() {
    cancelAnimationFrame(this.run);
    for (const f of this.off) f();
  }
  /** A new year, or another city. People are only sent out when `lively`, not while the years run past. */
  show(s: Show, marks: Mark[], lively: boolean) {
    this.s = s;
    this.marks = marks;
    this.version++;
    this.crowd = lively && on('citylife') ? new Crowd(s, HOW_MANY[look()]) : null;
  }
  choose(tale: string, ward: number) {
    this.chosen = tale;
    if (ward !== this.pick) this.version++;
    this.pick = ward;
  }
  dusk(night: boolean) {
    this.wanted = night ? 1 : 0;
  }
  tilt(on: boolean) {
    this.slant = on;
    this.version++;
  }
  goTo(p: Pt, z = 9) {
    this.aim = { x: p[0], y: p[1], z: Math.max(z, this.eye.z) };
  }
  meet(t: Tap) {
    return this.crowd?.meet(t.at, t.reach) ?? null;
  }
  markAt(t: Tap): Mark | null {
    return this.marks.find(m => Math.hypot(m.p[0] - t.at[0], m.p[1] - t.at[1]) < t.reach * 1.5) ?? null;
  }

  private frame(now: number) {
    const { c, s } = this;
    if (!s || !c.clientWidth) return;
    const dt = Math.min(0.06, (now - this.last) / 1000);
    this.last = now;
    const v = this.view(dt);
    this.night +=
      Math.sign(this.wanted - this.night) * Math.min(Math.abs(this.wanted - this.night), dt * 0.9);
    const where = [v.x, v.y, v.z, v.W, v.H, v.k, this.version].join();
    if (where !== this.painted) {
      this.painted = where;
      this.lit = false;
      paintGround(this.pen(this.ground, v), s, v, this.pick);
      paintBuilt(this.pen(this.built, v), s, v);
    }
    if (this.night > 0 && !this.lit) {
      paintLights(this.pen(this.lights, v), s, v);
      this.lit = true;
    }
    const moving = this.crowd && !still();
    const state = `${where}${this.night}${this.chosen}`;
    if (!moving && state === this.seen) return;
    this.seen = state;
    if (moving) this.crowd!.tick(dt);
    this.compose(v);
  }
  private view(dt: number): View {
    const { c, eye } = this;
    const [W, H] = [c.clientWidth, c.clientHeight];
    const k = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) {
      c.width = Math.round(W * k);
      c.height = Math.round(H * k);
    }
    const r = this.s!.p.r;
    const fit = Math.min(W, H * 1.25) / (2 * r + 34);
    if (!eye.z) eye.z = fit;
    if (this.aim) {
      const t = still() ? 1 : 1 - Math.exp(-dt * 6);
      eye.x += (this.aim.x - eye.x) * t;
      eye.y += (this.aim.y - eye.y) * t;
      eye.z += (this.aim.z - eye.z) * t;
      if (Math.abs(this.aim.x - eye.x) * eye.z < 0.5 && Math.abs(this.aim.z - eye.z) < 0.02) this.aim = null;
    }
    eye.z = Math.max(fit * 0.6, Math.min(CLOSEST, eye.z));
    const l = r + 40;
    eye.x = Math.max(-l, Math.min(l, eye.x));
    eye.y = Math.max(-l, Math.min(l, eye.y));
    return { ...eye, W, H, k, tilt: this.slant };
  }
  private pen(q: HTMLCanvasElement, v: View) {
    const [w, h] = [Math.round(v.W * v.k), Math.round(v.H * v.k)];
    if (q.width !== w) q.width = w;
    if (q.height !== h) q.height = h;
    return q.getContext('2d')!;
  }
  private compose(v: View) {
    const g = this.c.getContext('2d')!;
    const lay = (q: HTMLCanvasElement) => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(q, 0, 0);
    };
    lay(this.ground);
    // Seen at an angle, houses hide the people behind them.
    if (v.tilt) this.crowd?.draw(g, v, this.night);
    lay(this.built);
    if (!v.tilt) this.crowd?.draw(g, v, this.night);
    if (this.night > 0) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = `rgba(38,52,104,${0.78 * this.night})`;
      g.fillRect(0, 0, this.c.width, this.c.height);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = this.night;
      lay(this.lights);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    this.flags(g, v);
    namePlan(g, this.s!, v, FONT);
  }
  /** Where a story happened, or is said to have. */
  private flags(g: CanvasRenderingContext2D, v: View) {
    g.setTransform(v.k, 0, 0, v.k, 0, 0);
    for (const m of this.marks) {
      const [x, y] = project(v, m.p, v.tilt ? 1.5 : 0);
      const hot = m.tale.id === this.chosen;
      const r = hot ? 9 : 6.5;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x - r * 1.5, y - r * 1.5, x - r, y - r * 2.1);
      g.arc(x, y - r * 2.1, r, Math.PI, 0);
      g.quadraticCurveTo(x + r * 1.5, y - r * 1.5, x, y);
      g.fillStyle = hot ? '#a8324a' : '#d9a322';
      g.fill();
      g.lineWidth = 1.4;
      g.strokeStyle = '#16313b';
      g.stroke();
      g.beginPath();
      g.arc(x, y - r * 2.1, r * 0.36, 0, 7);
      g.fillStyle = '#fbf6e6';
      g.fill();
    }
  }

  // One finger moves, two fingers come closer, a tap asks.
  private listen() {
    const c = this.c;
    const down = new Map<number, Pt>();
    let gone = 0;
    let gap = 0;
    const at = (e: PointerEvent | WheelEvent): Pt => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    /** From pixels off the middle to steps on the plan. */
    const steps = (x: number, y: number): Pt =>
      this.slant ? ground(x / this.eye.z, y / this.eye.z) : [x / this.eye.z, y / this.eye.z];
    const plan = ([x, y]: Pt): Pt => {
      const d = steps(x - c.clientWidth / 2, y - c.clientHeight / 2);
      return [d[0] + this.eye.x, d[1] + this.eye.y];
    };
    const zoom = (f: number, p: Pt) => {
      const w = plan(p);
      const e = this.eye;
      this.aim = null;
      e.z = Math.min(CLOSEST, e.z * f);
      const d = steps(p[0] - c.clientWidth / 2, p[1] - c.clientHeight / 2);
      e.x = w[0] - d[0];
      e.y = w[1] - d[1];
    };
    const hear = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void) => {
      c.addEventListener(k, f, { passive: false });
      this.off.push(() => c.removeEventListener(k, f));
    };
    hear('pointerdown', e => {
      c.setPointerCapture(e.pointerId);
      down.set(e.pointerId, at(e));
      if (down.size === 1) gone = 0;
      gap = 0;
    });
    hear('pointermove', e => {
      const o = down.get(e.pointerId);
      if (!o) return;
      const n = at(e);
      down.set(e.pointerId, n);
      if (down.size === 1) {
        gone += Math.abs(n[0] - o[0]) + Math.abs(n[1] - o[1]);
        this.aim = null;
        const d = steps(n[0] - o[0], n[1] - o[1]);
        this.eye.x -= d[0];
        this.eye.y -= d[1];
        return;
      }
      gone = 99;
      const [a, b] = [...down.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (gap) zoom(d / gap, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      gap = d;
    });
    const up = (e: PointerEvent) => {
      if (down.has(e.pointerId) && down.size === 1 && gone < 7 && e.type === 'pointerup') {
        this.tapped({ at: plan(at(e)), reach: 11 / this.eye.z });
      }
      down.delete(e.pointerId);
      gap = 0;
    };
    hear('pointerup', up);
    hear('pointercancel', up);
    hear('wheel', e => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.0014), at(e));
    });
  }
}
