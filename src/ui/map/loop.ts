// Decides, sixty times a second, what has to be drawn again and what can stay. Drawing nothing is the best frame there is.
import { askWaters } from './waters';
import { E } from '../engine';
import { UNDER, things, type Scene, type Thing } from '../layers';
import { look, on, onSettings, recall, remember, still } from '../settings';
import { shows, signsKey } from './signs';
import { overlay } from '../overlays';
import { LandView } from '../../render/landview';
import { FILM } from '../../render/gl';
import { paintMap } from '../../render/paint';
import { fitLabels } from '../../render/overlay';
import { buildRivers } from '../../render/rivers';
import { marching } from '../../render/armies';
import { swaying } from '../../render/highmap';
import { whenBaked } from '../../render/icons/sheet';
import { whenAlive } from '../../render/wild';
import { whenGrown } from '../../render/woods';
import type { Peak } from '../../game/movers';
import { cam, cam as at, frameWorld, hold, steer } from './camera';
import { caption, drawLow, drawMid, drawTop, lively, regrow, type Known } from './scenes';
import { current, refresh, track } from './pick';

export interface Sheets {
  box: HTMLElement;
  /** For the graphics card. */ land: HTMLCanvasElement;
  /** For drawing the land without it. */ soft: HTMLCanvasElement;
  low: HTMLCanvasElement;
  mid: HTMLCanvasElement;
  top: HTMLCanvasElement;
  /** The open card, moved along with what it tells about. */ card: () => HTMLElement | null;
}
/** Milliseconds between drawings when nothing but small things move. */
/** Years a second from which the sheets over the land are drawn less often than the land, and the time between. */
const HURRY = 6;
const SHEETS = 240;
const PACE = { mouse: 24, finger: 40, night: 90 };
/** A canvas that is drawn once and then left alone is sometimes never put on the screen, so new land is drawn for a while. */
const SETTLE = 900;
/** A still map is drawn once more, finely, this long after the last touch. */
const REST = 450;
const RELIEF = 1.55;
const deviceScale = () => Math.min(2, devicePixelRatio || 1);

/** Provinces that names and roads may reach over the seam. */
const OVERHANG = 14;
/** Which copies of a round world are in view, the main one first. */
function turns(m: { w: number; round: boolean }, W: number): number[] {
  if (!m.round) return [0];
  const half = W / 2 / cam.z + OVERHANG;
  return [0, -1, 1].filter(k => !k || (cam.x - half < (k + 1) * m.w && cam.x + half > k * m.w));
}
/** One of each thing: the copy nearest to the middle of the view. */
function nearest(all: Thing[], W: number): Thing[] {
  const best = new Map<string, Thing>();
  all.forEach((t, n) => {
    const key = t.id ?? `${n}`;
    const had = best.get(key);
    if (!had || Math.abs(t.x - W / 2) < Math.abs(had.x - W / 2)) best.set(key, t);
  });
  return [...best.values()];
}

export class MapLoop {
  W = 0;
  H = 0;
  /** Everything has to be drawn again. */ dirty = true;
  hover = -1;
  /** A finger or a button is down. */ held = false;
  private gl: LandView;
  /** The player asked for a map without the graphics card. */ private plain = !!recall('plainMap', false);
  private settled = 0;
  private pens: Record<'low' | 'mid' | 'top', CanvasRenderingContext2D>;
  private known: Known = {
    rivers: [],
    labels: [],
    peaks: [],
    fights: [],
    taken: [],
    hover: -1,
    stamp: '',
  };
  private found: { mid: Thing[]; top: Thing[] } = { mid: [], top: [] };
  private raf = 0;
  private mapVer = -1;
  /** Where the camera stood when everything was last drawn. */ private seen = '';
  private labelAt = 0;
  private peaksFor = '';
  private asked = -1;
  private litAt = 0;
  /** Nothing moves for show. */ private get calm() {
    return still();
  }
  private finger = matchMedia('(pointer: coarse)').matches;
  // While things move, phones and slow graphics reuse land that was drawn once. If even that is slow, the map gets a little
  // coarser, never the text.
  private quick = this.finger;
  private coarse = 1;
  private slow = 16;
  private last = 0;
  private drew = false;
  /** The land has new colours to show. `owed`: towns, roads and names are older than the land under them. */ private late = false;
  private owed = false;
  private sheetsAt = 0;
  private restAt = 0;
  /** 0 moving, 1 about to be drawn finely, 2 fine. */ private sharp: 0 | 1 | 2 = 0;
  private ro: ResizeObserver;
  /** Stops listening to the settings. */ private forget: () => void;
  /** The power in hand and where it points, as last drawn. */ private aimed = '';
  /** For tests of speed: how often each sheet was drawn, and the time it took. */
  count = { land: 0, mid: 0, top: 0, ms: 0, midMs: 0 };

