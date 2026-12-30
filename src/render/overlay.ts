// Everything drawn over the painted map: rivers, trade, towns, armies and names.
import { ageOf, tierOf, town, WIDTH } from './folk';
import { cellAt, type StaticMap } from '../sim/terrain';
import type { CityV } from '../protocol';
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

export function drawLabels(
  g: CanvasRenderingContext2D,
  ls: Label[],
  cam: Cam,
  W: number,
  H: number,
  font: string,
  ink: string,
  halo: string,
  spaced = true,
): number[][] {
  const boxes: number[][] = [];
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  for (const l of ls) {
    const lenPx = l.len * cam.z;
    const hPx = l.h * cam.z;
    let size = Math.min(hPx * 0.62, 64, (lenPx / l.text.length) * (spaced ? 1.45 : 1.9));
    if (size < 9.5) {
      if (l.n < 40 || size < 5.5) continue;
      size = 9.5;
    }
    size = Math.min(size, 46 + size * 0.1);
    g.font = `${size >= 15 ? 700 : 600} ${size.toFixed(1)}px ${font}`;
    const chars = [...l.text];
    const ws = chars.map(c => wide(g, c));
    const tot = ws.reduce((a, b) => a + b, 0);
    let gap = spaced
      ? Math.max(0, Math.min(size * 0.75, (lenPx * 0.9 - tot) / Math.max(1, chars.length - 1)))
      : size * 0.04;
    if (lenPx * 0.9 < tot) gap = 0;
    const full = tot + gap * (chars.length - 1);
    let u = -full / 2;
    const ca = Math.cos(l.ang);
    const sa = Math.sin(l.ang);
    const mid = (l.a ? 0 : 0) * 0;
    const ox = (l.cx - cam.x) * cam.z + W / 2;
    const oy = (l.cy - cam.y) * cam.z + H / 2;
    if (ox < -full || oy < -full || ox > W + full || oy > H + full) continue;
    const bb = [
      ox - (Math.abs(ca) * full) / 2 - size / 2,
      oy - (Math.abs(sa) * full) / 2 - size * 0.6,
      ox + (Math.abs(ca) * full) / 2 + size / 2,
      oy + (Math.abs(sa) * full) / 2 + size * 0.6,
    ];
    if (boxes.some(b => bb[0] < b[2] && bb[2] > b[0] && bb[1] < b[3] && bb[3] > b[1]) && size < 17) continue;
    boxes.push(bb);
    g.lineWidth = Math.max(2.4, size * 0.17);
    g.strokeStyle = halo;
    g.fillStyle = ink;
    const pos: number[][] = [];
    for (let k = 0; k < chars.length; k++) {
      const uu = u + ws[k] / 2;
      const U = uu / cam.z;
      const v = l.a * U * U + l.b * U + l.c + mid;
      const sl = 2 * l.a * U + l.b;
      pos.push([ox + uu * ca - v * cam.z * sa, oy + uu * sa + v * cam.z * ca, l.ang + Math.atan(sl)]);
      u += ws[k] + gap;
    }
    for (const pass of [0, 1]) {
      for (let k = 0; k < chars.length; k++) {
        if (chars[k] === ' ') continue;
        const [x, y, a] = pos[k];
        g.save();
        g.translate(x, y);
        g.rotate(a);
        if (pass) g.fillText(chars[k], 0, 0);
        else g.strokeText(chars[k], 0, 0);
        g.restore();
      }
    }
  }
  return boxes;
}

const ICON: Record<string, (g: CanvasRenderingContext2D) => void> = {
  // drawn in a box from -5,-10 to 5,0
  temple: g => {
    g.moveTo(-5, 0);
    g.lineTo(-5, -4.5);
    g.lineTo(0, -10);
    g.lineTo(5, -4.5);
    g.lineTo(5, 0);
    g.lineTo(1.2, 0);
    g.lineTo(1.2, -3);
    g.lineTo(-1.2, -3);
    g.lineTo(-1.2, 0);
    g.closePath();
  },
  learning: g => {
    g.moveTo(-2.6, 0);
    g.lineTo(-2, -7.5);
    g.lineTo(-3.4, -7.5);
    g.lineTo(0, -11);
    g.lineTo(3.4, -7.5);
    g.lineTo(2, -7.5);
    g.lineTo(2.6, 0);
    g.closePath();
  },
  garden: g => {
    g.moveTo(-5.5, 0);
    g.lineTo(-5.5, -3);
    g.lineTo(-3.4, -3);
    g.lineTo(-3.4, -6);
    g.lineTo(-1.6, -6);
    g.lineTo(-1.6, -9);
    g.lineTo(1.6, -9);
    g.lineTo(1.6, -6);
    g.lineTo(3.4, -6);
    g.lineTo(3.4, -3);
    g.lineTo(5.5, -3);
    g.lineTo(5.5, 0);
    g.closePath();
  },
  harbour: g => {
    g.moveTo(-3.6, 0);
    g.lineTo(-1.8, -7);
    g.lineTo(-3, -7);
    g.lineTo(-3, -10);
    g.lineTo(3, -10);
    g.lineTo(3, -7);
    g.lineTo(1.8, -7);
    g.lineTo(3.6, 0);
    g.closePath();
  },
  glory: g => {
    g.moveTo(-5, 0);
    g.lineTo(-5, -8);
    g.lineTo(5, -8);
    g.lineTo(5, 0);
    g.lineTo(2.2, 0);
    g.lineTo(2.2, -3);
    g.arc(0, -3, 2.2, 0, Math.PI, true);
    g.lineTo(-2.2, 0);
    g.closePath();
  },
};
/** Great works stand beside their city. A fallen one leaves a broken outline. */
export function drawWonders(
  g: CanvasRenderingContext2D,
  m: StaticMap,
  cs: CityV[],
  cam: Cam,
  W: number,
  H: number,
  year: number,
  tint: (rel: number) => string,
) {
  if (cam.z < 6.5) return;
  const k = Math.min(2, 0.55 + cam.z * 0.055);
  g.lineJoin = 'round';
  const far = cam.z < 10;
  const put: number[] = [];
  for (const c of cs) {
    let here = c.wonders.filter(q => q.y <= year);
    if (far) here = here.filter(q => !(q.gone > 0 && q.gone <= year)).slice(0, 1);
    /* from far off, only a few landmarks */ if (!here.length) continue;
    const x = (m.sx[c.cell] - cam.x) * cam.z + W / 2;
    const y = (m.sy[c.cell] - cam.y) * cam.z + H / 2;
    if (x < -30 || y < -30 || x > W + 30 || y > H + 30) continue;
    if (far) {
      let close = false;
      for (let i = 0; i < put.length; i += 2) {
        if (Math.abs(put[i] - x) < 64 && Math.abs(put[i + 1] - y) < 46) close = true;
      }
      if (close) continue;
      put.push(x, y);
    }
    const n = here.length;
    here.forEach((q, i) => {
      const gone = q.gone > 0 && q.gone <= year;
      if (gone && cam.z < 12) return;
      g.save();
      g.translate(x + (i - (n - 1) / 2) * 12.5 * k, y - 6 * k);
      g.scale(k, k);
      g.beginPath();
      ICON[q.kind](g);
      g.lineWidth = 2.6;
      g.strokeStyle = 'rgba(246,247,238,.85)';
      if (!gone) g.stroke();
      g.lineWidth = 1.1;
      g.strokeStyle = gone ? 'rgba(22,49,59,.55)' : '#16313b';
      if (gone) g.setLineDash([1.6, 1.8]);
      else {
        g.fillStyle = q.rel ? tint(q.rel) : '#f4dc93';
        g.fill('evenodd');
      }
      g.stroke();
      g.restore();
    });
  }
}

