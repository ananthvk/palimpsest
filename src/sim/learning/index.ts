// Knowledge lives in people, and people die. A master takes pupils, the pupils get most of it and add a little, and so a
// craft walks through the centuries. Where a master dies with nobody taught, it ends there, and somebody has to work it
// all out again. What a whole people can do is no more than what its masters can, times how many they reach.
import { END } from '../words/endings';
import { secret } from './secrets';
import { C, V, ev, know, woven } from '../core';
import { beginsAgain } from '../small-told';
import { clamp } from '../dmath';
import { personName } from '../language';
import { chance, gauss, pick, rint } from '../rng';
import { num } from '../rules';
import { TK } from '../tech';
import { thrive } from '../realm';
import type { City, Culture, World } from '../types';
import { CRAFTS, CRAFT_KEYS, type Craft, type CraftKey } from './crafts';
import { answer, firstWay, rethink, worth, type Schooling, type Worth } from './ways';
import { say } from '../naming';

export interface Master {
  id: number;
  name: string;
  /** The family name, when the craft stays in the house. */ house?: string;
  fem: boolean;
  craft: CraftKey;
  /** 0 to about 1.3. One is as good as anybody has reason to expect. */ skill: number;
  born: number;
  died?: number;
  how?: string;
  city: number;
  cul: number;
  /** Who taught them. Nobody, for those who worked it out alone. */ of?: number;
  /** How: a parent, a way of teaching of its people (its number), or nobody. */ way:
    'parent' | 'alone' | number;
  /** What only they and those they told can do. */ secrets: string[];
  /** Named pupils. */ taught: number;
  /** Masters in one line, counted from whoever began it. */ nth: number;
}
export interface Lost {
  y: number;
  what: string;
  by: string;
  craft: CraftKey;
  cul: number;
}
export interface Learning {
  masters: Master[];
  n: number;
  lost: Lost[];
  ways: Schooling[];
  /** How well the peoples of the world have each craft, on average. */ mean: Partial<
    Record<CraftKey, number>
  >;
}
export const begin = (w: World): Learning =>
  (w.learning ??= { masters: [], n: 0, lost: [], ways: [], mean: {} });
const KEEP = 700;
/** How well a people has a craft against the usual, from about -0.45 to 0.6. Nothing where the law is off. */
export const skill = (w: World, cul: number, k: CraftKey) => {
  const c = w.cultures[cul];
  return c?.crafts && w.learning
    ? ((c.crafts[k] ?? 0) - (w.learning.mean[k] ?? 0)) * num(w, 'learning.weight')
    : 0;
};
export const masterOf = (w: World, id: number) => w.learning?.masters.find(x => x.id === id);
const M = (x: Master) => `[[m${x.id}|${x.name}]]`;
const parted = (w: World) => {
  const by = new Map<number, City[]>();
  for (const c of w.cities) {
    if (!c || c.dead || c.pop < 1.5) continue;
    const k = w.cul[c.cell];
    if (!by.has(k)) by.set(k, []);
    by.get(k)!.push(c);
  }
  return by;
};
function add(w: World, c: City, craft: CraftKey, of: Master | null, way: Master['way']): Master {
  const L = begin(w);
  const cul = w.cultures[w.cul[c.cell]];
  const fem = chance(w, craft === 'weaver' || craft === 'healer' ? 0.6 : 0.4);
  const name = personName(w, w.langs, cul.lang, fem);
  const how = worthOf(w, way, craft);
  const own = gauss(w) * 0.11;
  const s = of ? of.skill * how.keeps + 0.03 + own : 0.32 + Math.abs(own) * 1.6;
  const x: Master = {
    id: ++L.n,
    name,
    house: way === 'parent' ? (of!.house ?? of!.name) : undefined,
    fem,
    craft,
    skill: clamp(s, 0.08, 1.35),
    born: w.year - 26 - rint(w, 14),
    city: c.id,
    cul: cul.id,
    of: of?.id,
    way,
    secrets: of ? of.secrets.filter(() => chance(w, how.tells)) : [],
    taught: 0,
    nth: of ? of.nth + 1 : 1,
  };
  L.masters.push(x);
  if (of) of.taught++;
  // The gifted find something new. It is theirs until they tell it.
  if (x.secrets.length < 4 && chance(w, how.fresh * (0.2 + 2 * clamp(x.skill - 0.55)))) {
    const what = secret(w, craft, cul, c.cell);
    if (!x.secrets.includes(what)) {
      x.secrets.push(what);
      x.skill = Math.min(1.4, x.skill + 0.07);
      if (x.skill > 0.95) {
        ev(
          w,
          'tech',
          chance(w, 0.12) ? 1 : 0,
          `${M(x)}, ${CRAFTS[craft].who} in ${V(c)}, knows ${what}. ${of ? `Not even ${M(of)}, who taught ${x.fem ? 'her' : 'him'}, did` : 'Nobody taught it'}`,
          c.cell,
        );
      }
    }
  }
  return x;
}
const PARENT: Worth = { keeps: 0.98, wide: 0.22, tells: 1, open: 0, fresh: 0.1 };
const ALONE: Worth = { keeps: 0, wide: 0.15, tells: 0, open: 0, fresh: 0.35 };
export const worthOf = (w: World, way: Master['way'], craft?: CraftKey): Worth =>
  way === 'parent' ? PARENT : way === 'alone' ? ALONE : worth(begin(w).ways[way - 1], craft);
