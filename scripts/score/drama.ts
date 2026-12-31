// The other side of the scale. The metrics say whether a world is believable, which a dull world is too. This file says
// whether anything happens in it, whether it is told in fresh words, and whether two worlds are really two.
// These numbers are never added to the score. A change that lifts the score and lowers these has made the game bland.
import type { Ev, World } from '../../src/sim/types';
import type { Ledger } from './ledger';

export interface Drama {
  /** Events of the greatest kind, in a century. */ great: number;
  /** Longest time without one, in years. */ quiet: number;
  /** How often another realm became the largest, in a thousand years. */ leads: number;
  /** Realms that lost two thirds of their land and got most of it back. */ comebacks: number;
  /** Realms of a tenth of all land or more that fell to a third of it within a century. */ falls: number;
  /** How many kinds of event there would be if all were equally common. */ kinds: number;
  /** Of all lines, the part that says the same as a line of the last 200 years with other names. */ stale: number;
}
export interface Diary {
  great: number[];
  kinds: Record<string, number>;
  told: Map<string, number>;
  lines: number;
  stale: number;
  leads: number;
  leader: number;
  /** Land of each realm that is or was large, every ten years. */ land: Map<number, number[]>;
}
export function openDiary(): Diary {
  return { great: [], kinds: {}, told: new Map(), lines: 0, stale: 0, leads: 0, leader: 0, land: new Map() };
}
/** A line without its names and numbers, to see whether it was told before. */
export const bones = (s: string) =>
  s
    .replace(/<[^>]*>|\{[^}]*\}|\[[^\]]*\]/g, 'X')
    .replace(/(?<!^)\b\p{Lu}[\p{L}’'-]*/gu, 'X')
    .replace(/[\d,.]+/g, 'N')
    .replace(/(X\s*)+/g, 'X ');
const FRESH = 200;
export function note(d: Diary, e: Ev) {
  if (e.i >= 3) d.great.push(e.y);
  if (e.i < 1) return;
  d.kinds[e.k] = (d.kinds[e.k] ?? 0) + 1;
  const b = bones(e.s);
  d.lines++;
  if (e.y - (d.told.get(b) ?? -9999) < FRESH) d.stale++;
  d.told.set(b, e.y);
}
const LARGE = 0.04;
export function measure(d: Diary, w: World) {
  let [most, first] = [0, 0];
  for (const p of w.alive) {
    const part = w.pol[p].cells / w.m.landCells.length;
    if (part > most) [most, first] = [part, p];
    if (part > LARGE && !d.land.has(p)) d.land.set(p, []);
  }
  if (first !== d.leader && w.year > 100) d.leads++;
  d.leader = first;
  for (const [p, a] of d.land) a.push(w.pol[p].died ? 0 : w.pol[p].cells / w.m.landCells.length);
}
export function drama(d: Diary, years: number): Drama {
  let [comebacks, falls] = [0, 0];
  for (const a of d.land.values()) {
    let [top, low] = [0, Infinity];
    let fallen = false;
    a.forEach((v, i) => {
      if (v > top) [top, low] = [v, v];
      low = Math.min(low, v);
      if (v > 0 && low < top / 3 && v > top * 0.7) {
        comebacks++;
        [top, low] = [v, v];
      }
      const then = a[Math.max(0, i - 10)];
      if (then >= 0.1 && v < then / 3) {
        if (!fallen) falls++;
        fallen = true;
      } else fallen = false;
    });
  }
  const gaps = [0, ...d.great, years].map((y, i, a) => (i ? y - a[i - 1] : 0));
  const all = Object.values(d.kinds).reduce((s, v) => s + v, 0);
  return {
    great: (d.great.length * 100) / years,
    quiet: Math.max(...gaps),
    leads: (d.leads * 1000) / years,
    comebacks,
    falls,
    kinds: all ? 1 / Object.values(d.kinds).reduce((s, v) => s + (v / all) ** 2, 0) : 0,
    stale: d.stale / Math.max(1, d.lines),
  };
}
/** What makes one world another: how full, how united, how devout, how early. Read at every sixth of its time. */
export function portrait(l: Ledger, years: number): number[] {
  const at = (part: number) => l.readings[Math.min(l.readings.length - 1, Math.floor(l.readings.length * part) - 1)];
  const marks = [1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1].map(at);
  const early = (key: string) => (l.firsts[key] ?? years) / 1000;
  return [
    ...marks.map(r => Math.log(1 + r.people / 1000) / 2),
    ...marks.map(r => r.giant * 2),
    ...marks.map(r => Math.log(1 + r.equal) / 1.5),
    ...marks.map(r => r.topFaith),
    ...marks.map(r => r.topPeople),
    ...marks.map(r => r.free),
    ...['iron', 'printing', 'steam', 'electric', 'atom'].map(early),
  ];
}
/** Mean distance between the portraits of all pairs of worlds. */
export function variety(all: number[][]): number {
  let [sum, n] = [0, 0];
  all.forEach((a, i) =>
    all.slice(i + 1).forEach(b => {
      sum += Math.sqrt(a.reduce((s, v, k) => s + (v - b[k]) ** 2, 0) / a.length);
      n++;
    }),
  );
  return n ? sum / n : 0;
}
/** What each number means, and which way is dull. */
export const DRAMA: { key: keyof Drama; says: string; dull: 'low' | 'high' }[] = [
  { key: 'great', says: 'great events in a century', dull: 'low' },
  { key: 'quiet', says: 'longest time without one, years', dull: 'high' },
  { key: 'leads', says: 'changes of the largest realm in 1000 years', dull: 'low' },
  { key: 'falls', says: 'giants that fell within a century', dull: 'low' },
  { key: 'comebacks', says: 'large realms that nearly ended and came back', dull: 'low' },
  { key: 'kinds', says: 'kinds of event, if all were equally common', dull: 'low' },
  { key: 'stale', says: 'lines told before within 200 years, part', dull: 'high' },
];
