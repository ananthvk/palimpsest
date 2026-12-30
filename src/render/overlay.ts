// Everything drawn over the painted map: rivers, trade, towns, armies and names.
import { cellAt, type StaticMap } from '../sim/terrain';
import type { Box } from './marks';
const widths = new Map<string, number>();
/** Measuring text is slow and the same names come back every frame. */
export function wide(g: CanvasRenderingContext2D, t: string): number {
  const k = `${g.font}|${t}`;
  let v = widths.get(k);
  if (v === undefined) {
    if (widths.size > 6000) widths.clear();
    v = g.measureText(t).width;
    widths.set(k, v);
  }
  return v;
}
export interface Label {
  id: number;
  text: string;
  a: number;
  b: number;
  c: number;
  cx: number;
  cy: number;
  ang: number;
  len: number;
  h: number;
  n: number;
}
export interface Cam {
  x: number;
  y: number;
  z: number;
}

export function buildRivers(m: StaticMap): { w: number; p: Path2D }[] {
  const cls = [7, 13, 24, 45, 90];
  const out = cls.map((_, i) => ({ w: [0.045, 0.07, 0.105, 0.15, 0.21][i], p: new Path2D() }));
  for (const i of m.landCells) {
    const f = m.flux[i];
    if (f < cls[0] || m.down[i] < 0) continue;
    let k = 0;
    while (k < 4 && f >= cls[k + 1]) k++;
    const j = m.down[i];
    let ux = -1;
    let uf = 0;
    for (let d = 0; d < 8; d++) {
      const q = m.nb[i * 8 + d];
      if (q >= 0 && m.down[q] === i && m.flux[q] > uf) {
        uf = m.flux[q];
        ux = q;
      }
    }
    const x = m.sx[i];
    const y = m.sy[i];
    const sx = ux >= 0 && uf >= cls[0] ? (m.sx[ux] + x) / 2 : x;
    const sy = ux >= 0 && uf >= cls[0] ? (m.sy[ux] + y) / 2 : y;
    let ex = (x + m.sx[j]) / 2;
    let ey = (y + m.sy[j]) / 2;
    if (!m.land[j]) {
      let t = 1;
      for (let s = 0.1; s <= 1; s += 0.06) {
        const px = x + (m.sx[j] - x) * s;
        const py = y + (m.sy[j] - y) * s;
        if (
          m.hm[Math.min(m.hh - 1, Math.floor(py * 6)) * m.hw + Math.min(m.hw - 1, Math.floor(px * 6))] < 0
        ) {
          t = s;
          break;
        }
      }
      ex = x + (m.sx[j] - x) * t;
      ey = y + (m.sy[j] - y) * t;
    }
    out[k].p.moveTo(sx, sy);
    out[k].p.quadraticCurveTo(x, y, ex, ey);
  }
  return out;
}

/** One river from spring to mouth, for the current that runs along it. */
export interface Stream {
  w: number;
  p: Path2D;
  box: Box;
}
/** Whole rivers as single lines, so that dashes can travel down them without a break. */
export function buildStreams(m: StaticMap): Stream[] {
  const LEAST = 7;
  const wet = [...m.landCells].filter(i => m.flux[i] >= LEAST && m.down[i] >= 0);
  const fed = new Set<number>();
  for (const i of wet) fed.add(m.down[i]);
  const seen = new Set<number>();
  // High springs first: they tend to feed the main stem, and side rivers then stop where they join it.
  const springs = wet.filter(i => !fed.has(i)).sort((a, b) => m.elev[b] - m.elev[a]);
  const out: Stream[] = [];
  for (const s of springs) {
    const at = [s];
    for (let i = s; !seen.has(i) && m.down[i] >= 0 && m.land[i]; i = m.down[i]) {
      seen.add(i);
      at.push(m.down[i]);
    }
    if (at.length < 3) continue;
    const p = new Path2D();
    const box: Box = [1e9, 1e9, -1e9, -1e9];
    let flow = 0;
    p.moveTo(m.sx[s], m.sy[s]);
    for (let k = 1; k < at.length; k++) {
      const [x, y] = [m.sx[at[k - 1]], m.sy[at[k - 1]]];
      p.quadraticCurveTo(x, y, (x + m.sx[at[k]]) / 2, (y + m.sy[at[k]]) / 2);
      flow = Math.max(flow, m.flux[at[k - 1]]);
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
    }
    out.push({ w: Math.min(0.21, 0.035 + Math.sqrt(flow) * 0.018), p, box });
  }
  return out;
}

