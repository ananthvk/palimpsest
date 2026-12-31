// A map drawn by somebody who was there: brown ink on old paper, the parts nobody has seen left empty, and the ways walked.
import { useEffect, useRef } from 'react';
import { unrolled } from '../sim/around';
import { B } from '../sim/kinds';
import { SQUARE } from '../sim/journeys';
import type { StaticMap } from '../sim/terrain';
import { E } from './engine';

const PAPER = '#eadfc4';
const INK = '#4b3a26';
const SEA = '#cfd3bd';
const LAND: Partial<Record<B, string>> = {
  [B.Desert]: '#e6cf95',
  [B.Mountain]: '#c9b28c',
  [B.Forest]: '#b9bd86',
  [B.Taiga]: '#aeb68d',
  [B.Jungle]: '#a5b476',
  [B.Ice]: '#eeeee4',
  [B.Tundra]: '#dad9c2',
  [B.Marsh]: '#b8c0a0',
};
const RED = '#a8324a';
/** Uneven, but always the same for the same place. */
const shake = (i: number) => {
  const x = Math.sin(i * 91.7) * 4371.3;
  return x - Math.floor(x);
};
/** Which square of the known world a province lies in, as in sim/journeys, but with a ragged edge. */
const squareAt = (m: StaticMap, i: number) => {
  const near = (v: number, most: number, k: number) => Math.max(0, Math.min(most - 1, v + Math.round(shake(k) * 3 - 1.5)));
  const [x, y] = [near(i % m.w, m.w, i), near(Math.floor(i / m.w), m.h, i + 7777)];
  return Math.floor(y / SQUARE) * Math.ceil(m.w / SQUARE) + Math.floor(x / SQUARE);
};
export interface ChartProps {
  /** Squares that are known. Absent means everything near the ways. */ squares?: number[];
  towns?: { cell: number; name: string; }[];
  ways: number[][];
  /** What it shows, for those who cannot see it. */ label: string;
}
/** The part of the map to draw, in provinces. Columns may run over the edge of a round map. */
interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}
const REACH = 7;
/** Everything, or as much as holds the ways with some room around them. */
function viewOf(m: StaticMap, d: ChartProps): View {
  if (d.squares || !d.ways[0]?.length) return { x: 0, y: 0, w: m.w, h: m.h };
  const xs = unrolled(m, d.ways[0]);
  const ys = d.ways[0].map(c => m.sy[c]);
  const [x0, x1] = [Math.min(...xs) - REACH - 3, Math.max(...xs) + REACH + 3];
  const [y0, y1] = [Math.min(...ys) - REACH - 1, Math.max(...ys) + REACH + 1];
  const h = Math.max(y1 - y0, (x1 - x0) * 0.6);
  const w = Math.max(x1 - x0, h / 0.6);
  return { x: Math.floor((x0 + x1 - w) / 2), y: Math.floor((y0 + y1 - h) / 2), w: Math.ceil(w), h: Math.ceil(h) };
}
/** The provinces that somebody on the ways could see. */
function nearWays(m: StaticMap, ways: number[][]): Uint8Array {
  const near = new Uint8Array(m.n);
  for (const c of ways.flat()) {
    for (let y = -REACH; y <= REACH; y++) {
      for (let x = -REACH; x <= REACH; x++) {
        const col = m.round ? ((c % m.w) + x + m.w) % m.w : (c % m.w) + x;
        const row = Math.floor(c / m.w) + y;
        if (col < 0 || col >= m.w || row < 0 || row >= m.h) continue;
        if (x * x + y * y < REACH * REACH - shake(row * m.w + col) * 16) near[row * m.w + col] = 1;
      }
    }
  }
  return near;
}
function draw(el: HTMLCanvasElement, m: StaticMap, d: ChartProps) {
  const wide = el.clientWidth;
  if (!wide) return;
  const v = viewOf(m, d);
  const s = wide / v.w;
  const tall = v.h * s;
  const dots = Math.min(2, devicePixelRatio || 1);
  el.style.aspectRatio = `${v.w} / ${v.h}`;
  el.width = wide * dots;
  el.height = tall * dots;
  const g = el.getContext('2d')!;
  g.scale(dots, dots);
  g.fillStyle = PAPER;
  g.fillRect(0, 0, wide, tall);
  const known = d.squares && new Set(d.squares);
  const near = known ? null : nearWays(m, d.ways);
  /** The province at a place of the picture, or -1 where there is none or nobody has seen it. */
  const at = (x: number, y: number): number => {
    const col = m.round ? ((x % m.w) + m.w) % m.w : x;
    if (y < 0 || y >= m.h || col < 0 || col >= m.w) return -1;
    const i = y * m.w + col;
    return (near ? near[i] : known!.has(squareAt(m, i))) ? i : -1;
  };
  const coast: number[][] = [];
  for (let y = v.y; y < v.y + v.h; y++) {
    for (let x = v.x; x < v.x + v.w; x++) {
      const i = at(x, y);
      if (i < 0) continue;
      const [px, py] = [(x - v.x) * s, (y - v.y) * s];
      g.fillStyle = m.land[i] ? (LAND[m.biome[i] as B] ?? '#d3c793') : SEA;
      g.globalAlpha = 0.86 + shake(i) * 0.14;
      g.fillRect(px, py, s + 0.6, s + 0.6);
      if (!m.land[i]) continue;
      const sea = (dx: number, dy: number) => {
        const k = at(x + dx, y + dy);
        return k >= 0 && !m.land[k];
      };
      if (sea(1, 0)) coast.push([px + s, py, px + s, py + s]);
      if (sea(-1, 0)) coast.push([px, py, px, py + s]);
      if (sea(0, -1)) coast.push([px, py, px + s, py]);
      if (sea(0, 1)) coast.push([px, py + s, px + s, py + s]);
      if (m.biome[i] === B.Mountain && shake(i) > 0.72) {
        coast.push([px - s / 2, py + s, px + s / 2, py - s * 0.4], [px + s / 2, py - s * 0.4, px + s * 1.5, py + s]);
      }
    }
  }
  g.globalAlpha = 1;
  g.strokeStyle = INK;
  g.lineWidth = Math.max(0.7, Math.min(1.4, s * 0.16));
  g.lineCap = 'round';
  g.beginPath();
  for (const [x0, y0, x1, y1] of coast) {
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
  }
  g.stroke();
  g.strokeStyle = RED;
  g.lineWidth = 1.8;
  g.setLineDash([5, 4]);
  for (const way of d.ways) {
    const xs = unrolled(m, way);
    // Also one map further on either side, so that a way over the edge of a round map goes on at the other.
    for (const by of m.round ? [-m.w, 0, m.w] : [0]) {
      g.beginPath();
      way.forEach((c, k) => g.lineTo((xs[k] + by - v.x) * s, (m.sy[c] - v.y) * s));
      g.stroke();
    }
  }
  g.setLineDash([]);
  g.font = `italic ${Math.max(11.5, Math.min(13, wide / 34))}px 'Alegreya Variable', Georgia, serif`;
  g.textBaseline = 'middle';
  const taken: number[][] = [];
  for (const t of d.towns ?? []) {
    const [x, y] = [(v.x + ((((m.sx[t.cell] - v.x) % m.w) + m.w) % m.w) - v.x) * s, (m.sy[t.cell] - v.y) * s];
    if (x > wide) continue;
    g.fillStyle = INK;
    g.beginPath();
    g.arc(x, y, 2.4, 0, 7);
    g.fill();
    const w = g.measureText(t.name).width;
    const left = x + w + 7 > wide ? x - w - 5 : x + 5;
    if (taken.some(q => left < q[2] && left + w > q[0] && Math.abs(y - q[1]) < 13)) continue;
    taken.push([left, y, left + w]);
    g.lineWidth = 2.5;
    g.strokeStyle = PAPER;
    g.strokeText(t.name, left, y);
    g.fillText(t.name, left, y);
  }
}
export function Chart(d: ChartProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(d);
  useEffect(() => {
    const el = ref.current;
    if (!el || !E.m) return;
    const again = () => E.m && draw(el, E.m, d);
    again();
    const watch = new ResizeObserver(again);
    watch.observe(el.parentElement!);
    return () => watch.disconnect();
  }, [key]);
  return <canvas ref={ref} className="chart" role="img" aria-label={d.label} />;
}
