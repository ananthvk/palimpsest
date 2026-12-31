// The rules a people keeps because something once happened to be true on the day it went well, or badly. What can have been
// true depends on the country: which way the sea was, whether it rained, who from the town had come along to look.
import { cellsOf } from '../core';
import { apart, eastOf } from '../around';
import { chance, pick, rint, wpick } from '../rng';
import { WORKERS, a, look, open, somebody, type Rule } from '../trades';
import { TK } from '../tech';
import type { City, World } from '../types';

type Told = [text: string, why: string];
/** What to call the things of this country: a plant, a beast. */
type Words = Record<string, string>;
type Rite = (w: World, i: number, c: City | null, words: Words) => Told | null;

/** The nearest living town, which may be the place itself. */
function townBy(w: World, i: number, other = 0): City | null {
  let best: City | null = null;
  let near = 150;
  for (const c of w.cities) {
    if (!c || c.dead || c.id === other) continue;
    const d = apart(w.m, c.cell, i);
    if (d < near) {
      near = d;
      best = c;
    }
  }
  return best;
}
const quarter = (east: number, south: number) =>
  Math.abs(east) > Math.abs(south) ? (east > 0 ? 'east' : 'west') : south > 0 ? 'south' : 'north';
/** Something to turn one’s face to that really lies that way. */
function side(w: World, i: number, c: City | null): string {
  const m = w.m;
  const all: string[] = [];
  let sea = -1;
  let hill = -1;
  for (const j of m.landCells) {
    const d = apart(m, i, j);
    if (d > 100 || j === i) continue;
    if (m.coast[j] && (sea < 0 || d < apart(m, i, sea))) sea = j;
    if (m.elev[j] > 0.55 && (hill < 0 || d < apart(m, i, hill))) hill = j;
  }
  if (sea >= 0) all.push(`the sea, which is ${quarter(eastOf(m, sea, i), m.sy[sea] - m.sy[i])}`);
  if (hill >= 0) all.push(`the high ground in the ${quarter(eastOf(m, hill, i), m.sy[hill] - m.sy[i])}`);
  const next = townBy(w, i, c?.id);
  if (next) all.push(next.name);
  const p = w.pol[w.own[i]];
  const seat = p && w.cities[w.city[p.cap]];
  if (seat && !seat.dead && seat.cell !== i) all.push(`${seat.name}, where the taxes go`);
  return all.length ? pick(w, all) : pick(w, ['the rising sun', 'the setting sun']);
}
/** What the weather was doing, and what follows from it for ever. */
const WEATHER: Rule<Told>[] = [
  [['Nobody works in the rain', 'It failed on a wet day'], s => !s.dry],
  [['It is only done after rain', 'It had rained that morning, for the first time in a year'], s => s.dry],
  [['It is not done under snow', 'The snow fell off the roof at the wrong moment'], s => s.cold],
  [
    ['Nobody works at noon', 'The one who fell over at noon had been standing in the sun since morning'],
    s => s.hot,
  ],
  [['It is only done at low tide', 'When it first went well the water was out'], s => s.sea],
  [
    ['A bowl from the river stands by', 'Somebody had been fetching water, and forgot to put it down'],
    s => s.river,
  ],
  [['It is not done in fog', 'Nobody saw who had left early'], s => s.wet || s.sea],
  [['Nobody eats bread on the day before', 'There had been none'], s => s.hungry],
];
/** A rule that fits anywhere. */
const SILENCE: Told = ['Nobody may speak until it is over', 'Somebody asked a question in the middle, and that was that'];
/** What was in the room, as far as people here can have such a thing. */
const ROOM: Rule<Told>[] = [
  [['It is done barefoot', 'The shoes were what was left']],
  [['The left hand does the work', 'The right one was in a bandage when it first went well']],
  [SILENCE],
  [['The youngest one present begins', 'A child had touched it first, by mistake']],
  [['Whoever has buried somebody this year stays away', 'A widow was in the room when it failed']],
  [['A door must be left open', 'The one time it was shut, they had to be dug out']],
  [['Every bell in the house is tied', 'One rang'], s => s.can(TK.bronze)],
  [
    ['Everything that is read aloud is read twice', 'A page had stuck to the next one'],
    s => s.can(TK.writing),
  ],
  [['Clocks are stopped first', 'One had struck thirteen'], s => s.can(TK.compass) && s.large],
  [['Purses are left outside', 'The one who died had been paid in advance'], s => s.can(TK.coinage)],
  [['It is only done by lamplight', 'Nobody had read the meter'], s => s.can(TK.electric)],
];
const RITES: Rite[] = [
  (w, i, c) => {
    const d = side(w, i, c);
    return [`Whoever works must face ${d}`, 'The first one it worked for had been looking that way'];
  },
  (w, _, c) => (c ? pick(w, open(WEATHER, look(w, c))) : null),
  (w, _, c) => (c ? pick(w, open(WEATHER, look(w, c))) : null),
  (w, _, c) => (c ? pick(w, open(ROOM, look(w, c))) : null),
  (w, _, c) => (c ? pick(w, open(ROOM, look(w, c))) : null),
  (w, _, c) => {
    if (!c) return null;
    const [one, many] = pick(w, open(WORKERS, look(w, c)));
    return chance(w, 0.5)
      ? [
          `${a(one).replace(/^a/, 'A')} must be there to watch`,
          `One from ${c.name} had walked in to ask for money`,
        ]
      : [`No ${many} may be near`, `One from ${c.name} was, on the bad day, and did not run fast enough`];
  },
  (w, i) => {
    const p = w.pol[w.own[i]];
    const old = p?.reigns.filter(r => r.to < w.year) ?? [];
    const r = wpick(w, old, q => 1 + q.to - q.from);
    return r
      ? [`The name of ${r.name} is said first`, `It had never worked before ${r.name} was dead`]
      : null;
  },
  (w, i) => {
    const p = w.pol[w.own[i]];
    if (!p) return null;
    const ruined = [...cellsOf(p.id)].map(j => w.cities.find(c => c?.dead && c.cell === j)).find(Boolean);
    return ruined
      ? [
          `A stone from ${ruined.name} is laid on the table`,
          'Somebody had one in a pocket when it first went well',
        ]
      : null;
  },
  w => {
    const n = 3 + rint(w, 7);
    return [`Everything is done ${n} times`, `The first ${n - 1} times nothing happened`];
  },
  w => {
    const n = 2 + rint(w, 6);
    return [`Nobody eats for ${n} days before`, 'The one who had eaten well was the one who died'];
  },
  (w, _, c, words) => [
    `Some ${words.plant} is burned first`,
    c
      ? `The house of ${somebody(w, c)} smelled of it on the day it went well`
      : 'It smelled of that on the day it went well',
  ],
  (_, _i, _c, words) => [
    `It is not done while a ${words.beast} is watching`,
    'There was one on the wall when it went wrong',
  ],
  w => {
    const d = 2 + rint(w, 27);
    const th =
      d % 10 === 1 && d !== 11
        ? 'st'
        : d % 10 === 2 && d !== 12
          ? 'nd'
          : d % 10 === 3 && d !== 13
            ? 'rd'
            : 'th';
    return [`It is never done on the ${d}${th} day of a month`, `Two accidents fell on the ${d}${th}`];
  },
];
/** A rule out of what was there that day, in this province. */
export function riteAt(w: World, i: number, words: Words): Told {
  const c = townBy(w, i);
  for (let k = 0; k < 6; k++) {
    const told = pick(w, RITES)(w, i, c, words);
    if (told) return told;
  }
  return SILENCE;
}
