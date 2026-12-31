// The regions of a large realm, each around its own chief town, and how much each would rather be its own master.
// Nothing here knows about size limits. A region far from the capital, unlike it, richer or poorer than it, or simply one
// of too many that wait for the same court, grows apart from it. A common enemy holds them together, and once there is
// nobody left to fear there is nobody left to hold together against. What one region gets, the next one wants.
import { P, V, cellsOf, ev, fresh, index, upper } from './core';
import { apart } from './around';
import { clamp } from './dmath';
import { hooks } from './hooks';
import { foes, relOf, secede } from './realm';
import { chance, hash } from './rng';
import { L } from './laws';
import { num } from './rules';
import { axesOf } from './rule';
import { TK, has } from './tech';
import type { City, Polity, World } from './types';

/** Why a region grows apart. The strongest one is the reason given on the day it leaves. */
export const REASONS = {
  far: to => [
    `The capital is a long way off, and so is everything ${to} decides`,
    `By the time an order from ${to} arrives there, it is about last year`,
    'Nobody there has ever met anybody who has seen the capital',
  ],
  many: to => [
    `${to} has more regions than hours in the day, and this one had waited long enough`,
    `In the ministries of ${to} it had a drawer of its own, and nobody could find the key`,
  ],
  other: () => [
    'Its people were never the people of the capital, and nobody had forgotten',
    'Its people had to learn a second language to complain, and they had learned it well',
    'In the capital they laughed at how its people talk, and its people heard about it',
    'Its songs are about other heroes',
    'At school its children had been taught the history of somebody else',
  ],
  once: () => [
    'It had been a country before, and old maps are easy to find',
    'It had been a country before. Somebody had kept the flag, folded, under the winter blankets',
    'The old border was still there in the way people build their fences',
  ],
  pays: () => [
    'It paid more than it got back, every year, and it kept the receipts',
    'Its market paid for bridges in towns that it had never heard of',
  ],
  poor: () => [
    'The money went to the capital, and the roads stopped long before here',
    'It had been promised a road by three rulers, and had the three promises framed',
  ],
  proud: to => [
    `Its chief town had grown as large as anything in ${to}`,
    'Its chief town had begun to give advice',
  ],
  peace: () => [
    'No enemy was left who could make them stand together',
    'There had been nothing to be afraid of together for too long',
  ],
  trouble: to => [
    `${to} was in no state to govern anybody`,
    `${to} had not answered a letter in a year`,
  ],
} satisfies Record<string, (to: string) => string[]>;
/** One of the ways to give that reason, always the same for the same region. */
export const reasonOf = (why: Reason, to: string, region: number): string => {
  const ways = REASONS[why](to);
  return ways[hash(region, why.length, 19) % ways.length];
};
type Reason = keyof typeof REASONS;

/** What a region is like, looked at now and then. All from 0 to 1. */
interface Look {
  cells: number;
  far: number;
  other: number;
  once: number;
  pays: number;
  poor: number;
  proud: number;
}
export interface Region {
  /** Its chief town. */ city: number;
  since: number;
  /** How much it would rather be alone. Past 1 almost any excuse will do. */ pull: number;
  /** How much it already decides for itself, from 0 to 1. */ free: number;
  why: Reason;
  look: Look;
}

const REGIONS = {
  /** The share of the world's land one region covers, and the smallest realm that has any. */ size: 0.022,
  least: 0.045,
  most: 14,
  /** Years between looks at the map. */ every: 10,
  /** How fast feelings follow reasons: about a generation. */ drift: 0.035,
  weights: {
    far: 0.5,
    many: 1.45,
    other: 0.45,
    once: 0.3,
    pays: 0.3,
    poor: 0.25,
    proud: 0.2,
    peace: 0.4,
    trouble: 0.7,
  },
  /** Pull at which a region begins to act, and how often it does. */ from: 0.72,
  odds: 0.13,
  /** What the others feel when one gets away. */ example: 0.16,
  /** Pull at which governors write to each other in secret, and how readily each goes along for every point above it. */
  plot: 1.1,
  along: 0.75,
  /** Pull at which a region follows the first one out of the door, when the capital has lost its say. */ follow: 1.05,
};

