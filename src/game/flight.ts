// What the pages say about people who ran: who lives in a town from elsewhere, who left it, and where a people is far from home.
import { C, F, V } from '../sim/core';
import { quarterName, type Quarter } from '../sim/flight';
import { TECHS } from '../sim/tech';
import type { World } from '../sim/types';

export interface QuarterD {
  id: number;
  name: string;
  town: string;
  people: number;
  since: number;
  /** One to four short sentences, with references. */ says: string[];
  /** How well they are liked, 0 to 1. */ liked: number;
  end?: string;
}
export interface TownFlightD {
  here: QuarterD[];
  left: QuarterD[];
}
const count = (n: number) => (Math.round(n * 10) * 100).toLocaleString('en');
const TIMES = ['', '', 'twice', 'three times', 'four times', 'five times'];
const END = {
  melted: 'Their grandchildren are from here',
  home: 'The last of them went home',
  driven: 'They were driven out',
  lost: 'The town is gone, and nobody knows where they went',
};
/** Where they set out last, which is another town if they were driven on. */
const before = (w: World, q: Quarter) => w.cities[w.flight!.all.find(o => o.id === q.after)?.to ?? q.from];
function quarterD(w: World, q: Quarter): QuarterD {
  const people = w.cultures[q.cul];
  const gave = q.gave.map(([t, y]) => `${TECHS[t].name.toLowerCase()} in ${y}`);
  // The reason already names the town that drove them out.
  const why = q.after ? `They came ${q.why}` : `They left ${V(before(w, q))} ${q.why}`;
  return {
    id: q.id,
    name: quarterName(w, q),
    town: V(w.cities[q.to]),
    people: Math.round(q.n * 10) * 100,
    since: q.y,
    says: [
      `${count(q.came)} of the ${C(people)} came in ${q.y}. ${why}`,
      q.moves > 1 ? `They have been driven out ${TIMES[q.moves] ?? `${q.moves} times`}` : '',
      gave.length ? `The town has from them: ${gave.join(', ')}` : '',
      !q.end && q.rel !== w.rel[w.cities[q.to].cell] ? `They keep to ${F(w.religions[q.rel])}` : '',
      q.keeps ? `They still speak of ${V(w.cities[q.from])}, although nobody there has seen it` : '',
    ].filter(Boolean),
    liked: q.liked,
    end: q.end ? `${END[q.end.how]}, in year ${q.end.y}` : undefined,
  };
}
const byNews = (a: Quarter, b: Quarter) => +!!a.end - +!!b.end || b.y - a.y || b.id - a.id;
/** For the page of a town. */
export function townFlight(w: World, city: number): TownFlightD {
  const all = w.flight?.all ?? [];
  const some = (test: (q: Quarter) => boolean) =>
    all
      .filter(test)
      .sort(byNews)
      .slice(0, 8)
      .map(q => quarterD(w, q));
  return { here: some(q => q.to === city), left: some(q => q.from === city) };
}
export interface AbroadD {
  /** People of theirs who live among others, and in how many towns. */ people: number;
  towns: number;
  /** The largest quarters. */ most: QuarterD[];
}
/** For the page of a people. */
export function abroad(w: World, cul: number): AbroadD | null {
  const all = (w.flight?.all ?? []).filter(q => !q.end && q.cul === cul && w.cul[w.cities[q.to].cell] !== cul);
  if (!all.length) return null;
  return {
    people: Math.round(all.reduce((a, q) => a + q.n, 0) * 10) * 100,
    towns: new Set(all.map(q => q.to)).size,
    most: [...all]
      .sort((a, b) => b.n - a.n || a.id - b.id)
      .slice(0, 5)
      .map(q => quarterD(w, q)),
  };
}
