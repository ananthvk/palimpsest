// What people do with plants. Somebody tries a leaf. It helps, or it does not, or there is a funeral. What helps is
// remembered and carried along the roads. Later people boil it, mix it and make it stronger than any plant would.
import { C, P, ev, fresh } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { personName } from '../language';
import { isReal } from '../real';
import { chance, pick, rint } from '../rng';
import { num } from '../rules';
import { TK, has } from '../tech';
import type { Culture, World } from '../types';
import { habits, type Ban } from './habits';
import { EFFECTS, bounty, hookOf, partName, plantOf, type Boon, type Dose, type Effect } from './parts';

/** Something made out of plants, which no plant is by itself. */
export interface Mix extends Dose {
  id: number;
  name: string;
  /** What went in. */ of: string[];
  by: string;
  cul: number;
  cell: number;
  y: number;
  how: string;
}
export interface Herbs {
  mixes: Mix[];
  /** Where each thing was first used, and by whom. */ first: Record<
    string,
    { y: number; cul: number; c: number }
  >;
  bans: Ban[];
  dead: number;
}
/** Ways to make more of a plant, from the oldest to the newest. */
const CRAFTS: { how: string; what: string; tech: string; force: number }[] = [
  { how: 'boiled in a pot', what: 'brew', tech: 'pottery', force: 1.05 },
  { how: 'ground up with fat', what: 'salve', tech: 'bronze', force: 1.1 },
  { how: 'steeped in wine', what: 'drops', tech: 'writing', force: 1.25 },
  { how: 'driven out by fire and caught in glass', what: 'spirit', tech: 'philosophy', force: 1.5 },
  { how: 'boiled down to a white powder', what: 'powder', tech: 'science', force: 1.9 },
  { how: 'built in a glass from nothing that ever grew', what: 'pills', tech: 'fertiliser', force: 2.6 },
];
/** What a thing does, whether it grew or was made. Made things have keys like "m4". */
export const doseOf = (w: World, key: string): Dose | undefined =>
  key[0] === 'm' ? w.herbs?.mixes[+key.slice(1)] : bounty(w.m).get(key);
export const herbName = (w: World, key: string) =>
  key[0] === 'm' ? w.herbs!.mixes[+key.slice(1)].name : partName(w.m, key);
const topOf = (d: Dose): [Effect, number] =>
  (Object.entries(d.does) as [Effect, number][]).sort((a, b) => b[1] - a[1])[0];
/** "takes away fever", or "take away fever" for things that come in numbers. */
export const does = (w: World, key: string, e: Effect): string => {
  const s = EFFECTS[e].says;
  return /(seeds|drops|pills)$/.test(herbName(w, key)) ? s.replace('s ', ' ').replace(/^kills$/, 'kill') : s;
};
export const strongest = (w: World, key: string): Effect => topOf(doseOf(w, key)!)[0];
export const saysOf = (w: World, key: string) => does(w, key, topOf(doseOf(w, key)!)[0]);

