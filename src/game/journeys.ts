// What the pages say about people who went to look: one journey with its notes, all of them, and what a people knows of the
// world, which is where its own live and where its travellers came home from.
import { whatBecameOf } from '../sim/words/phrases';
import { apart } from '../sim/around';
import { C, V } from '../sim/core';
import { knownTo, squareOf, type Journey } from '../sim/journeys';
import { manner } from '../sim/nobles';
import type { World } from '../sim/types';

export interface JourneyRow {
  id: number;
  name: string;
  from: string;
  y: number;
  to?: number;
  aim: string;
  /** What became of it, in a word or two. */ state: string;
}
export interface JourneyD extends JourneyRow {
  who: string;
  facts: string[];
  book?: string;
  notes: { y: number; s: string; lie?: string }[];
  way: number[];
  /** Towns it began in, stood in on the way, or was looking for. */ towns: { cell: number; name: string }[];
}
export interface WorldKnown {
  /** The squares of the map that this people knows. */ squares: number[];
  /** Part of all land, 0 to 1. */ part: number;
  towns: { cell: number; name: string; }[];
  ways: number[][];
  rows: JourneyRow[];
}
const STATE = { home: 'came home', nobody: 'came back to an empty town', lost: 'never came back', stayed: 'stayed there' };
const refer = (j: Journey) => `[[j${j.id}|${j.who.name}]]`;
const row = (w: World, j: Journey): JourneyRow => ({
  id: j.id,
  name: j.who.name,
  from: w.cities[j.home].name,
  y: j.y,
  to: j.end?.y,
  aim: j.aim,
  state: j.end ? STATE[j.end.how] : j.held ? 'held as a spy' : j.back ? 'on the way home' : 'on the way out',
});
/** The page of one journey. */
export function journeyPage(w: World, id: number): JourneyD | null {
  const j = w.journeys?.all.find(q => q.id === id);
  if (!j) return null;
  const other = (k?: number) => w.journeys!.all.find(q => q.id === k);
  const lost = other(j.after);
  const by = other(j.found);
  const facts = [
    `Left ${V(w.cities[j.home])} in ${j.y} to see ${lost ? whatBecameOf(refer(lost)) : j.aim}`,
    {
      king: `${j.payer} paid for it`,
      house: `${j.payer} paid for it, and expected a profit`,
      faith: `The temples of ${j.payer} paid for it`,
      self: 'Nobody paid for it',
      search: 'Nobody else would go',
    }[j.purse],
  ];
  if (j.end) facts.push(`In ${j.end.y}: ${j.end.s.replace(/^./, a => a.toLowerCase())}`);
  if (by) facts.push(`${refer(by)} went to look, and found the place in ${by.notes.find(n => n.s.startsWith('Found'))?.y ?? 'the end'}`);
  return {
    ...row(w, j),
    who: `${manner(j.who).replace(/^./, a => a.toUpperCase())}, one of the ${C(w.cultures[j.cul])}`,
    facts,
    book: j.book,
    notes: j.notes,
    way: j.way,
    towns: [w.cities[j.home], ...w.cities.filter(c => c && !c.dead && c.id !== j.home && j.way.some(i => apart(w.m, i, c.cell) < 5))]
      .slice(0, 12)
      .map(c => ({ cell: c.cell, name: c.name })),
  };
}
/** Everybody on the road, and everybody who was, newest first. */
export const journeysPage = (w: World): JourneyRow[] =>
  [...(w.journeys?.all ?? [])].sort((a, b) => +!!a.end - +!!b.end || b.y - a.y || b.id - a.id).map(j => row(w, j));
/** The world as one people knows it. */
export function worldKnown(w: World, cul: number): WorldKnown | null {
  const folk = w.cultures[cul];
  if (!folk || folk.died || !w.journeys) return null;
  const known = knownTo(w, cul);
  const land = w.m.landCells;
  let n = 0;
  for (const i of land) if (known.has(squareOf(w.m, i))) n++;
  const mine = w.journeys.all.filter(j => j.cul === cul);
  return {
    squares: [...known],
    part: n / land.length,
    towns: w.cities
      .filter(c => c && !c.dead && known.has(squareOf(w.m, c.cell)))
      .sort((a, b) => b.pop - a.pop || a.id - b.id)
      .slice(0, 14)
      .map(c => ({ cell: c.cell, name: c.name})),
    ways: mine.filter(j => j.end?.how === 'home').slice(-8).map(j => j.way),
    rows: mine.slice(-8).reverse().map(j => row(w, j)),
  };
}
/** Those who left a town, newest first. */
export const townJourneys = (w: World, city: number): JourneyRow[] =>
  (w.journeys?.all ?? []).filter(j => j.home === city).slice(-6).reverse().map(j => row(w, j));