/** The chief towns, the largest first and well apart. A realm keeps the ones it had. */
function seats(w: World, p: Polity, cs: ArrayLike<number>): City[] {
  const land = w.m.landCells.length;
  const n = Math.min(REGIONS.most, Math.round(cs.length / (land * REGIONS.size)) - 1);
  /** The square of the least distance between two chief towns, since `apart` gives squares. */
  const gap = (0.55 * cs.length) / (n + 1);
  const had = new Set((p.regions ?? []).map(r => r.city));
  const towns: City[] = [];
  for (let k = 0; k < cs.length; k++) {
    const c = w.city[cs[k]] && cs[k] !== p.cap ? w.cities[w.city[cs[k]]] : null;
    if (c && !c.dead) towns.push(c);
  }
  const weight = (c: City) => (c.pop + 1) * (had.has(c.id) ? 3 : 1);
  towns.sort((a, b) => weight(b) - weight(a) || a.id - b.id);
  const out: City[] = [];
  for (const c of towns) {
    if (out.length >= n) break;
    if (apart(w.m, c.cell, p.cap) > gap && out.every(o => apart(w.m, c.cell, o.cell) > gap)) out.push(c);
  }
  return out;
}
/** The provinces nearest to each chief town. The first list belongs to the capital. */
function parted(w: World, cs: ArrayLike<number>, at: number[]): number[][] {
  const out: number[][] = at.map(() => []);
  for (let k = 0; k < cs.length; k++) {
    let best = 0;
    let near = Infinity;
    for (let s = 0; s < at.length; s++) {
      const d = apart(w.m, at[s], cs[k]);
      if (d < near) {
        near = d;
        best = s;
      }
    }
    out[best].push(cs[k]);
  }
  return out;
}
/** Goes over the map: which provinces belong to which region, and what sets each apart from the capital. */
function survey(w: World, p: Polity, cs: ArrayLike<number>) {
  const towns = seats(w, p, cs);
  const lands = parted(w, cs, [p.cap, ...towns.map(c => c.cell)]);
  let rich = 0;
  let heads = 0;
  for (let k = 0; k < cs.length; k++) {
    rich += w.dev[cs[k]] * w.pop[cs[k]];
    heads += w.pop[cs[k]];
  }
  const usual = rich / (heads + 0.01);
  const main = w.cities[w.city[p.cap]];
  p.regions = towns.map((c, n) => {
    const own = lands[n + 1];
    let pop = 0.01;
    let strange = 0;
    let once = 0;
    let dev = 0;
    for (const i of own) {
      const q = w.pop[i];
      pop += q;
      if (w.cul[i] !== p.cul) strange += q;
      if (w.rel[i] !== p.rel) strange += q * 0.35;
      if (w.core[i] && w.core[i] !== p.id) once++;
      dev += w.dev[i] * q;
    }
    const gap = dev / pop - usual;
    const was = p.regions?.find(r => r.city === c.id);
    const look: Look = {
      cells: own.length,
      far: clamp(Math.sqrt(apart(w.m, c.cell, p.cap)) / (w.m.w * 0.5)),
      other: clamp(strange / pop),
      once: once / (own.length + 1),
      pays: clamp(gap * 4),
      poor: clamp(-gap * 4),
      proud: clamp(c.pop / ((main?.pop ?? 1) + 1)),
    };
    return was ? { ...was, look } : { city: c.id, since: w.year, pull: 0.15, free: 0, why: 'far', look };
  });
}
/** How much the strongest neighbour could frighten a realm: 0 for none, 1 for an equal. */
function threat(w: World, p: Polity): number {
  let top = 0;
  for (const [q, r] of p.relto) {
    if (r.border > 0 && !w.pol[q].died && w.pol[q].over !== p.id) top = Math.max(top, w.pol[q].mil);
  }
  return clamp(top / (p.mil + 0.01));
}
/** What this region has against staying, added up, and the largest part of it. */
function grievances(w: World, p: Polity, r: Region, alone: number): [number, Reason] {
  const share = p.cells / w.m.landCells.length;
  const trouble =
    0.35 * p.rot + 0.35 * (1 - p.legit) + 0.35 * p.unrest + 0.3 * p.exhaust + (p.gold < 0 ? 0.15 : 0);
  const felt: Record<Reason, number> = {
    ...r.look,
    // The court has the same hours in its day however wide the realm is, and a steward who knows how to use them helps.
    many: Math.max(0, share - 0.05) * (1.5 - p.ruler.stew),
    peace: alone * clamp(share * 5),
    trouble,
  };
  felt.far *= num(w, 'regions.distance');
  felt.peace *= num(w, 'regions.peace');
  let sum = 0;
  let why: Reason = 'far';
  let top = 0;
  for (const k of Object.keys(REASONS) as Reason[]) {
    const v = felt[k] * REGIONS.weights[k];
    sum += v;
    if (v > top) {
      top = v;
      why = k;
    }
  }
  sum -= 0.3 * p.asab + 0.15 * p.legit + (p.ruler.great ? 0.35 : 0);
  // Those who decide for themselves have less to complain about.
  return [sum * (1 - 0.45 * r.free), why];
}
/** The capital gives way in part: the region keeps the flag and makes its own rules. */
function grant(w: World, p: Polity, r: Region) {
  r.free = clamp(r.free + 0.5);
  r.pull *= 0.55;
  p.legit = clamp(p.legit - 0.02, 0.02, 1);
  const c = w.cities[r.city];
  ev(
    w,
    'state',
    1,
    fresh(w, [
      `${P(p)} lets the region of ${V(c)} run its own affairs. ${reasonOf(r.why, P(p), r.city)}`,
      `${V(c)} gets a council of its own and the right to be wrong by itself. It stays with ${P(p)}`,
      `The governor of ${V(c)} is recalled to ${P(p)} and nobody is sent instead. The region will manage`,
    ]),
    c.cell,
  );
}
/** The region goes. In an age of votes it may simply vote, otherwise there is a war about it. */
function leave(w: World, p: Polity, r: Region, cs: ArrayLike<number>): Polity | null {
  const c = w.cities[r.city];
  const lands = parted(w, cs, [p.cap, ...p.regions!.map(q => w.cities[q.city].cell)]);
  const land = lands[p.regions!.indexOf(r) + 1].filter(i => i !== p.cap && w.own[i] === p.id);
  p.regions = p.regions!.filter(q => q !== r);
  if (land.length < 5) return null;
  const why = reasonOf(r.why, P(p), r.city);
  const rule = axesOf(w, p);
  const votes = has(p.k0, p.k1, TK.enlighten) && (rule.who === 'many' || r.free > 0.4);
  const quiet = chance(w, (votes ? 0.55 : 0.05) + 0.3 * p.exhaust);
  const n = secede(w, p, land, c.cell, quiet ? `Left ${p.name} without a war` : `Broke away from ${p.name}`);
  const size = land.length / w.m.landCells.length;
  ev(
    w,
    quiet ? 'state' : 'war',
    size > 0.05 ? 3 : 2,
    quiet
      ? fresh(w, [
          `${V(c)} and the land around it leave ${P(p)}. ${why}. The new country is ${P(n)}, and nobody fires a shot`,
          `The people around ${V(c)} are asked, and they say no to ${P(p)}. ${why}. They are ${P(n)} from now on`,
        ])
      : fresh(w, [
          `${V(c)} breaks with ${P(p)} and proclaims ${P(n)}. ${why}`,
          `The garrison of ${V(c)} changes its flag to that of ${P(n)}. ${why}. ${P(p)} sends an army`,
        ]),
    c.cell,
  );
  if (quiet) {
    relOf(p, n.id).truce = w.year + 25;
    relOf(n, p.id).truce = w.year + 25;
  } else hooks.war(w, n, p, 'independence');
  // The others have been watching.
  const lesson = REGIONS.example * (1 + 4 * size);
  for (const q of p.regions) q.pull += lesson;
  return n;
}
/** Those who left in the same year stand by each other, for as long as the old capital frightens them. */
function together(w: World, p: Polity, away: Polity[]) {
  if (away.length < 2) return;
  for (const a of away) {
    for (const b of away) {
      if (a === b || foes(w, a.id, b.id)) continue;
      const r = relOf(a, b.id);
      r.ally = true;
      r.op = Math.max(r.op, 0.55);
      r.gr = 0;
    }
  }
  if (away.length < 3) return;
  ev(
    w,
    'state',
    3,
    fresh(w, [
      `The letters between ${list(away)} had been going back and forth for years. They leave ${P(p)} in the same week, and swear to come when one of them is attacked`,
      `${upper(list(away))} walk out of ${P(p)} together. Each has a copy of the same oath, and the same enemy`,
      `${P(p)} comes apart along lines that its governors had drawn in secret. ${upper(list(away))} stand together, for now`,
    ]),
    away[0].cap,
  );
}
const list = (a: Polity[]) =>
  a.length > 4 ? `${a.slice(0, 3).map(P).join(', ')} and ${a.length - 3} others` : `${a.slice(0, -1).map(P).join(', ')} and ${P(a[a.length - 1])}`;
