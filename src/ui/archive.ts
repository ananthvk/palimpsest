import type { Layers, Rec } from '../protocol';
interface Diff {
  i: Uint32Array;
  v: Uint16Array;
}
/** Two centuries of the past, the way they are kept between visits. Once full they never change. */
export interface Piece {
  years: number[];
  diffs: Record<string, Diff>[];
  full: Layers;
  cities: Uint8Array[];
  pols: Float32Array[];
}
export type Past = Piece[];
const KEYS = ['own', 'cul', 'rel', 'pop', 'tech'] as const;
const KF = 40;
/** The whole past, stored as changes every five years with a full copy every two centuries. */
export class Archive {
  years: number[] = [];
  diffs: Record<string, Diff>[] = [];
  full = new Map<number, Layers>();
  cities: Uint8Array[] = [];
  pols: Float32Array[] = [];
  private last: Layers | null = null;
  private memo = -1;
  private memoL: Layers | null = null;
  add(r: Rec) {
    if (this.years.length && r.year <= this.years[this.years.length - 1]) return;
    const d: Record<string, Diff> = {};
    const k = this.years.length;
    if (this.last) {
      for (const key of KEYS) {
        const a = this.last[key];
        const b = r.l[key];
        const ix: number[] = [];
        for (let i = 0; i < b.length; i++) if (a[i] !== b[i]) ix.push(i);
        const i = Uint32Array.from(ix);
        const v = new Uint16Array(ix.length);
        for (let q = 0; q < ix.length; q++) v[q] = b[ix[q]];
        d[key] = { i, v };
      }
    }
    this.years.push(r.year);
    this.diffs.push(d);
    this.cities.push(r.cities);
    this.pols.push(r.pols);
    if (k % KF === 0) this.full.set(k, r.l);
    this.last = r.l;
  }
  get pieces() {
    return Math.ceil(this.years.length / KF);
  }
  /** The past in pieces, from the piece `from` on. */
  cutUp(from: number): [number, Piece][] {
    const out: [number, Piece][] = [];
    for (let k = from; k < this.pieces; k++) {
      const [a, b] = [k * KF, (k + 1) * KF];
      out.push([
        k,
        {
          years: this.years.slice(a, b),
          diffs: this.diffs.slice(a, b),
          full: this.full.get(a)!,
          cities: this.cities.slice(a, b),
          pols: this.pols.slice(a, b),
        },
      ]);
    }
    return out;
  }
  /** Puts the pieces back together. */
  static of(past: Past): Archive {
    const a = new Archive();
    past.forEach((p, k) => {
      a.years.push(...p.years);
      a.diffs.push(...p.diffs);
      a.cities.push(...p.cities);
      a.pols.push(...p.pols);
      a.full.set(k * KF, p.full);
    });
    if (a.years.length) a.cut(a.years[a.years.length - 1]);
    return a;
  }
  index(year: number) {
    let a = 0;
    let b = this.years.length - 1;
    while (a < b) {
      const m = (a + b + 1) >> 1;
      if (this.years[m] <= year) a = m;
      else b = m - 1;
    }
    return a;
  }
  at(k: number): Layers {
    if (k === this.memo && this.memoL) return this.memoL;
    let f = Math.floor(k / KF) * KF;
    let l: Layers;
    if (this.memoL && this.memo < k && this.memo >= f) {
      l = this.memoL;
      f = this.memo;
    } else {
      const s = this.full.get(f)!;
      l = {
        own: s.own.slice(),
        cul: s.cul.slice(),
        rel: s.rel.slice(),
        pop: s.pop.slice(),
        tech: s.tech.slice(),
      };
    }
    for (let q = f + 1; q <= k; q++) {
      for (const key of KEYS) {
        const d = this.diffs[q][key];
        const a = l[key];
        for (let i = 0; i < d.i.length; i++) a[d.i[i]] = d.v[i];
      }
    }
    this.memo = k;
    this.memoL = l;
    return l;
  }
  cut(year: number) {
    let n = this.years.length;
    while (n > 1 && this.years[n - 1] > year) n--;
    this.last = null;
    const l = this.at(n - 1);
    this.last = {
      own: l.own.slice(),
      cul: l.cul.slice(),
      rel: l.rel.slice(),
      pop: l.pop.slice(),
      tech: l.tech.slice(),
    };
    this.years.length = this.diffs.length = this.cities.length = this.pols.length = n;
    for (const k of [...this.full.keys()]) if (k >= n) this.full.delete(k);
  }
}
