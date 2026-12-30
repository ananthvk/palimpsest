// The plan of one city, with a year to slide. Drag to move, pinch or scroll to come closer, tap a quarter to ask about it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { E } from './engine';
import { alive, inside, plan, type Plan, type Ward } from '../game/plan';
import { USE, burnt, drawPlan, namePlan } from '../render/plan';
import type { CityD } from '../protocol';

const FONT = "'Alegreya Sans', system-ui, sans-serif";
const folk = (k: number) =>
  k >= 1000
    ? `${(k / 1000).toFixed(1)} million`
    : k >= 1
      ? `${Math.round(k)},000`
      : `${Math.max(1, Math.round(k * 10)) * 100}`;
export default function CityMap({ id, close }: { id: number; close: () => void }) {
  const [d, setD] = useState<CityD | null>(null);
  useEffect(() => {
    let on = true;
    void E.ask<CityD>('city', id).then(x => {
      if (on) setD(x);
    });
    return () => {
      on = false;
    };
  }, [id]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, []);
  return (
    <div className="veil" onClick={close}>
      <div
        className="menu book citymap"
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-label="City map"
        onClick={x => x.stopPropagation()}
      >
        <header>
          <h2>{d?.v.name ?? 'City map'}</h2>
          <button onClick={close}>Close</button>
        </header>
        {d && <Map d={d} />}
      </div>
    </div>
  );
}
function Map({ d }: { d: CityD }) {
  const q = d.plan;
  const p = useMemo(() => plan(q), [d]);
  const under = useMemo(() => (q.over ? plan(q.over) : null), [d]);
  const live = alive(q);
  const ref = useRef<HTMLCanvasElement>(null);
  const eye = useRef({ x: 0, y: 0, z: 0 });
  const [year, setYear] = useState(q.now);
  const [pick, setPick] = useState(-1);
  const [run, setRun] = useState(false);
  const yr = useRef(year);
  yr.current = year;
  const draw = () => {
    const c = ref.current;
    if (!c) return;
    const W = c.clientWidth;
    const H = c.clientHeight;
    const k = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(W * k)) {
      c.width = Math.round(W * k);
      c.height = Math.round(H * k);
    }
    const e = eye.current;
    const fit = Math.min(W, H * 1.25) / (2 * p.r + 34);
    if (!e.z) e.z = fit;
    e.z = Math.max(fit * 0.6, Math.min(16, e.z));
    const l = p.r + 40;
    e.x = Math.max(-l, Math.min(l, e.x));
    e.y = Math.max(-l, Math.min(l, e.y));
    const g = c.getContext('2d')!;
    g.setTransform(k, 0, 0, k, 0, 0);
    drawPlan(g, p, W, H, e, yr.current, live, pick, under);
    namePlan(g, p, W, H, e, yr.current, FONT);
  };
  useEffect(draw, [p, year, pick]);
  useEffect(() => {
    const o = new ResizeObserver(() => draw());
    o.observe(ref.current!);
    return () => o.disconnect();
  });
  useEffect(() => {
    if (!run) return;
    let f = 0;
    const from = yr.current >= q.now ? q.founded : yr.current;
    const t0 = performance.now();
    const span = q.now - q.founded;
    const go = (t: number) => {
      const y = Math.min(q.now, Math.round(from + ((t - t0) / 9000) * span));
      setYear(y);
      if (y >= q.now) setRun(false);
      else f = requestAnimationFrame(go);
    };
    f = requestAnimationFrame(go);
    return () => cancelAnimationFrame(f);
  }, [run]);
  // One finger moves, two fingers come closer, a tap asks.
  useEffect(() => {
    const c = ref.current!;
    const on = new globalThis.Map<number, [number, number]>();
    let gone = 0;
    let gap = 0;
    const at = (e: PointerEvent | WheelEvent) => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as [number, number];
    };
    const zoom = (f: number, x: number, y: number) => {
      const e = eye.current;
      const W = c.clientWidth;
      const H = c.clientHeight;
      const wx = (x - W / 2) / e.z + e.x;
      const wy = (y - H / 2) / e.z + e.y;
      e.z = Math.min(16, e.z * f);
      e.x = wx - (x - W / 2) / e.z;
      e.y = wy - (y - H / 2) / e.z;
      draw();
    };
    const down = (e: PointerEvent) => {
      c.setPointerCapture(e.pointerId);
      on.set(e.pointerId, at(e));
      if (on.size === 1) gone = 0;
      gap = 0;
    };
    const move = (e: PointerEvent) => {
      const o = on.get(e.pointerId);
      if (!o) return;
      const n = at(e);
      on.set(e.pointerId, n);
      if (on.size === 1) {
        const dx = n[0] - o[0];
        const dy = n[1] - o[1];
        gone += Math.abs(dx) + Math.abs(dy);
        eye.current.x -= dx / eye.current.z;
        eye.current.y -= dy / eye.current.z;
        draw();
      } else {
        gone = 99;
        const [a, b] = [...on.values()];
        const g = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (gap) zoom(g / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        gap = g;
      }
    };
    const up = (e: PointerEvent) => {
      if (on.has(e.pointerId) && on.size === 1 && gone < 7 && e.type === 'pointerup') {
        const [x, y] = at(e);
        const v = eye.current;
        const m: [number, number] = [
          (x - c.clientWidth / 2) / v.z + v.x,
          (y - c.clientHeight / 2) / v.z + v.y,
        ];
        const w = p.wards.find(w => w.i < p.size(yr.current) && inside(m, w.poly));
        setPick(w ? w.i : -1);
      }
      on.delete(e.pointerId);
      gap = 0;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const [x, y] = at(e);
      zoom(Math.exp(-e.deltaY * 0.0014), x, y);
    };
    c.addEventListener('pointerdown', down);
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', wheel, { passive: false });
    return () => {
      c.removeEventListener('pointerdown', down);
      c.removeEventListener('pointermove', move);
      c.removeEventListener('pointerup', up);
      c.removeEventListener('pointercancel', up);
      c.removeEventListener('wheel', wheel);
    };
  }, [p, pick]);
  const w = pick >= 0 ? p.wards[pick] : null;
  const k = q.rings.reduce((a, r, i) => (r[0] <= year ? i : a), 0);
  const ring = q.rings[k];
  const hurt =
    q.dead && year >= q.dead
      ? null
      : [...(q.scars ?? [])].reverse().find(s => s[0] <= year && year - s[0] < 25 * (0.4 + s[1]));
  return (
    <>
      <canvas ref={ref} className="planc" role="img" aria-label={`A plan of ${q.name}`} />
      <div className="years">
        <button onClick={() => setRun(!run)}>{run ? 'Stop' : 'Watch it grow'}</button>
        <span className="slide">
          <input
            type="range"
            aria-label="Year"
            min={q.founded}
            max={q.now}
            value={year}
            onChange={e => {
              setRun(false);
              setYear(+e.target.value);
            }}
          />
          {(q.scars ?? []).map(s => (
            <i
              key={s[0]}
              title={`Year ${s[0]}, ${s[2]}`}
              style={{
                left: `calc(15px + (100% - 30px) * ${(s[0] - q.founded) / Math.max(1, q.now - q.founded)})`,
              }}
            />
          ))}
        </span>
        <output>Year {year}</output>
      </div>
      <p className="found">
        {w && w.i < p.size(year) ? (
          <About p={p} w={w} q={q} year={year} live={live} />
        ) : (
          <>
            {year >= q.now
              ? q.dead
                ? `Abandoned in year ${q.dead}. `
                : `${folk(q.pop)} people today. `
              : ring
                ? `About ${folk(ring[1])} people. `
                : ''}
            {q.over ? `The brown lines are ${q.over.name}, the town underneath. ` : ''}
            {hurt ? `The dark quarters were wrecked in year ${hurt[0]}, ${hurt[2]}. ` : ''}Tap a quarter to
            ask about it.
          </>
        )}
      </p>
    </>
  );
}
function About({ p, w, q, year, live }: { p: Plan; w: Ward; q: CityD['plan']; year: number; live: number }) {
  const r = q.rings[w.ring];
  const f = w.wonder || (q.dead && year >= q.dead) ? null : burnt(p, year)(w.i);
  const left = year >= q.now && !q.dead && w.i >= live;
  return (
    <>
      <b>
        {w.wonder
          ? w.wonder.y > year
            ? 'An empty yard'
            : w.wonder.name
          : w.use === 'temple' && q.faithName
            ? `A temple of ${q.faithName}`
            : USE[w.use]}
        .
      </b>{' '}
      {w.wonder && w.wonder.y <= year
        ? `Raised in year ${w.wonder.y}${w.wonder.gone && w.wonder.gone <= year ? ', and gone since ' + w.wonder.gone : ''}. `
        : ''}
      {w.i === 0
        ? `The oldest part, from year ${q.founded}.`
        : `This ground was built over by year ${r?.[0]}, when the city had ${folk(r?.[1] ?? 1)} people.`}
      {f ? ` It was wrecked in year ${f[0]}, ${f[2]}.` : left ? ' Most of it stands empty now.' : ''}
    </>
  );
}
