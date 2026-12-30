// What a town can do with what it leaves behind. Nothing here makes anything vanish. It is moved, buried, burned, sold or
// turned into something else, and each way has a price that somebody pays: the treasury, the next town, the sea or a god.
import { know } from '../core';
import { clamp } from '../dmath';
import { hasMana } from '../nature';
import { TK } from '../tech';
import type { City, Polity, World } from '../types';
import type { Stuff } from './kinds';
import { heap, heapOf, pour, toSea } from './places';

export interface Spot {
  w: World;
  c: City;
  p: Polity | null;
  /** How rich its realm is for its size, 0 to 1. */ rich: number;
  /** How well its people understand sickness, 0 to 1. */ knows: number;
  /** The town that would have to take it, if there is a poorer one. */ poor: City | null;
  /** The god that its people pray to, if that god answers. */ god: import('../pantheon').God | null;
  /** How well its people handle mana, 0 to 1. */ skill: number;
}
export interface Way {
  name: string;
  /** Said after "because" or on its own. */ says: string;
  takes: Partial<Record<Stuff, number>>;
  can: (s: Spot) => boolean;
  /** What it costs a rich town in effort, where 1 is as much as the dirt is worth. */ price: number;
  /** What it does with what it took. `much` is thousands of people's worth. */ does?: (
    s: Spot,
    k: Stuff,
    much: number,
  ) => void;
  /** What makes it dearer than it was, on top of the price. */ worse?: (s: Spot) => number;
  /** Something that others will hold against it. */ shame?: number;
  /** What it gives back, in words. */ gives?: string;
}
const knows = (s: Spot, t: number) => know(s.w, s.c.cell, t);
const river = (s: Spot) => s.w.m.flux[s.c.cell] > 14;
const coast = (s: Spot) => !!s.w.m.coast[s.c.cell];
/** Fuel for the furnaces of the realm, counted by energy/choices.ts. */
const fuel = (s: Spot, much: number) => {
  if (s.p) s.p.refuse = (s.p.refuse ?? 0) + much;
};
const hatches = (s: Spot, k: Stuff, much: number) => (s.c.waste!.lie[k] += much);

