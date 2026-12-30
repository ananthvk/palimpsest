// Kinds of magic: found by a people, practised, mastered, taught to others, mixed with what they already know, forbidden,
// and now and then let loose. What each one is comes from parts.ts. What it does to a people is worked out from there.
import { skill } from '../learning';
import { C, F, P, V, ev, fresh, know } from '../core';
import { clamp } from '../dmath';
import { disk, nearCity } from '../land';
import { personName } from '../language';
import { ownName } from '../naming';
import { hasMana } from '../nature';
import { tables, kindOf } from '../race';
import { chance, hash, pick, wpick } from '../rng';
import { TK } from '../tech';
import { R } from '../kinds';
import type { Culture, World } from '../types';
import { ACTS, METHODS, type Act, type ActKey, type Gain, type MethodKey, type Soil } from './parts';
import { SOURCES, type Source, type SourceKey } from './sources';
import { begin, blame, fill, grasp, ponder, retell, type Lore } from './lore';
import { forceOf } from './force';
import { rain } from './rain';
import { isOn, num } from '../rules';
import { spoil } from '../accidents/marks';
import { earthPlants } from '../life';

export interface Art {
  id: number;
  name: string;
  source: SourceKey;
  method: MethodKey;
  act: ActKey;
  /** Who found it, where and when. */ by: string;
  cul: number;
  cell: number;
  y: number;
  /** What it was mixed from. */ from?: [number, number];
  /** Once somebody has built with it. */ built?: { y: number; city: number };
  /** Times it got away from them. */ wild: number;
  /** When the ground was last emptied by it. */ dry?: number;
  /** When the last person who could do it died. */ lost?: number;
}
export interface Magic {
  arts: Art[];
  /** Mastery by culture, and by art: 0 is a rumour and 1 is a school. */ skill: Record<
    number,
    Record<number, number>
  >;
  /** What each culture gets out of all of it. */ gain: Record<number, Partial<Record<Gain, number>>>;
  /** What each people thinks about each art it can do. */ lore: Record<number, Record<number, Lore>>;
  /** How much of the hum of the ground is used up, by province, 0 to 1. */ spent?: Float32Array;
}
export const MAGIC = {
  every: 5,
  /** Chance in five years that a gifted people finds a new kind. */ find: 0.028,
  most: 3,
  mix: 0.012,
  teach: 0.05,
  wild: 0.012,
};
/** The name of an art as a link to its page. */
export const G = (a: Art) => `[[g${a.id}|${a.name}]]`;
export const magicOf = (w: World): Magic => (w.magic ??= { arts: [], skill: {}, gain: {}, lore: {} });
/** What a people gains, from its magic and from its blood. */
export const gainOf = (w: World, cul: number, g: Gain) =>
  (w.magic?.gain[cul]?.[g] ?? 0) * (1 + 0.5 * skill(w, cul, 'mage')) + (w.blood?.gain[cul]?.[g] ?? 0);
export const skillsOf = (w: World, cul: number) =>
  Object.entries(w.magic?.skill[cul] ?? {}).map(([id, v]) => ({ a: w.magic!.arts[+id - 1], v }));

function soilOf(w: World, c: Culture, i: number): Soil {
  const m = w.m;
  let gems = 0;
  let war = 0;
  let grief = 0;
  disk(w, i, 7, (j, f) => {
    if (w.res[j] === R.Gems) gems += 0.5 * f;
    if (w.occ[j]) war += 0.1;
    if (w.ruin[j]) grief += 0.12;
  });
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const t = c.tr;
  return {
    mana: m.mana?.[i] ?? 0,
    gems: clamp(gems),
    trees: m.trees[i],
    cold: clamp(1 - 2.2 * m.temp[i]),
    hot: clamp(2 * m.temp[i] - 1),
    sea: m.coast[i] ? 1 : 0,
    river: m.flux[i] > 14 ? 1 : 0,
    high: clamp((m.rough[i] - 1) / 1.6),
    beasts: clamp((w.lairs ?? []).filter(q => !q.gone).length / 10) * 0.6 + 0.4 * m.graze[i],
    martial: t[0],
    pious: t[1],
    open: t[2],
    ordered: t[3],
    clever: t[4],
    writing: know(w, i, TK.writing) ? 1 : 0,
    grief: clamp(grief + (w.plag[i] ? 0.4 : 0)),
    hunger: clamp(1.1 - w.boon[i]),
    sick: clamp(m.sick[i] + (w.plag[i] ? 0.6 : 0)),
    war: clamp(war + (p?.wars ? 0.4 : 0)),
    trade: clamp(w.traffic[i]),
  };
}
const best = <K extends string>(
  w: World,
  all: Record<K, { from: (s: Soil) => number }>,
  s: Soil,
  not: K[] = [],
): K =>
  wpick(
    w,
    (Object.keys(all) as K[]).filter(k => !not.includes(k)),
    k => {
      const v = Math.max(0.02, all[k].from(s));
      return v * v;
    },
  )!;
