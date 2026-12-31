// Rich and poor. A town that does well does not do equally well by everybody. Who owns the land and who only works on it
// decides how far apart they live. Where the distance grows, those who do the same work find each other. They pay into a
// box, and one day they stop working. Whether they win depends on how many they are, how full the box and the granary are,
// and on who sits in the palace. A plague makes hands dear, and does more for wages than any speech.
import { P, V, ev, fresh, know, upper, woven } from '../core';
import { clamp, dlog } from '../dmath';
import { wayOf } from '../economy';
import type { Way } from '../economy/dues';
import { heirTo, loud, mortal, note, person, type Person } from '../nobles';
import { chance, hash, pick, rint, wpick } from '../rng';
import { num } from '../rules';
import { TK, has } from '../tech';
import type { City, Polity, World } from '../types';
import { job, jobsIn } from './jobs';
import { ENDS, banded, given, holds, shot, spread, stopped, yields } from './told';
import { halves, losses, wins, type Strike } from './settled';

/** People of one trade in one town who hold together. */
export interface Band {
  y: number;
  job: string;
  name: string;
  head: Person;
  /** How many stand behind it, 0 to 1. */ strong: number;
  won: number;
  lost: number;
  dead: number;
  /** The year of the strike that is on, and what it is for. */ out?: { y: number; ask: string };
  /** The last year it stopped working. */ last?: number;
  log: [number, string][];
}
export interface Classes {
  /** What ended: bands with their town, newest last. */ gone: { city: number; band: Band; y: number; how: string }[];
  /** Times a whole realm stood still. */ still: { y: number; pol: number; towns: number[]; ask: string; won: boolean }[];
}
const LAW = {
  /** How uneven a town becomes with who owns what in its realm. */ of: {
    kin: 0.12,
    chiefs: 0.3,
    crown: 0.45,
    farmers: 0.34,
    lords: 0.58,
    owners: 0.56,
    companies: 0.76,
    state: 0.34,
    machines: 0.36,
  } as Record<Way['land'], number>,
  /** What a rich market adds, what a band takes off, and how fast it moves. */ market: 0.055,
  band: 0.2,
  pace: 0.025,
  /** Where people begin to mind, and what that does to a town in a year. */ minds: 0.42,
  fret: 0.022,
  /** Size of a town for a band, and chances in a year. */ size: 9,
  bands: 0.007,
  strike: 0.025,
  /** Years of quiet after one. */ rest: 7,
  /** Work that is not done. */ idle: 0.93,
  /** Towns out at once for it to be the whole realm, the chance that others join, the share of them it takes, and the
      years until a realm can do it again. */ all: 3,
  joins: 0.3,
  share: 0.4,
  tired: 45,
  kept: 80,
};
/** How far apart rich and poor live, 0 to 1. */
export const gapOf = (c: City) => c.gap ?? 0.15;
export const bandsNow = (w: World): City[] => w.cities.filter(c => c && !c.dead && c.band);
const write = (w: World, b: Band, s: string) => note(b.log, [w.year, upper(s)], 16);
const realmOf = (w: World, c: City): Polity | null => (w.own[c.cell] ? w.pol[w.own[c.cell]] : null);
const hunger = (c: City) => clamp(1 - (c.civic?.food ?? 1));
/** What people have reason to be angry about. */
const sore = (c: City) => clamp((gapOf(c) - LAW.minds) * 1.6 + hunger(c) * 1.2);

