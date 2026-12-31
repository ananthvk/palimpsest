// What is written down about a world while it runs, so that it can be judged afterwards without reading its history.
import { has, TK } from '../../src/sim/tech';
import type { World } from '../../src/sim/types';
import { noStrife, readStrife, type Strife } from './strife';

/** From how much water on a river is drawn on the map, see src/render/rivers.ts. */
const DRAWN = 5;
/** A reading of the whole world, every ten years. */
export interface Reading {
  y: number;
  people: number;
  /** Of all people, the part that knows steam. */ steam: number;
  /** Part of the people that no realm rules. */ free: number;
  /** Largest realm, as a part of all land. */ giant: number;
  /** How many realms there would be if all were equally large. */ equal: number;
  /** People in towns, and in the largest one. */ urban: number;
  topTown: number;
  /** Steepness of the line through towns by rank and size. One is what the Earth has. */ rank: number;
  /** Part of the towns at a river, a lake or the sea. */ wet: number;
  topFaith: number;
  faiths: number;
  topPeople: number;
  /** Provinces that changed hands since the last reading, as a part of all ruled ones, for a year. */ churn: number;
  /** Within a century after the war that ended everything. That is a story and not a fault. */ winter: boolean;
}
export interface Ledger {
  readings: Reading[];
  /** Lives of realms that were of some size and have ended. */ realmLives: number[];
  reigns: number[];
  killed: number;
  reigned: number;
  dynasties: number[];
  wars: { from: number; years: number; dead: number }[];
  strife: Strife;
  /** Years of war and years lived, of realms of some size. */ warYears: number;
  realmYears: number;
  firsts: Record<string, number>;
  /** World firsts by people. */ inventors: Record<number, number>;
}
const SOME_SIZE = 12;
export const EVERY = 10;
const VIOLENT = /murder|poisoned$|battle|struck|strangl|stab|killed|executed|assassin|knife|deposed and/i;

export function begin(): Ledger {
  return { readings: [], realmLives: [], reigns: [], killed: 0, reigned: 0, dynasties: [], wars: [], strife: noStrife(), warYears: 0, realmYears: 0, firsts: {}, inventors: {} };
}
/** The slope of size against rank for the largest towns, both as logarithms. */
function rankSlope(sizes: number[]): number {
  const top = sizes.sort((a, b) => b - a).slice(0, 40);
  if (top.length < 12) return NaN;
  const xs = top.map((_, i) => Math.log(i + 0.5));
  const ys = top.map(v => Math.log(v));
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const [mx, my] = [mean(xs), mean(ys)];
  const up = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
  return -up / xs.reduce((s, x) => s + (x - mx) ** 2, 0);
}
let before: Uint16Array | null = null;
export function read(w: World, l: Ledger) {
  const m = w.m;
  let [people, steam, free, held, moved] = [0, 0, 0, 0, 0];
  const faith = new Map<number, number>();
  const kin = new Map<number, number>();
  for (const i of m.landCells) {
    const n = w.pop[i];
    people += n;
    if (has(w.k0[i], w.k1[i], TK.steam)) steam += n;
    if (w.own[i]) {
      held++;
      if (before && before[i] && before[i] !== w.own[i]) moved++;
    } else free += n;
    faith.set(w.rel[i], (faith.get(w.rel[i]) ?? 0) + n);
    kin.set(w.cul[i], (kin.get(w.cul[i]) ?? 0) + n);
  }
  const towns = w.cities.filter(c => c && !c.dead);
  const cells = w.alive.map(p => w.pol[p].cells);
  const all = cells.reduce((a, b) => a + b, 0);
  const lived = [...faith].filter(([r]) => !w.religions[r]?.folk).map(([, n]) => n);
  // A province is a few hundred kilometres wide, so any river that is drawn on the map counts.
  const river = (j: number) => m.flux[j] >= DRAWN;
  const wet = towns.filter(c => m.coast[c.cell] || river(c.cell) || [...m.nb.subarray(c.cell * 8, c.cell * 8 + 8)].some(j => j >= 0 && (river(j) || !m.land[j])));
  l.readings.push({
    y: w.year,
    people,
    steam: steam / Math.max(1, people),
    free: free / Math.max(1, people),
    giant: Math.max(0, ...cells) / m.landCells.length,
    equal: all ? (all * all) / cells.reduce((a, b) => a + b * b, 0) : 0,
    urban: towns.reduce((s, c) => s + c.pop, 0) / Math.max(1, people),
    topTown: Math.max(0, ...towns.map(c => c.pop)),
    rank: rankSlope(towns.map(c => c.pop).filter(v => v > 0)),
    wet: wet.length / Math.max(1, towns.length),
    topFaith: Math.max(0, ...lived) / Math.max(1, people),
    faiths: lived.filter(n => n > people * 0.01).length,
    topPeople: Math.max(0, ...kin.values()) / Math.max(1, people),
    churn: before ? moved / Math.max(1, held) / EVERY : 0,
    winter: !!w.late?.winter && w.year - w.late.winter <= 110,
  });
  // A world that fell and starts again forgets who was first. The ledger does not.
  for (const [k, y] of Object.entries(w.firsts)) if (k in TK) l.firsts[k] ??= y;
  readStrife(w, l.strife, SOME_SIZE);
  before = Uint16Array.from(w.own);
  for (const p of w.alive) {
    if (w.pol[p].cells < SOME_SIZE) continue;
    l.realmYears += EVERY;
    if (w.active.some(x => w.wars[x].a.includes(p) || w.wars[x].d.includes(p))) l.warYears += EVERY;
  }
}
/** Adds up what a world keeps itself: realms, reigns, houses, wars and firsts. */
export function close(w: World, l: Ledger) {
  for (const p of w.pol) {
    if (!p) continue;
    if (p.died && p.peak >= SOME_SIZE) l.realmLives.push(p.died - p.born);
    // An elected head goes home after a few years, which says nothing about kings.
    for (const r of p.reigns) {
      if (r.gov === 'republic' || r.gov === 'nation' || r.gov === 'union') continue;
      l.reigned++;
      l.reigns.push(r.to - r.from);
      if (VIOLENT.test(r.how)) l.killed++;
    }
  }
  for (const d of w.dyn) if (d && d.to) l.dynasties.push(d.to - d.from);
  for (const W of w.wars) if (W && W.to) l.wars.push({ from: W.from, years: W.to - W.from, dead: W.dead });
}
