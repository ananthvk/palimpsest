// What a world does with what it leaves behind. Every town looks at its dirt once in five years, and if it is bad enough,
// changes to the way of being rid of it that seems best, given what it knows, what it can pay and what the neighbours say.
import { P, V, ev, fresh, know, woven } from '../core';
import { clamp } from '../dmath';
import { gainOf } from '../magic';
import { chance } from '../rng';
import { num } from '../rules';
import { TK } from '../tech';
import { view } from '../thought/questions';
import { civic, lifeOf } from '../town';
import type { City, Polity, World } from '../types';
import { KINDS, STUFF, type Maker, type Stuff } from './kinds';
import { flies, flow, heaps, type Heap } from './places';
import { WAYS, type Spot } from './ways';

/** The dirt of one town. */
export interface TownWaste {
  /** How thick each lies, where 1 is unbearable. */ lie: Record<Stuff, number>;
  /** What is done with each, and since when. */ way: Partial<Record<Stuff, string>>;
  since: Partial<Record<Stuff, number>>;
  /** All of it, by how ill it makes people. */ dirt: number;
  /** The town abroad that takes some of it. */ to?: number;
}
export interface Waste {
  /** How dirty the water is, by province. */ water: Float32Array;
  sea: number;
  heaps: Heap[];
  /** Which town's waste lies in which. */ sent: Map<number, number>;
  /** Thousands of people's worth made in the last five years, and how much of it stayed where it was. */
  made: Record<Stuff, number>;
  stayed: Record<Stuff, number>;
  /** Mean dirt of the towns, by people. */ mean: number;
  /** year, then the mean of each kind. */ log: number[][];
}
const EVERY = 5;
const none = () => Object.fromEntries(STUFF.map(k => [k, 0])) as Record<Stuff, number>;
const begin = (w: World): Waste => ({
  water: new Float32Array(w.m.n),
  sea: 0,
  heaps: [],
  sent: new Map(),
  made: none(),
  stayed: none(),
  mean: 0,
  log: [],
});
export const dirtOf = (c: City) => c.waste?.dirt ?? 0;
/** How foul the water is that a province drinks. */
export const waterDirt = (w: World, i: number) => w.waste?.water[i] ?? 0;

