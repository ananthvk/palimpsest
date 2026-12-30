// Room on the page. Signs that would sit on top of each other gather into one, and words only go where nothing else is.
export type Box = [number, number, number, number];

const CELL = 64;
/** What has been put down in this frame, as boxes in screen pixels. Names, towns, ruins and lairs all share one. */
export class Board {
  private grid = new Map<number, Box[]>();
  private each(b: Box, f: (k: number) => boolean | void): boolean {
    for (let y = Math.floor(b[1] / CELL); y <= Math.floor(b[3] / CELL); y++) {
      for (let x = Math.floor(b[0] / CELL); x <= Math.floor(b[2] / CELL); x++) {
        if (f(y * 4096 + x)) return true;
      }
    }
    return false;
  }
  add(b: Box) {
    this.each(b, k => {
      const l = this.grid.get(k);
      if (l) l.push(b);
      else this.grid.set(k, [b]);
    });
  }
  /** `own` is a box to ignore: a town's name may touch its own houses. */
  free(b: Box, own?: Box): boolean {
    return !this.each(b, k =>
      this.grid.get(k)?.some(q => q !== own && q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]),
    );
  }
}

/** A sign with a place, a size and a rank. `gather` fills in the rest. */
export interface Mark {
  x: number;
  y: number;
  /** Half its width and half its height, with some air. */ w: number;
  h: number;
  rank: number;
  kind: string;
  /** How much it adds to a neighbour that swallows it. */ weight: number;
  /** 0 hidden inside a greater neighbour, 1 standing on its own. In between while it comes out. */ p: number;
  /** The weight and the number of those it has swallowed. */ mass: number;
  count: number;
}
const GATHER = { from: 0.6, to: 0.95 };
const smooth = (t: number) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};
/**
 * Lets greater signs swallow lesser ones that are too close. Nothing is remembered between frames, and every number changes
 * smoothly with distance, so signs part and join gently while the map is zoomed.
 */
export function gather<T extends Mark>(ms: T[]): T[] {
  ms.sort((a, b) => b.rank - a.rank);
  let reach = 8;
  for (const m of ms) reach = Math.max(reach, 2 * m.w, 2 * m.h);
  const grid = new Map<number, T[]>();
  for (const m of ms) {
    const cx = Math.floor(m.x / reach);
    const cy = Math.floor(m.y / reach);
    let host: T | null = null;
    for (let y = cy - 1; y <= cy + 1; y++) {
      for (let x = cx - 1; x <= cx + 1; x++) {
        for (const q of grid.get(y * 4096 + x) ?? []) {
          const dx = (m.x - q.x) / (m.w + q.w);
          const dy = (m.y - q.y) / (m.h + q.h);
          const apart = smooth((Math.sqrt(dx * dx + dy * dy) - GATHER.from) / (GATHER.to - GATHER.from));
          const p = 1 - q.p * (1 - apart);
          if (p < m.p) {
            m.p = p;
            host = q;
          }
        }
      }
    }
    if (host && host.kind === m.kind) {
      host.mass += m.weight * (1 - m.p);
      host.count += 1 - m.p;
    }
    if (m.p > 0.02) {
      const k = cy * 4096 + cx;
      const l = grid.get(k);
      if (l) l.push(m);
      else grid.set(k, [m]);
    }
  }
  return ms;
}