/** A year in the regions of every realm large enough to have them. */
export function regions(w: World) {
  const land = w.m.landCells.length;
  const strength = num(w, 'regions.pull');
  for (const id of [...w.alive]) {
    const p = w.pol[id];
    if (p.died) continue;
    if (p.cells < Math.max(30, land * REGIONS.least)) {
      if (p.regions) delete p.regions;
      continue;
    }
    const cs = cellsOf(id);
    if (!p.regions || (w.year + id) % REGIONS.every === 0) survey(w, p, cs);
    p.regions = p.regions!.filter(r => !w.cities[r.city].dead && w.own[w.cities[r.city].cell] === id);
    const alone = 1 - threat(w, p);
    // A new head, crowned or elected, is a moment to ask why it is that one.
    const doubt = p.ruler.from === w.year ? 0.06 * (1.2 - p.legit) : 0;
    let first: Region | undefined;
    for (const r of p.regions) {
      const [sum, why] = grievances(w, p, r, alone);
      r.pull = clamp(
        r.pull + ((sum * strength) / w.laws[L.loyalty] - r.pull) * REGIONS.drift + doubt,
        0,
        1.6,
      );
      r.why = why;
      if (r.pull > REGIONS.from && (!first || r.pull > first.pull)) first = r;
    }
    if (!first || !chance(w, REGIONS.odds * (first.pull - REGIONS.from + 0.1))) continue;
    const kind = clamp(0.25 + 0.6 * p.ruler.dipl + (axesOf(w, p).parts === 'federation' ? 0.2 : 0));
    if (first.free < 0.9 && chance(w, kind * num(w, 'regions.grants') * (1.25 - first.pull * 0.6))) {
      grant(w, p, first);
    } else {
      const away = [leave(w, p, first, cs)];
      // Where nobody believes in the capital any more, those who were only waiting go in the same year.
      const lost = p.legit < 0.45 || p.unrest > 0.45;
      for (const r of [...p.regions]) {
        // One rebel at a time is beaten one at a time. The governors can count, and some have waited for each other.
        const plot = (r.pull - REGIONS.plot) * REGIONS.along * num(w, 'regions.plots');
        if ((lost && r.pull > REGIONS.follow) || (plot > 0 && chance(w, plot))) away.push(leave(w, p, r, cs));
      }
      together(w, p, away.filter(q => !!q));
      index(w);
    }
  }
}