export function drawCities(
  g: CanvasRenderingContext2D,
  m: StaticMap,
  cs: CityV[],
  cam: Cam,
  W: number,
  H: number,
  font: string,
  taken: number[][],
  nameAt: (c: CityV) => string,
  tech: Uint8Array,
  hue: (c: CityV) => string,
  night = false,
) {
  const show = Math.max(0, 34 - cam.z * 2.6);
  const out: number[][] = [];
  const sorted = cs
    .filter(c => (c.cap ? c.pop * 2.5 + 4 : c.pop) > show * 0.9)
    .sort((a, b) => b.pop + (b.cap ? 50 : 0) - a.pop - (a.cap ? 50 : 0));
  let names = 0;
  const room = 50 * (cam.z / 6) ** 2.6;
  const icons: [number, () => void][] = [];
  const words: (() => void)[] = [];
  const stood: number[][] = [];
  let nth = 0;
  for (const c of sorted) {
    if (++nth > room && !c.cap) continue;
    const x = (m.sx[c.cell] - cam.x) * cam.z + W / 2;
    const y = (m.sy[c.cell] - cam.y) * cam.z + H / 2;
    if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
    const tier = tierOf(c.pop);
    const age = ageOf(tech[c.cell]);
    const size = Math.min(44, 13 + cam.z * 1.15 + tier * 3.2 + (c.cap ? 2 : 0));
    const hw = size * WIDTH[tier] * 0.8;
    const packed =
      !night && stood.some(b => Math.abs(b[0] - x) < b[2] + hw && Math.abs(b[1] - y) < size * 0.42);
    const small = packed || (cam.z < 4.2 && !c.cap && tier < 2);
    const r = night ? 4 : small ? 2.2 : size * WIDTH[tier];
    g.beginPath();
    if (night) {
      /* the light itself is drawn elsewhere */
    } else if (!small) {
      stood.push([x, y, hw]);
      icons.push([y, () => town(g, x, y, size, age, tier, c.cap ? hue(c) : null)]);
    } else {
      g.fillStyle = '#fffdf2';
      g.strokeStyle = '#16313b';
      g.lineWidth = 1.3;
      g.arc(x, y, r, 0, 6.3);
      g.fill();
      g.stroke();
    }
    if (names < 90 && (cam.z > 9 || (cam.z > 6 && c.pop > 60))) {
      const s = Math.min(15, 10.5 + Math.sqrt(c.pop) * 0.13);
      const t = nameAt(c);
      g.font = `500 ${s.toFixed(1)}px ${font}`;
      const w = wide(g, t);
      const bx = [x + r + 2, y - s * 0.6, x + r + 5 + w, y + s * 0.6];
      if (
        [...out, ...(cam.z > 17 ? [] : taken)].some(
          b => bx[0] < b[2] && bx[2] > b[0] && bx[1] < b[3] && bx[3] > b[1],
        )
      ) {
        continue;
      }
      out.push(bx);
      names++;
      const font2 = g.font;
      words.push(() => {
        g.font = font2;
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.lineWidth = 3;
        g.strokeStyle = night ? 'rgba(8,16,30,.7)' : 'rgba(246,247,238,.82)';
        g.lineJoin = 'round';
        g.strokeText(t, x + r + 3, y);
        g.fillStyle = night ? '#ffe9c4' : '#16313b';
        g.fillText(t, x + r + 3, y);
      });
    }
  }
  for (const [, f] of icons.sort((a, b) => a[0] - b[0])) f();
  for (const f of words) f();
}