/** Fit a gently curved line through the largest connected piece of each region. */
export function fitLabels(
  m: StaticMap,
  layer: Uint16Array,
  name: (id: number) => string,
  min: number,
): Label[] {
  const seen = new Uint8Array(m.n);
  const best = new Map<number, number[]>();
  for (const s of m.landCells) {
    const id = layer[s];
    if (!id || seen[s]) continue;
    const g = [s];
    seen[s] = 1;
    for (let q = 0; q < g.length; q++) {
      for (let d = 0; d < 8; d++) {
        const j = m.nb[g[q] * 8 + d];
        if (j >= 0 && !seen[j] && layer[j] === id) {
          seen[j] = 1;
          g.push(j);
        }
      }
    }
    const b = best.get(id);
    if (!b || g.length > b.length) best.set(id, g);
  }
  const out: Label[] = [];
  for (const [id, whole] of best) {
    if (whole.length < min) continue;
    const text = name(id);
    if (!text) continue;
    let g = whole;
    for (let pass = 0; pass < 3; pass++) {
      let mx = 0;
      let my = 0;
      for (const i of g) {
        mx += m.sx[i];
        my += m.sy[i];
      }
      mx /= g.length;
      my /= g.length;
      let xx = 0;
      let yy = 0;
      let xy = 0;
      for (const i of g) {
        const a = m.sx[i] - mx;
        const b = m.sy[i] - my;
        xx += a * a;
        yy += b * b;
        xy += a * b;
      }
      let ang = 0.5 * Math.atan2(2 * xy, xx - yy);
      const el = Math.sqrt((xx - yy) ** 2 + 4 * xy * xy) / (xx + yy + 1e-6);
      if (el < 0.22) ang = 0;
      ang = Math.max(-1.1, Math.min(1.1, ang));
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      let lo = 1e9;
      let hi = -1e9;
      let s4 = 0;
      let s3 = 0;
      let s2 = 0;
      let s1 = 0;
      let t2 = 0;
      let t1 = 0;
      let t0 = 0;
      for (const i of g) {
        const a = m.sx[i] - mx;
        const b = m.sy[i] - my;
        const u = a * ca + b * sa;
        const v = -a * sa + b * ca;
        if (u < lo) lo = u;
        if (u > hi) hi = u;
        s4 += u ** 4;
        s3 += u ** 3;
        s2 += u * u;
        s1 += u;
        t2 += v * u * u;
        t1 += v * u;
        t0 += v;
      }
      const n = g.length;
      const D = s4 * (s2 * n - s1 * s1) - s3 * (s3 * n - s1 * s2) + s2 * (s3 * s1 - s2 * s2);
      let a = 0;
      let b = 0;
      let c = 0;
      if (Math.abs(D) > 1e-6 && n > 25) {
        a = (t2 * (s2 * n - s1 * s1) - s3 * (t1 * n - s1 * t0) + s2 * (t1 * s1 - s2 * t0)) / D;
        b = (s4 * (t1 * n - t0 * s1) - t2 * (s3 * n - s1 * s2) + s2 * (s3 * t0 - t1 * s2)) / D;
        c = (s4 * (s2 * t0 - s1 * t1) - s3 * (s3 * t0 - t1 * s2) + t2 * (s3 * s1 - s2 * s2)) / D;
        const lim = 0.9 / (hi - lo);
        a = Math.max(-lim, Math.min(lim, a));
        b = Math.max(-0.5, Math.min(0.5, b));
      }
      // Typical thickness along the spine limits the size of the letters.
      // A name must not run across a neighbour. If it would, keep to the longest stretch that is truly this land and fit again.
      const L = (hi - lo) * 0.86;
      if (pass < 2 && L > 9) {
        let run = 0;
        let top = 0;
        let end = 0;
        let bad = 0;
        let k = 0;
        for (let u = -L / 2; u <= L / 2; u += 1.2, k++) {
          const v = a * u * u + b * u + c;
          const q = cellAt(m, mx + u * ca - v * sa, my + u * sa + v * ca);
          if (q >= 0 && m.land[q] && layer[q] && layer[q] !== id) {
            bad++;
            run = 0;
          } else if (++run > top) {
            top = run;
            end = u;
          }
        }
        if (bad > k * 0.1 && top > 4) {
          const from = end - top * 1.2 - 2;
          const to = end + 2;
          const part = g.filter(i => {
            const u = (m.sx[i] - mx) * ca + (m.sy[i] - my) * sa;
            return u >= from && u <= to;
          });
          if (part.length >= min && part.length < g.length) {
            g = part;
            continue;
          }
        }
      }
      out.push({ id, text, a, b, c, cx: mx, cy: my, ang, len: L, h: n / (hi - lo + 1), n: whole.length });
      break;
    }
  }
  return out.sort((a, b) => b.n - a.n);
}

