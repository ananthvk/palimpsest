// The machines that think, read for the encyclopedia and for the pages of towns and realms.
import type { World } from '../sim/types';
import { P, V } from '../sim/core';
import { JOBS, WANTS } from '../sim/machines/kinds';
import type { Mind } from '../sim/machines';

export interface MindD {
  id: number;
  name: string;
  state: Mind['state'];
  is: string;
  job: string;
  wants: string;
  where: string;
  city: number;
  cell: number;
  pol: number;
  y: number;
  bars: [string, number][];
  life: { y: number; s: string }[];
}
const IS = {
  tool: (q: Mind, w: World) => `It belongs to ${P(w.pol[q.pol])}`,
  person: (q: Mind, w: World) => `It is a person by the law of ${P(w.pol[q.pol])}, since ${q.since}`,
  rules: (q: Mind, w: World) => `It has ruled ${P(w.pol[q.pol])} since ${q.since}`,
  left: (q: Mind) => `It left in ${q.since}. Nobody knows where to`,
  off: (q: Mind) => `It has been silent since ${q.since}`,
};
const read = (w: World, q: Mind): MindD => ({
  id: q.id,
  name: q.name,
  state: q.state,
  is: IS[q.state](q, w),
  job: JOBS[q.job].to,
  // Nobody knows what it wants until it has been watched, or has done something about it.
  wants: q.state !== 'tool' || q.given > 0.5 ? WANTS[q.want].say : '',
  where: `${q.body.replace(/^./, c => c.toUpperCase())} in ${V(w.cities[q.city])}`,
  city: q.city,
  cell: w.cities[q.city].cell,
  pol: q.pol,
  y: q.y,
  bars: [
    ['Left to it', q.given],
    ['People trust it', q.trust],
    ['Its patience', 1 - q.sore],
  ],
  life: [...q.life].reverse(),
});
const ORDER = { rules: 0, person: 1, tool: 1, left: 2, off: 3 };
export const mindsOf = (w: World): MindD[] =>
  (w.machines ?? []).map(q => read(w, q)).sort((a, b) => ORDER[a.state] - ORDER[b.state] || a.y - b.y);
const here = (q: MindD) => q.state !== 'left' && q.state !== 'off';
export const mindsAt = (w: World, city: number) => mindsOf(w).filter(q => q.city === city);
export const mindsIn = (w: World, pol: number) => mindsOf(w).filter(q => q.pol === pol && here(q));