  constructor(private at: Sheets) {
    const again = () => {
      this.mapVer = -2;
      this.known.stamp = '';
      this.dirty = true;
    };
    this.gl = new LandView(
      at.land,
      at.soft,
      this.finger,
      again,
      () => remember('plainMap', true),
      this.plain,
    );
    this.pens = {
      low: at.low.getContext('2d')!,
      mid: at.mid.getContext('2d')!,
      top: at.top.getContext('2d')!,
    };
    this.ro = new ResizeObserver(() => this.size());
    this.ro.observe(at.box);
    this.size();
    const redraw = () => {
      regrow();
      this.dirty = true;
    };
    whenGrown(redraw);
    whenBaked(redraw);
    whenAlive(redraw);
    this.forget = onSettings(redraw);
    this.raf = requestAnimationFrame(this.frame);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.forget();
    this.gl.close();
  }
  /** Everything on the screen that can be pressed, uppermost first. */
  pressable(): Thing[] {
    return [...this.found.top, ...this.found.mid];
  }

  private scale() {
    return deviceScale() * (this.sharp ? 1 : this.coarse);
  }
  private size() {
    const r = this.at.box.getBoundingClientRect();
    const d = deviceScale();
    this.W = r.width;
    this.H = r.height;
    const fit = (c: HTMLCanvasElement, k: number) => {
      c.width = Math.max(1, Math.round(r.width * k));
      c.height = Math.max(1, Math.round(r.height * k));
    };
    fit(this.at.land, this.scale());
    fit(this.at.soft, this.scale());
    for (const c of [this.at.low, this.at.mid, this.at.top]) fit(c, d);
    this.dirty = true;
  }
  /** Falls back to quicker ways of drawing where the device cannot keep up. */
  private pace(now: number) {
    if (FILM.fine) return;
    if (!this.drew || this.sharp || now - this.last > 1000) return;
    this.slow += (now - this.last - this.slow) * 0.12;
    if (this.slow > 45 && !this.quick) {
      this.quick = true;
      this.slow = 25;
    } else if (this.slow > 55 && this.coarse * deviceScale() > 1.02) {
      this.coarse = Math.max(1 / deviceScale(), this.coarse * 0.8);
      this.slow = 30;
      this.size();
    }
  }
  private newMap() {
    const m = E.m!;
    if (this.mapVer === E.mapVer) return;
    const fresh = this.gl.w !== m.w || this.mapVer === -1 || E.f!.year < 6;
    this.mapVer = E.mapVer;
    this.gl.setMap(m);
    this.known.rivers = buildRivers(m);
    this.settled = performance.now() + SETTLE;
    this.known.stamp = '';
    this.peaksFor = '';
    if (fresh) frameWorld(m, this.W, this.H);
    if (fresh && E.view0) Object.assign(cam, E.view0);
  }
  private repaint(now: number) {
    const k = this.known;
    const kinds = `${on('woods')}${on('relief')}${on('figures')}${on('wild')}${on('water')}${on('clouds')}${signsKey()}`;
    const stamp = `${E.mode}|${E.view ?? `n${E.f!.year}`}|${E.ver}|${E.speed > 0}|${E.screen}|${kinds}`;
    if (stamp === k.stamp) return;
    k.stamp = stamp;
    const l = E.layers()!;
    this.gl.setPaint(paintMap(E.m!, E.mode, l, E.pols, E.culs, E.rels, overlay()));
    // When years rush by, the colours of the land follow every one of them. Everything drawn on top comes a few times a
    // second, which looks the same and costs a fraction.
    if (E.speed > HURRY && now - this.sheetsAt < SHEETS) this.late = true;
    else this.dirty = true;
    if (now - this.labelAt > (E.speed > 40 ? 500 : 220) || !E.speed) {
      this.labelAt = now;
      k.labels = this.names();
    }
    if (shows('peaks')) this.askPeaks();
    askWaters(() => (this.dirty = true));
    if (E.f!.year !== this.asked) {
      this.asked = E.f!.year;
      refresh();
    }
  }
  private names() {
    const l = E.layers()!;
    const over = overlay();
    if (over) return fitLabels(E.m!, over.of, id => over.list.find(q => q.id === id)?.name ?? '', 5);
    const peoples = E.mode === 'cultures' || E.mode === 'tongues';
    if (['land', 'heights', 'winds'].includes(E.mode)) return [];
    if (peoples) return fitLabels(E.m!, l.cul, id => E.culs.get(id)?.name ?? '', 5);
    if (E.mode === 'faiths') return fitLabels(E.m!, l.rel, id => E.rels.get(id)?.name ?? '', 5);
    return fitLabels(E.m!, l.own, id => E.polName(id), 5);
  }
  /** Mountains are named by the simulation, in the tongue of whoever came first. Asked again as centuries pass. */
  private askPeaks() {
    const key = `${E.mapVer}|${Math.floor(E.f!.year / 100)}`;
    if (key === this.peaksFor) return;
    this.peaksFor = key;
    void E.ask<Peak[]>('peaks', 0).then(a => {
      this.known.peaks = a ?? [];
      this.dirty = true;
    });
  }
  /** Something has to move now, whatever the player chose: a flash, a power being aimed, a film. */
  private urgent() {
    return !!E.shot || !!E.film || E.pings.length > 0 || (E.power !== null && E.aim >= 0);
  }
  /** Small things that move by themselves, drawn a little less often. */
  private ambient(now: number) {
    if (this.calm || E.screen !== 'play') return false;
    const extra = look() !== 'simple' && UNDER.length > 0;
    const war = on('figures') && shows('armies') && (marching() || E.f!.battles.length > 0);
    if (!extra && !war && !lively(cam.z, this.calm)) return false;
    const gap = E.mode === 'night' || E.speed > HURRY ? PACE.night : this.finger ? PACE.finger : PACE.mouse;
    return now - this.litAt > gap - 4;
  }
  private rested(now: number) {
    return (
      !this.dirty &&
      (this.quick || this.coarse < 1) &&
      !this.sharp &&
      !E.speed &&
      !E.playing &&
      !this.held &&
      E.screen === 'play' &&
      now - this.restAt > REST
    );
  }
  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    this.pace(now);
    const dt = now - this.last;
    this.last = now;
    this.drew = false;
    const m = E.m;
    if (!m || !E.f) return;
    if (this.plain !== !!recall('plainMap', false)) {
      this.plain = !this.plain;
      this.gl.prefer(this.plain);
    }
    this.newMap();
    this.repaint(now);
    if (now < this.settled || (this.owed && now - this.sheetsAt >= SHEETS)) this.dirty = true;
    if (steer(m, this.W, this.H, now, dt, this.calm)) this.dirty = true;
    // Whoever moved the camera, the land, the towns and the names have to follow it together.
    const view = `${cam.x}|${cam.y}|${cam.z}`;
    if (view !== this.seen) this.dirty = true;
    if (this.rested(now)) {
      this.sharp = 1;
      if (this.coarse < 1) this.size();
      else this.dirty = true;
    }
    const aimed = `${E.busy}|${E.power}|${E.aim}|${E.first}|${E.spade?.wide}`;
    if (aimed !== this.aimed) {
      this.aimed = aimed;
      this.dirty = true;
    }
    const urgent = this.urgent();
    if (this.late && !this.dirty) {
      this.late = false;
      this.owed = true;
      this.drawLand();
    }
    if (!this.dirty && !urgent && !this.ambient(now)) return;
    const t0 = performance.now();
    const all = this.dirty || !!E.shot;
    this.dirty = false;
    if (all) {
      this.late = this.owed = false;
      this.sheetsAt = now;
    }
    this.litAt = now;
    if (all) this.settle(now);
    hold(m, this.W, this.H);
    if (all) this.seen = `${cam.x}|${cam.y}|${cam.z}`;
    if (all) this.drawLand();
    this.drawSheets(now, all, urgent);
    this.count.ms += performance.now() - t0;
    track(this.pressable(), now);
    this.placeCard();
    if (E.film || E.shot) this.capture();
  };
  /** Moving again after a fine drawing goes back to the quick way. */
  private settle(now: number) {
    this.restAt = now;
    this.drew = true;
    if (this.sharp === 1) this.sharp = 2;
    else if (this.sharp === 2) {
      this.sharp = 0;
      if (this.coarse < 1) {
        this.size();
        this.dirty = false;
      }
    }
  }
  private drawLand() {
    const plain = ['cultures', 'tongues', 'faiths', 'land', 'heights', 'climate', 'goods', 'winds'].includes(
      E.mode,
    );
    const s = E.sel;
    const lit =
      s &&
      ((s.kind === 'polity' && !plain) ||
        (s.kind === 'culture' && E.mode === 'cultures') ||
        (s.kind === 'religion' && E.mode === 'faiths'));
    this.gl.draw(
      cam,
      this.scale(),
      lit ? s.id : 0,
      E.busy ? this.hover : -1,
      FILM.fine > 0 || (this.quick && (!this.sharp || (this.finger && look() !== 'rich'))),
      deviceScale(),
      on('relief') ? RELIEF : 1,
    );
    this.count.land++;
  }
  /** Draws a sheet once, or once for each side of the seam when a round world is seen across it. */
  private sheet(g: CanvasRenderingContext2D, now: number, draw: (s: Scene, turn: number) => void) {
    const d = deviceScale();
    g.setTransform(d, 0, 0, d, 0, 0);
    g.globalAlpha = 1;
    g.clearRect(0, 0, this.W, this.H);
    turns(E.m!, this.W).forEach((k, n) => {
      g.save();
      draw(this.scene(g, now, k), n);
      g.restore();
    });
  }
  /** `turn` is how many times round the world this copy of it lies. */
  private scene(g: CanvasRenderingContext2D, now: number, turn: number): Scene {
    const { W, H } = this;
    const cam = { x: at.x - turn * E.m!.w, y: at.y, z: at.z };
    return {
      g,
      m: E.m!,
      cam,
      W,
      H,
      X: x => (x - cam.x) * cam.z + W / 2,
      Y: y => (y - cam.y) * cam.z + H / 2,
      now,
      calm: this.calm,
      dark: E.mode === 'night',
      now2: E.view === null,
    };
  }
  private drawSheets(now: number, all: boolean, urgent: boolean) {
    this.known.hover = this.hover;
    if (all) this.sheet(this.pens.low, now, (s, n) => drawLow(s, this.known, deviceScale(), n === 0));
    // The top comes first, because it decides where battles gather. The sheets lie in their own order anyway.
    if (all || (urgent && E.busy) || (!this.calm && swaying())) {
      things.length = 0;
      this.known.fights = [];
      this.known.taken = [];
      this.sheet(this.pens.top, now, s => drawTop(s, this.known));
      this.found.top = nearest(things, this.W);
      this.count.top++;
    }
    const t = performance.now();
    things.length = 0;
    this.sheet(this.pens.mid, now, (s, n) => drawMid(s, this.known, n === 0));
    this.found.mid = nearest(things, this.W);
    this.count.mid++;
    this.count.midMs += performance.now() - t;
  }
  /** Keeps the card beside its traveller, inside the free part of the map. */
  private placeCard() {
    const el = this.at.card();
    const p = current();
    if (!el || !p) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const { x, y, r } = p.thing;
    const beside = x + r + 14 + w < this.W - 8 ? x + r + 14 : x - r - 14 - w;
    const narrow = this.W < 700;
    const left = Math.max(8, Math.min(this.W - w - 8, narrow ? x - w / 2 : beside));
    const above = y - r - h - 14;
    const wanted = narrow ? (above > 170 ? above : y + r + 14) : y - h / 2;
    const top = Math.max(narrow ? 170 : 104, Math.min(this.H - h - (narrow ? 70 : 60), wanted));
    el.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
  }
  /** One picture for a film or for the player to keep. */
  private capture() {
    const { low, mid, top } = this.at;
    const land = this.gl.face;
    const cv = E.film?.cv ?? document.createElement('canvas');
    if (!E.film) {
      cv.width = land.width;
      cv.height = land.height;
    }
    const q = cv.getContext('2d')!;
    q.setTransform(1, 0, 0, 1, 0, 0);
    for (const c of [land, low, mid, top]) q.drawImage(c, 0, 0, cv.width, cv.height);
    caption(q, cv.width);
    if (E.shot) {
      const f = E.shot;
      E.shot = null;
      f(cv);
    }
  }
}
