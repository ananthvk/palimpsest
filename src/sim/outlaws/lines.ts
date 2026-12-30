// What people who live outside the law live off. One entry each: where it can be done at all, how tempting it is, whom it
// hurts, and what those who do it are called. A gang takes up a new line when it stands where the line pays.
import { know } from '../core';
import { clamp } from '../dmath';
import { herbName } from '../herbs';
import { TK } from '../tech';
import type { City, Polity, Route, World } from '../types';

/** What a place looks like to somebody who does not mean well. */
export interface Look {
  w: World;
  cell: number;
  town: City | null;
  realm: Polity | null;
  /** How little the crown sees from here, 0 to 1. */ dark: number;
  /** How hungry and angry people are. */ need: number;
  /** Trade that passes, by land and by sea. */ road: number;
  sea: number;
  /** What the realm has forbidden and people still want: the key of a herb or a mixture, and how many want it. */
  ban: string;
  want: number;
  /** Men who were soldiers until lately. */ idle: number;
}
export interface Line {
  name: string;
  /** What one of them is called, and what a band of them is called. */ one: string;
  many: string[];
  pull: (x: Look) => number;
  /** What it is worth in a year, against the trade of the town. */ pays: number;
  /** How much attention it draws. */ heat: number;
  /** Said on their page. */ says: (x: Look) => string;
  /** What is told when a gang begins with it. */ first: string[];
}
export const LINES = {
  road: {
    name: 'robbery on the roads',
    one: 'robber',
    many: ['Riders', 'Wolves', 'Tollmen', 'Lanterns'],
    pull: x => x.road * x.dark * (0.4 + x.need + x.idle),
    pays: 0.5,
    heat: 0.12,
    says: () => 'Carts that use the road pay them, or arrive without their carts',
    first: [
      'WHO sits down on a fallen tree across the road near PLACE, and asks the first cart what it would be worth to have the tree moved',
      'WHO comes home from the war to PLACE and finds the farm sold. There are nineteen others in the same position, and they still have the spears',
      'The road past PLACE has a second toll now. WHO collects it, and is much more polite than the first',
    ],
  },
  sea: {
    name: 'piracy',
    one: 'pirate',
    many: ['Gulls', 'Drowned', 'Free Sails', 'Sharks'],
    pull: x => 2.2 * x.sea * (0.3 + x.dark) * (0.4 + x.need + 0.6 * x.idle),
    pays: 0.8,
    heat: 0.14,
    says: () =>
      'Ships that cross their water are boarded, and the captain is asked to dinner while it is counted',
    first: [
      'WHO, a mate who has not been paid for two years, wakes up as captain off PLACE. The last captain is given a boat and a biscuit',
      'Fishermen at PLACE have a bad year, and a fat merchant ship goes aground on their sand. WHO says what everybody is thinking',
    ],
  },
  goods: {
    name: 'smuggling',
    one: 'smuggler',
    many: ['Moon Porters', 'Quiet Boats', 'Cousins', 'Night Mules'],
    pull: x => (x.sea + x.road) * clamp((x.realm?.gold ?? 0) > 0 ? 0.35 : 0.6) * (x.town ? 1 : 0.4),
    pays: 0.45,
    heat: 0.04,
    says: () => 'Everything taxed comes in a second time at night, for less',
    first: [
      'WHO of PLACE owns eleven mules that only work at night. The customs house has never been so quiet',
      'The church cellar at PLACE is found to be full of cloth. WHO, who has the key, is as surprised as anybody',
    ],
  },
  poppy: {
    name: 'forbidden goods',
    one: 'dealer',
    many: ['Gardeners', 'Apothecaries', 'Sleepers', 'Smoke'],
    pull: x => (x.ban ? 2 * x.want + 0.1 : 0) * (x.town ? 1 : 0.3),
    pays: 1.6,
    heat: 0.07,
    says: x =>
      x.ban
        ? `${x.realm?.name ?? 'The realm'} has forbidden ${herbName(x.w, x.ban)}, so it costs four times as much, and they are the ones who have it`
        : 'What they sold is allowed again, and they are looking for something else',
    first: [
      'BAN is forbidden now, so WHO of PLACE can finally make a living from it',
      'WHO of PLACE used to sell BAN from an open stall for a copper a measure. Since the ban there is no stall, and WHO is buying houses',
    ],
  },
  rent: {
    name: 'protection',
    one: 'collector',
    many: ['Street', 'Uncles', 'Landlords', 'Fists'],
    pull: x => (x.town ? clamp(x.town.pop / 30) * ((x.town.civic?.crime ?? 0) + 0.4 * x.need) : 0),
    pays: 0.6,
    heat: 0.05,
    says: () => 'Shops pay them every month so that nothing happens, and nothing does',
    first: [
      'WHO visits every shop in one street of PLACE to ask whether they are afraid of fire. By the third shop they are',
      'The watch in PLACE does not come when it is called. WHO does, and has begun to send a bill for it',
    ],
  },
  coin: {
    name: 'false money',
    one: 'coiner',
    many: ['Lead Hands', 'Engravers', 'Second Mint'],
    pull: x =>
      x.town && know(x.w, x.cell, TK.coinage) ? 0.3 * clamp(x.town.pop / 40) * clamp(x.road + x.sea) : 0,
    pays: 0.7,
    heat: 0.08,
    says: () => 'They make money. It is a little lighter than the other kind, and nicer to look at',
    first: ['WHO of PLACE, a dismissed engraver from the mint, has found that nobody took back the tools'],
  },
  knives: {
    name: 'murder for hire',
    one: 'assassin',
    many: ['Silent', 'Last Guests', 'Soft Shoes', 'Doors'],
    pull: x =>
      x.town ? 0.22 * clamp(x.town.pop / 25) * (x.w.courts?.[x.realm?.id ?? 0]?.feuds.length ? 1.6 : 0.4) : 0,
    pays: 0.9,
    heat: 0.1,
    says: () =>
      'For a price, somebody will stop being a difficulty. They take half before and half at the funeral',
    first: [
      'In PLACE there is a door without a number. Whoever leaves a name and a purse there reads about it later. WHO reads the names',
      'WHO of PLACE cooks for great houses, and never for the same one twice',
    ],
  },
  hum: {
    name: 'stolen magic',
    one: 'hum thief',
    many: ['Hollow Men', 'Candle Eaters', 'Well Drinkers'],
    pull: x => (x.w.m.mana && know(x.w, x.cell, TK.sight) ? 1.1 * x.w.m.mana[x.cell] * (0.4 + x.dark) : 0),
    pays: 1.1,
    heat: 0.09,
    says: () =>
      'They draw the power out of the ground at night, bottle it, and sell it to people who should not have it',
    first: [
      'The standing stones near PLACE are silent one morning. WHO is selling small warm bottles at the back door of the inn',
    ],
  },
  wires: {
    name: 'theft through machines',
    one: 'thief without hands',
    many: ['Nobody', 'Open Window', 'Static'],
    pull: x => (know(x.w, x.cell, TK.computers) && x.town ? 0.8 * clamp(x.town.pop / 120) : 0),
    pays: 1.5,
    heat: 0.04,
    says: () => 'They have never met each other, and they have your savings',
    first: [
      'Every account in PLACE is short by the same very small sum. WHO is nineteen, and has never left the bedroom',
    ],
  },
} satisfies Record<string, Line>;
export type LineKey = keyof typeof LINES;
export const LINE_KEYS = Object.keys(LINES) as LineKey[];

export function lookAt(w: World, cell: number, routes: Route[]): Look {
  const town = w.city[cell] ? w.cities[w.city[cell]] : null;
  const o = w.own[cell];
  const realm = o ? w.pol[o] : null;
  let road = 0;
  let sea = 0;
  for (const r of routes) {
    if (r.sea) sea += r.v;
    else road += r.v;
  }
  const h = realm?.habit;
  return {
    w,
    cell,
    town,
    realm,
    dark: clamp(1 - w.ctl[cell] * 0.9),
    need: clamp(w.unrest[cell] + 0.5 * (1 - Math.min(1, w.boon[cell]))),
    road: clamp(road / 8),
    sea: w.m.coast[cell] ? clamp(sea / 4) : 0,
    ban: h?.ban ? h.key : '',
    want: h?.ban ? h.share : 0,
    idle: realm && !realm.wars && realm.exhaust > 0.15 ? 1 : 0,
  };
}