export const WAYS: Record<string, Way> = {
  leave: {
    name: 'leave it where it falls',
    says: 'It is nobody’s work',
    takes: {},
    can: () => true,
    price: 0,
  },
  fields: {
    name: 'cart it out to the fields',
    says: 'Beans like it. So does the fever, a little',
    takes: { sewage: 0.5 },
    can: s => knows(s, TK.farming) && s.c.pop < 60,
    price: 0.06,
    does: (s, _, much) => {
      const i = s.c.cell;
      s.w.boon[i] = Math.min(1.25, s.w.boon[i] + Math.min(0.1, 0.004 * much));
    },
    gives: 'better harvests round about',
  },
  river: {
    name: 'let the river have it',
    says: 'It is gone by evening. Where it goes is downstream',
    takes: { sewage: 0.7, rubbish: 0.55, ward: 0.6, dregs: 0.5, hot: 0.5 },
    can: river,
    price: 0.03,
    does: (s, k, much) => pour(s.w, s.c.cell, k, much),
    shame: 0.12,
  },
  sea: {
    name: 'tip it into the sea',
    says: 'The sea is large, and does not complain in words',
    takes: { sewage: 0.75, rubbish: 0.75, ward: 0.7, dregs: 0.7, hot: 0.75 },
    can: coast,
    price: 0.05,
    does: (s, k, much) => toSea(s.w, s.c.cell, k, much),
    shame: 0.1,
  },
  drains: {
    name: 'run it through the drains',
    says: 'The streets are dry. Wherever the pipe ends is not',
    takes: { sewage: 0.85 },
    can: s => !!s.c.civic?.built.drains,
    price: 0.08,
    does: (s, k, much) =>
      coast(s) && !river(s) ? toSea(s.w, s.c.cell, k, much * 0.8) : pour(s.w, s.c.cell, k, much * 0.8),
  },
  cleaned: {
    name: 'clean it before it goes out',
    says: 'Very small animals are paid in air to eat it',
    takes: { sewage: 0.95 },
    can: s => knows(s, TK.science) && knows(s, TK.electric) && s.rich > 0.2,
    price: 0.22,
  },
  gas: {
    name: 'let it rot in a closed tank and burn the gas',
    says: 'It heats the town that made it, which seems fair',
    takes: { sewage: 0.9, rubbish: 0.4 },
    can: s => knows(s, TK.science) && knows(s, TK.electric) && s.c.pop > 20,
    price: 0.17,
    does: (s, _, much) => fuel(s, much * 0.35),
    gives: 'gas to burn, and something for the fields',
  },
  heap: {
    name: 'pile it outside the wall',
    says: 'The heap is the highest thing for miles, and has a name',
    takes: { rubbish: 0.8, ward: 0.45, dregs: 0.45, hot: 0.4 },
    can: s => s.c.pop > 6,
    price: 0.08,
    worse: s => 0.35 * heapOf(s.w, s.c),
    does: (s, k, much) => heap(s.w, s.c, k, much),
  },
  lime: {
    name: 'bury it in lime',
    says: 'Somebody noticed that the gravediggers of that ward did not get old',
    takes: { ward: 0.75 },
    can: s => knows(s, TK.masonry),
    price: 0.12,
  },
  burn: {
    name: 'burn it',
    says: 'Rubbish goes in. Heat, smoke and a grey powder come out',
    takes: { rubbish: 0.85, ward: 0.95 },
    can: s => knows(s, TK.steam),
    price: 0.12,
    does: (s, _, much) => {
      hatches(s, 'smoke', (0.12 * much) / (s.c.pop + 20));
      if (knows(s, TK.electric)) fuel(s, much * 0.5);
    },
    gives: 'heat and light for the houses near by',
  },
  sort: {
    name: 'sort it and use it again',
    says: 'Five bins stand in every kitchen, and there is a sixth thing that fits in none of them',
    takes: { rubbish: 0.88 },
    can: s => knows(s, TK.electric) && s.rich > 0.25 && (knows(s, TK.computers) || !!s.w.cfg.age?.road),
    price: 0.2,
    does: (s, _, much) => {
      if (s.p) s.p.gold += 0.01 * much;
    },
    gives: 'metal and glass that nobody had to dig for',
  },
  stacks: {
    name: 'build taller chimneys',
    says: 'The smoke now comes down on somebody else',
    takes: { smoke: 0.55 },
    can: s => knows(s, TK.steam) && knows(s, TK.steel),
    price: 0.1,
    does: (s, k, much) => {
      const to = s.w.cities[downwind(s.w, s.c)];
      if (to?.waste) to.waste.lie[k] += (0.3 * much) / (to.pop + 32);
    },
    shame: 0.08,
  },
  filters: {
    name: 'put filters in the chimneys',
    says: 'The sky turns out to have been blue all along',
    takes: { smoke: 0.88 },
    can: s => knows(s, TK.electric) && knows(s, TK.radio) && s.rich > 0.25,
    price: 0.24,
  },
  abroad: {
    name: 'pay somebody poorer to take it',
    says: 'The papers call it goods',
    takes: { rubbish: 0.9, ward: 0.9, hot: 0.85, dregs: 0.85 },
    can: s => !!s.poor && knows(s, TK.steam),
    price: 0.1,
    does: (s, k, much) => {
      const to = s.poor!;
      const o = s.w.pol[s.w.own[to.cell]];
      const pay = Math.min(Math.max(0, s.p!.gold) * 0.1, 0.02 * much);
      s.p!.gold -= pay;
      o.gold += pay;
      if (to.waste) to.waste.lie[k] += (0.6 * much) / (to.pop + 32);
      s.c.waste!.to = to.id;
      s.w.waste!.sent.set(s.c.id, to.id);
    },
    shame: 0.2,
    gives: 'a clean conscience, for as long as nobody goes to look',
  },
  pool: {
    name: 'keep it under water beside the station',
    says: 'It is only for now. It has been only for now since they began',
    takes: { hot: 0.75, dregs: 0.5 },
    can: s => knows(s, TK.atom) || knows(s, TK.steam),
    price: 0.12,
  },
  vault: {
    name: 'seal it in a deep mountain',
    says: 'The hard part was the sign. It has to be understood by people who do not exist yet',
    takes: { hot: 0.98, dregs: 0.95 },
    can: s => knows(s, TK.computers) && s.rich > 0.3,
    price: 0.26,
  },
  unmake: {
    name: 'have it unmade',
    says: 'Mages take it apart into nothing, and the nothing has to come from somewhere',
    takes: { sewage: 0.9, rubbish: 0.95, smoke: 0.8, ward: 0.98, hot: 0.95 },
    can: s =>
      hasMana(s.w.cfg.nature) && s.skill > 0.35 && (s.w.magic?.spent?.[s.c.cell] ?? 0) < 0.6 && s.c.pop > 12,
    price: 0.24,
    does: (s, _, much) => {
      const spent = (s.w.magic!.spent ??= new Float32Array(s.w.m.n));
      spent[s.c.cell] = clamp(spent[s.c.cell] + 0.0012 * much);
      hatches(s, 'dregs', (0.1 * much) / (s.c.pop + 20));
    },
    gives: 'dregs, a tenth of what went in',
  },
  offered: {
    name: 'offer it to the god',
    says: 'It is taken. Nobody has asked in what mood',
    takes: { sewage: 0.85, rubbish: 0.9, smoke: 0.7, ward: 0.95, hot: 0.9, dregs: 0.95 },
    can: s => !!s.god && s.god.power > 40 && !!s.p && s.w.religions[s.p.rel].zeal > 0.35,
    price: 0.2,
    does: (s, _, much) => {
      s.god!.power = Math.max(0, s.god!.power - 0.05 * much);
      const r = s.w.religions[s.god!.rel];
      if (r) r.zeal = Math.max(0.05, r.zeal - 0.0004 * much);
    },
    gives: 'an offended silence',
  },
};
/** The next town that the wind reaches, or 0. */
export function downwind(w: World, c: City): number {
  const m = w.m;
  let best = 0;
  let near = 14;
  for (let k = 1; k < w.cities.length; k++) {
    const o = w.cities[k];
    if (!o || o.dead || o === c) continue;
    let dx = m.sx[o.cell] - m.sx[c.cell];
    if (Math.abs(dx) > m.w / 2) dx -= Math.sign(dx) * m.w;
    const dy = m.sy[o.cell] - m.sy[c.cell];
    const far = Math.sqrt(dx * dx + dy * dy);
    if (far > near || dx * (m.airs?.wx[c.cell] ?? 0.5) + dy * (m.airs?.wy[c.cell] ?? 0) < 0.5 * far) continue;
    near = far;
    best = k;
  }
  return best;
}
