// Drawing the coast by hand: a sheet of land and sea, a brush, and nothing else. The simulation adds the hills and rivers.
import { useEffect, useRef, useState } from 'react';
import { DRAWN_H, DRAWN_W, packDrawn, unpackDrawn } from '../../sim/drawn';
import { E } from '../engine';

const LAND = '#dcd3b0';
const SEA = '#5f93a3';
const BRUSHES = [
  { name: 'Fine', r: 0.6 },
  { name: 'Broad', r: 2.2 },
  { name: 'Whole countries', r: 5 },
];
/** The land behind the page, shrunk to the drawing sheet. */
function traced(): Uint8Array {
  const grid = new Uint8Array(DRAWN_W * DRAWN_H);
  const m = E.m;
  if (!m) return grid;
  for (let y = 0; y < DRAWN_H; y++) {
    for (let x = 0; x < DRAWN_W; x++) {
      const cx = Math.floor(((x + 0.5) / DRAWN_W) * m.w);
      const cy = Math.floor(((y + 0.5) / DRAWN_H) * m.h);
      grid[y * DRAWN_W + x] = m.land[cy * m.w + cx];
    }
  }
  return grid;
}
export function Draw({ value, done }: { value?: string; done: (packed: string) => void }) {
  const sheet = useRef<HTMLCanvasElement>(null);
  const [grid] = useState(() => (value ? unpackDrawn(value) : traced()));
  const [land, setLand] = useState(true);
  const [brush, setBrush] = useState(1);
  const last = useRef<[number, number] | null>(null);
  const paint = () => {
    const c = sheet.current!.getContext('2d')!;
    for (let i = 0; i < grid.length; i++) {
      c.fillStyle = grid[i] ? LAND : SEA;
      c.fillRect((i % DRAWN_W) * 5, Math.floor(i / DRAWN_W) * 5, 5, 5);
    }
  };
  useEffect(() => {
    paint();
    if (!value) done(packDrawn(grid));
  }, []);
  const place = (ev: React.PointerEvent): [number, number] => {
    const b = sheet.current!.getBoundingClientRect();
    return [((ev.clientX - b.x) / b.width) * DRAWN_W, ((ev.clientY - b.y) / b.height) * DRAWN_H];
  };
  const dab = (px: number, py: number) => {
    const r = BRUSHES[brush].r;
    for (let y = Math.max(0, Math.floor(py - r)); y <= Math.min(DRAWN_H - 1, py + r); y++) {
      for (let x = Math.max(0, Math.floor(px - r)); x <= Math.min(DRAWN_W - 1, px + r); x++) {
        const near = (x + 0.5 - px) ** 2 + (y + 0.5 - py) ** 2 <= r * r + 0.3;
        if (near) grid[y * DRAWN_W + x] = land ? 1 : 0;
      }
    }
  };
  const stroke = (ev: React.PointerEvent) => {
    if (!last.current) return;
    const [x0, y0] = last.current;
    const [x, y] = place(ev);
    const steps = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0)));
    for (let k = 1; k <= steps; k++) dab(x0 + ((x - x0) * k) / steps, y0 + ((y - y0) * k) / steps);
    last.current = [x, y];
    paint();
  };
  const lift = () => {
    if (!last.current) return;
    last.current = null;
    done(packDrawn(grid));
  };
  const all = (v: number) => {
    grid.fill(v);
    paint();
    done(packDrawn(grid));
  };
  return (
    <div className="draw">
      <canvas
        ref={sheet}
        width={DRAWN_W * 5}
        height={DRAWN_H * 5}
        aria-label="Draw land and sea"
        onPointerDown={ev => {
          ev.currentTarget.setPointerCapture(ev.pointerId);
          last.current = place(ev);
          stroke(ev);
        }}
        onPointerMove={stroke}
        onPointerUp={lift}
        onPointerCancel={lift}
      />
      <div className="rowbtn">
        <button aria-pressed={land} onClick={() => setLand(true)}>
          Raise land
        </button>
        <button aria-pressed={!land} onClick={() => setLand(false)}>
          Let the sea in
        </button>
        <button onClick={() => all(0)}>All sea</button>
      </div>
      <div className="rowbtn">
        {BRUSHES.map((b, i) => (
          <button key={b.name} aria-pressed={i === brush} onClick={() => setBrush(i)}>
            {b.name}
          </button>
        ))}
      </div>
    </div>
  );
}
