// The timeline under the map. Drag to look at the past, scroll or pinch to stretch time, press a sign to go to what happened.
import { SAY } from '../words/screen';
import { useEffect, useReducer, useRef, useState } from 'react';
import { E, CLOSE, useEngine } from './engine';
import { on, useSettings } from './settings';
import { bands } from './timeline/bands';
import { MARK_R, marksIn, plain, type Mark } from './timeline/marks';
import { drawTimeline, markY, plan } from './timeline/paint';
import { follow, panTo, reveal, wholeSpan, zoomAt, type Zoom } from './timeline/span';
import './css/timeline.css';

/** What is in view. It outlives the component and starts afresh with each world. */
const view = { zoom: null as Zoom, world: null as unknown, year: 0 };
/** Fingers wander. Less than this is a press, more is a drag. */
const SLIP = 7;

interface Hover {
  x: number;
  y: number;
  year: number;
  id: number;
  mark: Mark | null;
}
/** What the pointer is doing, from the first touch to the last finger up. */
interface Hold {
  fingers: Map<number, number>;
  mode: 'none' | 'wait' | 'scrub' | 'pinch' | 'mark';
  x: number;
  mark: Mark | null;
  gap: number;
  mid: number;
  /** Where time stood before the press, for a double press or a pinch that takes it back. */
  before: { at: number; view: number | null; speed: number };
}
const newHold = (): Hold => ({
  fingers: new Map(),
  mode: 'none',
  x: 0,
  mark: null,
  gap: 0,
  mid: 0,
  before: { at: 0, view: null, speed: 0 },
});
const present = () => E.f?.year ?? 0;