function makerOf(w: World, c: City): Maker {
  const i = c.cell;
  const s = civic(c);
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const mix = p?.hearth?.mix ?? {};
  return {
    ...lifeOf(w, c, s),
    soot: (mix.coal ?? 0) + 0.7 * (mix.oil ?? 0) + 0.4 * (mix.waste ?? 0) + 0.7 * (p?.hearth?.bought ?? 0),
    atoms: mix.atoms ?? 0,
    hum: mix.mana ?? 0,
    dev: w.dev[i],
    doctors: (s.built.hospital ? 0.7 : s.built.healers ? 0.15 : 0) + (know(w, i, TK.genes) ? 0.3 : 0),
    wares:
      (know(w, i, TK.steam) ? 0.25 : 0) +
      (know(w, i, TK.electric) ? 0.35 : 0) +
      (know(w, i, TK.computers) ? 0.3 : 0),
  };
}
const wealth = (p: Polity) => p.income / (6 + p.cells * 0.25);
/** A town of a poorer country that is not an enemy, and is not asked twice by the same people. */
function poorer(w: World, p: Polity | null): City | null {
  if (!p) return null;
  let best: City | null = null;
  let least = wealth(p) * 0.55;
  for (const [q, r] of p.relto) {
    const o = w.pol[q];
    if (!o || o.died || r.op < -0.3 || wealth(o) > least) continue;
    const c = w.cities[w.city[o.cap]];
    if (!c || c.dead) continue;
    least = wealth(o);
    best = c;
  }
  return best;
}
function spotOf(w: World, c: City, poor: City | null): Spot {
  const i = c.cell;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const cul = w.cul[i];
  return {
    ...{ w, c, p, poor },
    rich: p ? clamp(wealth(p)) : 0.1,
    knows: view(w, 'sickness', cul),
    god: w.pan?.gods.find(g => !g.fell && g.rel === w.rel[i]) ?? null,
    skill: Object.values(w.magic?.skill[cul] ?? {}).reduce((a, v) => Math.max(a, v), 0),
  };
}
/** What a town thinks of one way of being rid of one kind. */
function worth(s: Spot, k: Stuff, way: string, much: number): number {
  const x = WAYS[way];
  const [before, after] = KINDS[k].minded;
  const minds = before + (after - before) * s.knows;
  const kind = s.w.cultures[s.w.cul[s.c.cell]].tr;
  return (
    (x.takes[k] ?? 0) * minds * much -
    x.price * (1.6 - s.rich) -
    (x.worse?.(s) ?? 0) -
    // Those who are open to strangers mind more what strangers think of them.
    (x.shame ?? 0) * (0.3 + kind[2]) * (0.4 + s.knows)
  );
}
function choose(s: Spot, k: Stuff, much: number): string {
  const now = s.c.waste!.way[k] ?? 'leave';
  let best = 'leave';
  let v = 0.02;
  for (const way of Object.keys(WAYS)) {
    if (!WAYS[way].takes[k] || !WAYS[way].can(s)) continue;
    const x = worth(s, k, way, much) + (way === now ? 0.06 : 0);
    if (x > v) {
      v = x;
      best = way;
    }
  }
  return best;
}
/** The first town of a people to do it is news. The first anywhere is more. */
function tell(s: Spot, k: Stuff, way: string) {
  const { w, c } = s;
  const x = WAYS[way];
  if (way === 'leave' || c.pop < 5) return;
  const mark = `waste ${k} ${way}`;
  const first = !w.firsts[mark];
  const ours = `${mark} ${w.cul[c.cell]}`;
  if (w.firsts[ours]) return;
  w.firsts[mark] ??= w.year;
  w.firsts[ours] = w.year;
  const what =
    k === 'ward'
      ? 'what the hospital throws out'
      : k === 'hot'
        ? 'the ash that glows'
        : `the ${KINDS[k].name.toLowerCase()}`;
  const to = way === 'abroad' && s.poor ? `. It goes to ${V(s.poor)}, which needs the money` : '';
  ev(
    w,
    'city',
    first && c.pop > 10 ? 1 : 0,
    `${woven(w, [`${V(c)} has to do something about ${what}, and decides to ${x.name}`, `For years nobody in ${V(c)} mentions ${what}. Then the town decides to ${x.name}`, `The council of ${V(c)} spends a whole day on ${what}. The answer is to ${x.name}`, `Somebody in ${V(c)} has to think about ${what}. The thought is to ${x.name}`])}. ${x.says}${to}`,
    c.cell,
  );
}
/** Days that a town remembers. */
function days(s: Spot) {
  const { w, c } = s;
  const l = c.waste!.lie;
  const v = V(c);
  if (l.smoke > 0.75 && c.pop > 40 && chance(w, 0.05)) {
    const dead = c.pop * 0.006 * l.smoke;
    c.pop -= dead;
    w.stats.dead += dead;
    ev(
      w,
      'city',
      2,
      fresh(w, [
        `The smoke of ${v} lies down in the streets for five days. People find their own doors by counting. The undertakers notice first`,
        `A brown fog closes over ${v}. A theatre stops its play because the audience cannot see it, and the audience had not noticed`,
        `Noon in ${v}, and the lamps are lit. By the end of the week there are no coffins to be had`,
      ]),
      c.cell,
    );
  }
  if (l.sewage > 0.75 && c.pop > 40 && w.m.temp[c.cell] > 0.4 && chance(w, 0.04)) {
    w.unrest[c.cell] = clamp(w.unrest[c.cell] + 0.12);
    ev(
      w,
      'city',
      1,
      fresh(w, [
        `A hot summer in ${v}. The council meets behind curtains soaked in vinegar and, for once, agrees on something`,
        `The smell of ${v} is met by travellers half a day before the town is. This year the horses refuse`,
      ]),
      c.cell,
    );
  }
  const water = waterDirt(w, c.cell);
  if (water > 0.8 && know(w, c.cell, TK.steam) && chance(w, 0.03)) {
    ev(
      w,
      'city',
      1,
      fresh(w, [
        `The river catches fire at ${v}. It is not the first time, only the first time somebody painted it`,
        `Nothing has been caught at ${v} for a year except a boot, which was reported as a sign of recovery`,
        `The water at ${v} is a different colour on every working day. Children know the day of the week by it`,
        `Somebody falls into the river at ${v} and is pulled out at once. The doctors keep the shoes, to study them`,
        `The dyers of ${v} say it is the tanners, and the tanners say it is the dyers. The river says nothing and does not freeze any more`,
      ]),
      c.cell,
    );
  }
}
/** Somebody goes to look where it went. */
function found(w: World, c: City) {
  const s = w.waste!;
  const to = w.cities[c.waste?.to ?? 0];
  if (!to || to.dead || !s.sent.has(c.id) || !chance(w, 0.03)) return;
  const p = w.pol[w.own[c.cell]];
  const o = w.pol[w.own[to.cell]];
  if (!p || !o || p === o) return;
  w.unrest[to.cell] = clamp(w.unrest[to.cell] + 0.25);
  const r = o.relto.get(p.id);
  if (r) r.op = clamp(r.op - 0.35, -1, 1);
  ev(
    w,
    'trade',
    2,
    fresh(w, [
      c.waste!.way.ward === 'abroad'
        ? `Children in ${V(to)} are found playing with things from the hospitals of ${V(c)}. ${P(o)} sends the next load back, with a letter`
        : `The smell of ${V(c)} turns up in ${V(to)}, where nobody ordered it. ${P(o)} sends the next load back, with a letter`,
      `Somebody in ${V(to)} opens a barrel from ${V(c)} that is marked as paint. ${P(o)} asks ${P(p)} what else is not paint`,
      `Barrels from ${V(c)} are delivered at night to ${V(to)}. Somebody has begun to stay up. ${P(o)} would like to talk about it`,
      `The meeting in ${V(to)} about what comes from ${V(c)} has to be held upwind of it. ${P(o)} votes with handkerchiefs`,
      `${V(to)} names a hill after ${V(c)}, since it is made of it. ${P(p)} does not come to the ceremony`,
      `A clerk in ${V(to)} adds up what has arrived from ${V(c)} in ten years, and what was paid for it, and reads both numbers aloud in the square`,
    ]),
    to.cell,
  );
  s.sent.delete(c.id);
}
function town(w: World, c: City, poor: City | null) {
  const t = (c.waste ??= { lie: none(), way: {}, since: {}, dirt: 0 });
  const all = w.waste!;
  const s = spotOf(w, c, poor);
  const l = makerOf(w, c);
  const more = num(w, 'waste.made');
  for (const k of STUFF) {
    const made = KINDS[k].made(l) * more;
    if (made < 0.01 && t.lie[k] < 0.01) continue;
    const loose = made + t.lie[k] * 0.3;
    const way = loose > 0.12 && (chance(w, 0.4) || !t.way[k]) ? choose(s, k, loose) : (t.way[k] ?? 'leave');
    const can = WAYS[way].takes[k] && WAYS[way].can(s) ? way : 'leave';
    if (can !== (t.way[k] ?? 'leave')) {
      t.way[k] = can;
      t.since[k] = w.year;
      tell(s, k, can);
    }
    const share = WAYS[can].takes[k] ?? 0;
    const lasts = KINDS[k].lasts;
    t.lie[k] = clamp(t.lie[k] * lasts + made * (1 - share) * (1 - lasts), 0, 2);
    const much = made * share * (c.pop + 10);
    if (much > 0.05) WAYS[can].does?.(s, k, much);
    all.made[k] += made * (c.pop + 10);
    all.stayed[k] += made * (1 - share) * (c.pop + 10);
  }
  if (!Object.values(t.way).includes('abroad')) {
    delete t.to;
    all.sent.delete(c.id);
  }
  const i = c.cell;
  const harm = num(w, 'waste.harm');
  t.dirt = harm * (STUFF.reduce((sum, k) => sum + KINDS[k].ill * t.lie[k], 0) + 0.35 * waterDirt(w, i));
  const cross = harm * STUFF.reduce((sum, k) => sum + KINDS[k].angry * t.lie[k], 0);
  w.unrest[i] = clamp(w.unrest[i] + 0.03 * cross * (0.3 + s.knows) * (1 - 0.5 * gainOf(w, w.cul[i], 'calm')));
  if (t.lie.rubbish > 0.5 && w.m.temp[i] > 0.4) flies(w, i, t.lie.rubbish);
  days(s);
  found(w, c);
}
export function waste(w: World) {
  const s = (w.waste ??= begin(w));
  if (w.year % EVERY !== 4) return;
  s.made = none();
  s.stayed = none();
  for (const id of w.alive) w.pol[id].refuse = 0;
  const poor = new Map<number, City | null>();
  let pop = 0;
  let sum = 0;
  const lie = none();
  for (const c of w.cities) {
    if (!c || c.dead) continue;
    const o = w.own[c.cell];
    if (!poor.has(o)) poor.set(o, know(w, c.cell, TK.steam) ? poorer(w, o ? w.pol[o] : null) : null);
    town(w, c, poor.get(o)!);
    pop += c.pop;
    sum += c.pop * c.waste!.dirt;
    for (const k of STUFF) lie[k] += c.pop * c.waste!.lie[k];
  }
  s.mean = pop ? sum / pop : 0;
  flow(w);
  heaps(w);
  if (w.year % 25 === 4) {
    s.log.push([w.year, ...STUFF.map(k => Math.round((1000 * lie[k]) / Math.max(0.1, pop)))]);
  }
}
