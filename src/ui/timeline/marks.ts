// Signs for the great events, shown once the timeline is zoomed in. Neighbours that would overlap share one sign.
import type { Ev } from '../../sim/types';
import { SIGN } from '../Events';
import { E } from '../engine';
import type { Zoom } from './span';

export interface Mark {
  x: number;
  /** The weightiest first. */
  evs: Ev[];
}
export const MARK_R = 8.5;
/** Room from one sign to the next, so that they read as signs and not as a pattern. */
const APART = 36;
/** The closer you look, the smaller the news that counts. */
const weight = (wide: number) => (wide > 500 ? 3 : wide > 60 ? 2 : 1);

/** Events come in order of years, so the first one of a year can be found by halving. */
function firstAt(evs: Ev[], year: number) {
  let a = 0;
  let b = evs.length;
  while (a < b) {
    const m = (a + b) >> 1;
    if (evs[m].y < year) a = m + 1;
    else b = m;
  }
  return a;
}
let memo = { key: '', marks: [] as Mark[] };
export function marksIn(z: Zoom, width: number): Mark[] {
  if (!z) return [];
  const evs = E.evs;
  const key = `${z.from}|${z.wide}|${width}|${evs.length}|${evs[evs.length - 1]?.y}|${E.mapVer}`;
  if (memo.key === key) return memo.marks;
  const least = weight(z.wide);
  const found: Ev[] = [];
  for (let i = firstAt(evs, z.from); i < evs.length && evs[i].y <= z.from + z.wide; i++) {
    if (evs[i].i >= least && evs[i].k !== 'era') found.push(evs[i]);
  }
  found.sort((a, b) => b.i - a.i || a.y - b.y);
  const marks: Mark[] = [];
  for (const e of found) {
    const x = ((e.y - z.from) / z.wide) * width;
    const near = marks.find(m => Math.abs(m.x - x) < APART);
    if (near) near.evs.push(e);
    else marks.push({ x, evs: [e] });
  }
  memo = { key, marks };
  return marks;
}
const paths = new Map<string, Path2D>();
export function drawMark(g: CanvasRenderingContext2D, m: Mark, y: number, lit: boolean) {
  const { k } = m.evs[0];
  if (!paths.has(k)) paths.set(k, new Path2D(SIGN[k].d));
  g.save();
  g.translate(m.x, y);
  g.beginPath();
  g.arc(0, 0, MARK_R, 0, 7);
  g.fillStyle = lit ? '#fff' : '#eef3ef';
  g.fill();
  // A second ring where one sign stands for several events.
  g.lineWidth = m.evs.length > 1 ? 2.2 : 1.1;
  g.strokeStyle = SIGN[k].c;
  g.stroke();
  g.scale(0.58, 0.58);
  g.translate(-10, -10);
  g.lineWidth = 2.1;
  g.lineCap = g.lineJoin = 'round';
  g.stroke(paths.get(k)!);
  g.restore();
}
/** The words of an event without the links that panels make of its names. */
export const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]*)\]\]/g, '$1');
