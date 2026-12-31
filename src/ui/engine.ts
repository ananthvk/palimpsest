import { PAGE } from '../words/pages';
import type { Voice } from '../game/voices';
import { contest } from './god';
import { on, recall, remember } from './settings';
import { PATIENT, USUAL, clampSpeed } from './pace';
import { scene, judge, settled } from './Trial';
import { useSyncExternalStore } from 'react';
import { Archive, type Past } from './archive';
import { newId } from './worlds';
import type { Cam } from '../render/overlay';
import type {
  CultureD,
  ReligionD,
  StarsD,
  CityV,
  CulV,
  Frame,
  FromWorker,
  Layers,
  Live,
  Mode,
  PolV,
  RelV,
  Save,
  ToWorker,
} from '../protocol';
import type { StaticMap, Shape } from '../sim/terrain';
import { the } from '../sim/core';
import { fresh, watch } from './deeds';
import type { Ev } from '../sim/types';
import type { PowerKey } from '../sim/powers';
import type { Prophecy } from '../game/prophecy';
import type { MapMode } from '../render/paint';

export type Sel = {
  kind:
    | 'polity'
    | 'culture'
    | 'religion'
    | 'city'
    | 'cell'
    | 'event'
    | 'ruler'
    | 'beast'
    | 'life'
    | 'drama'
    | 'plant'
    | 'piece'
    | 'relic'
    | 'game'
    | 'gang'
    | 'spirit'
    | 'art'
    | 'master'
    | 'line'
    | 'stars'
    | 'pair'
    | 'war'
    | 'journey'
    | 'case'
    | 'water';
  id: number;
};
export interface Note {
  id: number;
  s: string;
  c: number;
  y: number;
  tone: 'event' | 'good' | 'bad' | 'plain';
  until: number;
}
/** Ways to begin other than from nothing. */
interface Begin {
  /** How old the world behind the title page is. */ behind?: number;
  /** Its place on the shelf, when it has one. */ world?: { id: string; name: string; pieces: number };
  /** What the page knew when the world was left. */ wake?: {
    parts: ReturnType<Engine['told']>;
    past: Past;
  };
}
/** The letter that stands for each kind of thing in the links inside a text. */
const TAGS: Partial<Record<Sel['kind'], string>> = {
  polity: 'p',
  culture: 'c',
  religion: 'r',
  city: 't',
  beast: 'b',
  piece: 'a',
  relic: 'i',
  game: 'y',
  gang: 'o',
  spirit: 'z',
  art: 'g',
  master: 'm',
  line: 'h',
  plant: 'e',
  water: 'f',
};
const SW = () => new Worker(new URL('../sim.worker.ts', import.meta.url), { type: 'module' });
const OW = () => new Worker(new URL('../oracle.worker.ts', import.meta.url), { type: 'module' });

