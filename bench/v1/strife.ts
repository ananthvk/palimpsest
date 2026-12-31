// How much war there really is. "At war or not" says little: one small quarrel over a valley makes the whole year a year of war,
// and a large realm that sends riders to a far border is at war while nearly everybody in it ploughs. So war is measured in
// several ways: by years, by realms, by people and by land, and by how unequal wars are.
import type { World } from '../../src/sim/types';

export interface Strife {
  /** Summed over the readings: all people, those whose realm is at war, and those who live where it is fought. */ people: number;
  ruledByWar: number;
  inIt: number;
  /** The same for provinces that belong to a realm. */ land: number;
  landInIt: number;
  /** Realms of some size, and those of them that have a war on their own land. */ realms: number;
  realmsInIt: number;
}
export const noStrife = (): Strife => ({ people: 0, ruledByWar: 0, inIt: 0, land: 0, landInIt: 0, realms: 0, realmsInIt: 0 });

/**
 * One reading. War is where an enemy stands on the land, and on both sides of a line between two armies. That is a strip a few
 * hundred kilometres wide, so it is more than hear the guns and about as many as pay for the war with more than taxes.
 */
export function readStrife(w: World, s: Strife, someSize: number) {
  const touched = new Set<number>();
  const foes = new Map<number, Set<number>>();
  for (const id of w.active) {
    const { a, d } = w.wars[id];
    for (const x of a) {for (const y of d) {
      (foes.get(x) ?? foes.set(x, new Set()).get(x)!).add(y);
      (foes.get(y) ?? foes.set(y, new Set()).get(y)!).add(x);
    }}
  }
  const { landCells, nb } = w.m;
  for (const i of landCells) {
    s.people += w.pop[i];
    if (!w.own[i]) continue;
    s.land++;
    const mine = foes.get(w.own[i]);
    if (!mine) continue;
    s.ruledByWar += w.pop[i];
    const holder = w.occ[i] || w.own[i];
    let near = !!w.occ[i];
    for (let e = 0; e < 8 && !near; e++) {
      const j = nb[i * 8 + e];
      if (j >= 0 && foes.get(holder)?.has(w.occ[j] || w.own[j])) near = true;
    }
    if (!near) continue;
    s.inIt += w.pop[i];
    s.landInIt++;
    touched.add(w.own[i]);
  }
  for (const id of w.alive) {
    if (w.pol[id].cells < someSize) continue;
    s.realms++;
    if (touched.has(id)) s.realmsInIt++;
  }
}
/** Part of the years, from 0 to 1, in which at least one of these wars was going on. */
export function yearsCovered(wars: { from: number; years: number }[], first: number, last: number): number {
  let covered = 0;
  let upTo = first;
  for (const { from, years } of [...wars].sort((x, y) => x.from - y.from)) {
    // A war that ends in the year it began still took that year.
    const end = Math.min(last, from + Math.max(1, years));
    if (end <= upTo) continue;
    covered += end - Math.max(upTo, from);
    upTo = end;
  }
  return covered / Math.max(1, last - first);
}
/** Part of all the dead that the deadliest tenth of the wars took. */
export function worstTenth(dead: number[]): number {
  if (dead.length < 20) return NaN;
  const sorted = [...dead].sort((a, b) => b - a);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  return sum(sorted.slice(0, Math.ceil(sorted.length / 10))) / Math.max(1e-9, sum(sorted));
}
