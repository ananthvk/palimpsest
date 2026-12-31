// The largest, the longest and the deadliest so far. A world has no memory of a number, but people remember that nothing
// like it had ever been: the first town where nobody knows everybody, the war that outlived those who began it. A record is
// told only when it leaves the last one far behind, so each is rarer than the one before, and none needs a date.
import { F, P, V, ev, upper, woven } from './core';
import { num } from './rules';
import type { EvKind, World } from './types';

/** The best so far of one kind, and who held it. */
export interface Best {
  v: number;
  y: number;
  /** The holder as a reference that can be pressed. */ who: string;
}
export type Records = Partial<Record<Kind, Best>>;
type Kind = 'town' | 'realm' | 'war' | 'long' | 'reign' | 'faith';
interface Found {
  v: number;
  who: string;
  at: number;
}
interface Measure {
  /** Nothing below this is worth a word. */ from: number;
  /** How many times the last record it takes. */ far: number;
  kind: EvKind;
  find: (w: World) => Found | null;
  /** What happened, what it means where it happened, and what is said of the old record. */
  tell: (now: Found, w: World) => string[][];
}
/** Thousands of people in words. */
export const heads = (v: number) =>
  v >= 1000
    ? `${v >= 10000 ? Math.round(v / 1000) : Math.round(v / 100) / 10} million`
    : `${Math.max(1, Math.round(v))},000`;
function most<X>(all: Iterable<X>, value: (x: X) => number): X | null {
  let best: X | null = null;
  let top = 0;
  for (const x of all) {
    const v = value(x);
    if (v > top) [best, top] = [x, v];
  }
  return best;
}
/** The wars that ended last year, or this year so far. */
function* over(w: World) {
  for (let k = w.wars.length - 1; k >= 0 && k > w.wars.length - 400; k--) {
    const q = w.wars[k];
    if (q?.to && q.to >= w.year - 1) yield q;
  }
}
const seat = (w: World, id: number) => w.pol[id]?.cap ?? -1;

const MEASURES: Record<Kind, Measure> = {
  town: {
    from: 4,
    far: 2.5,
    kind: 'city',
    find: w => {
      const c = most(w.cities, x => (x && !x.dead ? x.pop : 0));
      return c && { v: c.pop, who: V(c), at: c.cell };
    },
    tell: ({ v, who }) => [
      [`${heads(v)} people live in ${who}`, `${who} has grown to ${heads(v)} people`],
      ['. No town was ever so large', '. The world has not seen a town like it'],
      v < 12
        ? ['. One can live there and not know everybody', '. People there have begun to lock their doors']
        : v < 100
          ? ['. Somebody is paid only to say which street is which', '. It eats what a whole country grows']
          : ['. Most who live there have never seen a field sown', '. There are people in it who have never been to the other end'],
    ],
  },
  realm: {
    from: 40,
    far: 1.7,
    kind: 'state',
    find: w => {
      const p = most(w.alive.map(id => w.pol[id]), x => x.cells);
      return p && { v: p.cells, who: P(p), at: p.cap };
    },
    tell: ({ v, who }, w) => [
      [`${who} holds ${Math.round(v)} provinces`, `${Math.round(v)} provinces obey ${who}`],
      ['. No realm was ever so large', '. Nobody ever ruled so much'],
      v > w.m.landCells.length * 0.2
        ? ['. An order takes longer to arrive than some governors stay in office', '. Its maps leave out the rest as a detail']
        : ['. Letters from the border are old when they are read', '. Riders wear out two horses to cross it', '. The border is a rumour in the capital'],
    ],
  },
  war: {
    from: 2,
    far: 3,
    kind: 'war',
    find: w => {
      const q = most(over(w), x => x.dead);
      return q && { v: q.dead, who: `the ${q.name.replace(/^the /i, '')}`, at: seat(w, q.a[0]) };
    },
    tell: ({ v, who }) => [
      [`${heads(v)} people died in ${who}`, `The dead of ${who} are counted: ${heads(v)}`],
      ['. No war had ever cost so many', '. There had been no war like it'],
      v < 50
        ? ['. In some villages only the old are left to bring in the harvest', '. Nobody had thought that there were so many people to lose']
        : ['. There are not enough stones, so they share', '. The lists are longer than the peace treaty'],
    ],
  },
  long: {
    from: 18,
    far: 1.5,
    kind: 'war',
    find: w => {
      const q = most(over(w), x => x.to - x.from);
      return q && { v: q.to - q.from, who: `the ${q.name.replace(/^the /i, '')}`, at: seat(w, q.a[0]) };
    },
    tell: ({ v, who }) => [
      [`After ${v} years ${who} is over`, `${v} years after the first blow ${who} ends`],
      ['. No war ever took longer', '. It is the longest there has been'],
      v < 30
        ? ['. Some who fight at the end were not born at the beginning', '. The soldiers do not remember another trade']
        : v < 75
          ? ['. The soldiers who end it were not born when it began', '. The children of the first dead sign the peace']
          : ['. Nobody who began it is alive to be told', '. The grandchildren of the first dead sign the peace'],
    ],
  },
  reign: {
    from: 40,
    far: 1.2,
    kind: 'ruler',
    find: w => {
      const p = most(
        w.alive.map(id => w.pol[id]).filter(x => x.ruler.beast === undefined && x.ruler.mind === undefined),
        x => w.year - x.ruler.from,
      );
      return p && { v: w.year - p.ruler.from, who: `${p.ruler.name} of ${P(p)}`, at: p.cap };
    },
    tell: ({ v, who }) => [
      [`${who} has ruled for ${v} years`, `It is ${v} years since ${who} took the throne`],
      ['. Nobody ever ruled longer', '. No reign has lasted so long'],
      ['. Hardly anybody can remember another face on the coins', '. The court has forgotten how a coronation goes'],
    ],
  },
  faith: {
    from: 600,
    far: 3,
    kind: 'faith',
    find: w => {
      const r = most(w.religions, x => (x && !x.died && !x.folk ? x.pop : 0));
      return r && { v: r.pop, who: F(r), at: r.holy };
    },
    tell: ({ v, who }) => [
      [`${heads(v)} people follow ${who}`, `${upper(who)} has ${heads(v)} faithful`],
      ['. No faith ever had so many', '. So many have never prayed the same prayer'],
      ['. They would not understand each other’s, spoken aloud', '. The founder would ask who all these people are', '. Two of them can meet abroad and know when to be silent'],
    ],
  },
};
/** Once a year: has anything gone far beyond what there ever was? */
export function records(w: World) {
  // A world that begins late has had its firsts already.
  const quiet = !w.records;
  const all = (w.records ??= {});
  const step = num(w, 'records.far');
  for (const key of Object.keys(MEASURES) as Kind[]) {
    const it = MEASURES[key];
    const now = it.find(w);
    if (!now) continue;
    const last = all[key];
    if (now.v < (last ? last.v * (1 + (it.far - 1) * step) : it.from)) continue;
    all[key] = { v: now.v, y: w.year, who: now.who };
    if (quiet) continue;
    const before = last && last.who !== now.who && w.year - last.y > 5 ? `. The last to have that said of them, in ${last.y}, was ${last.who}` : '';
    ev(w, it.kind, 3, woven(w, ...it.tell(now, w)) + before, now.at);
  }
}