export function herbs(w: World) {
  const h = (w.herbs ??= { mixes: [], first: {}, bans: [], dead: 0 });
  for (const c of w.cultures) {
    if (!c || c.died || c.pop < 2 || (c.id + w.year) % 5) continue;
    tryOne(w, h, c);
    if (Object.keys(c.herbs ?? {}).length > 1) mix(w, h, c);
    c.brew = brewOf(w, c);
  }
  for (const r of w.routes) {
    if ((r.a + w.year) % 8) continue;
    const a = w.cultures[w.cul[w.cities[r.a].cell]];
    const b = w.cultures[w.cul[w.cities[r.b].cell]];
    if (!a || !b || a === b) continue;
    lend(w, a, b);
    lend(w, b, a);
  }
  if (!isReal(w)) habits(w, h);
}
/** A place where this people lives, not always the same one. */
function somewhere(w: World, c: Culture): number {
  for (let k = 0; k < 6; k++) {
    const i = w.m.landCells[rint(w, w.m.landCells.length)];
    if (w.cul[i] === c.id && w.pop[i] > 0.3) return i;
  }
  return w.cul[c.home] === c.id ? c.home : -1;
}
function tryOne(w: World, h: Herbs, c: Culture) {
  const i = somewhere(w, c);
  if (i < 0 || !chance(w, 0.2 * num(w, 'herbs.wits') * (0.5 + c.tr[4]))) return;
  const own = (c.herbs ??= {});
  const near = [...bounty(w.m)].filter(([k]) => !own[k] && plantOf(w.m, k).biomes.includes(w.m.biome[i]));
  if (!near.length) return;
  const [key, d] = pick(w, near);
  own[key] = w.year;
  const [top, force] = topOf(d);
  const first = !h.first[key];
  if (first) h.first[key] = { y: w.year, cul: c.id, c: i };
  const what = partName(w.m, key);
  const at = nearCity(w, i);
  if (d.does.poison && d.does.poison > 0.3) {
    h.dead += 0.01;
    ev(
      w,
      'nature',
      0,
      fresh(w, [
        `Three of the ${C(c)} near ${at} eat ${what}. There is now a rule about ${what}`,
        `The ${C(c)} learn about ${what}. They put it on arrows, and take it off the menu`,
      ]),
      i,
    );
    return;
  }
  if (top === 'feeds') return;
  ev(
    w,
    'culture',
    first && force > 0.65 ? 1 : 0,
    fresh(w, [
      `A healer of the ${C(c)} near ${at} notices that ${what} ${does(w, key, top)}. First the healer takes it, then the healer’s brother`,
      `The ${C(c)} near ${at} find out that ${what} ${does(w, key, top)}. Nobody says how they came to try it`,
      `A goat near ${at} eats ${what}. The ${C(c)} watch the goat for a day, and then try it themselves. The ${what} ${does(w, key, top)}`,
    ]),
    i,
  );
}
function lend(w: World, a: Culture, b: Culture) {
  const own = (b.herbs ??= {});
  for (const k in a.herbs) if (!own[k] && chance(w, 0.07)) own[k] = w.year;
}
/** Two things in one pot. Like adds to like, opposites cancel, and a better craft makes more of whatever is left. */
export function blend(a: Dose, b: Dose, force: number): Dose {
  const does: Dose['does'] = {};
  for (const d of [a, b]) {
    for (const [k, v] of Object.entries(d.does) as [Effect, number][]) {
      const had = does[k] ?? 0;
      does[k] = Math.max(had, v) + 0.35 * Math.min(had, v);
    }
  }
  for (const k of Object.keys(does) as Effect[]) {
    const foe = EFFECTS[k].against;
    if (!foe || !does[foe]) continue;
    const less = Math.min(does[k]!, does[foe]!);
    does[k]! -= less;
    does[foe]! -= less;
  }
  for (const k of Object.keys(does) as Effect[]) {
    const v = Math.round(does[k]! * force * 100) / 100;
    if (v < 0.08) delete does[k];
    else does[k] = Math.min(3, v);
  }
  return { does, hook: hookOf(does) };
}
function mix(w: World, h: Herbs, c: Culture) {
  const i = w.m.land[c.home] ? c.home : somewhere(w, c);
  if (
    i < 0 ||
    !chance(
      w,
      0.016 * num(w, 'herbs.craft') * (0.4 + c.tr[4]) * (has(w.k0[i], w.k1[i], TK.science) ? 2.5 : 1),
    )
  ) {
    return;
  }
  const craft = CRAFTS.filter(q => has(w.k0[i], w.k1[i], TK[q.tech])).pop();
  const own = Object.keys(c.herbs!).filter(k => doseOf(w, k) && topOf(doseOf(w, k)!)[0] !== 'feeds');
  if (!craft || own.length < 2 || h.mixes.length > 240) return;
  const x = pick(w, own);
  const y = pick(w, own);
  if (x === y || h.mixes.some(q => q.of.includes(x) && q.of.includes(y) && q.how === craft.how)) return;
  const d = blend(doseOf(w, x)!, doseOf(w, y)!, craft.force);
  const by = personName(w, w.langs, c.lang, chance(w, 0.5));
  const at = nearCity(w, i);
  if (!Object.keys(d.does).length) {
    ev(
      w,
      'tech',
      0,
      `${by} of the ${C(c)} spends nine years mixing ${herbName(w, x)} with ${herbName(w, y)} at ${at}, and proves that together they do nothing`,
      i,
    );
    return;
  }
  const id = h.mixes.length;
  const kind = topOf(d)[0] === 'poison' ? 'poison' : craft.what;
  let name = `${by}’s ${kind}`;
  if (h.mixes.some(q => q.name === name)) name = `${by}’s other ${kind}`;
  h.mixes.push({ ...d, id, name, of: [x, y], by, cul: c.id, cell: i, y: w.year, how: craft.how });
  c.herbs![`m${id}`] = w.year;
  h.first[`m${id}`] = { y: w.year, cul: c.id, c: i };
  const [top, force] = topOf(d);
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  ev(
    w,
    'tech',
    force > 1.4 ? 1 : 0,
    top === 'poison'
      ? `${by} of ${at} makes something out of ${herbName(w, x)} and ${herbName(w, y)} that ${EFFECTS[top].says} without a taste. ${p ? `${P(p)} asks for the recipe and then for silence` : 'The cats of the street notice first'}`
      : `${by} of ${at} mixes ${herbName(w, x)} with ${herbName(w, y)}, ${craft.how}. ${name} ${does(w, `m${id}`, top)}${d.hook > 0.55 ? ', and those who have had it come back the next day' : ''}`,
    i,
  );
}
/** What a people gets from all it knows. The second cure for a fever helps less than the first. */
function brewOf(w: World, c: Culture): Partial<Record<Boon, number>> {
  const best: Partial<Record<Effect, number>> = {};
  for (const k in c.herbs) {
    const d = doseOf(w, k);
    if (!d) continue;
    for (const [e, v] of Object.entries(d.does) as [Effect, number][]) best[e] = Math.max(best[e] ?? 0, v);
  }
  const out: Partial<Record<Boon, number>> = {};
  for (const [e, v] of Object.entries(best) as [Effect, number][]) {
    for (const [g, x] of Object.entries(EFFECTS[e].gives) as [Boon, number][]) {
      out[g] = clamp((out[g] ?? 0) + (x * Math.min(2, v)) / (e === 'feeds' ? 2 : 1), 0, 0.75);
    }
  }
  return out;
}
/** How much a people gains from its herbs. Read all over the simulation. */
export const tonic = (w: World, cul: number, g: Boon): number =>
  w.rules?.herbs === 0 ? 0 : (w.cultures[cul]?.brew?.[g] ?? 0);