/** How near the camera comes to things of each size, in points per province. */
export const CLOSE = { town: 36, thing: 24, land: 14 };
export class Engine {
  m: StaticMap | null = null;
  f: Frame | null = null;
  ar = new Archive();
  pages = new Pages();
  pols = new Map<number, PolV>();
  names = new Map<number, { y: number; n: string }[]>();
  culs = new Map<number, CulV>();
  rels = new Map<number, RelV>();
  cities = new Map<number, CityV>();
  evs: Ev[] = [];
  eras: { y: number; n: string }[] = [];
  mode: MapMode = 'live';
  sel: Sel | null = null;
  trail: Sel[] = [];
  view: number | null = null;
  /** Whether pages are read as they were in the year the map looks back to, or as they are today. */
  reading = false;
  /** The year pages are read in while looking back: the last century that was written down whole. Nothing for today. */
  get then(): number | null {
    if (!this.reading || this.view === null || this.playing) return null;
    return Math.max(Math.floor(this.view / 100) * 100, this.ar.years[0] ?? 0);
  }
  read(on: boolean) {
    this.reading = on;
    this.bump();
  }
  speed = 0;
  /** False until the first look at a new world. */ legend: boolean | undefined = undefined;
  arrived = false;
  asked = false;
  /** The speed Play goes back to. */
  wish = recall('speed', USUAL);
  power: PowerKey | null = null;
  first: number | null = null;
  progress: { year: number; to: number; what: string } | null = null;
  screen: 'title' | 'play' = 'title';
  save: Save | null = null;
  notes: Note[] = [];
  /** Where the camera is going. It comes nearer if it must, and backs away only where `out` says so. */
  fly: { x: number; y: number; z?: number; out?: boolean; t: number } | null = null;
  pings: { c: number; t: number; big: boolean }[] = [];
  ver = 0;
  mapVer = 0;
  order: number[] = [];
  edges = false;
  private w: Worker;
  private subs = new Set<() => void>();
  private asks = new Map<number, (d: unknown) => void>();
  private n = 1;
  private port: MessagePort | null;
  private queued = false;
  constructor() {
    this.w = SW();
    const o = OW();
    const ch = new MessageChannel();
    o.postMessage({ port: ch.port2 }, [ch.port2]);
    this.port = ch.port1;
    this.w.onmessage = e => this.on(e.data);
    this.w.onerror = e =>
      this.note(`The simulation stopped: ${e.message}. Reload the page to continue.`, 'bad');
  }
  sub = (f: () => void) => {
    this.subs.add(f);
    return () => {
      this.subs.delete(f);
    };
  };
  private toldAt = 0;
  private waiting = 0;
  /** Has the page draw itself again. `rushed` is for news that comes many times a second. */
  bump(rushed = false) {
    this.ver++;
    if (this.queued && (rushed || !this.waiting)) return;
    clearTimeout(this.waiting);
    this.waiting = 0;
    this.queued = true;
    const tell = () => {
      this.queued = false;
      this.waiting = 0;
      this.toldAt = performance.now();
      for (const f of this.subs) f();
    };
    // At high speed nobody can read six new numbers a tenth of a second. The panels wait a little, unless a hand is at work.
    const wait = rushed && this.speed > 6 ? 160 - (performance.now() - this.toldAt) : 0;
    if (wait > 16) this.waiting = window.setTimeout(tell, wait);
    else requestAnimationFrame(tell);
  }
  private post(x: ToWorker, tr: Transferable[] = []) {
    this.w.postMessage(x, tr);
  }
  /** Where on the title page the whole map must fit, in screen points. Null lets it fill the page. */ pane: {
    x: number;
    y: number;
    w: number;
    h: number;
  } | null = null;
  /** Forgets the world that was open. */
  private clear() {
    this.view0 = null;
    this.notNow?.(new Error('another world'));
    this.asleep = null;
    this.f = null;
    this.track = { ...fresh(), graves: this.track.graves };
    this.follow = null;
    this.epitaph = null;
    this.cutAt = -1;
    this.ar = new Archive();
    for (const x of [this.pols, this.names, this.culs, this.rels, this.cities]) x.clear();
    this.evs = [];
    this.eras = [];
    this.sel = null;
    this.trail = [];
    this.view = null;
    this.speed = 0;
    this.wish = recall('speed', USUAL);
    this.held = 0;
    this.power = null;
    this.spade = null;
    this.first = null;
    this.notes = [];
    this.order = [];
    this.m = null;
  }
  /** The first page with nothing running behind it: recorded worlds play there, see Backdrop.tsx. */
  home() {
    this.clear();
    this.world = null;
    this.save = null;
    this.pane = null;
    this.progress = null;
    this.screen = 'title';
    this.stale = true;
    this.post({ t: 'run', speed: 0 });
    this.bump();
  }
  start(save: Save, screen: 'title' | 'play', { behind = 700, world, wake }: Begin = {}) {
    this.world = screen === 'play' ? (world ?? { id: newId(), name: '', pieces: 0 }) : null;
    this.clear();
    if (screen === 'title') save = { ...save, year: behind };
    else this.pane = null;
    this.save = save;
    this.pages.open(this);
    this.screen = screen;
    this.arrived = this.asked = false;
    this.legend = undefined;
    this.mode = save.mode === 'pantheon' && screen === 'play' ? 'faiths' : this.pane ? 'land' : 'live';
    this.progress = { year: 0, to: 1, what: PAGE.raising };
    this.stale = true;
    const p = this.port;
    this.port = null;
    if (wake) {
      const { pols, names, culs, rels, cities, evs, eras, order } = wake.parts;
      Object.assign(this, { pols, names, culs, rels, cities, evs, eras, order, ar: Archive.of(wake.past) });
    }
    this.post(
      { t: 'new', save, port: p ?? undefined, wake: wake ? this.world!.id : undefined },
      p ? [p] : [],
    );
    this.bump();
  }
  /** Everything the page has been told about the world and must know again when it wakes. */
  told() {
    const { pols, names, culs, rels, cities, evs, eras, order } = this;
    return { pols, names, culs, rels, cities, evs, eras, order };
  }
  /** The kept world being played: its place on the shelf, its name, and how many pieces of its past are written. */
  world: { id: string; name: string; pieces: number } | null = null;
  /** Where the map looked when the world was last left. */ view0: Cam | null = null;
  private asleep: ((x: { year: number; save: Save; written: Promise<boolean> }) => void) | null = null;
  private notNow: ((why: Error) => void) | null = null;
  private slept: ((ok: boolean) => void) | null = null;
  /** Asks the simulation to write down its state. The answer comes when the page is level with it. */
  sleep(id: string): Promise<{ year: number; save: Save; written: Promise<boolean> }> {
    return new Promise((r, fail) => {
      this.asleep = r;
      this.notNow = fail;
      this.post({ t: 'sleep', id });
    });
  }
  /** One realm, people or faith whose story the player wants to hear in full. */
  /** The city whose plan is open, or 0. */ plan = 0;
  /** The year its plan opens at, or 0 for today. */ planYear = 0;
  follow: Sel | null = null;
  epitaph: {
    s: Sel;
    name: string;
    born: number;
    died: number;
    peak: number;
    why: string;
    heirs: { id: number; name: string }[];
  } | null = null;
  private track = fresh();
  private looked = 0;
  private heard = 0;
  setFollow(s: Sel | null) {
    this.follow = s;
    this.epitaph = null;
    this.bump();
  }
  tag(s: Sel) {
    return `[[${TAGS[s.kind]}${s.id}|`;
  }
  nameOf(s: Sel) {
    return s.kind === 'polity'
      ? (this.pols.get(s.id)?.name ?? '')
      : s.kind === 'culture'
        ? `the ${this.culs.get(s.id)?.name ?? ''}`
        : s.kind === 'religion'
          ? (this.rels.get(s.id)?.name ?? '')
          : s.kind === 'city'
            ? (this.cities.get(s.id)?.name ?? '')
            : '';
  }
  private mourn() {
    const s = this.follow;
    if (!s || this.epitaph) return;
    let born: number;
    let died: number;
    let peak = 0;
    let why = '';
    let heirs: { id: number; name: string }[];
    if (s.kind === 'polity') {
      const p = this.pols.get(s.id);
      if (!p?.died) return;
      born = p.born;
      died = p.died;
      peak = p.peak;
      why = p.end;
      heirs = [...this.pols.values()]
        .filter(q => q.parent === p.id && !q.died)
        .sort((a, b) => b.cells - a.cells)
        .slice(0, 3);
      const by = [...this.pols.values()].find(q => !q.died && why.endsWith(` ${q.name}`));
      if (by && !heirs.some(h => h.id === by.id)) heirs.push(by);
    } else if (s.kind === 'culture' || s.kind === 'religion') {
      const c = (s.kind === 'culture' ? this.culs : this.rels).get(s.id) as
        { born: number; died: number } | undefined;
      if (!c?.died) return;
      born = c.born;
      died = c.died;
      const all = [...(s.kind === 'culture' ? this.culs : this.rels).values()] as {
        id: number;
        name: string;
        parents: number[];
        died: number;
      }[];
      heirs = all.filter(q => q.parents.includes(s.id) && !q.died).slice(0, 3);
    } else return;
    this.epitaph = {
      s,
      name: this.nameOf(s),
      born,
      died,
      peak,
      why,
      heirs: heirs.map(h => ({ id: h.id, name: h.name })),
    };
    this.track.graves++;
    this.run(0);
  }
  /** The year history was last rewound to, or -1. */
  cutAt = -1;
  private stale = false;
  private on(d: FromWorker) {
    // Frames of the previous world can still be in flight after a new one was asked for.
    if (this.stale && d.t !== 'map' && d.t !== 'progress') return;
    if (d.t === 'map') this.stale = false;
    switch (d.t) {
      case 'map':
        this.m = d.m;
        this.mapVer++;
        break;
      case 'ground':
        this.m = d.m;
        this.mapVer++;
        break;
      case 'progress':
        this.progress = d.year >= d.to ? null : d;
        break;
      case 'frame':
        this.frame(d);
        this.bump(true);
        return;
      case 'reply':
        this.asks.get(d.id)?.(d.data);
        this.asks.delete(d.id);
        return;
      case 'acted':
        this.deeds++;
        if (d.err) this.note(d.err, 'bad');
        else if (!d.free && this.save?.trial && !settled()) this.save.trial.used++;
        break;
      case 'fate':
        this.fate(d.p, d.ok);
        break;
      case 'cut': {
        this.cutAt = d.year;
        this.ar.cut(d.year);
        if (this.world) this.world.pieces = Math.min(this.world.pieces, this.ar.pieces - 1);
        this.evs = this.evs.filter(e => e.y <= d.year);
        this.eras = this.eras.filter(e => e.y <= d.year);
        const own = new Set<number>();
        for (const [id, p] of this.pols) {
          if (p.born > d.year) own.add(id);
          else if (p.died > d.year) p.died = 0;
        }
        for (const id of own) {
          this.pols.delete(id);
          this.names.delete(id);
        }
        this.order = this.order.filter(id => !own.has(id));
        for (const M of [this.culs, this.rels] as Map<number, { born: number; died: number }>[]) {
          for (const [id, c] of M) {
            if (c.born > d.year) M.delete(id);
            else if (c.died > d.year) c.died = 0;
          }
        }
        for (const [id, c] of this.cities) {
          if (c.founded > d.year) this.cities.delete(id);
          else if (c.dead > d.year) c.dead = 0;
        }
        this.sel = null;
        this.view = null;
        this.epitaph = null;
        if (this.follow?.kind === 'polity' && !this.pols.has(this.follow.id)) this.follow = null;
        this.mapVer++;
        break;
      }
      case 'sleeping': {
        const written = new Promise<boolean>(r => (this.slept = r));
        this.asleep?.({ year: d.year, save: d.save, written });
        this.asleep = null;
        return;
      }
      case 'slept':
        this.slept?.(d.ok);
        if (!d.ok) this.notNow?.(new Error('not now'));
        return;
      case 'save':
        this.saved?.(d.save);
        this.saved = null;
        return;
    }
    this.bump();
  }
  private frame(d: Frame) {
    this.f = d;
    if (this.progress && this.progress.to <= 1) this.progress = null;
    // The world can stop itself. A frame sent before the last press of Play says nothing about it.
    if (d.running === 0 && this.speed && d.ran === this.runs) this.speed = 0;
    for (const r of d.recs) this.ar.add(r);
    for (const p of d.pols) {
      if (!this.pols.has(p.id)) {
        const at = p.parent ? this.order.indexOf(p.parent) : -1;
        if (at >= 0) this.order.splice(at + 1, 0, p.id);
        else this.order.push(p.id);
      }
      const n = this.names.get(p.id);
      if (!n) this.names.set(p.id, [{ y: p.born, n: p.name }]);
      else if (n[n.length - 1].n !== p.name) n.push({ y: d.year, n: p.name });
      this.pols.set(p.id, p);
    }
    for (const c of d.culs) this.culs.set(c.id, c);
    for (const c of d.rels) this.rels.set(c.id, c);
    for (const c of d.cities) this.cities.set(c.id, c);
    this.heed(d);
    if (d.pan?.phase === 'choose' && !this.asked && !this.progress) {
      this.asked = true;
      this.mode = 'cultures';
    }
    if (this.save?.trial && this.screen === 'play' && !this.progress) judge(this.save.trial, d);
    if (
      !this.arrived &&
      !this.progress &&
      this.screen === 'play' &&
      (d.game ||
        contest(d) ||
        ((this.save?.mode === 'sandbox' || this.save?.mode === 'gods') && d.year >= this.save.year))
    ) {
      this.arrived = true;
      const choosing = this.asked;
      if (this.view0) {
        // It opens as it was left.
      } else if (innerWidth < 700) {
        const top = d.pols.filter(p => !p.died).sort((a, b) => b.cells - a.cells)[0];
        const on = this.save?.trial ? scene(this.save.trial, d) : -1;
        this.go(choosing ? (d.cards[0]?.home ?? -1) : on >= 0 ? on : (top?.cap ?? -1));
      } else if (d.game || contest(d) || this.save?.trial) {
        this.fly = {
          x: this.m!.w / 2,
          y: this.m!.h / 2,
          z:
            Math.min(
              (innerWidth - (innerHeight < 481 ? Math.min(340, innerWidth * 0.48) : 390)) / this.m!.w,
              (innerHeight - (innerHeight < 481 ? 84 : 160)) / this.m!.h,
            ) * 1.04,
          out: true,
          t: performance.now(),
        };
      }
    }
    const mine = this.follow ? this.tag(this.follow) : '';
    if (mine && this.view === null) this.mourn();
    const t = performance.now();
    // Slower than a year a second, the news of a year is told through the year and not all in its first moment.
    const gap = this.speed && this.speed < 1 ? (0.8 * Math.min(8000, 1000 / this.speed)) / d.ev.length : 0;
    let wait = 0;
    for (const e of d.ev) {
      wait += gap;
      if (e.k === 'era') {
        this.eras.push({ y: e.y, n: e.s });
      }
      this.evs.push(e);
      if (this.screen === 'play' && !this.progress && this.view === null) {
        const slow = this.speed <= 10;
        if (e.c >= 0 && (e.i >= 2 || (slow && e.i >= 1))) {
          this.pings.push({ c: e.c, t: t + wait, big: e.i >= (slow ? 2 : 3) });
        }
        if (
          on('captions') &&
          (e.i >= 3 ||
            (mine && e.i >= 1 && this.speed <= 40 && e.s.includes(mine)) ||
            (e.k === 'god' && (e.i >= 2 || / (prayer reaches|speaks to) /.test(e.s))) ||
            e.k === 'era' ||
            (this.speed > 0 && this.speed <= 3 && e.i >= 2))
        ) {
          const s =
            e.k === 'era'
              ? `People will call these years ${/^The /.test(e.s) ? e.s.replace(/^The /, 'the ') : `the age of ${e.s}`}`
              : e.s;
          if (wait) this.tellLater(wait, s, e.c, e.y);
          else this.note(s, 'event', e.c, e.y);
        }
      }
    } // In quiet years, let the best of the lesser news through, so the world is never silent for long.
    if (this.speed > 10 && this.pings.length > 9) {
      this.pings = [...this.pings].sort((a, b) => +b.big - +a.big || b.t - a.t).slice(0, 9);
    }
    if (this.notes.length) this.heard = t;
    else if (
      this.speed &&
      on('captions') &&
      this.screen === 'play' &&
      !this.progress &&
      this.view === null &&
      t - this.heard > 3000
    ) {
      const q = d.ev.filter(e => e.i === 2 && e.k !== 'god').pop();
      if (q) {
        this.note(q.s, 'event', q.c, q.y);
        this.heard = t;
      }
    }
    if (
      this.speed &&
      this.speed <= 40 &&
      on('captions') &&
      this.screen === 'play' &&
      !this.progress &&
      this.view === null &&
      t - this.noted > 2400 &&
      t - this.heardLast > 26000
    ) {
      this.heardLast = t;
      void this.hearsay();
    }
    if (this.screen === 'play' && !this.progress && this.view === null) {
      const got = this.pages.look(this);
      if (got.length && this.pages.met.size > got.length + 14 && on('captions')) {
        this.note(
          `New in the encyclopedia: ${got
            .slice(0, 3)
            .map(x => x.toLowerCase())
            .join(', ')}${got.length > 3 ? ` and ${got.length - 3} more` : ''}`,
          'good',
        );
      }
    }
    if (this.evs.length > 40000) this.evs.splice(0, 8000);
    if (this.screen === 'play' && !this.progress && t - this.looked > 700) {
      this.looked = t;
      for (const x of watch(this, this.track)) {
        if (on('captions')) {
          this.note(`Deed done: ${x.d.name}. ${x.d.note.replace(/\.$/, '')}: ${x.who}`, 'good');
        }
      }
    }
    if (this.pings.length > 60) this.pings.splice(0, this.pings.length - 60);
  }
  /** A caption for later in the same slow year, unless the world has been left or turned back by then. */
  private tellLater(ms: number, s: string, c: number, y: number) {
    const { save, mapVer } = this;
    setTimeout(() => {
      const same = this.save === save && this.mapVer === mapVer && this.view === null;
      if (same && on('captions')) this.note(s, 'event', c, y);
    }, ms);
  }
  private fate(p: Prophecy, ok: boolean) {
    this.note(`${ok ? 'Prophecy kept' : 'Prophecy broken'}: ${p.s}`, ok ? 'good' : 'bad', p.c);
  }
  note(s: string, tone: Note['tone'], c = -1, y = this.f?.year ?? 0) {
    this.noted = performance.now();
    this.notes.push({
      id: this.n++,
      s,
      c,
      y,
      tone,
      until: performance.now() + (tone === 'event' ? 5200 : 7000),
    });
    while (this.notes.length > 2) this.notes.shift();
    this.bump();
    setTimeout(() => {
      const t = performance.now();
      const k = this.notes.length;
      this.notes = this.notes.filter(n => n.until > t);
      if (k !== this.notes.length) this.bump();
    }, 7200);
  }
  heardLast = 0;
  noted = 0;
  /** With nothing in the news, listen to what people say in the market. */
  async hearsay() {
    const y = this.f!.year;
    const pick = <T extends { pop: number }>(a: T[]): T | undefined => {
      let r = Math.random() * a.reduce((s, x) => s + Math.sqrt(x.pop), 0);
      return a.find(x => (r -= Math.sqrt(x.pop)) < 0);
    };
    let s = '';
    const roll = Math.random();
    if (roll < 0.55) {
      const t = pick([...this.cities.values()].filter(x => !x.dead));
      const d = t && (await this.ask<Voice[]>('voices', t.id));
      const q = d?.[Math.floor(Math.random() * d.length)];
      if (q) s = `${q.name}, ${q.who}, in [[t${t!.id}|${t!.name}]]: “${q.says}”`;
    } else if (roll < 0.82) {
      const c = pick([...this.culs.values()].filter(x => !x.died));
      const d = c && (await this.ask<CultureD>('culture', c.id));
      const q = d?.lore.sayings[Math.floor(Math.random() * d.lore.sayings.length)];
      if (q) s = `The [[c${c!.id}|${c!.name}]] have a saying: “${q.s}”. ${q.m}`;
    } else {
      const r = pick([...this.rels.values()].filter(x => !x.died && !x.folk));
      const d = r && (await this.ask<ReligionD>('religion', r.id));
      const q = d?.creed?.days[Math.floor(Math.random() * d.creed.days.length)];
      if (q) {
        s = `${/ /.test(r!.name) ? 'The ' : ''}[[r${r!.id}|${r!.name}]] keeps ${q.n.replace(/^The /, 'the ')}. ${q.s}`;
      }
    }
    if (s && this.speed && on('captions') && this.screen === 'play') this.note(s, 'event', -1, y);
  }
  /** The large events of the last years. A look into the past starts at a kept century, which can lie far before the year asked for. */
  private late(): Ev[] {
    const till = this.then ?? this.f?.year ?? 0;
    const from = till - (this.then === null ? 10 : 110);
    return this.evs.filter(e => e.i >= 2 && e.y > from && e.y <= till);
  }
  ask<T>(kind: string, ref: number): Promise<T | null> {
    const id = this.n++;
    return new Promise(r => {
      this.asks.set(id, d => r(d as T | null));
      this.post({
        t: 'ask',
        id,
        kind,
        ref,
        at: this.then ?? undefined,
        evs: kind === 'tidings' ? this.late() : undefined,
      });
    });
  }
  /** Looks at eight possible futures of a realm. */
  stars(pol: number): Promise<StarsD | null> {
    const id = this.n++;
    return new Promise(r => {
      this.asks.set(id, d => {
        const s = d as StarsD | null;
        if (s && !s.cells.length) this.track.doomed.set(pol, s.year);
        r(s);
      });
      this.post({ t: 'stars', id, pol });
    });
  }
  private runs = 0;
  /** The year fast time may resume, after it eased for someone who asked. 0 when it is not eased. */
  private eased = 0;
  private lastAsk = '';
  /** Prayers live for a few decades, which at high speed is a blink. So a new one slows time for a while. */
  private heed(d: Frame) {
    const pan = d.pan?.phase === 'live' ? d.pan : null;
    const newest = pan
      ? `${Math.max(0, ...(pan.prayers ?? []).map(p => p.id))} ${pan.offer?.until ?? 0}`
      : '';
    const waiting = !!pan && ((pan.prayers?.length ?? 0) > 0 || !!pan.offer);
    if (this.eased && this.speed && (d.year >= this.eased || !waiting)) {
      this.eased = 0;
      this.drive(this.wish);
    }
    if (newest !== this.lastAsk && waiting && this.speed > USUAL && on('heed')) {
      this.eased = d.year + PATIENT;
      this.drive(USUAL);
    }
    this.lastAsk = newest;
  }
  private drive(s: number) {
    this.speed = s;
    this.post({ t: 'run', speed: s, n: ++this.runs });
  }
  run(s: number) {
    this.eased = 0;
    this.playing = 0;
    this.held = 0;
    if (s) {
      this.wish = s;
      if (this.view !== null) this.view = null;
    }
    this.drive(s);
    this.bump();
  }
  /** The player picks a speed. It is kept for the next visit, and does not start time if it was stopped. */
  pace(s: number) {
    this.wish = clampSpeed(s);
    remember('speed', this.wish);
    if (this.speed) this.run(this.wish);
    else this.bump();
  }
  toggle() {
    this.run(this.speed ? 0 : this.wish);
  }
  setMode(m: MapMode) {
    this.mode = m;
    this.bump();
  }
  select(s: Sel | null, push = true) {
    if (this.sel && s && push && (this.sel.kind !== s.kind || this.sel.id !== s.id)) {
      this.trail.push(this.sel);
    }
    if (!s) this.trail = [];
    this.sel = s;
    this.bump();
  }
  back() {
    const s = this.trail.pop();
    if (s) this.select(s, false);
  }
  scrub(y: number | null) {
    this.playing = 0;
    if (y !== null && this.f && y >= this.f.year - 2) y = null;
    if (y !== null && this.speed) this.run(0);
    this.view = y;
    this.bump();
  }
  branch(y: number, luck = 0) {
    this.post({ t: 'branch', year: y, luck });
  }
  /** Turns back to the first day of a reign, and the ruler knows how it is going to end. */
  again(pol: number, from: number, ends: number, how: string) {
    this.post({ t: 'branch', year: from, again: { pol, ends, how } });
  }
  /** Speed to go back to. Time slows while a power is in hand, so there is time to aim. */
  private held = 0;
  /** Where the priests meant, marked while a power is in hand. */
  aim = -1;
  /** Which picture `reveal` shows, in the order of HINTS. */ hint = 0;
  /** The hand that shapes the ground: upward or downward, and how many provinces wide. */
  spade: { up: boolean; wide: number } | null = null;
  /** Something is in hand, so a press on the map is not a question. */
  get busy() {
    return !!this.power || !!this.spade;
  }
  hold(spade: { up: boolean; wide: number } | null) {
    this.power = null;
    this.aim = -1;
    this.spade = spade;
    this.bump();
  }
  dig(c: number) {
    if (this.spade) this.post({ t: 'dig', c, ...this.spade });
  }
  /** The end of a stroke. The ground comes to rest. */
  lay() {
    this.post({ t: 'lay' });
  }
  arm(k: PowerKey | null) {
    this.spade = null;
    this.aim = -1;
    this.power = this.power === k ? null : k;
    this.first = null;
    if (this.power && this.speed > 2) {
      const s = this.speed;
      const w = this.wish;
      this.run(2);
      this.held = s;
      this.wish = w;
    } else if (!this.power && this.held) {
      const s = this.held;
      this.held = 0;
      if (this.speed) this.run(s);
    }
    this.bump();
  }
  cast(k: PowerKey, c: number, a?: number, b?: number) {
    this.post({ t: 'act', k, c, a, b });
  }
  choose(cul: number, name: string) {
    this.post({ t: 'choose', cul, name });
    this.run(Math.min(2, this.wish));
  }
  /** Counts what the player did, so that open pages know to ask again. */ deeds = 0;
  /** The place that was chosen for a new life, or -1. */ lifeAt = -1;
  beginLife(cell: number, wish: string, grown: boolean) {
    this.post({ t: 'live', c: cell, s: wish, grown });
  }
  whisper(id: number, yes: boolean) {
    this.post({ t: 'turn', id, yes });
  }
  /** Turns to somebody who is already there: `ruler:12`, `master:3` or `person:life:number`. */
  followSomebody(who: string) {
    this.post({ t: 'follow', who });
  }
  gift(id: number, key: string) {
    this.post({ t: 'gift', id, key });
  }
  /** Something that can only be done in this world of fiction. */
  move(key: string, id: number) {
    this.post({ t: 'move', id, key });
  }
  /** Marks a page to find it again, or takes the mark away. The marks are kept with the world. */
  star(s: Sel, name: string) {
    if (!this.save) return;
    const list = this.save.stars ?? [];
    const left = list.filter(x => x.k !== s.kind || x.id !== s.id);
    this.save.stars =
      left.length < list.length ? left : [{ k: s.kind, id: s.id, name, y: this.f?.year ?? 0 }, ...list];
    this.post({ t: 'marks', list: this.save.stars });
    this.bump();
  }
  starred = (s: Sel) => !!this.save?.stars?.some(x => x.k === s.kind && x.id === s.id);
  answer(g: number, yes: boolean) {
    this.post({ t: 'pact', c: g * 2 + (yes ? 1 : 0) });
  }
  /** An order about gods, or by one. See ORDER in sim/decrees.ts. */
  bid(c: number, a = 0, b = 0, s?: string) {
    this.post({ t: 'heaven', c, a, b, s });
  }
  /** Sets one law or one of its numbers from this year on. */
  rule(path: string, v: number) {
    this.post({ t: 'rule', path, v: Math.round(v * 1000) });
  }
  allowCheats() {
    this.post({ t: 'cheat' });
  }
  law(k: number, level: number) {
    this.post({ t: 'law', c: k * 10 + level });
  }
  speak(ids: number[]) {
    this.post({ t: 'speak', ids });
    this.run(Math.min(2, this.wish));
  }
  boon(key: string) {
    this.post({ t: 'boon', key });
  }
  endless() {
    this.post({ t: 'endless' });
  }
  redeal() {
    this.post({ t: 'redeal' });
  }
  private saved: ((s: Save) => void) | null = null;
  getSave(): Promise<Save> {
    return new Promise(r => {
      this.saved = s => r(this.save?.trial ? { ...s, trial: { ...this.save.trial } } : s);
      this.post({ t: 'save' });
    });
  }
  /** Glide to a place, leaving room for the side panel. It never zooms out: from nearer by, the place is only put in the middle. */
  go(c: number, z?: number) {
    if (!this.m || c < 0) return;
    this.fly = { x: this.m.sx[c], y: this.m.sy[c], z, t: performance.now() };
  }
  playing = 0;
  film: { cv: HTMLCanvasElement; rec: MediaRecorder } | null = null;
  shot: ((c: HTMLCanvasElement) => void) | null = null;
  /** Play the recorded past back on the map, from the first realm to today. */
  replay(rate = 45, done?: () => void, from = -1, to = 1e9) {
    this.run(0);
    if (!this.f || this.f.year < 20) return;
    const first = Math.max(0, Math.min(...[...this.pols.values()].map(p => p.born), this.f.year - 10) - 10);
    const my = ++this.playing;
    let y = from >= 0 ? from : first;
    let last = performance.now();
    const go = (t: number) => {
      if (my !== this.playing || !this.f) {
        done?.();
        return;
      }
      y += (Math.min(100, t - last) / 1000) * rate;
      last = t;
      if (y >= to && to < this.f.year - 2) {
        this.playing = 0;
        this.view = to;
        this.bump();
        done?.();
        return;
      }
      if (y >= this.f.year) {
        this.playing = 0;
        this.view = null;
        this.bump();
        done?.();
        return;
      }
      this.view = Math.floor(y);
      this.bump();
      requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }
  stopReplay() {
    this.playing = 0;
    this.bump();
  }
  get year() {
    return this.view ?? this.f?.year ?? 0;
  }
  layers(): (Layers & Partial<Live>) | null {
    if (!this.f) return null;
    return this.view === null ? this.f.live : this.ar.at(this.ar.index(this.view));
  }
  polName(id: number, y = this.year): string {
    const n = this.names.get(id);
    if (!n) return '';
    let r = n[0].n;
    for (const x of n) if (x.y <= y) r = x.n;
    return r;
  }
  /** The realm's name in that year as a link inside a text, with its article where it needs one. */
  realm(id: number, y = this.year): string {
    const n = this.polName(id, y);
    const whole = the(n);
    return `${whole.slice(0, whole.length - n.length)}[[p${id}|${n}]]`;
  }
  cityName(c: CityV, y = this.year): string {
    for (const p of c.past) if (y < p.y) return p.name;
    return c.name;
  }
}
export const E = new Engine();
(window as unknown as { elsewhen: Engine }).elsewhen = E; // for tinkerers with an open console, and for scripts/play.mjs
export function useEngine(): Engine {
  useSyncExternalStore(E.sub, () => E.ver);
  return E;
}

export { SHAPES, SIZES, encode, decode, measure } from './link';
import { measure } from './link';
import { Pages } from './pages';
export function makeSave(seed: number, shape: Shape, size: number, mode: Mode, land = 0.38, year = 0): Save {
  return { v: 1, cfg: { seed, shape, ...measure(shape, size), land }, acts: [], year, mode };
}
export const store = {
  best(): number {
    return +(localStorage.getItem('elsewhen-best') ?? 0);
  },
  setBest(n: number) {
    try {
      if (n > this.best()) localStorage.setItem('elsewhen-best', String(n));
    } catch {
      /* private window */
    }
  },
};
