// What the pages say about houses of trade: all of them by wealth, those with an office in a town, and what a realm owes.
import { P, V } from '../sim/core';
import { manner } from '../sim/nobles';
import { houses, owes, type House } from '../sim/traders';
import type { World } from '../sim/types';

export interface HouseD {
  id: number;
  name: string;
  deals: string;
  since: number;
  /** Where it sits, with a reference. */ seat: string;
  head: string;
  /** Its fortune beside the largest, 0 to 1. */ rich: number;
  /** 0 to 1. */ trust: number;
  offices: string[];
  loans: string[];
  log: [number, string][];
  end?: string;
}
export interface TradersD {
  now: HouseD[];
  gone: HouseD[];
}
function houseD(w: World, h: House, most: number): HouseD {
  return {
    id: h.id,
    name: h.name,
    deals: h.deals,
    since: h.y,
    seat: V(w.cities[h.seat]),
    head: `${h.head.name}, ${manner(h.head)}`,
    rich: h.gold / most,
    trust: h.trust,
    offices: h.offices.filter(k => k !== h.seat).map(k => V(w.cities[k])),
    loans: h.loans.map(
      l => `${P(w.pol[l.pol])} since ${l.y}${l.late > 1 ? `, unpaid for ${l.late} years` : ''}`,
    ),
    log: h.log.slice(-10),
    end: h.end?.how,
  };
}
const richest = (all: House[]) => Math.max(1, ...all.map(h => h.gold));
export function tradersPage(w: World): TradersD {
  const now = [...houses(w)].sort((a, b) => b.gold - a.gold || a.id - b.id);
  const gone = (w.traders?.all ?? [])
    .filter(h => h.end)
    .sort((a, b) => b.end!.y - a.end!.y || b.id - a.id)
    .slice(0, 20);
  const most = richest(now);
  return { now: now.map(h => houseD(w, h, most)), gone: gone.map(h => houseD(w, h, most)) };
}
/** Houses with an office in a town, those that sit there first. */
export function townHouses(w: World, city: number): HouseD[] {
  const all = houses(w);
  return all
    .filter(h => h.offices.includes(city))
    .sort((a, b) => +(b.seat === city) - +(a.seat === city) || b.gold - a.gold || a.id - b.id)
    .slice(0, 5)
    .map(h => houseD(w, h, richest(all)));
}
/** Who holds the papers of a realm, in words. */
export const realmDebts = (w: World, pol: number): string[] =>
  owes(w, pol).map(({ h, loan }) => {
    const p = w.pol[pol];
    const years = loan.sum / Math.max(0.01, p.income);
    const size = years < 0.5 ? 'less than half a year' : years < 1.5 ? 'about a year' : `about ${Math.round(years)} years`;
    const late = loan.late > 1 ? `. It has not paid for ${loan.late} years` : '';
    return `${h.name} of ${V(w.cities[h.seat])}, since ${loan.y}: ${size} of all its income${late}`;
  });