const inWords = (a: Art) =>
  `It is a kind of magic. It draws on ${SOURCES[a.source].word} and can ${ACTS[a.act].say}`;
/** Names from the country, for a people's explanations. */
function words(w: World, i: number): Record<string, string> {
  const r = w.religions[w.rel[i]];
  const here = (w.m.nat?.plants ?? earthPlants()).filter(p => p.biomes.includes(w.m.biome[i]));
  const herd = (w.m.nat?.beasts ?? []).filter(
    b => !b.monster && b.folk === undefined && b.size > 0.6 && b.biomes?.includes(w.m.biome[i]),
  );
  return {
    place: nearCity(w, i).replace(/\[\[\w+\|([^\]]*)\]\]/g, '$1'),
    god: r?.god ?? 'the sky',
    plant: here.length ? here[hash(i, w.year) % here.length].name.toLowerCase() : 'grass',
    beast: herd.length ? herd[hash(i, w.year, 3) % herd.length].name.toLowerCase() : 'bird',
  };
}
export const loreOf = (w: World, cul: number, art: number): Lore | undefined => w.magic?.lore[cul]?.[art];
/** How much a people understands of an art, 0 to 1. */
export const graspOf = (w: World, cul: number, art: number) =>
  grasp(loreOf(w, cul, art), w.cultures[cul]?.force?.length ?? 0);

function add(w: World, c: Culture, i: number, q: Pick<Art, 'source' | 'method' | 'act' | 'from'>): Art {
  const g = magicOf(w);
  const by = personName(w, w.langs, c.lang, chance(w, 0.5));
  const a: Art = {
    ...q,
    id: g.arts.length + 1,
    name: ownName(w, c.lang, by),
    by,
    cul: c.id,
    cell: i,
    y: w.year,
    wild: 0,
  };
  g.arts.push(a);
  (g.skill[c.id] ??= {})[a.id] = 0.12;
  (g.lore[c.id] ??= {})[a.id] = begin(w, words(w, i));
  return a;
}
/** The part of a table that a source allows. Everything else would not work, however hard it was tried. */
const only = <K extends string, T>(all: Record<K, T>, ok: object): Record<K, T> =>
  Object.fromEntries(Object.entries(all).filter(([k]) => k in ok)) as Record<K, T>;