function drift(w: World, c: City, p: Polity | null) {
  const land = p?.econ ? LAW.of[wayOf(p).land] : 0.2;
  const care = Math.min(0.12, (c.civic?.has.calm ?? 0) * 0.05);
  const to = land + LAW.market * dlog(1 + c.trade) - (c.band ? LAW.band * c.band.strong : 0) - care;
  let gap = gapOf(c) + (clamp(to * num(w, 'classes.gap')) - gapOf(c)) * LAW.pace;
  // When every third bed is empty, those who are left can name their price.
  if (w.plag[c.cell] > 0.1) gap -= 0.012;
  c.gap = clamp(gap);
  if (c.gap > LAW.minds) w.unrest[c.cell] = clamp(w.unrest[c.cell] + (c.gap - LAW.minds) * LAW.fret * num(w, 'classes.anger'));
}
const nameFor = (w: World, c: City, key: string): string => {
  const j = job(key);
  const cap = j.they.replace(/^./, a => a.toUpperCase());
  const new_ = know(w, c.cell, TK.steam);
  const all = new_
    ? [`the United ${cap} of ${c.name}`, `the Union of ${j.sign}`, `the ${c.name} ${cap}`, `the Common Box of the ${c.name} ${cap}`]
    : [`the Brotherhood of ${j.sign}`, `the Company of ${j.sign}`, `the Box of the ${cap} of ${c.name}`, `the Sworn ${cap} of ${c.name}`];
  return all[hash(c.id, w.year, 77) % all.length];
};
function begin(w: World, c: City) {
  if (c.pop < LAW.size || !chance(w, LAW.bands * (0.3 + sore(c) * 3) * num(w, 'classes.bands'))) return;
  const j = wpick(w, jobsIn(w, c), q => q[1])?.[0];
  if (!j) return;
  const head = person(w, w.cul[c.cell]);
  const b: Band = { y: w.year, job: j.key, name: nameFor(w, c, j.key), head, strong: 0.2, won: 0, lost: 0, dead: 0, log: [] };
  c.band = b;
  const line = woven(w, ...banded(b.name, j.they, head.name, V(c)));
  write(w, b, `Began among the ${j.they}, with ${head.name}`);
  ev(w, 'city', 0, upper(line), c.cell);
}
/** What it is about this time: bread when there is none, and otherwise something of their own. */
function demand(w: World, c: City, b: Band): string {
  if (hunger(c) > 0.12) return pick(w, ['bread at last year’s price', 'to be paid in bread, since money buys none']);
  const j = job(b.job);
  if (b.lost > b.won && b.dead) return pick(w, ['the names of those who gave the order', ...j.asks]);
  return pick(w, j.asks);
}
function strike(w: World, c: City, b: Band) {
  const ask = demand(w, c, b);
  const j = job(b.job);
  b.out = { y: w.year, ask };
  b.last = w.year;
  c.trade *= LAW.idle;
  write(w, b, `Stopped working for ${given(ask)}`);
  const line = woven(w, ...stopped(b.name, j.they, V(c), ask, pick(w, j.still), b.head.name));
  ev(w, 'city', c.pop > 60 ? 1 : 0, upper(line), c.cell);
}
/** How ready a ruler is to send soldiers rather than a clerk. */
function hard(p: Polity): number {
  const r = p.ruler;
  return clamp(r.mart * 0.4 + r.amb * 0.25 - r.dipl * 0.35 + (p.gov === 'horde' || p.gov === 'empire' ? 0.2 : 0) + (r.mad ? 0.4 : 0));
}
function bury(w: World, c: City, b: Band) {
  b.head = heirTo(w, b.head, w.cul[c.cell], 25 + rint(w, 20));
}
function settle(w: World, c: City, b: Band, p: Polity | null) {
  const ask = b.out!.ask;
  delete b.out;
  const weeks = 2 + rint(w, 22);
  const town = V(c);
  const ways: [string, number][] = [
    ['won', 0.25 + b.strong * 1.6 + c.trade * 0.01],
    ['half', 0.7],
    ['starved', 0.35 + hunger(c) * 2 + (1 - b.strong) * 0.5],
    ['shot', p ? hard(p) * 1.1 * num(w, 'classes.soldiers') : 0],
  ];
  const how = wpick(w, ways, q => q[1])![0];
  const level = c.pop > 60 ? 1 : 0;
  const so: Strike = {
    band: b.name,
    town,
    head: b.head.name,
    ask,
    weeks,
    won: b.won,
    lost: b.lost,
    shotAt: !!b.dead,
    hungry: hunger(c) > 0.12,
    rich: c.trade > 25,
    strong: b.strong > 0.5,
  };
  if (how === 'won') {
    b.won++;
    b.strong = clamp(b.strong + 0.12);
    c.gap = clamp(gapOf(c) - 0.07);
    write(w, b, `Got ${given(ask)}`);
    ev(w, 'city', level, upper(woven(w, ...wins(so))), c.cell);
  } else if (how === 'half') {
    c.gap = clamp(gapOf(c) - 0.025);
    b.strong = clamp(b.strong + 0.04);
    write(w, b, `Went back after ${weeks} weeks, for a little more than before`);
    ev(w, 'city', 0, upper(woven(w, ...halves(so))), c.cell);
  } else if (how === 'starved') {
    b.lost++;
    b.strong = clamp(b.strong - 0.12);
    write(w, b, `Went back after ${weeks} weeks, for less`);
    ev(w, 'city', 0, upper(woven(w, ...losses(so))), c.cell);
  } else {
    const dies = chance(w, 0.35);
    b.lost++;
    b.dead++;
    b.strong = clamp(b.strong + (dies ? 0.08 : -0.08));
    w.unrest[c.cell] = clamp(w.unrest[c.cell] + 0.25);
    p!.legit = clamp(p!.legit - 0.04);
    write(w, b, `Soldiers of ${P(p!)} fired on them${dies ? `. ${b.head.name} was killed` : ''}`);
    ev(w, 'city', level + (c.pop > 200 ? 1 : 0), upper(fresh(w, shot(b.name, town, P(p!), b.head.name, dies))), c.cell);
    if (dies) bury(w, c, b);
  }
}
/** Where news travels faster than riders, one town out can become all of them. */
function together(w: World, p: Polity, out: City[], all: City[]) {
  if (w.classes!.still.some(q => q.pol === p.id && w.year - q.y < LAW.tired)) return;
  const ask = out[0].band!.out!.ask;
  for (const c of all) {
    if (c.band!.out || !chance(w, LAW.joins * (0.4 + sore(c)))) continue;
    c.band!.out = { y: w.year, ask: demand(w, c, c.band!) };
    c.band!.last = w.year;
    write(w, c.band!, `Stopped working, because others had`);
    out.push(c);
  }
  if (out.length < Math.max(LAW.all, all.length * LAW.share)) return;
  const big = loud(p) > 1 ? 2 : 1;
  const names = out.slice(1, 5).map(V).join(', ');
  ev(w, 'state', big, fresh(w, spread(P(p), names, ask)).replace(/^the /, 'The '), out[0].cell);
  const wins = chance(w, clamp(0.25 + out.length * 0.05 - hard(p) * 0.4 + (1 - p.legit) * 0.3, 0.05, 0.9));
  w.classes!.still.push({ y: w.year, pol: p.id, towns: out.map(c => c.id), ask, won: wins });
  if (w.classes!.still.length > LAW.kept) w.classes!.still.shift();
  p.legit = clamp(p.legit - (wins ? 0.05 : 0.12));
  p.gold *= 0.85;
  for (const c of out) {
    const b = c.band!;
    delete b.out;
    c.trade *= LAW.idle;
    if (wins) {
      b.won++;
      b.strong = clamp(b.strong + 0.15);
      write(w, b, `The whole of ${P(p)} stood still, and ${p.ruler.name} signed`);
    } else {
      b.lost++;
      b.strong = clamp(b.strong - 0.1);
      w.unrest[c.cell] = clamp(w.unrest[c.cell] + 0.2);
      write(w, b, `The whole of ${P(p)} stood still, and it was for nothing`);
    }
  }
  // A law holds for every town, also for those that did not strike.
  if (wins) for (const c of w.cities) if (c && !c.dead && w.own[c.cell] === p.id) c.gap = clamp(gapOf(c) - 0.1);
  p.ruler.deeds.push(wins ? 'gave in to those who work' : 'broke the great strike');
  ev(w, 'state', big, upper(fresh(w, (wins ? yields : holds)(P(p), p.ruler.name))), p.cap);
}
function end(w: World, c: City, how: string) {
  const s = w.classes!;
  s.gone.push({ city: c.id, band: c.band!, y: w.year, how });
  if (s.gone.length > LAW.kept) s.gone.shift();
  delete c.band;
}
export function classes(w: World) {
  w.classes ??= { gone: [], still: [] };
  const out: Record<number, City[]> = {};
  const all: Record<number, City[]> = {};
  for (const c of w.cities) {
    if (!c) continue;
    if (c.dead) {
      if (c.band) end(w, c, 'The town is gone');
      continue;
    }
    const p = realmOf(w, c);
    drift(w, c, p);
    const b = c.band;
    if (!b) {
      begin(w, c);
      continue;
    }
    b.strong = clamp(b.strong + (sore(c) - 0.25) * 0.02);
    if (chance(w, mortal(w, b.head))) bury(w, c, b);
    const j = job(b.job);
    if (b.strong < 0.04 || (j.until && know(w, c.cell, TK[j.until]))) {
      end(w, c, j.until && know(w, c.cell, TK[j.until]) ? ENDS.old[1] : ENDS.old[c.id % 2 ? 0 : 2]);
      continue;
    }
    if (b.out) settle(w, c, b, p);
    else if (w.year - (b.last ?? b.y) > LAW.rest && chance(w, LAW.strike * (sore(c) + b.strong * 0.4) * num(w, 'classes.bands'))) strike(w, c, b);
    if (p && c.band) {
      (all[p.id] ??= []).push(c);
      if (b.out) (out[p.id] ??= []).push(c);
    }
  }
  for (const k in out) {
    const p = w.pol[+k];
    if (all[k].length >= LAW.all && (has(p.k0, p.k1, TK.printing) || has(p.k0, p.k1, TK.telegraph))) together(w, p, out[k], all[k]);
  }
}
