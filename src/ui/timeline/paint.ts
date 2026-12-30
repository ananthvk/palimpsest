// Draws the timeline: ages along the top, bands of realms, years below, and under them the history a rewind erased.
import { E } from '../engine';
import { ROWS, bands, type Ghost } from './bands';
import { MARK_R, drawMark, type Mark } from './marks';
import { tickStep, type Zoom } from './span';

const SERIF = '"Alegreya Variable", serif';
const SANS = '"Alegreya Sans", sans-serif';
const INK = '#16313b';
const MADDER = '#a8324a';
const SHADE = 'rgba(22,49,59,.07)';
/** Height of the ages along the top, and of the bar that appears when zoomed in. */
const TOP = 17;
export const BAR = 13;

export interface Frame {
  W: number;
  H: number;
  zoom: Zoom;
  whole: number;
  big: boolean;
  marks: Mark[];
  lit: Mark | null;
}
/** Where things stand, shared by the drawing and by the pointer. */
export function plan(W: number, H: number, zoom: Zoom, whole: number, big: boolean) {
  const foot = H - (zoom ? BAR : 0);
  const ghost = big ? bands.ghost : null;
  const ghostH = ghost ? Math.round((foot - 32) * 0.34) : 0;
  const base = foot - 15 - (ghostH ? ghostH + 24 : 0);
  const { from, wide } = zoom ?? { from: 0, wide: whole };
  return {
    foot,
    ghost,
    ghostH,
    top: TOP,
    base,
    h: base - TOP,
    from,
    to: from + wide,
    x: (year: number) => ((year - from) / wide) * W,
    year: (x: number) => from + (x / W) * wide,
  };
}
type Plan = ReturnType<typeof plan>;
type G = CanvasRenderingContext2D;

export function drawTimeline(g: G, f: Frame) {
  g.clearRect(0, 0, f.W, f.H);
  if (!bands.n) return;
  const p = plan(f.W, f.H, f.zoom, f.whole, f.big);
  const last = bands.n - 1;
  const a = f.zoom ? E.ar.index(p.from) : 0;
  const b = f.zoom ? E.ar.index(p.to) : last;
  g.fillStyle = SHADE;
  g.fillRect(0, p.top, f.W, p.h);
  drawBands(g, f, p, a, b);
  drawNames(g, f, p, a, b);
  drawYears(g, f, p);
  drawAges(g, f, p);
  if (p.ghost) drawGhost(g, f, p, p.ghost);
  drawPlayhead(g, p);
  for (const m of f.marks) drawMark(g, m, markY(p), m === f.lit);
}
export const markY = (p: Plan) => p.top + MARK_R + 2;