/** How a people teaches. The first time anybody asks, it has to decide. */
function wayOf(w: World, c: Culture, t: City): Schooling {
  const L = begin(w);
  if (c.teaches) return L.ways[c.teaches - 1];
  const s: Schooling = {
    ...firstWay(w, c, t.cell, t.pop),
    id: L.ways.length + 1,
    name: nameOf(w, c),
    cul: c.id,
    y: w.year,
    made: 0,
  };
  L.ways.push(s);
  c.teaches = s.id;
  return s;
}
const NAMED = [
  'mother',
  'old',
  'fire',
  'star',
  'hill',
  'bridge',
  'oak',
  'river',
  'new',
  'temple',
  'grain',
  'eagle',
] as const;
const nameOf = (w: World, c: Culture) => say(w.langs, c.lang, pick(w, NAMED));
/** Every so often somebody asks why it is done like this. */
function reform(w: World, c: Culture, t: City) {
  if (!c.teaches || !chance(w, 0.007 * num(w, 'learning.reform') * (0.5 + c.tr[4]))) return;
  const L = begin(w);
  const old = L.ways[c.teaches - 1];
  const seen = w.routes.find(r => r.a === t.id || r.b === t.id);
  const other = seen && w.cultures[w.cul[w.cities[seen.a === t.id ? seen.b : seen.a].cell]];
  if (
    other?.teaches &&
    other.teaches !== c.teaches &&
    chance(w, 0.35) &&
    worth(L.ways[other.teaches - 1]).wide > worth(old).wide
  ) {
    c.teaches = other.teaches;
    const s = L.ways[c.teaches - 1];
    ev(
      w,
      'culture',
      chance(w, 0.2) ? 1 : 0,
      `The ${C(c)} see how the ${C(other)} bring up their young, and copy the ${s.name}. The old teachers call it a fashion`,
      t.cell,
    );
    return;
  }
  const x = rethink(w, c, t.cell, t.pop, old);
  if (!x) return;
  const s: Schooling = {
    ...x[0],
    id: L.ways.length + 1,
    name: nameOf(w, c),
    cul: c.id,
    y: w.year,
    from: old.id,
    changed: x[1],
    made: 0,
  };
  L.ways.push(s);
  c.teaches = s.id;
  const a = answer(x[1], s[x[1]]).say;
  ev(
    w,
    'culture',
    chance(w, 0.06) ? 1 : 0,
    `The ${C(c)} change how they teach. ${CHANGE[x[1]]} ${a}`,
    t.cell,
  );
}
const CHANGE = {
  who: 'From now on the young are taught',
  where: 'Lessons are now held',
  means: 'The young now learn',
  proof: 'To be called a master now takes',
  price: 'What a teacher may ask for it is now',
};
/** Somebody sits down with a pupil. */
function teach(w: World, x: Master) {
  let c = w.cities[x.city];
  const cul = w.cultures[w.cul[c.cell]];
  // A secret kept in a family is worth more to it than pupils.
  const own = x.house ? 0.6 : x.secrets.length ? 0.3 : 0.15;
  const s = wayOf(w, cul, c);
  const way = chance(w, own) ? 'parent' : s.id;
  const open = way === 'parent' ? 0 : worth(s).open;
  if (way !== 'parent') s.made++;
  // Pupils go home afterwards, and take it with them.
  if (chance(w, open * 0.5)) {
    const r = w.routes.filter(q => q.a === c.id || q.b === c.id);
    if (r.length) {
      const q = pick(w, r);
      const to = w.cities[q.a === c.id ? q.b : q.a];
      const there = w.cultures[w.cul[to.cell]];
      if (to && !to.dead && there && CRAFTS[x.craft].want(w, there, to.cell) > 0.1) c = to;
    }
  }
  const y = add(w, c, x.craft, x, way);
  if (y.cul !== x.cul && x.skill > 0.9 && chance(w, 0.25)) {
    ev(
      w,
      'tech',
      0,
      `${M(y)} comes home to ${V(c)} after years with ${M(x)} in ${V(w.cities[x.city])}, and the ${C(w.cultures[y.cul])} have better ${CRAFTS[x.craft].who2} from then on`,
      c.cell,
    );
  }
}
/** Whatever they knew and did not tell goes with them. */
function die(w: World, x: Master, how: string) {
  x.died = w.year;
  x.how = how;
  const L = begin(w);
  const left = L.masters.filter(q => !q.died && q.craft === x.craft);
  for (const s of x.secrets) {
    if (left.some(q => q.secrets.includes(s))) continue;
    L.lost.push({ y: w.year, what: s, by: x.name, craft: x.craft, cul: x.cul });
    if (L.lost.length > 60) L.lost.shift();
    if (x.skill > 0.85) {
      ev(
        w,
        'tech',
        x.skill > 1.15 && chance(w, 0.3) ? 1 : 0,
        `${M(x)} dies${how === END.oldAge ? '' : ` ${how}`}, and with ${x.fem ? 'her' : 'him'} goes ${s}. ${x.taught ? `${x.taught === 1 ? 'The one pupil was' : `The ${x.taught} pupils were`} never told` : 'There were no pupils'}`,
        w.cities[x.city].cell,
      );
    }
  }
}
export function learning(w: World) {
  const L = begin(w);
  const by = parted(w);
  const live = new Map<string, Master[]>();
  for (const x of L.masters) {
    if (x.died) continue;
    const c = w.cities[x.city];
    const age = w.year - x.born;
    const s = c.scars?.[c.scars.length - 1];
    if (s && s[0] === w.year && chance(w, s[1] * 0.5)) {
      const by2 = w.own[c.cell] ? w.pol[w.own[c.cell]] : null;
      const home = by2 && w.city[by2.cap] ? w.cities[w.city[by2.cap]] : null;
      // A conqueror with any sense takes the smith along with the silver.
      if (home && home.id !== c.id && /took/.test(s[2]) && x.skill > 0.6 && chance(w, 0.6)) {
        x.city = home.id;
        if (x.skill > 0.95) {
          ev(
            w,
            'war',
            0,
            `${M(x)}, ${CRAFTS[x.craft].who}, is taken from ${V(c)} to ${V(home)}, and given a better workshop than before`,
            home.cell,
          );
        }
      } else {
        die(w, x, `in ${c.name} ${s[2]}`);
        continue;
      }
    } else if (c.dead) {
      die(w, x, `with ${c.name}`);
      continue;
    } else if (age > 48 && chance(w, 0.012 + clamp((age - 50) / 260))) {
      die(w, x, END.oldAge);
      continue;
    }
    const k = `${w.cul[c.cell]}${x.craft}`;
    if (!live.has(k)) live.set(k, []);
    live.get(k)!.push(x);
  }
  for (const [id, towns] of by) {
    const c = w.cultures[id];
    if (!c || c.died) continue;
    folk(w, c, towns, live);
  }
  const all = [...by.keys()].map(k => w.cultures[k]).filter(c => c?.crafts);
  for (const k of CRAFT_KEYS) {
    L.mean[k] = all.reduce((v, c) => v + (c.crafts![k] ?? 0), 0) / Math.max(1, all.length);
  }
  if (w.year % 20 === 0 && L.masters.length > KEEP) prune(L);
}
function folk(w: World, c: Culture, towns: City[], live: Map<string, Master[]>) {
  const has: Partial<Record<CraftKey, number>> = (c.crafts ??= {});
  const room = Math.min(2, 1 + towns.length / 12);
  const big = towns.reduce((a, b) => (b.pop > a.pop ? b : a));
  reform(w, c, big);
  for (const k of CRAFT_KEYS) {
    const all = live.get(`${c.id}${k}`) ?? [];
    const craft: Craft = CRAFTS[k];
    const need = craft.tech && !know(w, big.cell, TK[craft.tech]) ? 0 : craft.want(w, c, big.cell);
    for (const x of all) {
      const age = w.year - x.born;
      const town = w.cities[x.city];
      thrive(town, craft.trade * x.skill);
      const full = all.length >= room;
      if (
        age > 38 &&
        chance(w, (full ? 0.003 : 0.17) * need * num(w, 'learning.pupils') * (x.taught ? 0.5 : 1.4))
      ) {
        teach(w, x);
      }
    }
    if (!all.length && need > 0.05 && chance(w, 0.05 * need * num(w, 'learning.alone'))) {
      const town = pick(w, towns);
      const x = add(w, town, k, null, 'alone');
      if (
        has[k] &&
        has[k]! > 0.05 &&
        w.learning!.lost.some(q => q.craft === k && q.cul === c.id) &&
        chance(w, 0.3)
      ) {
        ev(
          w,
          'tech',
          0,
          woven(w, ...beginsAgain(C(c), craft.name, M(x), V(town))),
          town.cell,
        );
      }
    }
    // What the people as a whole can do follows its masters slowly up, and quickly forgets.
    const best = all.reduce((v, x) => Math.max(v, x.skill), 0);
    const wide = all.reduce((v, x) => Math.max(v, worthOf(w, x.way).wide), 0);
    const goal = best * (0.5 + 0.5 * wide);
    const now = has[k] ?? 0;
    has[k] = now + (goal - now) * (goal > now ? 0.05 : 0.025);
  }
}
/** Forgets the dead whom nobody comes from, the least able first. */
function prune(L: Learning) {
  const keep = new Set<number>();
  const by = new Map(L.masters.map(x => [x.id, x]));
  for (const x of L.masters) {
    if (x.died) continue;
    // Of a long line, the last five.
    let q: Master | undefined = x;
    for (let k = 0; q && k < 5; k++) {
      keep.add(q.id);
      q = q.of ? by.get(q.of) : undefined;
    }
  }
  const rest = L.masters
    .filter(x => !keep.has(x.id))
    .sort((a, b) => b.skill + b.taught * 0.1 - a.skill - a.taught * 0.1 || a.id - b.id);
  for (const x of rest.slice(0, Math.max(0, KEEP - keep.size))) keep.add(x.id);
  L.masters = L.masters.filter(x => keep.has(x.id));
}
/** The best living hands of a craft in a town, or in its people. */
export function bestHand(w: World, craft: CraftKey, cul: number, least = 0): Master | null {
  let o: Master | null = null;
  for (const x of w.learning?.masters ?? []) {
    if (
      !x.died &&
      x.craft === craft &&
      w.cul[w.cities[x.city].cell] === cul &&
      x.skill >= least &&
      (!o || x.skill > o.skill)
    ) {
      o = x;
    }
  }
  return o;
}

/** Somebody a school of errands can send against a beast, and how much better they are than a farmer with a fork. */
export function sent(w: World, cul: number): { who: string; good: number } | null {
  const c = w.cultures[cul];
  const s = c?.teaches ? w.learning?.ways[c.teaches - 1] : null;
  if (!s || (s.means !== 'errands' && s.proof !== 'kill')) return null;
  const x = bestHand(w, 'fighter', cul) ?? bestHand(w, 'mage', cul);
  return x
    ? {
        who: `${personName(w, w.langs, c.lang, chance(w, 0.5))}, a pupil of ${M(x)}`,
        good: 0.12 + 0.2 * x.skill,
      }
    : null;
}
