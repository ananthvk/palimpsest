// The map of what lies in the ground, as people of one year know it.
import { RESOURCES, R } from '../sim/kinds';
import { USE } from '../sim/seams';
import { know } from '../sim/core';
import type { Overlay } from '../render/paint';
import type { World } from '../sim/types';

const COLORS = [
  0, 0xb86b3a, 0x7d5a55, 0xe0b52f, 0xaeb6c2, 0x9a7a4e, 0xe9dfd3, 0xc75b2c, 0x8a3f8f, 0x3fa7a0, 0xd8cfc0,
  0x6f5747, 0x7a2340, 0x33343a, 0x5c4a7e, 0x3f86b5, 0x6fbf3c, 0xc85fa8,
];
/** What each province was known to hold in a year. The logs of finds and of empty seams are played forward to it. */
function held(w: World, year: number): Uint8Array {
  if (year >= w.year || !w.seams) return w.res;
  const res = w.m.res.slice();
  const log = [
    ...w.seams.found.map(q => ({ ...q, to: q.r as number })),
    ...w.seams.spent.map(q => ({ ...q, to: 0 })),
  ].sort((a, b) => a.y - b.y);
  for (const q of log) if (q.y <= year) res[q.c] = q.to;
  return res;
}
/** Goods that nobody has a use for yet are left off, because nobody has written them down. */
export function goodsMap(w: World, year: number): Overlay {
  const res = held(w, year);
  const used = new Set<number>();
  for (const i of w.m.landCells) {
    const need = USE[res[i] as R];
    if (need === undefined || know(w, i, need)) used.add(res[i]);
  }
  const of = new Uint16Array(w.m.n);
  const many = new Map<number, number>();
  for (const i of w.m.landCells) {
    if (!res[i] || !used.has(res[i])) continue;
    of[i] = res[i];
    many.set(res[i], (many.get(res[i]) ?? 0) + 1);
  }
  const names = w.m.nat?.goods ?? RESOURCES;
  return {
    of,
    list: [...many].sort((a, b) => b[1] - a[1]).map(([id]) => ({ id, name: names[id], color: COLORS[id] })),
  };
}