function drawBands(g: G, f: Frame, p: Plan, a: number, b: number) {
  const x0 = p.x(bands.years[a]);
  const x1 = p.x(bands.years[b] + 5);
  g.save();
  g.beginPath();
  // The last record stands for five years. Do not colour the ones that have not happened.
  g.rect(0, p.top, f.zoom ? p.x(E.f?.year ?? 0) : f.W, p.h);
  g.clip();
  g.imageSmoothingEnabled = false;
  g.drawImage(bands.cv, a, 0, b - a + 1, ROWS, x0, p.top, x1 - x0, p.h);
  g.restore();
}
function halo(g: G, t: string, x: number, y: number) {
  g.lineWidth = 2.6;
  g.strokeStyle = 'rgba(255,255,250,.6)';
  g.strokeText(t, x, y);
  g.fillStyle = '#10232b';
  g.fillText(t, x, y);
}
/** Name a band where it is thickest among the years in view, if the name fits. */
function drawNames(g: G, f: Frame, p: Plan, a: number, b: number) {
  const first = Math.max(
    a,
    bands.ends.findIndex(q => q.length),
  );
  const left = Math.max(0, p.x(bands.years[first]));
  const right = Math.min(f.W, p.x(bands.years[b]));
  const taken: number[][] = f.marks.map(m => [m.x - 10, p.top, m.x + 10, p.top + 22]);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const thick = [...bands.peaks(a, b)].sort((x, y) => y[1].h - x[1].h).slice(0, f.big ? 90 : 34);
  for (const [id, peak] of thick) {
    const px = peak.h * p.h;
    if (px < 11) break;
    const s = Math.min(f.big ? 22 : 15, 8 + px * 0.16);
    const t = E.polName(id, f.zoom ? bands.years[peak.k] : 1e9);
    g.font = `600 ${s}px ${SERIF}`;
    const w = g.measureText(t).width;
    if (w > right - left - 6) continue;
    const x = Math.max(left + w / 2 + 4, Math.min(right - w / 2 - 4, p.x(bands.years[peak.k])));
    const y = p.top + peak.m * p.h;
    const box = [x - w / 2 - 3, y - s * 0.6, x + w / 2 + 3, y + s * 0.6];
    if (taken.some(q => box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1])) continue;
    taken.push(box);
    halo(g, t, x, y);
  }
  g.textBaseline = 'alphabetic';
}
function drawYears(g: G, f: Frame, p: Plan) {
  const step = f.zoom ? tickStep(p.to - p.from, f.W) : Math.max(50, tickStep(p.to, f.W));
  g.font = `500 12px ${SANS}`;
  g.fillStyle = '#48626a';
  g.textAlign = 'center';
  for (let y = Math.max(step, Math.ceil(p.from / step) * step); y < p.to; y += step) {
    const x = p.x(y);
    // A label cut in half by the edge says a different year.
    if (x > 14 && x < f.W - 14) g.fillText(String(y), x, p.base + 12);
    g.fillRect(x, p.base, 1, 3);
  }
}
function drawAges(g: G, f: Frame, p: Plan) {
  g.textAlign = 'left';
  g.font = `500 11.5px ${SANS}`;
  E.eras.forEach((age, i) => {
    const x0 = Math.max(0, p.x(age.y));
    const x1 = Math.min(f.W, p.x(E.eras[i + 1]?.y ?? E.f?.year ?? age.y));
    if (x1 < 0 || x0 > f.W) return;
    g.fillStyle = i % 2 ? 'rgba(22,49,59,.10)' : 'rgba(22,49,59,.17)';
    g.fillRect(x0, 0, Math.max(1, x1 - x0 - 1), 14);
    if (g.measureText(age.n).width >= x1 - x0 - 8) return;
    g.fillStyle = INK;
    g.fillText(age.n, x0 + 4, 11);
  });
}
function drawGhost(g: G, f: Frame, p: Plan, ghost: Ghost) {
  const top = p.foot - p.ghostH;
  g.fillStyle = SHADE;
  g.fillRect(0, top, f.W, p.ghostH);
  g.globalAlpha = 0.62;
  g.imageSmoothingEnabled = false;
  g.drawImage(ghost.cv, p.x(0), top, p.x(ghost.to + 5) - p.x(0), p.ghostH);
  g.globalAlpha = 1;
  g.fillStyle = MADDER;
  g.fillRect(p.x(ghost.from) - 1, top - 6, 2, p.ghostH + 6);
  g.font = `500 14px ${SANS}`;
  g.textAlign = 'left';
  g.fillText(`The history you undid. You turned back to year ${ghost.from}.`, 8, top - 8);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const done: number[][] = [];
  for (const l of ghost.labels) {
    const px = l.h * p.ghostH;
    if (px < 11) break;
    if (l.y < p.from || l.y > p.to) continue;
    const s = Math.min(18, 8 + px * 0.16);
    g.font = `600 ${s}px ${SERIF}`;
    const w = g.measureText(l.n).width;
    const x = Math.min(p.x(ghost.to) - w / 2 - 4, Math.max(w / 2 + 4, p.x(l.y)));
    const y = top + l.m * p.ghostH;
    if (done.some(q => Math.abs(q[0] - x) < (q[2] + w) / 2 + 5 && Math.abs(q[1] - y) < s * 1.1)) continue;
    done.push([x, y, w]);
    halo(g, l.n, x, y);
  }
  g.textBaseline = 'alphabetic';
}
function drawPlayhead(g: G, p: Plan) {
  const game = E.f?.game;
  if (game?.phase === 'live') {
    g.fillStyle = 'rgba(168,50,74,.85)';
    g.fillRect(p.x(game.end), p.top, 2, p.h);
  }
  const x = p.x(E.year);
  g.fillStyle = INK;
  g.fillRect(x - 1, 0, 2, p.base + 3);
  g.beginPath();
  g.moveTo(x - 6, p.base + 9);
  g.lineTo(x + 6, p.base + 9);
  g.lineTo(x, p.base);
  g.fill();
}