export function Timeline() {
  const e = useEngine();
  useSettings();
  const cv = useRef<HTMLCanvasElement>(null);
  const hold = useRef(newHold());
  const [big, setBig] = useState(false);
  const [hov, setHov] = useState<Hover | null>(null);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const whole = wholeSpan(Math.max(present(), big ? (bands.ghost?.to ?? 0) : 0));

  if (view.world !== e.save) {
    view.world = e.save;
    view.zoom = null;
  }
  if (view.year !== e.year) {
    if (hold.current.mode === 'none') view.zoom = follow(view.zoom, view.year, e.year);
    view.year = e.year;
  }
  const zoom = view.zoom;
  const setZoom = (z: Zoom) => {
    view.zoom = z;
    // What was under the pointer is somewhere else now.
    setHov(null);
    redraw();
  };
  const layout = () => {
    const { clientWidth: w, clientHeight: h } = cv.current!;
    return plan(w, h, view.zoom, whole, big);
  };
  const width = () => cv.current!.clientWidth;
  const marks = () => (on('marks') ? marksIn(view.zoom, width()) : []);
  const place = (ev: { clientX: number; clientY: number }) => {
    const r = cv.current!.getBoundingClientRect();
    return [ev.clientX - r.left, ev.clientY - r.top];
  };
  const yearAt = (x: number) => Math.round(Math.max(0, Math.min(present(), layout().year(x))));
  const markAt = (x: number, y: number, reach: number) => {
    if (Math.abs(y - markY(layout())) > reach) return null;
    const d = (m: Mark) => Math.abs(m.x - x);
    return (
      marks()
        .filter(m => d(m) < reach)
        .sort((a, b) => d(a) - d(b))[0] ?? null
    );
  };
  const look = (ev: React.PointerEvent): Hover => {
    const [x, y] = place(ev);
    const p = layout();
    const year = yearAt(x);
    const v = (y - p.top) / p.h;
    const band = bands.ends[E.ar.index(year)]?.find(q => v >= q.y0 && v <= q.y1);
    return { x, y, year, id: band?.id ?? 0, mark: markAt(x, y, MARK_R + 3) };
  };

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const c = cv.current;
      if (!c) return;
      const r = c.getBoundingClientRect();
      const d = Math.min(2, devicePixelRatio || 1);
      const w = Math.round(r.width * d);
      const h = Math.round(r.height * d);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      bands.sync();
      const g = c.getContext('2d')!;
      g.setTransform(d, 0, 0, d, 0, 0);
      const lit = hov?.mark ?? null;
      drawTimeline(g, { W: r.width, H: r.height, zoom: view.zoom, whole, big, marks: marks(), lit });
    });
    return () => cancelAnimationFrame(raf);
  });
  useEffect(() => {
    const o = new ResizeObserver(() => redraw());
    if (cv.current) o.observe(cv.current);
    return () => o.disconnect();
  }, []);

  // The wheel must be able to stop the page from scrolling, which React's own listener may not.
  const wheel = useRef<(ev: WheelEvent) => void>(() => {});
  wheel.current = ev => {
    ev.preventDefault();
    const unit = ev.deltaMode === 1 ? 24 : ev.deltaMode === 2 ? 300 : 1;
    const dx = ev.deltaX * unit;
    const dy = ev.deltaY * unit;
    if (ev.shiftKey || Math.abs(dx) > Math.abs(dy)) {
      if (view.zoom) pan(view.zoom.from + ((dx || dy) / width()) * view.zoom.wide);
      return;
    }
    // Pinching a touchpad arrives as a wheel with Ctrl held and very small steps.
    const rate = ev.ctrlKey ? 0.012 : 0.0022;
    const [x] = place(ev);
    setZoom(
      zoomAt(view.zoom, Math.exp(Math.max(-250, Math.min(250, dy)) * rate), x / width(), whole, present()),
    );
  };
  useEffect(() => {
    const c = cv.current!;
    const f = (ev: WheelEvent) => wheel.current(ev);
    c.addEventListener('wheel', f, { passive: false });
    return () => c.removeEventListener('wheel', f);
  }, []);
  const pan = (from: number) => setZoom(panTo(view.zoom, from, whole, present()));
  /** From the buttons and keys: around the playhead when it is in sight, else around the middle. */
  const step = (factor: number) => {
    const at = layout().x(E.year) / width();
    setZoom(zoomAt(view.zoom, factor, at >= 0 && at <= 1 ? at : 0.5, whole, present()));
  };
  const goTo = (m: Mark) => {
    const [ev] = m.evs;
    E.scrub(ev.y);
    E.go(ev.c, CLOSE.thing);
  };
  const giveBack = () => {
    const b = hold.current.before;
    E.scrub(b.view);
    if (b.speed) E.run(b.speed);
  };

  const spread = () => {
    const [a, b] = [...hold.current.fingers.values()];
    return { gap: Math.max(20, Math.abs(a - b)), mid: (a + b) / 2 };
  };
  const down = (ev: React.PointerEvent) => {
    const h = hold.current;
    const [x, y] = place(ev);
    ev.currentTarget.setPointerCapture(ev.pointerId);
    h.fingers.set(ev.pointerId, x);
    if (h.fingers.size > 2) return;
    if (h.fingers.size === 2) {
      if (h.mode === 'scrub') giveBack();
      h.mode = 'pinch';
      Object.assign(h, spread());
      return;
    }
    const t = performance.now();
    if (t - h.before.at > 450) h.before = { at: t, view: E.view, speed: E.speed };
    h.x = x;
    const touch = ev.pointerType === 'touch';
    h.mark = markAt(x, y, touch ? 16 : MARK_R + 3);
    // A finger waits before it scrubs, because a second one may be on its way.
    h.mode = h.mark ? 'mark' : touch ? 'wait' : 'scrub';
    if (h.mode === 'scrub') E.scrub(yearAt(x));
  };
  const move = (ev: React.PointerEvent) => {
    const h = hold.current;
    const [x] = place(ev);
    if (h.fingers.has(ev.pointerId)) h.fingers.set(ev.pointerId, x);
    if (h.mode === 'pinch') {
      if (h.fingers.size < 2) return;
      const s = spread();
      const z = zoomAt(view.zoom, h.gap / s.gap, s.mid / width(), whole, present());
      setZoom(z && panTo(z, z.from - ((s.mid - h.mid) / width()) * z.wide, whole, present()));
      Object.assign(h, s);
      return;
    }
    if ((h.mode === 'wait' || h.mode === 'mark') && Math.abs(x - h.x) > SLIP) h.mode = 'scrub';
    if (h.mode === 'scrub') E.scrub(yearAt(x));
    setHov(look(ev));
  };
  const up = (ev: React.PointerEvent) => {
    const h = hold.current;
    const { mode, mark } = h;
    h.fingers.delete(ev.pointerId);
    // The finger left over from a pinch does nothing until it is lifted too.
    if (h.fingers.size) return;
    h.mode = 'none';
    if (ev.type === 'pointercancel') return;
    if (mode === 'mark' && mark) goTo(mark);
    if (mode === 'wait') E.scrub(yearAt(h.x));
    if ((mode === 'wait' || mode === 'scrub') && big) {
      const l = look(ev);
      if (l.id) E.select({ kind: 'polity', id: l.id });
    }
    if (ev.pointerType === 'touch') setHov(null);
  };
  const keys = (ev: React.KeyboardEvent) => {
    const fine = view.zoom ? Math.max(1, Math.round(view.zoom.wide / 100)) : 5;
    // The last two years count as the present, so a single step back from it would go nowhere.
    const s = Math.max(E.view === null ? 3 : 1, fine * (ev.shiftKey ? 10 : 1));
    if (ev.key === 'ArrowLeft') E.scrub(Math.max(0, E.year - s));
    else if (ev.key === 'ArrowRight') E.scrub(E.view === null ? null : E.year + s);
    else if (ev.key === 'Home') E.scrub(0);
    else if (ev.key === 'End') E.scrub(null);
    else if (ev.key === '+' || ev.key === '=') step(0.6);
    else if (ev.key === '-') step(1 / 0.6);
    else return;
    ev.preventDefault();
    setHov(null);
    if (/^(Arrow|Home|End)/.test(ev.key)) view.zoom = reveal(view.zoom, E.year);
  };

  return (
    <section className={`timeline ${big ? 'tall' : ''}`} aria-label="Timeline of realms">
      <canvas
        ref={cv}
        role="slider"
        tabIndex={0}
        aria-label="Year shown on the map"
        aria-valuemin={0}
        aria-valuemax={present()}
        aria-valuenow={Math.round(e.year)}
        style={hov?.mark ? { cursor: 'pointer' } : undefined}
        onKeyDown={keys}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => setHov(null)}
        onDoubleClick={() => {
          if (!view.zoom) return;
          giveBack();
          setZoom(null);
        }}
      />
      {hov && <Tip h={hov} width={cv.current?.clientWidth ?? 400} />}
      {zoom && <PanBar zoom={zoom} whole={whole} pan={pan} />}
      <div className="zoomers">
        {zoom && (
          <button className="unzoom" title="Or press the timeline twice" onClick={() => setZoom(null)}>
            {SAY.wholeHistory}
          </button>
        )}
        <button className="grow" onClick={() => setBig(!big)} aria-expanded={big}>
          {big ? 'Shrink timeline' : 'Enlarge timeline'}
        </button>
        <button aria-label="Zoom out" title="Zoom out" disabled={!zoom} onClick={() => step(2)}>
          −
        </button>
        <button aria-label="Zoom in" title="Zoom in. Or scroll over the timeline" onClick={() => step(0.5)}>
          +
        </button>
      </div>
    </section>
  );
}
/** What is under the pointer: the event on a sign, or the realm of a band. */
function Tip({ h, width }: { h: Hover; width: number }) {
  if (!h.mark && !h.id) return null;
  const room = h.mark ? 340 : 210;
  const style = {
    left: Math.max(4, Math.min(h.x + 12, width - room)),
    bottom: `calc(100% - ${h.y - 8}px)`,
  };
  if (!h.mark) {
    return (
      <div className="tip" style={style}>
        <b>{E.polName(h.id, h.year)}</b>
        <span>Year {h.year}</span>
      </div>
    );
  }
  const { evs } = h.mark;
  const more = evs.length - 3;
  return (
    <div className="tip news" style={style}>
      <b>Year {evs[0].y}</b>
      {evs.slice(0, 3).map((ev, i) => (
        <span key={i}>
          {i > 0 && `${ev.y}: `}
          {plain(ev.s)}
        </span>
      ))}
      {more > 0 && <span>and {more} more. Zoom in to part them</span>}
    </div>
  );
}
/** A slim bar that shows which part of history is in view, and moves it when dragged. */
function PanBar({
  zoom,
  whole,
  pan,
}: {
  zoom: NonNullable<Zoom>;
  whole: number;
  pan: (from: number) => void;
}) {
  const grip = useRef<number | null>(null);
  const yearAt = (ev: React.PointerEvent) => {
    const r = ev.currentTarget.getBoundingClientRect();
    return ((ev.clientX - r.left) / r.width) * whole;
  };
  return (
    <div
      className="panbar"
      onPointerDown={ev => {
        ev.currentTarget.setPointerCapture(ev.pointerId);
        const y = yearAt(ev);
        const inside = y >= zoom.from && y <= zoom.from + zoom.wide;
        grip.current = inside ? y - zoom.from : zoom.wide / 2;
        pan(y - grip.current);
      }}
      onPointerMove={ev => {
        if (grip.current !== null) pan(yearAt(ev) - grip.current);
      }}
      onPointerUp={() => (grip.current = null)}
      onPointerCancel={() => (grip.current = null)}
    >
      <i style={{ left: `${(100 * zoom.from) / whole}%`, width: `${(100 * zoom.wide) / whole}%` }} />
    </div>
  );
}
