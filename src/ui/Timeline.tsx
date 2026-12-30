import { useEffect, useMemo, useRef, useState } from 'react';
import { E, useEngine } from './engine';
const RH = 320;
/** The world's population through time, one band per realm, as wide as its share of humanity. */
class Bands {
  cv = document.createElement('canvas');
  n = 0;
  w = 0;
  ends: { id: number; y0: number; y1: number }[][] = [];
  cut = -1;
  ghost: {
    cv: HTMLCanvasElement;
    from: number;
    to: number;
    labels: { n: string; y: number; m: number; h: number }[];
  } | null = null;
  /** Keep the history that a rewind erased, so the two can be compared. */
  keep() {
    if (E.cutAt < 0) {
      this.ghost = null;
      return;
    }
    if (this.n < 4 || this.ends.length < this.n) return;
    const last = this.years[this.n - 1];
    if (last < E.cutAt + 60) return;
    const c = document.createElement('canvas');
    c.width = this.n;
    c.height = RH;
    c.getContext('2d')!.drawImage(this.cv, 0, 0);
    const best = new Map<number, { h: number; k: number; m: number }>();
    this.ends.forEach((e, k) => {
      for (const b of e) {
        const t = b.y1 - b.y0;
        const q = best.get(b.id);
        if (!q || t > q.h) best.set(b.id, { h: t, k, m: (b.y0 + b.y1) / 2 });
      }
    });
    this.ghost = {
      cv: c,
      from: E.cutAt,
      to: last,
      labels: [...best]
        .sort((a, b) => b[1].h - a[1].h)
        .slice(0, 40)
        .map(([id, b]) => ({ n: this.names.get(id) ?? '', y: this.years[b.k], m: b.m, h: b.h })),
    };
  }
  years: number[] = [];
  names = new Map<number, string>();
  sync() {
    const ar = E.ar;
    const N = ar.years.length;
    if (N < this.n || this.cut !== E.mapVer) {
      this.keep();
      this.n = 0;
      this.ends = [];
      this.years = [];
      this.names.clear();
      this.cut = E.mapVer;
    }
    if (N > this.w) {
      const w = Math.max(256, N * 2);
      const old = this.cv;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = RH;
      if (this.n) c.getContext('2d')!.drawImage(old, 0, 0);
      this.cv = c;
      this.w = w;
    }
    if (this.n === N) return;
    const g = this.cv.getContext('2d')!;
    if (this.n === 0) g.clearRect(0, 0, this.w, RH);
    const pos = new Map(E.order.map((id, i) => [id, i]));
    for (let k = this.n; k < N; k++) {
      const a = ar.pols[k];
      const q: [number, number][] = [];
      let tot = 0;
      for (let i = 0; i < a.length; i += 3) {
        q.push([a[i], a[i + 2]]);
        tot += a[i + 2];
      }
      q.sort((x, y) => (pos.get(x[0]) ?? 0) - (pos.get(y[0]) ?? 0));
      let y = 0;
      const e: { id: number; y0: number; y1: number }[] = [];
      g.clearRect(k, 0, 1, RH);
      for (const [id, p] of q) {
        const h = (p / (tot || 1)) * RH;
        const c = E.pols.get(id)?.color ?? 0x999999;
        g.fillStyle = `#${c.toString(16).padStart(6, '0')}`;
        g.fillRect(k, y, 1, h + 0.6);
        e.push({ id, y0: y / RH, y1: (y + h) / RH });
        y += h;
        if (h > 3) {
          g.fillStyle = 'rgba(16,35,43,.3)';
          g.fillRect(k, y - 0.8, 1, 0.8);
        }
      }
      this.ends.push(e);
    }
    this.years = [...ar.years];
    for (const [id] of E.pols) this.names.set(id, E.polName(id, 1e9));
    this.n = N;
  }
}
const bands = new Bands();
export function Timeline() {
  const e = useEngine();
  const cv = useRef<HTMLCanvasElement>(null);
  const [big, setBig] = useState(false);
  const [hov, setHov] = useState<{ x: number; y: number; year: number; id: number } | null>(null);
  const drag = useRef(false);
  const span = useMemo(() => {
    const y = e.f?.year ?? 0;
    let s = 600;
    while (s < Math.max(y, big ? (bands.ghost?.to ?? 0) : 0) * 1.04) s = Math.ceil((s * 1.3) / 100) * 100;
    return s;
  }, [e.f?.year, big, e.mapVer]);
  useEffect(() => {
    let raf = 0;
    const paint = () => {
      const c = cv.current;
      if (!c) return;
      const r = c.getBoundingClientRect();
      const d = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) {
        c.width = Math.round(r.width * d);
        c.height = Math.round(r.height * d);
      }
      bands.sync();
      const g = c.getContext('2d')!;
      g.setTransform(d, 0, 0, d, 0, 0);
      const W = r.width;
      const H = r.height;
      const top = 17;
      const gh = big ? bands.ghost : null;
      const gH = gh ? Math.round((H - 32) * 0.34) : 0;
      const bot = 15 + (gH ? gH + 24 : 0);
      const h = H - top - bot;
      g.clearRect(0, 0, W, H);
      const X = (y: number) => (y / span) * W;
      const N = bands.n;
      if (!N) return;
      g.fillStyle = 'rgba(22,49,59,.07)';
      g.fillRect(0, top, W, h);
      g.imageSmoothingEnabled = false;
      const last = E.ar.years[N - 1];
      g.drawImage(bands.cv, 0, 0, N, RH, 0, top, X(last + 5), h);
      // Name a band where it is thickest, if the name fits.
      const best = new Map<number, { h: number; k: number; m: number }>();
      for (let k = 0; k < N; k++) {
        for (const b of bands.ends[k]) {
          const t = b.y1 - b.y0;
          const q = best.get(b.id);
          if (!q || t > q.h) best.set(b.id, { h: t, k, m: (b.y0 + b.y1) / 2 });
        }
      }
      const lo = Math.max(
        0,
        bands.ends.findIndex(q => q.length),
      );
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const put: number[][] = [];
      for (const [id, b] of [...best].sort((x, y) => y[1].h - x[1].h).slice(0, big ? 90 : 34)) {
        const px = b.h * h;
        if (px < 11) break;
        const s = Math.min(big ? 22 : 15, 8 + px * 0.16);
        const t = E.polName(id, 1e9);
        g.font = `600 ${s}px "Alegreya Variable", serif`;
        const w = g.measureText(t).width;
        if (w > X(last) - X(E.ar.years[lo]) - 6) continue;
        const x = Math.max(X(E.ar.years[lo]) + w / 2 + 4, Math.min(X(last) - w / 2 - 4, X(E.ar.years[b.k])));
        const y = top + b.m * h;
        const bx = [x - w / 2 - 3, y - s * 0.6, x + w / 2 + 3, y + s * 0.6];
        if (put.some(q => bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1])) continue;
        put.push(bx);
        g.lineWidth = 2.6;
        g.strokeStyle = 'rgba(255,255,250,.6)';
        g.strokeText(t, x, y);
        g.fillStyle = '#10232b';
        g.fillText(t, x, y);
      }
      g.font = '500 12px "Alegreya Sans", sans-serif';
      g.textBaseline = 'alphabetic';
      g.fillStyle = '#48626a';
      g.textAlign = 'center';
      const st = [50, 100, 200, 250, 500, 1000].find(x => X(x) > 62) ?? 1000;
      for (let y = st; y < span; y += st) {
        g.fillText(String(y), X(y), H - bot + 12);
        g.fillRect(X(y), H - bot, 1, 3);
      }
      g.textAlign = 'left';
      const er = E.eras;
      er.forEach((q, i) => {
        const x0 = X(q.y);
        const x1 = X(er[i + 1]?.y ?? E.f?.year ?? q.y);
        g.fillStyle = i % 2 ? 'rgba(22,49,59,.10)' : 'rgba(22,49,59,.17)';
        g.fillRect(x0, 0, Math.max(1, x1 - x0 - 1), 14);
        g.font = '500 11.5px "Alegreya Sans", sans-serif';
        if (g.measureText(q.n).width < x1 - x0 - 8) {
          g.fillStyle = '#16313b';
          g.fillText(q.n, x0 + 4, 11);
        }
      });
      if (gh) {
        const t0 = H - gH;
        g.fillStyle = 'rgba(22,49,59,.07)';
        g.fillRect(0, t0, W, gH);
        g.globalAlpha = 0.62;
        g.imageSmoothingEnabled = false;
        g.drawImage(gh.cv, 0, t0, X(gh.to + 5), gH);
        g.globalAlpha = 1;
        g.fillStyle = '#a8324a';
        g.fillRect(X(gh.from) - 1, t0 - 6, 2, gH + 6);
        g.font = '500 14px "Alegreya Sans", sans-serif';
        g.textAlign = 'left';
        g.fillText(`The history you undid. You turned back to year ${gh.from}.`, 8, t0 - 8);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const done: number[][] = [];
        for (const l of gh.labels) {
          const px = l.h * gH;
          if (px < 11) break;
          const s = Math.min(18, 8 + px * 0.16);
          g.font = `600 ${s}px "Alegreya Variable", serif`;
          const w = g.measureText(l.n).width;
          const x = Math.min(X(gh.to) - w / 2 - 4, Math.max(w / 2 + 4, X(l.y)));
          const y = t0 + l.m * gH;
          if (done.some(q => Math.abs(q[0] - x) < (q[2] + w) / 2 + 5 && Math.abs(q[1] - y) < s * 1.1)) {
            continue;
          }
          done.push([x, y, w]);
          g.lineWidth = 2.6;
          g.strokeStyle = 'rgba(255,255,250,.6)';
          g.strokeText(l.n, x, y);
          g.fillStyle = '#10232b';
          g.fillText(l.n, x, y);
        }
        g.textBaseline = 'alphabetic';
      }
      const gm = E.f?.game;
      if (gm && gm.phase === 'live') {
        g.fillStyle = 'rgba(168,50,74,.85)';
        g.fillRect(X(gm.end), top, 2, h);
      }
      const cx = X(E.year);
      g.fillStyle = '#16313b';
      g.fillRect(cx - 1, 0, 2, H - bot + 3);
      g.beginPath();
      g.moveTo(cx - 6, H - bot + 9);
      g.lineTo(cx + 6, H - bot + 9);
      g.lineTo(cx, H - bot);
      g.fill();
    };
    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  });
  useEffect(() => {
    const o = new ResizeObserver(() => E.bump());
    if (cv.current) o.observe(cv.current);
    return () => o.disconnect();
  }, []);
  const yr = (x: number) => {
    const r = cv.current!.getBoundingClientRect();
    return Math.max(0, Math.min(E.f?.year ?? 0, ((x - r.left) / r.width) * span));
  };
  const look = (ev: React.PointerEvent) => {
    const r = cv.current!.getBoundingClientRect();
    const y = yr(ev.clientX);
    const k = E.ar.index(y);
    const full = r.height - 32;
    const v = (ev.clientY - r.top - 17) / (full - (big && bands.ghost ? Math.round(full * 0.34) + 24 : 0));
    const b = bands.ends[k]?.find(q => v >= q.y0 && v <= q.y1);
    return { x: ev.clientX - r.left, y: ev.clientY - r.top, year: Math.round(y), id: b?.id ?? 0 };
  };
  return (
    <section className={`timeline ${big ? 'tall' : ''}`} aria-label="Timeline of realms">
      <canvas
        ref={cv}
        role="slider"
        tabIndex={0}
        aria-label="Year shown on the map"
        aria-valuemin={0}
        aria-valuemax={e.f?.year ?? 0}
        aria-valuenow={Math.round(e.year)}
        onKeyDown={ev => {
          const s = ev.shiftKey ? 50 : 5;
          if (ev.key === 'ArrowLeft') E.scrub(Math.max(0, E.year - s));
          if (ev.key === 'ArrowRight') E.scrub(E.year + s);
        }}
        onPointerDown={ev => {
          drag.current = true;
          ev.currentTarget.setPointerCapture(ev.pointerId);
          E.scrub(Math.round(yr(ev.clientX)));
        }}
        onPointerMove={ev => {
          setHov(look(ev));
          if (drag.current) E.scrub(Math.round(yr(ev.clientX)));
        }}
        onPointerUp={ev => {
          drag.current = false;
          const l = look(ev);
          if (l.id && big) E.select({ kind: 'polity', id: l.id });
        }}
        onPointerLeave={() => setHov(null)}
      />
      {hov && hov.id > 0 && (
        <div
          className="tip"
          style={{
            left: Math.min(hov.x + 12, (cv.current?.clientWidth ?? 400) - 210),
            bottom: `calc(100% - ${hov.y - 8}px)`,
          }}
        >
          <b>{E.polName(hov.id, hov.year)}</b>
          <span>Year {hov.year}</span>
        </div>
      )}
      <button className="grow" onClick={() => setBig(!big)} aria-expanded={big}>
        {big ? 'Shrink timeline' : 'Enlarge timeline'}
      </button>
    </section>
  );
}
