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
import { chance, pick, wpick } from '../rng';
import { TK } from '../tech';
import { R } from '../kinds';
import type { Culture, World } from '../types';
import {
  ACTS,
  METHODS,
  PRICES,
  SOURCES,
  type Act,
  type ActKey,
  type Gain,
  type MethodKey,
  type Price,
  type PriceKey,
  type Soil,
  type SourceKey,
} from './parts';

export interface Art {
  id: number;
  name: string;
  source: SourceKey;
  method: MethodKey;
  act: ActKey;
  price: PriceKey;
  /** Who found it, where and when. */ by: string;
  cul: number;
  cell: number;
  y: number;
  /** What it was mixed from. */ from?: [number, number];
  /** Once somebody has built with it. */ built?: { y: number; city: number };
  /** Times it got away from them. */ wild: number;
  /** When the last person who could do it died. */ lost?: number;
}
export interface Magic {
  arts: Art[];
  /** Mastery by culture, and by art: 0 is a rumour and 1 is a school. */ skill: Record<
    number,
    Record<number, number>
  >;
  /** What each culture gets out of all of it. */ gain: Record<number, Partial<Record<Gain, number>>>;
}
export const MAGIC = {
  every: 5,
  /** Chance in five years that a gifted people finds a new kind. */ find: 0.028,
  most: 3,
  mix: 0.012,
  teach: 0.05,
  wild: 0.012,
};
export const magicOf = (w: World): Magic => (w.magic ??= { arts: [], skill: {}, gain: {} });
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
export const say = (a: Art) =>
  `It is drawn from ${SOURCES[a.source].say}, and held with ${METHODS[a.method].say}. It can ${ACTS[a.act].say}. It takes ${PRICES[a.price].say}`;
const inWords = (a: Art) =>
  `${METHODS[a.method].word}, fed by ${SOURCES[a.source].word}, for ${ACTS[a.act].word}`;

function add(
  w: World,
  c: Culture,
  i: number,
  q: Pick<Art, 'source' | 'method' | 'act' | 'price' | 'from'>,
): Art {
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
  return a;
}
/** Somebody notices something, does it again, and does not die. */
function find(w: World, c: Culture, i: number) {
  const s = soilOf(w, c, i);
  const mine = skillsOf(w, c.id).map(x => x.a);
  const q = {
    source: best(
      w,
      SOURCES,
      s,
      mine.map(a => a.source),
    ),
    method: best(
      w,
      METHODS,
      s,
      mine.map(a => a.method),
    ),
    act: best(
      w,
      ACTS,
      s,
      mine.map(a => a.act),
    ),
    price: best(w, PRICES, s),
  };
  const first = !magicOf(w).arts.length;
  const a = add(w, c, i, q);
  ev(
    w,
    'tech',
    first ? 3 : 1,
    `${first ? 'It has been in the world all along, but nobody could do it twice until now. ' : ''}Near ${nearCity(w, i)} ${a.by} of the ${C(c)} finds a kind of magic: ${inWords(a)}. People call it ${a.name}. It takes ${PRICES[a.price].word}`,
    i,
  );
}
/** Two kinds in one people's hands do not stay apart. */
function mix(w: World, c: Culture, i: number) {
  const mine = skillsOf(w, c.id).filter(x => x.v > 0.55);
  if (mine.length < 2) return;
  const x = pick(w, mine).a;
  const y = pick(
    w,
    mine.filter(q => q.a !== x),
  ).a;
  if (magicOf(w).arts.some(a => a.from && a.from.includes(x.id) && a.from.includes(y.id))) return;
  const s = soilOf(w, c, i);
  const a = add(w, c, i, {
    source: x.source,
    method: y.method,
    act: best(w, ACTS, s, [x.act, y.act]),
    price: chance(w, 0.5) ? x.price : y.price,
    from: [x.id, y.id],
  });
  magicOf(w).skill[c.id][a.id] = 0.3;
  ev(
    w,
    'tech',
    2,
    `${a.by} of ${nearCity(w, i)} does ${x.name} and ${y.name} at the same time, which both schools had said was impossible. It is a new kind of magic, ${a.name}, and it can ${ACTS[a.act].say}`,
    i,
  );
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
      0.022 * gift * ban * (0.5 + (w.m.mana?.[i] ?? 0)) * (1 + 0.5 * school) * (c.pop > 60 ? 1 : 0.5);
    mine[a.id] = clamp(v + grow * (1.1 - v) - (c.cells < 6 ? 0.03 : 0) - (ban < 1 ? 0.02 : 0));
    if (mine[a.id] <= 0) {
      delete mine[a.id];
      if (!Object.values(g.skill).some(s => s[a.id])) {
        a.lost = w.year;
        ev(
          w,
          'tech',
          1,
          `The last person who could do ${a.name} dies near ${nearCity(w, i)}. ${ban < 1 ? `${F(r)} had seen to it that there were no pupils` : 'There is a book about it, but the book leaves something out'}`,
          i,
        );
      }
      continue;
    }
    if (!a.built && mine[a.id] > 0.6 && w.city[i]) {
      a.built = { y: w.year, city: w.city[i] };
      const t = w.cities[w.city[i]];
      ev(
        w,
        'city',
        2,
        `The masters of ${a.name} build ${ACTS[a.act].makes} in ${V(t)}. ${ACTS[a.act].made}`,
        i,
      );
    }
    if (mine[a.id] > 0.5 && chance(w, MAGIC.wild * mine[a.id] * (1.3 - c.tr[3]))) loose(w, a, i);
    if (p && ban < 1 && chance(w, 0.02)) {
      ev(
        w,
        'faith',
        1,
        `${P(p)} forbids ${a.name}, because the priests of ${F(r)} cannot do it. Those who can go and live somewhere less interesting`,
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
    `${a.name} gets away from its masters near ${nearCity(w, i)}. ${PRICES[a.price].wrong}`,
    i,
  );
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
      ev(
        w,
        'tech',
        0,
        fresh(w, [
          `The ${C(o)} pay the ${C(c)} to teach them ${x.a.name}. The first lesson is mostly about what it takes`,
          `Somebody among the ${C(o)} can do ${x.a.name} now. The ${C(c)} would like to know who told them`,
        ]),
        j,
      );
      return;
    }
  }
}
function total(w: World, id: number) {
  const g = magicOf(w);
  const out: Partial<Record<Gain, number>> = {};
  for (const { a, v } of skillsOf(w, id)) {
    const use = v * v;
    for (const [k, x] of Object.entries((ACTS[a.act] as Act).gives)) {
      out[k as Gain] = (out[k as Gain] ?? 0) + x * use;
    }
    const toll = (PRICES[a.price] as Price).toll;
    if (toll.food) out.food = (out.food ?? 0) - toll.food * use;
    if (toll.births) out.health = (out.health ?? 0) - toll.births * 2 * use;
    if (toll.learn) out.learn = (out.learn ?? 0) - toll.learn * use;
    if (toll.unrest) out.calm = (out.calm ?? 0) - toll.unrest * 2 * use;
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
  for (const c of w.cultures) {
    if (!c) continue;
    if (c.died) {
      delete g.skill[c.id];
      delete g.gain[c.id];
      continue;
    }
    // A daughter people keeps what its mother knew.
    if (!g.skill[c.id] && c.parents.some(q => g.skill[q])) {
      const from = c.parents.find(q => g.skill[q])!;
      g.skill[c.id] = Object.fromEntries(Object.entries(g.skill[from]).map(([k, v]) => [k, v * 0.8]));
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
    total(w, c.id);
  }
}
