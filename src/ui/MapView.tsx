import { OVER, UNDER, things, type Scene } from './layers';
import { overlay } from './overlays';
import { look, on, recall, remember, still } from './settings';
import { drawNight } from '../render/night';
import { drawHosts, marching, musters } from '../render/armies';
import { useEffect, useRef, useState } from 'react';
import { LandView } from '../render/landview';
import { drawDetail } from '../render/detail';
import { paintMap, css } from '../render/paint';
import { carrier, fig, vessel } from '../render/folk';
import { lairs, remains, wildlife } from '../render/wild';
import {
  buildRivers,
  drawCities,
  drawWonders,
  drawLabels,
  fitLabels,
  type Cam,
  type Label,
  wide,
} from '../render/overlay';
import { cellAt } from '../sim/terrain';
import { PW, fee } from '../sim/powers';
import { E, useEngine } from './engine';
import type { CityV } from '../protocol';

const SERIF = '"Alegreya Variable", Georgia, serif';
const SANS = '"Alegreya Sans", "Gill Sans", sans-serif';
export const cam: Cam = { x: 88, y: 55, z: 6 };
export function MapView() {
  const e = useEngine();
  const gc = useRef<HTMLCanvasElement>(null);
  const oc = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const sc = useRef<HTMLCanvasElement>(null);
  const [tip, setTip] = useState<{ x: number; y: number; c: number } | null>(null);
  const S = useRef({
    hov: -1,
    painted: '',
    labels: [] as Label[],
    labelAt: 0,
    lit: 0,
    rivers: [] as ReturnType<typeof buildRivers>,
    mapVer: -1,
    drag: null as null | {
      x: number;
      y: number;
      cx: number;
      cy: number;
      moved: boolean;
      brush: number;
      last: number;
    },
    ptr: new Map<number, { x: number; y: number }>(),
    pinch: 0,
    W: 0,
    H: 0,
    dirty: true,
  });
  useEffect(() => {
    const g = oc.current!.getContext('2d')!;
    const s = S.current;
    // Phones take the graphics away from pages in the background. When they come back, everything is uploaded again.
    const light = matchMedia('(pointer: coarse)').matches;
    const again = () => {
      s.mapVer = -2;
      s.painted = '';
      s.dirty = true;
    };
    const without = () => !!recall('plainMap', false);
    let plain = without();
    const gl = new LandView(gc.current!, sc.current!, light, again, () => remember('plainMap', true), plain);
    let raf = 0;
    let alive = true;
    // While things move, phones and slow graphics reuse land that was drawn once. If even that is slow, the map gets a little coarser, never the text.
    let quick = light;
    let q = 1;
    let slow = 16;
    let last = 0;
    let drew = false;
    let rest = 0;
    // A canvas that is drawn once and then left alone is sometimes never put on the screen. So new land is drawn a few times.
    let settle = 0;
    let sharp = 0; // sharp: 0 moving, 1 about to redraw finely, 2 fine
    const K = () => (sharp ? 1 : q);
    const size = () => {
      const r = box.current!.getBoundingClientRect();
      const d = Math.min(2, devicePixelRatio || 1);
      s.W = r.width;
      s.H = r.height;
      for (const [c, k] of [
        [gc.current!, d * K()],
        [sc.current!, d * K()],
        [oc.current!, d],
      ] as const) {
        c.width = Math.max(1, Math.round(r.width * k));
        c.height = Math.max(1, Math.round(r.height * k));
      }
      s.dirty = true;
    };
    const ro = new ResizeObserver(size);
    ro.observe(box.current!);
    size();
    const draw = (now: number) => {
      if (!alive) return;
      raf = requestAnimationFrame(draw);
      const calm = still();
      const d = Math.min(2, devicePixelRatio || 1);
      if (drew && !sharp && now - last < 1000) {
        slow += (now - last - slow) * 0.12;
        if (slow > 45 && !quick) {
          quick = true;
          slow = 25;
        } else if (slow > 55 && q * d > 1.02) {
          q = Math.max(1 / d, q * 0.8);
          slow = 30;
          size();
        }
      }
      const dt = now - last;
      last = now;
      drew = false;
      const m = E.m;
      if (!m || !E.f) return;
      if (plain !== without()) {
        plain = !plain;
        gl.prefer(plain);
      }
      if (s.mapVer !== E.mapVer) {
        const fresh = gl.w !== m.w || s.mapVer === -1 || E.f.year < 6;
        s.mapVer = E.mapVer;
        gl.setMap(m);
        s.rivers = buildRivers(m);
        settle = now + 900;
        s.painted = '';
        if (fresh) {
          cam.x = m.w / 2;
          cam.y = m.h / 2;
          cam.z =
            E.screen === 'title'
              ? Math.max(s.W / m.w, s.H / m.h) * 1.15
              : s.W < 700
                ? Math.max(s.W / m.w, s.H / m.h)
                : Math.min(s.W / m.w, s.H / m.h) * 1.06;
        }
      }
      const key = `${E.mode}|${E.view ?? 'n' + E.f.year}|${E.ver}|${E.speed > 0}`;
      if (key !== s.painted) {
        s.painted = key;
        const l = E.layers()!;
        const over = overlay();
        gl.setPaint(paintMap(m, E.mode, l, E.pols, E.culs, E.rels, over));
        s.dirty = true;
        if (now - s.labelAt > (E.speed > 40 ? 500 : 220) || !E.speed) {
          s.labelAt = now;
          const by = over
            ? over.of
            : E.mode === 'cultures' || E.mode === 'tongues'
              ? l.cul
              : E.mode === 'faiths'
                ? l.rel
                : E.mode === 'land'
                  ? new Uint16Array(0)
                  : l.own;
          s.labels = by.length
            ? fitLabels(
                m,
                by,
                id =>
                  over
                    ? (over.list.find(q => q.id === id)?.name ?? '')
                    : E.mode === 'cultures' || E.mode === 'tongues'
                      ? (E.culs.get(id)?.name ?? '')
                      : E.mode === 'faiths'
                        ? (E.rels.get(id)?.name ?? '')
                        : E.polName(id),
                5,
              )
            : [];
        }
      }
      const busyPanel = E.screen === 'play' && (E.sel || E.f.game || E.f.pan || E.save?.trial);
      const low = innerHeight < 481;
      const beside = s.W > 860 || low;
      const sideX = busyPanel && beside ? (low ? Math.min(340, s.W * 0.48) : 380) / 2 / cam.z : 0;
      const sideY = busyPanel && !beside && !E.power ? (innerHeight * 0.2) / cam.z : 0;
      if (E.fly) {
        const tx = E.fly.x + sideX;
        const k = calm ? 1 : 1 - Math.pow(0.87, Math.max(1, dt / 16));
        cam.x += (tx - cam.x) * k;
        cam.y += (E.fly.y + sideY - cam.y) * k;
        if (E.fly.z) cam.z += (E.fly.z - cam.z) * k;
        if (
          (Math.abs(tx - cam.x) < 0.05 && Math.abs(E.fly.y + sideY - cam.y) < 0.05) ||
          now - E.fly.t > 1600
        ) {
          E.fly = null;
        }
        s.dirty = true;
      }
      if (now < settle) s.dirty = true;
      if (E.screen === 'title' && E.pane) {
        const f = E.pane;
        cam.z = Math.min(f.w / m.w, f.h / m.h);
        cam.x = m.w / 2 - (f.x + f.w / 2 - s.W / 2) / cam.z;
        cam.y = m.h / 2 - (f.y + f.h / 2 - s.H / 2) / cam.z;
      } else if (E.screen === 'title' && !calm) {
        cam.x = m.w / 2 + Math.sin(now / 21000) * m.w * 0.05;
        cam.y = m.h / 2 + Math.cos(now / 26000) * m.h * 0.04;
        s.dirty = true;
      }
      const busy =
        !!E.shot ||
        !!E.film ||
        E.pings.length > 0 ||
        E.f.battles.length > 0 ||
        marching() ||
        cam.z > 9 ||
        E.mode === 'trade' ||
        (E.mode === 'night' && !calm && now - s.lit > 90);
      if (
        !s.dirty &&
        (quick || q < 1) &&
        !sharp &&
        !E.speed &&
        !E.playing &&
        !s.ptr.size &&
        E.screen === 'play' &&
        now - rest > 450
      ) {
        sharp = 1;
        if (q < 1) size();
        else s.dirty = true;
      }
      if (!s.dirty && !busy) return;
      const moved = s.dirty || !!E.shot;
      if (moved) {
        rest = now;
        if (sharp === 1) sharp = 2;
        else if (sharp === 2) {
          sharp = 0;
          if (q < 1) size();
        }
      }
      s.dirty = false;
      s.lit = now;
      if (!E.pane) {
        const mz = Math.min(s.W / m.w, s.H / m.h) * 0.8;
        cam.z = Math.max(mz, Math.min(64, cam.z));
        cam.x = Math.max(0, Math.min(m.w, cam.x));
        cam.y = Math.max(0, Math.min(m.h, cam.y));
      }
      const sel =
        E.sel &&
        ((E.sel.kind === 'polity' && !['cultures', 'tongues', 'faiths', 'land'].includes(E.mode)) ||
          (E.sel.kind === 'culture' && E.mode === 'cultures') ||
          (E.sel.kind === 'religion' && E.mode === 'faiths'))
          ? E.sel.id
          : 0;
      if (moved) drew = true;
      if (moved) {
        gl.draw(
          cam,
          d * K(),
          sel,
          E.power ? s.hov : -1,
          quick && (!sharp || (light && look() !== 'rich')),
          d,
        );
      }
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, s.W, s.H);
      const X = (x: number) => (x - cam.x) * cam.z + s.W / 2;
      const Y = (y: number) => (y - cam.y) * cam.z + s.H / 2;
      g.save();
      g.translate(s.W / 2 - cam.x * cam.z, s.H / 2 - cam.y * cam.z);
      g.scale(cam.z, cam.z);
      const dark = E.mode === 'night';
      g.strokeStyle = dark ? 'rgba(20,36,58,.9)' : 'rgba(62,116,136,.82)';
      g.lineCap = 'round';
      for (const r of s.rivers) {
        if (r.w * cam.z < 0.35) continue;
        g.lineWidth = Math.max(r.w, 0.55 / cam.z);
        g.stroke(r.p);
      }
      g.restore();
      const now2 = E.view === null;
      if (cam.z >= 12 && E.screen === 'play' && !dark) {
        const yr = Math.round(E.year);
        drawDetail(
          g,
          m,
          E.layers()!,
          [...E.cities.values()].filter(c => c.founded <= yr && (!c.dead || c.dead > yr)),
          cam,
          s.W,
          s.H,
          d,
          `${E.mapVer}|${Math.floor(yr / (E.speed > 10 ? 40 : 5))}|${E.view === null}`,
        );
      }
      const scene: Scene = { g, m, cam, W: s.W, H: s.H, X, Y, now, calm, dark, now2 };
      things.length = 0;
      if (E.screen === 'play') for (const f of UNDER) f(scene);
      if (cam.z > 11 && E.screen === 'play' && !dark && on('wild')) {
        wildlife(g, m, E.layers()!.pop, cam, s.W, s.H, now, calm);
      }
      if (!dark && E.screen === 'play' && cam.z >= 5) {
        const yr = Math.round(E.year);
        const live = new Set<number>();
        for (const c of E.cities.values()) if (c.founded <= yr && (!c.dead || c.dead > yr)) live.add(c.cell);
        remains(
          g,
          m,
          E.cities.values(),
          yr,
          live,
          now2 ? E.f.live.soil : undefined,
          cam,
          s.W,
          s.H,
          SANS,
          E.mode === 'land',
        );
      }
      if (now2 && !dark && E.f.roads && (E.mode === 'trade' || E.mode === 'land' || cam.z > 6)) {
        oldRoads(g, X, Y);
      }
      if (now2 && !dark && (E.mode === 'trade' || cam.z > 6)) {
        routes(g, X, Y, now, calm || !on('figures'), s.W, s.H);
      }
      if (now2 && !dark && cam.z > 11 && E.screen === 'play' && on('figures')) {
        errands(g, X, Y, now, calm, s.W, s.H);
      }
      if (now2) {
        for (const c of E.f.battles) {
          const x = X(m.sx[c]);
          const y = Y(m.sy[c]);
          if (x < 0 || y < 0 || x > s.W || y > s.H) continue;
          const q = Math.max(2.2, cam.z * 0.2);
          const f = calm ? 0.8 : 0.5 + 0.5 * Math.sin(now / 160 + c);
          g.strokeStyle = `rgba(150,24,44,${0.35 + 0.5 * f})`;
          g.lineWidth = Math.max(1.2, q * 0.35);
          g.beginPath();
          g.moveTo(x - q, y - q);
          g.lineTo(x + q, y + q);
          g.moveTo(x + q, y - q);
          g.lineTo(x - q, y + q);
          g.stroke();
        }
      }
      const ital = E.mode === 'cultures' || E.mode === 'tongues' || E.mode === 'faiths';
      const boxes = drawLabels(
        g,
        s.labels,
        cam,
        s.W,
        s.H,
        SERIF,
        dark ? 'rgba(214,224,236,.62)' : ital ? '#2b2438' : '#14272f',
        dark ? 'rgba(8,16,30,.5)' : 'rgba(247,248,240,.72)',
        !ital,
      );
      if (E.mode !== 'land' || cam.z > 12) {
        let cs: CityV[];
        if (now2) cs = E.f.cities.filter(c => !c.dead);
        else {
          const k = E.ar.index(E.view!);
          const a = E.ar.cities[k];
          cs = [];
          for (let i = 1; i < a.length; i++) {
            if (a[i]) {
              const c = E.cities.get(i);
              if (c) cs.push({ ...c, pop: 2 ** ((a[i] - 1) / 18) - 1, cap: false });
            }
          }
        }
        if (dark) drawNight(g, m, E.layers()!, cs, cam, s.W, s.H, now, calm, s.painted);
        if (!dark || cam.z > 9) {
          drawCities(
            g,
            m,
            cs,
            cam,
            s.W,
            s.H,
            SANS,
            boxes,
            c => E.cityName(c),
            E.layers()!.tech,
            c => css(E.pols.get(E.layers()!.own[c.cell])?.color ?? 0xa8324a),
            dark,
          );
        }
        if (!dark) drawWonders(g, m, cs, cam, s.W, s.H, E.year, id => css(E.rels.get(id)?.color ?? 0xf4dc93));
      }
      const pin = (c: number, fill: string, ink: string, ch: string) => {
        const x = X(m.sx[c]);
        const y = Y(m.sy[c]) - 15;
        g.fillStyle = fill;
        g.strokeStyle = ink;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y + 13);
        g.lineTo(x - 7, y + 3);
        g.arc(x, y - 3, 9, 2.45, 0.69);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = ink;
        g.font = `800 14px ${SERIF}`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(ch, x, y - 2);
        g.textAlign = 'left';
      };
      if (now2 && !dark && (E.mode === 'cultures' || E.mode === 'knowledge')) {
        const put: number[] = [];
        for (const c of [...E.f.culs].sort((a, b) => b.pop - a.pop)) {
          if (c.still && !c.died && (cam.z > 5 || c.cells > 60)) {
            const t = `still since ${c.still}`;
            const x = X(m.sx[c.home]);
            const y = Y(m.sy[c.home]) + 13;
            g.font = `500 13px ${SANS}`;
            const w = wide(g, t) + 27;
            if (x < -w || y < -20 || x > s.W + w || y > s.H + 20) continue;
            let near = false;
            for (let k = 0; k < put.length; k += 2) {
              if (Math.abs(put[k] - x) < w && Math.abs(put[k + 1] - y) < 19) near = true;
            }
            if (near) continue;
            put.push(x, y);
            g.fillStyle = 'rgba(22,49,59,.86)';
            g.beginPath();
            g.roundRect(x - w / 2, y - 9, w, 18, 9);
            g.fill();
            g.fillStyle = '#f0c766';
            g.beginPath();
            g.arc(x - w / 2 + 11, y, 5, 0.9, 5.4);
            g.arc(x - w / 2 + 14, y, 4.4, 4.7, 1.6, true);
            g.closePath();
            g.fill();
            g.fillStyle = '#f2f6f2';
            g.textAlign = 'left';
            g.textBaseline = 'middle';
            g.fillText(t, x - w / 2 + 20, y + 0.5);
          }
        }
      }
      if (now2 && !dark && E.f.lairs && E.screen === 'play' && (cam.z > 4 || E.mode === 'land')) {
        lairs(g, m, E.f.lairs, cam, s.W, s.H, SANS);
      }
      if (E.screen === 'play') for (const f of OVER) f(scene);
      if (now2 && E.f.pan?.phase === 'live') {
        for (const q of E.f.pan.prayers ?? []) {
          pin(q.c, q.by ? '#a8324a' : '#d9a322', q.by ? '#ffffff' : '#16313b', '!');
        }
      }
      if (now2 && E.f.game?.phase === 'live') {
        E.f.game.said.forEach((q, i) => {
          if (q.state === 'open' && q.c >= 0) pin(q.c, '#f3efdc', '#a8324a', `${i + 1}`);
        });
      }
      if (now2 && E.mode === 'realms' && E.screen === 'play' && on('figures')) {
        musters(m, E.f.year, E.f.clash, id => E.pols.get(id), now, E.layers()!.tech);
        // Slower than this, a year outlasts the time a banner waits for news, so it waits as it does when paused.
        drawHosts(g, cam, s.W, s.H, now, E.speed < 1.5, calm);
      }
      if (E.power && E.aim >= 0) {
        const x = X(m.sx[E.aim]);
        const y = Y(m.sy[E.aim]);
        const r =
          (calm ? 1 : 1 + 0.12 * Math.sin(now / 240)) * Math.max(16, (PW[E.power].r ?? 1.5) * cam.z * 0.6);
        for (const [w, c] of [
          [5, 'rgba(22,49,59,.75)'],
          [2.5, '#f4c944'],
        ] as const) {
          g.lineWidth = w;
          g.strokeStyle = c;
          g.beginPath();
          g.arc(x, y, r, 0, 6.3);
          g.stroke();
        }
        s.dirty = true;
      }
      E.pings = E.pings.filter(p => now - p.t < 1900);
      for (const p of E.pings) {
        const f = (now - p.t) / 1900;
        if (f < 0) continue;
        const x = X(m.sx[p.c]);
        const y = Y(m.sy[p.c]);
        g.strokeStyle = `rgba(168,50,74,${(1 - f) * 0.9})`;
        g.lineWidth = p.big ? 3 : 1.6;
        g.beginPath();
        g.arc(x, y, 4 + f * (p.big ? 46 : 22), 0, 6.3);
        g.stroke();
      }
      if (E.power && s.hov >= 0 && PW[E.power].r) {
        g.strokeStyle = 'rgba(255,253,242,.95)';
        g.lineWidth = 2;
        g.setLineDash([6, 5]);
        g.beginPath();
        g.arc(X(m.sx[s.hov]), Y(m.sy[s.hov]), PW[E.power].r! * cam.z, 0, 6.3);
        g.stroke();
        g.setLineDash([]);
        s.dirty = true;
      }
      if (E.first && s.hov >= 0) {
        const p = E.pols.get(E.first);
        if (p) {
          g.strokeStyle = '#a8324a';
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(X(m.sx[p.cap]), Y(m.sy[p.cap]));
          g.lineTo(X(m.sx[s.hov]), Y(m.sy[s.hov]));
          g.stroke();
          s.dirty = true;
        }
      }
      if (E.film || E.shot) {
        const cv = E.film?.cv ?? document.createElement('canvas');
        if (!E.film) {
          cv.width = gl.face.width;
          cv.height = gl.face.height;
        }
        const q = cv.getContext('2d')!;
        q.setTransform(1, 0, 0, 1, 0, 0);
        q.drawImage(gl.face, 0, 0, cv.width, cv.height);
        q.drawImage(oc.current!, 0, 0, cv.width, cv.height);
        const u = cv.width / 1280;
        q.font = `800 ${44 * u}px ${SERIF}`;
        q.lineWidth = 8 * u;
        q.lineJoin = 'round';
        q.strokeStyle = dark ? 'rgba(10,20,36,.85)' : 'rgba(238,243,239,.85)';
        q.fillStyle = dark ? '#dfe8ee' : '#16313b';
        const era = [...E.eras].reverse().find(z => z.y <= E.year)?.n ?? '';
        for (const [t, yy, fz] of [
          [`Year ${Math.round(E.year)}`, 58, 44],
          [era, 90, 24],
        ] as [string, number, number][]) {
          q.font = `${fz > 30 ? 800 : 500} ${fz * u}px ${SERIF}`;
          q.strokeText(t, 26 * u, yy * u);
          q.fillText(t, 26 * u, yy * u);
        }
        if (E.shot) {
          const f = E.shot;
          E.shot = null;
          f(cv);
        }
      }
    };
    raf = requestAnimationFrame(draw);
    document.fonts?.ready.then(() => {
      s.dirty = true;
    });
    return () => {
      alive = false;
      gl.close();
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);
  const at = (x: number, y: number) => {
    const r = box.current!.getBoundingClientRect();
    const s = S.current;
    return E.m
      ? cellAt(E.m, (x - r.left - s.W / 2) / cam.z + cam.x, (y - r.top - s.H / 2) / cam.z + cam.y)
      : -1;
  };
  const zoom = (x: number, y: number, k: number) => {
    const r = box.current!.getBoundingClientRect();
    const s = S.current;
    const px = x - r.left - s.W / 2;
    const py = y - r.top - s.H / 2;
    const z = Math.max(2, Math.min(64, cam.z * k));
    cam.x += px / cam.z - px / z;
    cam.y += py / cam.z - py / z;
    cam.z = z;
    E.fly = null;
    s.dirty = true;
  };
  useEffect(() => {
    const b = box.current!;
    const wh = (ev: WheelEvent) => {
      ev.preventDefault();
      if (E.screen === 'title') return;
      zoom(ev.clientX, ev.clientY, Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0016)));
    };
    b.addEventListener('wheel', wh, { passive: false });
    return () => b.removeEventListener('wheel', wh);
  }, []);
  const click = (c: number) => {
    if (c < 0 || !E.m) return;
    const l = E.layers();
    if (!l) return;
    const own = l.own[c];
    if (E.power) {
      const p = PW[E.power];
      if (E.view !== null) {
        E.note('You are looking at the past. Return to the present to use powers.', 'bad');
        return;
      }
      if (p.target === 'cell') E.cast(p.key, c);
      else if (p.target === 'realm') E.cast(p.key, c, own || undefined);
      else if (p.target === 'pair') {
        if (!own) {
          E.note('No realm rules there. Pick land inside a border.', 'bad');
          return;
        }
        if (!E.first) {
          E.first = own;
          E.bump();
        } else {
          if (E.first === own) {
            E.note('Pick a different realm for the second one.', 'bad');
            return;
          }
          E.cast(p.key, c, E.first, own);
          E.first = null;
          E.bump();
        }
      }
      return;
    }
    if (!E.m.land[c]) {
      E.select(null);
      return;
    }
    if (cam.z > 7) {
      const t = E.f!.cities.find(q => q.cell === c && !q.dead);
      if (t && cam.z > 11) {
        E.select({ kind: 'city', id: t.id });
        return;
      }
      if (!t && cam.z > 9) {
        let q = 0;
        let y = 0;
        for (const x of E.cities.values()) {
          if (x.cell === c && x.dead > y) {
            q = x.id;
            y = x.dead;
          }
        }
        if (q) {
          E.select({ kind: 'city', id: q });
          return;
        }
      }
    }
    if (E.mode === 'cultures' || E.mode === 'tongues') E.select({ kind: 'culture', id: l.cul[c] });
    else if (E.mode === 'faiths') E.select({ kind: 'religion', id: l.rel[c] });
    else if (E.mode === 'realms' && own) E.select({ kind: 'polity', id: own });
    else E.select({ kind: 'cell', id: c });
  };
  const down = (ev: React.PointerEvent) => {
    if (E.screen === 'title') return;
    box.current!.setPointerCapture(ev.pointerId);
    const s = S.current;
    s.ptr.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    let brush = 0;
    if (E.power === 'grant' && E.view === null) {
      const c = at(ev.clientX, ev.clientY);
      brush = c >= 0 ? E.f!.live.own[c] : 0;
      if (!brush) E.note('Start inside the realm that should grow, then drag outward.', 'bad');
    }
    s.drag = { x: ev.clientX, y: ev.clientY, cx: cam.x, cy: cam.y, moved: false, brush, last: -1 };
    if (s.ptr.size === 2) {
      const [a, b] = [...s.ptr.values()];
      s.pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const move = (ev: React.PointerEvent) => {
    if (E.screen === 'title') return;
    const s = S.current;
    const c = at(ev.clientX, ev.clientY);
    if (c !== s.hov) {
      s.hov = c;
      s.dirty = true;
    }
    if (s.ptr.has(ev.pointerId)) s.ptr.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (s.ptr.size === 2) {
      const [a, b] = [...s.ptr.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (s.pinch) zoom((a.x + b.x) / 2, (a.y + b.y) / 2, d / s.pinch);
      s.pinch = d;
      if (s.drag) s.drag.moved = true;
      return;
    }
    if (s.drag) {
      const dx = ev.clientX - s.drag.x;
      const dy = ev.clientY - s.drag.y;
      if (Math.hypot(dx, dy) > 5) s.drag.moved = true;
      if (s.drag.brush) {
        if (c >= 0 && c !== s.drag.last && E.m!.land[c]) {
          s.drag.last = c;
          E.cast('grant', c, s.drag.brush);
        }
      } else if (s.drag.moved) {
        cam.x = s.drag.cx - dx / cam.z;
        cam.y = s.drag.cy - dy / cam.z;
        E.fly = null;
        s.dirty = true;
      }
      setTip(null);
    } else if (ev.pointerType === 'mouse') {
      const r = box.current!.getBoundingClientRect();
      setTip(c >= 0 ? { x: ev.clientX - r.left, y: ev.clientY - r.top, c } : null);
    }
  };
  const up = (ev: React.PointerEvent) => {
    const s = S.current;
    const d = s.drag;
    s.ptr.delete(ev.pointerId);
    s.pinch = 0;
    if (d && !d.moved && s.ptr.size === 0 && !d.brush) click(at(ev.clientX, ev.clientY));
    if (s.ptr.size === 0) s.drag = null;
  };
  return (
    <div
      ref={box}
      className={`map ${e.power ? 'armed' : ''}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={() => {
        setTip(null);
        S.current.hov = -1;
        S.current.dirty = true;
      }}
    >
      <canvas ref={gc} aria-label="World map" />
      <canvas ref={sc} aria-label="World map" hidden />
      <canvas ref={oc} aria-hidden="true" />
      {tip && <Tip {...tip} W={S.current.W} />}
    </div>
  );
}
/** Paving with nobody on it. It fades as the grass comes up. */
function oldRoads(g: CanvasRenderingContext2D, X: (x: number) => number, Y: (y: number) => number) {
  const m = E.m!;
  const w = Math.min(2.6, 0.9 + cam.z * 0.07);
  for (const r of E.f!.roads!) {
    const k = r.path.length;
    const on = 0.85 * (1 - (E.f!.year - r.used) / 760);
    g.beginPath();
    g.moveTo(X(m.sx[r.path[0]]), Y(m.sy[r.path[0]]));
    for (let i = 1; i < k - 1; i++) {
      const a = r.path[i];
      const b = r.path[i + 1];
      g.quadraticCurveTo(X(m.sx[a]), Y(m.sy[a]), X((m.sx[a] + m.sx[b]) / 2), Y((m.sy[a] + m.sy[b]) / 2));
    }
    g.lineTo(X(m.sx[r.path[k - 1]]), Y(m.sy[r.path[k - 1]]));
    g.setLineDash([w * 2.2, w * 1.9]);
    g.strokeStyle = `rgba(52,44,34,${on * 0.5})`;
    g.lineWidth = w + 1.4;
    g.stroke();
    g.strokeStyle = `rgba(238,230,208,${on})`;
    g.lineWidth = w;
    g.stroke();
  }
  g.setLineDash([]);
}
function routes(
  g: CanvasRenderingContext2D,
  X: (x: number) => number,
  Y: (y: number) => number,
  now: number,
  calm: boolean,
  W: number,
  H: number,
) {
  const m = E.m!;
  const L = E.layers()!;
  const busy = new Set<number>();
  const room = 13 + cam.z * 0.4;
  for (const r of E.f!.routes) {
    const k = r.path.length;
    if (k < 2) continue;
    g.beginPath();
    g.moveTo(X(m.sx[r.path[0]]), Y(m.sy[r.path[0]]));
    for (let i = 1; i < k - 1; i++) {
      const a = r.path[i];
      const b = r.path[i + 1];
      g.quadraticCurveTo(X(m.sx[a]), Y(m.sy[a]), X((m.sx[a] + m.sx[b]) / 2), Y((m.sy[a] + m.sy[b]) / 2));
    }
    g.lineTo(X(m.sx[r.path[k - 1]]), Y(m.sy[r.path[k - 1]]));
    g.strokeStyle = r.sea ? 'rgba(24,62,84,.55)' : 'rgba(110,62,24,.6)';
    g.lineWidth = Math.min(3, 0.8 + r.v * 0.25);
    g.setLineDash(r.sea ? [2, 5] : [6, 4]);
    g.stroke();
    g.setLineDash([]);
    if (!calm) {
      const n = 1 + Math.floor(k / 14);
      for (let q = 0; q < n; q++) {
        let t = (now / (700 * k) + q / n + r.path[0] * 0.37) % 2;
        t = t > 1 ? 2 - t : t;
        const f = t * (k - 1);
        const i = Math.min(k - 2, Math.floor(f));
        const u = f - i;
        const a = r.path[i];
        const b = r.path[i + 1];
        const land = m.land[a];
        const x = X(m.sx[a] + (m.sx[b] - m.sx[a]) * u);
        const y = Y(m.sy[a] + (m.sy[b] - m.sy[a]) * u);
        if (x < -30 || y < -30 || x > W + 30 || y > H + 30) continue;
        /* one traveller to a patch, or trunk roads clog */ const patch =
          Math.floor(x / room) * 4096 + Math.floor(y / room);
        if (busy.has(patch) || busy.has(patch + 1) || busy.has(patch + 4096)) continue;
        busy.add(patch);
        const tech = Math.max(L.tech[r.path[0]], L.tech[r.path[k - 1]]);
        const dry = m.biome[a] === 8 || m.biome[a] === 7;
        const back = (now / (700 * k) + q / n + r.path[0] * 0.37) % 2 > 1;
        const own = E.pols.get(L.own[back ? r.path[k - 1] : r.path[0]]);
        fig(
          g,
          land ? carrier(tech, dry) : vessel(tech),
          Math.floor(now / 260 + q) & 1,
          css(own?.color ?? 0x5f93a3),
          x,
          y,
          Math.min(34, 15 + cam.z * 1.05),
          m.sx[b] < m.sx[a] !== back,
        );
      }
    }
  }
}
/** Close up, townsfolk walk out to the fields and home again. */
function errands(
  g: CanvasRenderingContext2D,
  X: (x: number) => number,
  Y: (y: number) => number,
  now: number,
  calm: boolean,
  W: number,
  H: number,
) {
  const m = E.m!;
  const L = E.layers()!;
  const z = cam.z;
  for (const c of E.f!.cities) {
    if (c.dead) continue;
    const x = X(m.sx[c.cell]);
    const y = Y(m.sy[c.cell]);
    if (x < -80 || y < -80 || x > W + 80 || y > H + 80) continue;
    const n = Math.min(5, 1 + Math.floor(Math.sqrt(c.pop) / 4));
    const hue = css(E.culs.get(L.cul[c.cell])?.color ?? 0x5f93a3);
    for (let k = 0; k < n; k++) {
      const a = c.cell * 1.7 + k * 2.4;
      const r = 0.9 + ((c.cell * 7 + k * 13) % 10) / 9;
      const tx = m.sx[c.cell] + Math.cos(a) * r * 1.3;
      const ty = m.sy[c.cell] + Math.sin(a) * r;
      const at = Math.round(ty) * m.w + Math.round(tx);
      if (!m.land[at]) continue;
      let t = calm ? 0.7 : (now / (9000 + r * 3000) + k * 0.31 + c.cell * 0.17) % 2;
      const back = t > 1;
      if (back) t = 2 - t;
      t = Math.min(1, t * 1.15);
      const rest = t >= 1;
      fig(
        g,
        back ? 'porter' : 'walker',
        calm || rest ? 0 : Math.floor(now / 220 + k) & 1,
        hue,
        x + (tx - m.sx[c.cell]) * z * t,
        y + (ty - m.sy[c.cell]) * z * t,
        Math.min(30, 8 + z * 0.75),
        Math.cos(a) < 0 !== back,
      );
    }
  }
}
function Tip({ x, y, c, W }: { x: number; y: number; c: number; W: number }) {
  const l = E.layers();
  const m = E.m;
  if (!l || !m || !m.land[c]) return null;
  const p = E.pols.get(l.own[c]);
  const k = E.culs.get(l.cul[c]);
  const r = E.rels.get(l.rel[c]);
  const k2 = l.cul2?.[c] ? E.culs.get(l.cul2[c]) : null;
  const oc = l.occ?.[c] ? E.pols.get(l.occ[c]) : null;
  const r2 = l.rel2?.[c] ? E.rels.get(l.rel2[c]) : null;
  const pan = E.f?.pan;
  const pw = E.power ? PW[E.power] : null;
  let cost = 0;
  let far = false;
  if (pw && pan?.gods.length) {
    const mine = (i: number) =>
      pan.of[l.rel[i]] === 1 || (!!l.rel2?.[i] && (l.rmix?.[i] ?? 0) > 21 && pan.of[l.rel2[i]] === 1);
    const realm = pw.target !== 'cell' ? E.pols.get(E.first ?? l.own[c]) : null;
    if (pw.target === 'cell' || realm) {
      far = !(mine(c) && pw.target !== 'realm') && !(realm && mine(realm.cap));
      cost = fee(pan.gods[0], pw.key) * (far ? 2 : 1);
    }
  }
  const right = x > W - 270;
  return (
    <div
      className="tip"
      style={{ left: right ? undefined : x + 16, right: right ? W - x + 16 : undefined, top: y + 14 }}
    >
      <b>{p ? E.polName(p.id) : 'No ruler'}</b>
      {oc && <span>held by the army of {oc.name}</span>}
      <span>
        <i style={{ background: k ? css(k.color) : '' }} />
        {k?.name}
        {k2 && l.mix && l.mix[c] > 26 ? ` and ${k2.name}` : ''}
      </span>
      <span>
        <i style={{ background: r ? css(r.color) : '' }} />
        {r?.name}
        {r2 && l.rmix && l.rmix[c] > 26 ? ` and ${r2.name}` : ''}
      </span>
      {cost > 0 && (
        <span className={pan!.gods[0].power < cost ? 'dear' : 'cost'}>
          Costs {cost} power here{far ? ', double: no one prays to you' : ''}
        </span>
      )}
    </div>
  );
}
