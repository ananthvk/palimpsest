// The world's population through time, one band per realm, as wide as its share of humanity. One pixel column for each
// record, kept on a canvas that is then stretched to the screen.
import { E } from '../engine';

export const ROWS = 320;
interface Slice {
  id: number;
  y0: number;
  y1: number;
}
/** Where a band is thickest: how thick, at which record, and its middle. Heights run from 0 to 1. */
export interface Peak {
  h: number;
  k: number;
  m: number;
}
export interface Ghost {
  cv: HTMLCanvasElement;
  from: number;
  to: number;
  labels: { n: string; y: number; m: number; h: number }[];
}
class Bands {
  cv = document.createElement('canvas');
  /** Records drawn so far. */
  n = 0;
  years: number[] = [];
  /** Who holds which part of each column. */
  ends: Slice[][] = [];
  /** The history a rewind erased, kept to compare with. */
  ghost: Ghost | null = null;
  private room = 0;
  private map = -1;
  private names = new Map<number, string>();
  private memo = { key: '', peaks: new Map<number, Peak>() };

  /** Draws the records that have come in since last time. */
  sync() {
    const { years, pols } = E.ar;
    if (years.length < this.n || this.map !== E.mapVer) this.restart();
    if (years.length > this.room) this.grow(years.length);
    if (this.n === years.length) return;
    const g = this.cv.getContext('2d')!;
    if (this.n === 0) g.clearRect(0, 0, this.room, ROWS);
    const order = new Map(E.order.map((id, i) => [id, i]));
    for (let k = this.n; k < years.length; k++) this.ends.push(this.column(g, k, pols[k], order));
    this.years = [...years];
    for (const [id] of E.pols) this.names.set(id, E.polName(id, 1e9));
    this.n = years.length;
  }
  /** The thickest place of each band between two records. Long stretches are sampled, which no eye can tell. */
  peaks(from: number, to: number): Map<number, Peak> {
    const key = `${from}|${to}|${this.map}`;
    if (this.memo.key === key) return this.memo.peaks;
    const peaks = new Map<number, Peak>();
    const step = Math.max(1, Math.floor((to - from) / 700));
    for (let k = from; k <= to; k += step) {
      for (const b of this.ends[k]) {
        const h = b.y1 - b.y0;
        const best = peaks.get(b.id);
        if (!best || h > best.h) peaks.set(b.id, { h, k, m: (b.y0 + b.y1) / 2 });
      }
    }
    this.memo = { key, peaks };
    return peaks;
  }
  private column(
    g: CanvasRenderingContext2D,
    k: number,
    a: Float32Array,
    order: Map<number, number>,
  ): Slice[] {
    const realms: [number, number][] = [];
    let total = 0;
    for (let i = 0; i < a.length; i += 3) {
      realms.push([a[i], a[i + 2]]);
      total += a[i + 2];
    }
    realms.sort((x, y) => (order.get(x[0]) ?? 0) - (order.get(y[0]) ?? 0));
    const out: Slice[] = [];
    let y = 0;
    g.clearRect(k, 0, 1, ROWS);
    for (const [id, pop] of realms) {
      const h = (pop / (total || 1)) * ROWS;
      g.fillStyle = `#${(E.pols.get(id)?.color ?? 0x999999).toString(16).padStart(6, '0')}`;
      g.fillRect(k, y, 1, h + 0.6);
      out.push({ id, y0: y / ROWS, y1: (y + h) / ROWS });
      y += h;
      if (h > 3) {
        g.fillStyle = 'rgba(16,35,43,.3)';
        g.fillRect(k, y - 0.8, 1, 0.8);
      }
    }
    return out;
  }
  private grow(records: number) {
    const c = document.createElement('canvas');
    c.width = this.room = Math.max(256, records * 2);
    c.height = ROWS;
    if (this.n) c.getContext('2d')!.drawImage(this.cv, 0, 0);
    this.cv = c;
  }
  private restart() {
    this.keep();
    this.n = 0;
    this.ends = [];
    this.years = [];
    this.names.clear();
    this.map = E.mapVer;
  }
  /** Keep the history that a rewind erased, so the two can be compared. */
  private keep() {
    if (E.cutAt < 0) {
      this.ghost = null;
      return;
    }
    if (this.n < 4 || this.ends.length < this.n) return;
    const last = this.years[this.n - 1];
    if (last < E.cutAt + 60) return;
    const cv = document.createElement('canvas');
    cv.width = this.n;
    cv.height = ROWS;
    cv.getContext('2d')!.drawImage(this.cv, 0, 0);
    this.ghost = {
      cv,
      from: E.cutAt,
      to: last,
      labels: [...this.peaks(0, this.n - 1)]
        .sort((a, b) => b[1].h - a[1].h)
        .slice(0, 40)
        .map(([id, b]) => ({ n: this.names.get(id) ?? '', y: this.years[b.k], m: b.m, h: b.h })),
    };
  }
}
export const bands = new Bands();
