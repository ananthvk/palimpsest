// What a people is born with, and how others treat them for it, read for the page of a people.
import type { World } from '../sim/types';
import { P } from '../sim/core';
import { GENES } from '../sim/blood/genes';
import { bloodOf, homelands, welcome } from '../sim/blood';

export interface BirthD {
  traits: { say: string; share: number; from?: string }[];
  low: string;
  lands: string[];
}
const SAID = {
  same: 'they are the same as anybody',
  less: 'they may work, but not own land or sit in judgment',
  out: 'they may not live inside the walls',
};
export function birthOf(w: World, id: number): BirthD | null {
  if (!w.blood || !w.cultures[id]) return null;
  const why = w.blood.low[id];
  const held = new Map<number, number>();
  if (why) {
    for (const i of w.m.landCells) {
      if (w.cul[i] === id && w.own[i] && w.pol[w.own[i]].cul !== id) {
        held.set(w.own[i], (held.get(w.own[i]) ?? 0) + 1);
      }
    }
  }
  const home = homelands(w, id)[0];
  return {
    traits: Object.entries(bloodOf(w, id))
      .filter(x => x[1] > 0.08)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([k, share]) => ({ say: GENES[k].say, share, from: GENES[k].from })),
    low: why
      ? `${why === 'changed' ? 'Others look down on them because the ground changed them' : 'Neither of the peoples they come from counts them as its own'}${home ? `. They have a country where nobody asks, ${P(w.pol[home])}` : ''}`
      : '',
    lands: [...held]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([o]) => `In ${P(w.pol[o])} ${SAID[welcome(w, w.pol[o])]}`),
  };
}