/** Somebody notices something, does it again, and does not die. */
function find(w: World, c: Culture, i: number) {
  const s = soilOf(w, c, i);
  const mine = skillsOf(w, c.id).map(x => x.a);
  const source = best(
    w,
    SOURCES,
    s,
    mine.map(a => a.source),
  );
  const from: Source = SOURCES[source];
  const first = !magicOf(w).arts.length;
  const a = add(w, c, i, {
    source,
    method: best(w, only(METHODS, from.holds), s),
    act: best(
      w,
      only(ACTS, from.does),
      s,
      mine.map(x => x.act),
    ),
  });
  const l = loreOf(w, c.id, a.id)!;
  ev(
    w,
    'tech',
    first ? 3 : 1,
    `${first ? 'It has been in the world all along, but nobody could do it twice until now. ' : ''}Near ${nearCity(w, i)}, ${a.by} of the ${C(c)} ${fill(from.noticed, l)}. ${inWords(a)}. People call it ${G(a)}`,
    i,
  );
}
/** Two kinds in one people's hands do not stay apart: what is drawn in one way is held in the other. */
function mix(w: World, c: Culture, i: number) {
  const mine = skillsOf(w, c.id).filter(x => x.v > 0.55);
  if (mine.length < 2) return;
  const x = pick(w, mine).a;
  const y = pick(
    w,
    mine.filter(q => q.a !== x),
  ).a;
  if (magicOf(w).arts.some(a => a.from && a.from.includes(x.id) && a.from.includes(y.id))) return;
  const from: Source = SOURCES[x.source];
  const act = best(w, only(ACTS, from.does), soilOf(w, c, i), [x.act, y.act]);
  // The other school's hands have to be able to hold this school's power.
  if (!(y.method in from.holds) || !act || act === x.act) return;
  const a = add(w, c, i, { source: x.source, method: y.method, act, from: [x.id, y.id] });
  const g = magicOf(w);
  g.skill[c.id][a.id] = 0.3;
  const known = g.lore[c.id]?.[x.id];
  if (known) g.lore[c.id][a.id] = { ...retell(w, known, words(w, i), c.name), log: [] };
  ev(
    w,
    'tech',
    2,
    `${a.by} of ${nearCity(w, i)} does ${G(x)} and ${G(y)} at the same time, which both schools had said was impossible. It is a new kind of magic, ${G(a)}, and it can ${ACTS[a.act].say}`,
    i,
  );
}
/** How much the ground around a place still has to give, 0 to 1. */
export const left = (w: World, i: number) => 1 - (w.magic?.spent?.[i] ?? 0);
/** Every working takes from somewhere. Those who understand it waste less. */
function draw(w: World, c: Culture, a: Art, i: number, v: number) {
  const from: Source = SOURCES[a.source];
  const waste = forceOf(w).lost * (1.4 - 0.8 * graspOf(w, c.id, a.id)) * num(w, 'magic.price');
  const use = v * v * (0.35 + waste);
  if (from.draws === 'ground') {
    const g = magicOf(w);
    const spent = (g.spent ??= new Float32Array(w.m.n));
    const was = spent[i];
    disk(w, i, 4, (j, f) => {
      spent[j] = clamp(spent[j] + 0.09 * use * f);
    });
    if (was < 0.7 && spent[i] >= 0.7 && w.year - (a.dry ?? -999) > 400) {
      a.dry = w.year;
      ev(
        w,
        'nature',
        1,
        `The ground near ${nearCity(w, i)} has stopped humming. ${G(a)} was worked there for generations, and there is hardly anything left to work with. The masters say it is the pupils`,
        i,
      );
    }
  } else if (from.draws === 'soil') {
    disk(w, i, 3, (j, f) => {
      w.boon[j] *= 1 - 0.09 * use * f;
    });
  }
}
/** Practice, and what stands in its way. */
function practise(w: World, c: Culture, i: number) {
  const g = magicOf(w);
  const mine = g.skill[c.id];
  if (!mine) return;
  const T = tables(w.m);
  const gift = T ? 1 + 0.6 * T.magic[c.kind ?? 0] : 1;
  const r = w.religions[w.rel[i]];
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  // A strict faith does not like to be out-miracled.
  const ban = r && !r.folk && r.toler < 0.32 && r.zeal > 0.55 ? 0.35 : 1;
  const school = w.city[i] ? (w.cities[w.city[i]].civic?.has.learn ?? 0) : 0;
  for (const [k, v] of Object.entries(mine)) {
    const a = g.arts[+k - 1];
    const grow =
      0.022 *
      gift *
      ban *
      (0.5 + (w.m.mana?.[i] ?? 0) * left(w, i)) *
      (1 + 0.5 * school) *
      (c.pop > 60 ? 1 : 0.5);
    mine[a.id] = clamp(v + grow * (1.1 - v) - (c.cells < 6 ? 0.03 : 0) - (ban < 1 ? 0.02 : 0));
    const l = ((g.lore[c.id] ??= {})[a.id] ??= begin(w, words(w, i)));
    if (mine[a.id] <= 0) {
      delete mine[a.id];
      delete g.lore[c.id][a.id];
      if (!Object.values(g.skill).some(s => s[a.id])) {
        a.lost = w.year;
        ev(
          w,
          'tech',
          1,
          `The last person who could do ${G(a)} dies near ${nearCity(w, i)}. ${ban < 1 ? `${F(r)} had seen to it that there were no pupils` : 'There is a book about it, but the book leaves something out'}`,
          i,
        );
      }
      continue;
    }
    draw(w, c, a, i, mine[a.id]);
    const was = l.at.what;
    if (ponder(w, l, c, i, v, a.source) === 'what' && was === 1) {
      ev(
        w,
        'tech',
        1,
        `The masters of ${G(a)} near ${nearCity(w, i)} work out what it really is. ${SOURCES[a.source].what.is}. Some of them wish they had not asked`,
        i,
      );
    }
    if (a.act === 'weather' && v > 0.45) rain(w, a, i, v);
    if (!a.built && mine[a.id] > 0.6 && w.city[i]) {
      a.built = { y: w.year, city: w.city[i] };
      const t = w.cities[w.city[i]];
      ev(
        w,
        'city',
        2,
        `The masters of ${G(a)} build ${ACTS[a.act].makes} in ${V(t)}. ${ACTS[a.act].made}`,
        i,
      );
    }
    const risk =
      MAGIC.wild * num(w, 'magic.wild') * (1.5 - graspOf(w, c.id, a.id)) * (1.6 - 0.6 * left(w, i));
    if (mine[a.id] > 0.5 && chance(w, risk * mine[a.id] * (1.3 - c.tr[3]))) {
      loose(w, a, i);
      blame(w, l, c, a.source);
    }
    if (p && ban < 1 && chance(w, 0.02)) {
      ev(
        w,
        'faith',
        1,
        `${P(p)} forbids ${G(a)}, because the priests of ${F(r)} cannot do it. Those who can go and live somewhere less interesting`,
        i,
      );
      mine[a.id] = clamp(mine[a.id] - 0.2, 0.05, 1);
    }
  }
}
/** It gets away from them. */
function loose(w: World, a: Art, i: number) {
  a.wild++;
  let dead = 0;
  disk(w, i, 2.6, (j, f) => {
    const lost = w.pop[j] * 0.16 * f;
    w.pop[j] -= lost;
    dead += lost;
    w.boon[j] *= 1 - 0.45 * f;
    w.unrest[j] = clamp(w.unrest[j] + 0.2 * f);
  });
  w.stats.dead += dead;
  ev(
    w,
    'nature',
    dead > 12 ? 2 : 1,
    `${G(a)} gets away from its masters near ${nearCity(w, i)}. ${SOURCES[a.source].wrong}`,
    i,
  );
  const town = w.city[i] ? w.cities[w.city[i]] : null;
  if (town && isOn(w, 'accidents') && chance(w, num(w, 'accidents.spoils'))) spoil(w, a, G(a), town);
}
/** Neighbours learn it, by watching, by marrying or by paying. */
function teach(w: World, c: Culture) {
  const g = magicOf(w);
  const m = w.m;
  const mine = skillsOf(w, c.id).filter(x => x.v > 0.45);
  if (!mine.length) return;
  const cells = m.landCells;
  for (let k = 0; k < 40; k++) {
    const i =
      cells[Math.floor((((k * 7919 + w.year * 104729 + c.id * 31) % 1000003) / 1000003) * cells.length)];
    if (w.cul[i] !== c.id) continue;
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j < 0 || !m.land[j] || w.cul[j] === c.id || !w.cul[j]) continue;
      const o = w.cultures[w.cul[j]];
      const has = (g.skill[o.id] ??= {});
      const x = mine.find(q => !has[q.a.id]);
      if (
        !x ||
        !know(w, j, TK.sight) ||
        Object.keys(has).length >= MAGIC.most + 2 ||
        !chance(w, MAGIC.teach * (0.4 + o.tr[2]) * (0.5 + w.traffic[j]))
      ) {
        return;
      }
      has[x.a.id] = 0.08;
      const told = loreOf(w, c.id, x.a.id);
      if (told) (g.lore[o.id] ??= {})[x.a.id] = retell(w, told, words(w, j), C(c));
      ev(
        w,
        'tech',
        0,
        fresh(w, [
          `The ${C(o)} pay the ${C(c)} to teach them ${G(x.a)}. The first lesson is mostly about what it costs`,
          `Somebody among the ${C(o)} can do ${G(x.a)} now. The ${C(c)} would like to know who told them`,
        ]),
        j,
      );
      return;
    }
  }
}
function total(w: World, id: number, at: number) {
  const g = magicOf(w);
  const out: Partial<Record<Gain, number>> = {};
  for (const { a, v } of skillsOf(w, id)) {
    const from: Source = SOURCES[a.source];
    const know = graspOf(w, id, a.id);
    const there = from.draws === 'ground' ? 0.35 + 0.65 * left(w, at) : 1;
    const use = v * v * (0.7 + 0.5 * know) * there * num(w, 'magic.force');
    for (const [k, x] of Object.entries((ACTS[a.act] as Act).gives)) {
      out[k as Gain] = (out[k as Gain] ?? 0) + x * use;
    }
    // Knowing who pays does not make it free. It makes people careful.
    const toll = from.toll;
    const pays = v * v * (1.2 - 0.6 * know) * num(w, 'magic.price');
    if (toll.food) out.food = (out.food ?? 0) - toll.food * pays;
    if (toll.births) out.health = (out.health ?? 0) - toll.births * 2 * pays;
    if (toll.learn) out.learn = (out.learn ?? 0) - toll.learn * pays;
    if (toll.unrest) out.calm = (out.calm ?? 0) - toll.unrest * 2 * pays;
  }
  g.gain[id] = out;
}
/** The heart of a people's country: its largest town, or its most crowded province. */
export function heartOf(w: World, id: number): number {
  let at = -1;
  let v = 0;
  for (const i of w.m.landCells) {
    if (w.cul[i] !== id) continue;
    const q = w.pop[i] + (w.city[i] ? w.cities[w.city[i]].pop * 2 : 0);
    if (q > v) {
      v = q;
      at = i;
    }
  }
  return at;
}
export function magic(w: World) {
  if (!hasMana(w.cfg.nature) || w.year % MAGIC.every) return;
  const g = magicOf(w);
  const T = tables(w.m);
  if (g.spent) {
    const keep = 1 - MAGIC.every / forceOf(w).back;
    for (const i of w.m.landCells) g.spent[i] *= keep;
  }
  for (const c of w.cultures) {
    if (!c) continue;
    if (c.died) {
      delete g.skill[c.id];
      delete g.gain[c.id];
      delete g.lore[c.id];
      continue;
    }
    // A daughter people keeps what its mother knew.
    if (!g.skill[c.id] && c.parents.some(q => g.skill[q])) {
      const from = c.parents.find(q => g.skill[q])!;
      g.skill[c.id] = Object.fromEntries(Object.entries(g.skill[from]).map(([k, v]) => [k, v * 0.8]));
      if (g.lore[from]) g.lore[c.id] = structuredClone(g.lore[from]);
      c.force ??= [...(w.cultures[from].force ?? [])];
    }
    const i = heartOf(w, c.id);
    if (i < 0 || !know(w, i, TK.sight)) continue;
    const gift = T ? Math.max(0.15, 1 + T.magic[kindOf(w, c.id)]) : 1;
    const n = Object.keys(g.skill[c.id] ?? {}).length;
    if (
      n < MAGIC.most &&
      chance(w, (MAGIC.find * gift * (0.3 + (w.m.mana?.[i] ?? 0)) * (0.5 + c.tr[4])) / (1 + 1.2 * n))
    ) {
      find(w, c, i);
    } else if (n > 1 && chance(w, MAGIC.mix * gift)) mix(w, c, i);
    practise(w, c, i);
    teach(w, c);
    total(w, c.id, i);
  }
}
export { answer, fill } from './lore';