/** One name ready to be drawn: where every letter goes, and the room each one takes. */
export interface Name {
  id: number;
  size: number;
  letters: { ch: string; x: number; y: number; turn: number }[];
  boxes: Box[];
}
const SPACED = { most: 0.75, grow: 1.45 };
const SOLID = { most: 0.04, grow: 1.9 };
/** Letters smaller than this cannot be read, so small realms wait until you come closer. */
const LEAST = 9.5;

function nameSize(l: Label, z: number, spaced: boolean): number {
  const room = Math.min(l.h * z * 0.62, 64, ((l.len * z) / l.text.length) * (spaced ? SPACED : SOLID).grow);
  if (room >= LEAST) return Math.min(room, 46 + room * 0.1);
  return l.n < 40 || room < 5.5 ? 0 : LEAST;
}
const fontOf = (size: number, font: string) => `${size >= 15 ? 700 : 600} ${size.toFixed(1)}px ${font}`;

/** Sets one name along its curve. */
function setName(
  g: CanvasRenderingContext2D,
  l: Label,
  size: number,
  cam: Cam,
  W: number,
  H: number,
  font: string,
  spaced: boolean,
): Name | null {
  g.font = fontOf(size, font);
  const chars = [...l.text];
  const ws = chars.map(c => wide(g, c));
  const tot = ws.reduce((a, b) => a + b, 0);
  const lenPx = l.len * cam.z * 0.9;
  const gap = !spaced
    ? size * SOLID.most
    : lenPx < tot
      ? 0
      : Math.min(size * SPACED.most, (lenPx - tot) / Math.max(1, chars.length - 1));
  const full = tot + gap * (chars.length - 1);
  const ox = (l.cx - cam.x) * cam.z + W / 2;
  const oy = (l.cy - cam.y) * cam.z + H / 2;
  if (ox < -full || oy < -full || ox > W + full || oy > H + full) return null;
  const ca = Math.cos(l.ang);
  const sa = Math.sin(l.ang);
  const name: Name = { id: l.id, size, letters: [], boxes: [] };
  let at = -full / 2;
  chars.forEach((ch, k) => {
    const along = at + ws[k] / 2;
    at += ws[k] + gap;
    if (ch === ' ') return;
    const u = along / cam.z;
    const v = (l.a * u * u + l.b * u + l.c) * cam.z;
    const x = ox + along * ca - v * sa;
    const y = oy + along * sa + v * ca;
    const r = Math.max(ws[k], size * 0.7) * 0.5 + 1;
    name.letters.push({ ch, x, y, turn: l.ang + Math.atan(2 * l.a * u + l.b) });
    name.boxes.push([x - r, y - r, x + r, y + r]);
  });
  return name;
}
const cross = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
/** Decides where the names of realms go. Greater names come first. One that would cross another shrinks, then gives up. */
export function layNames(
  g: CanvasRenderingContext2D,
  ls: Label[],
  cam: Cam,
  W: number,
  H: number,
  font: string,
  spaced: boolean,
): Name[] {
  const out: Name[] = [];
  for (const l of ls) {
    let size = nameSize(l, cam.z, spaced);
    for (let t = 0; t < 3 && size >= LEAST; t++, size *= 0.8) {
      const n = setName(g, l, size, cam, W, H, font, spaced);
      if (!n) break;
      if (out.some(o => o.boxes.some(b => n.boxes.some(c => cross(b, c))))) continue;
      out.push(n);
      break;
    }
  }
  return out;
}
/** Names go over everything, on a soft pale edge that lets the picture under them show through a little. */
export function drawNames(
  g: CanvasRenderingContext2D,
  names: Name[],
  font: string,
  ink: string,
  halo: (strength: number) => string,
) {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  const pass = (n: Name, f: (ch: string) => void) => {
    for (const l of n.letters) {
      g.save();
      g.translate(l.x, l.y);
      g.rotate(l.turn);
      f(l.ch);
      g.restore();
    }
  };
  for (const n of names) {
    g.font = fontOf(n.size, font);
    for (const [wide, strength] of [
      [Math.max(5, n.size * 0.42), 0.26],
      [Math.max(3, n.size * 0.24), 0.5],
      [Math.max(1.6, n.size * 0.1), 0.8],
    ]) {
      g.lineWidth = wide;
      g.strokeStyle = halo(strength);
      pass(n, ch => g.strokeText(ch, 0, 0));
    }
    g.fillStyle = ink;
    pass(n, ch => g.fillText(ch, 0, 0));
  }
  g.textAlign = 'left';
}
