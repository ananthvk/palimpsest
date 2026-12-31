// Great works. Each kind bends one law around its city for as long as it stands, and all of them fall in the end.
import { WORK } from './words/names';
import { clamp } from './dmath';
import { chance, pick, wpick } from './rng';
import { F, P, addRel, ev, fresh } from './core';
import { isReal } from './real';
import { disk, invent } from './land';
import type { City, Polity, World } from './types';

/** What ends a wonder, by what the town around it is going through. */
function endOfWonder(w: World, c: City): string {
  const m = w.m;
  const i = c.cell;
  const o = w.own[i] ? w.pol[w.own[i]] : null;
  const ends: [string, number][] = [
    ['lost to fire', 0.3 + m.tinder[i] + (o?.wars ? 0.5 : 0)],
    ['pulled down for its stone', 0.2 + (c.pop > 60 ? 0.6 : 0) + (o && o.gold < 0 ? 0.8 : 0)],
    ['brought down by neglect', 0.2 + (c.pop < 15 ? 1 : 0)],
    ['wrecked by a crowd', w.unrest[i] * 1.5],
    ['shaken down', m.fault[i] * 0.8],
    ['undermined by the river', m.flux[i] > 14 ? 0.5 : 0],
    ['eaten away by the salt wind', m.coast[i] ? 0.4 : 0],
    ['split by frost', m.temp[i] < 0.35 ? 0.6 : 0],
  ];
  return wpick(w, ends, q => q[1])![0];
}
export type WonderKind = 'temple' | 'learning' | 'garden' | 'harbour' | 'glory';
export interface Wonder {
  name: string;
  y: number;
  kind: WonderKind;
  rel: number;
  gone: number;
  fate: string;
}
const WORKS: Record<WonderKind, string[]> = {
  temple: [
    WORK.sunTemple,
    WORK.silentCathedral,
    WORK.goldenDome,
    WORK.blackPyramid,
    WORK.stairOfPrayers,
    WORK.whitePagoda,
  ],
  learning: [WORK.greatLibrary, WORK.starTower, WORK.moonObservatory, WORK.houseOfQuestions],
  garden: [WORK.hangingTerraces, WORK.gardenOfGlass, WORK.thousandFountains],
  harbour: [WORK.lighthouse, WORK.colossus, WORK.canalOfKings],
  glory: [WORK.hallOfAThousandPillars, WORK.labyrinth, WORK.longBridge, WORK.bronzeGate, WORK.tombOfKings],
};
/** On the real Earth a work gets no name that nobody ever gave it. */
const PLAIN: Record<WonderKind, string[]> = {
  temple: ['Great Temple', 'New Temple'],
  learning: ['Library', 'Observatory'],
  garden: ['Gardens'],
  harbour: [WORK.lighthouse, 'Harbour'],
  glory: ['Great Hall', 'Great Bridge', 'Great Gate', 'Great Wall'],
};
export const standing = (c: City) => c.wonders.filter(q => !q.gone);
/** Raises one work in a city. Returns its name, or an empty string if the city has no room for more. */
export function raise(w: World, c: City, kind?: WonderKind, rel = 0): string {
  if (standing(c).length > 3) return '';
  const used = new Set(w.cities.flatMap(x => (x ? x.wonders.map(q => q.name) : [])));
  const cu = w.cultures[w.cul[c.cell]];
  const k =
    kind ??
    wpick(w, ['temple', 'learning', 'garden', 'harbour', 'glory'] as WonderKind[], q =>
      q === 'temple'
        ? 0.5 + 2 * cu.tr[1]
        : q === 'learning'
          ? 0.3 + 2 * cu.tr[4]
          : q === 'harbour'
            ? w.m.coast[c.cell]
              ? 0.3 + 2 * cu.tr[5]
              : 0
            : q === 'garden'
              ? 0.7
              : 0.9,
    )!;
  const free = (isReal(w) ? PLAIN : WORKS)[k].map(n => `${n} of ${c.name}`).filter(n => !used.has(n));
  if (!free.length) return '';
  const name = pick(w, free);
  c.wonders.push({
    name,
    y: w.year,
    kind: k,
    rel: k === 'temple' ? rel || w.rel[c.cell] : 0,
    gone: 0,
    fate: '',
  });
  return name;
}
export function topple(w: World, c: City, how: string, p = 1) {
  for (const q of standing(c)) {
    if (chance(w, p)) {
      q.gone = w.year;
      q.fate = how;
      ev(w, 'city', 2, `The ${q.name} ${are(q.name)} ${how} after ${w.year - q.y} years`, c.cell);
    }
  }
}
export function wonders(w: World) {
  for (const c of w.cities) {
    if (!c || !c.wonders.length) continue;
    const i = c.cell;
    const o: Polity | null = w.own[i] ? w.pol[w.own[i]] : null;
    for (const q of c.wonders) {
      if (q.gone) continue;
      const age = w.year - q.y;
      if (c.dead) {
        q.gone = w.year;
        q.fate = 'left to the birds';
        ev(w, 'city', 1, `The ${q.name} ${are(q.name)} left to the birds`, i);
        continue;
      }
      if (age > 90 && chance(w, 0.0006 + 0.004 * w.unrest[i])) {
        q.gone = w.year;
        q.fate = endOfWonder(w, c);
        ev(w, 'city', age > 400 ? 2 : 1, `The ${q.name} ${are(q.name)} ${q.fate} after ${age} years`, i);
        continue;
      }
      if (q.kind === 'temple') {
        if (o && o.rel !== q.rel && !w.religions[o.rel].folk && chance(w, 0.03 * w.religions[o.rel].zeal)) {
          const was = q.rel;
          q.rel = o.rel;
          ev(
            w,
            'faith',
            2,
            fresh(w, [
              `${P(o)} washes the ${q.name} clean of ${F(w.religions[was])} and gives it to ${F(w.religions[q.rel])}`,
              `The ${q.name} changes hands. ${P(o)} has the pictures of ${F(w.religions[was])} turned to the wall, and ${F(w.religions[q.rel])} moves in`,
              `${F(w.religions[q.rel])} holds its first service in the ${q.name}, by order of ${P(o)}. It still smells of the candles of ${F(w.religions[was])}`,
              `The keys of the ${q.name} go from ${F(w.religions[was])} to ${F(w.religions[q.rel])}. ${P(o)} keeps a copy`,
            ]),
            i,
          );
        }
        if (!w.religions[q.rel].died) {
          disk(w, i, 6, (j, f) => {
            if (w.rel[j] !== q.rel) addRel(w, j, q.rel, 0.022 * f);
          });
        }
      } else if (q.kind === 'learning') invent(w, i, 0.02);
      else if (q.kind === 'garden') {
        disk(w, i, 5, (j, f) => {
          w.unrest[j] *= 1 - 0.05 * f;
        });
      } else if (q.kind === 'harbour') {
        if (o) o.trade *= 1.03;
        w.traffic[i] = Math.min(6, w.traffic[i] + 0.2);
      } else if (o) o.legit = clamp(o.legit + 0.002);
    }
  }
}
const are = (n: string) => (/^(Hanging Terraces|Thousand Fountains)/.test(n) ? 'are' : 'is');
