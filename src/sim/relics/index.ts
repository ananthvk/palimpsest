// Legendary things. Once in a while a master of a craft makes the thing they will be remembered for: a sword from the
// metal of a certain mine, or from a star, with words cut into it. After that it only has to be carried. Heirs inherit it,
// winners take it, beasts lie on it, rivers and dead towns hide it, and someone digging a well finds it again. Everything
// a page says about such a thing was written down on the day it happened.
import { DIED } from '../words/endings';
import { P, V, ev, upper, fresh, idx } from '../core';
import { clamp } from '../dmath';
import { L as Line_, type Line } from '../bloodline';
import type { Lair } from '../beastmind';
import { R } from '../kinds';
import { nearCity } from '../land';
import { cap } from '../language';
import type { Master } from '../learning';
import { metalName, metalOf } from '../metals';
import { USES } from '../metals/uses';
import { say, type Idea } from '../naming';
import { thrive } from '../realm';
import { chance, pick, rint, wpick } from '../rng';
import { num } from '../rules';
import { TK, has } from '../tech';
import type { City, Culture, Polity, World } from '../types';
import { FORMS, FORM_KEYS, type Form, type FormKey } from './forms';
import { SAYINGS, type Force, type Runes, type Saying, type SayingKey } from './runes';

/** Where a thing is: with the rulers of a realm, in a family, in a town, under a beast, or nobody knows. */
export type Keep = { in: 'realm' | 'line' | 'town' | 'lair' | 'lost'; id: number };
export type Reason = 'court' | 'war' | 'beast' | 'star' | 'temple' | 'study' | 'alone';
export interface Relic {
  id: number;
  name: string;
  /** What the name means, when it is a word. */ gloss: string;
  form: FormKey;
  metal: number;
  /** Where the metal was dug or fell. */ from: number;
  gem?: number;
  y: number;
  by: number;
  maker: string;
  cul: number;
  lang: number;
  city: number;
  why: Reason;
  runes: Runes;
  /** How good it is as a thing, 0 to 1. */ good: number;
  /** How much force the words have. Nothing where words are words. */ force: number;
  keep: Keep;
  /** Since when it is where it is. */ since: number;
  /** The ruler who carries it, to notice when there is another. */ bearer?: string;
  fame: number;
  seed: number;
  /** Wars it was carried in since it last changed hands, all won. */ wars?: number;
  /** Rulers it was handed down to since then. */ heirs?: number;
  told: [number, string][];
  gone?: number;
}
export interface Hoard {
  all: Relic[];
  n: number;
}
const MOST = 90;
export const begin = (w: World): Hoard => (w.relics ??= { all: [], n: 0 });
/** The name of a thing as a link to its page. */
export const I = (x: Relic) => `[[i${x.id}|${x.name}]]`;
const live = (w: World) => (w.relics?.all ?? []).filter(x => !x.gone);
/** The things that a realm, a family, a town or a beast has. */
export const heldBy = (w: World, where: Keep['in'], id: number) =>
  live(w).filter(x => x.keep.in === where && x.keep.id === id);
const note = (w: World, x: Relic, s: string) => {
  x.told.push([w.year, upper(s)]);
  if (x.told.length > 60) x.told.splice(6, 1);
};
const move = (w: World, x: Relic, to: Keep, s: string, bearer?: string) => {
  x.keep = to;
  x.since = w.year;
  x.wars = x.heirs = 0;
  x.bearer = bearer;
  note(w, x, s);
};
const loud = (x: Relic) => (x.fame > 0.75 ? 2 : x.fame > 0.4 ? 1 : 0);
const forceOf = (x: Relic): Force | undefined => (SAYINGS[x.runes.key] as Saying).force;
const has_ = (x: Relic, f: Force) => (forceOf(x) === f ? x.force : 0);
const seat = (w: World, p: Polity) => w.city[p.cap] || 0;

/* ---- Making ---- */
const IDEAS: Record<Reason, Idea[]> = {
  court: ['king', 'sun', 'oak', 'eagle', 'old', 'gold'],
  war: ['war', 'wolf', 'storm', 'red', 'blood', 'debt', 'winter'],
  beast: ['fear', 'fire', 'night', 'hungry', 'black', 'late'],
  star: ['star', 'night', 'fall', 'sky' as Idea, 'white'].filter(x => x !== 'sky') as Idea[],
  temple: ['god', 'temple', 'moon', 'truth', 'river'],
  study: ['moon', 'smoke', 'truth', 'late', 'beyond', 'ice'],
  alone: ['wind', 'liar', 'late', 'debt', 'hill', 'storm'],
};
/** The best metal a people has for a thing, with a taste for the strange. */
function metalFor(w: World, c: Culture, f: Form): number {
  let best = -1;
  let top = USES[f.use].least * 0.6;
  for (const k in c.metal?.knows ?? {}) {
    const m = metalOf(w, +k);
    if (!m) continue;
    const v = USES[f.use].fit(m) + (+k >= 64 ? 0.35 : 0);
    if (v > top) {
      top = v;
      best = +k;
    }
  }
  // Holy things and charms can be made of whatever takes a shine, where nothing better is known.
  return best >= 0 ? best : (c.metal?.best.statue ?? c.metal?.best.blade ?? -1);
}
function reasons(w: World, c: City, p: Polity | null, m: Master): [Reason, number][] {
  const near = (w.lairs ?? []).find(q => !q.gone && p && w.own[q.cell] === p.id);
  const star = (w.metals?.made ?? []).some(
    x => x.how !== 'melted' && w.year - x.y < 60 && w.cultures[w.cul[c.cell]]?.metal?.knows[x.id],
  );
  const r = w.religions[w.rel[c.cell]];
  return [
    ['court', p && p.cap === c.cell ? 0.5 + (p.ruler.great ? 1.2 : 0) + p.legit * 0.4 : 0],
    ['war', p?.wars ? 1 : 0.15],
    ['beast', near ? 1.4 : 0],
    ['star', star ? 3 : 0],
    ['temple', r ? 0.25 + r.zeal * 0.6 : 0],
    ['study', m.craft === 'mage' ? 1 : 0.1],
    ['alone', 0.35 + (w.year - m.born > 60 ? 0.5 : 0)],
  ];
}
const SIDE: Record<Reason, keyof Form['for']> = {
  court: 'court',
  war: 'war',
  beast: 'war',
  star: 'court',
  temple: 'temple',
  study: 'study',
  alone: 'war',
};
/** A name in the maker's own language that nothing else has yet. */
function christen(w: World, lang: number, why: Reason): [string, string] {
  const used = new Set(begin(w).all.map(x => x.name));
  for (let k = 0; k < 6; k++) {
    const i = pick(w, IDEAS[why]);
    const n = cap(say(w.langs, lang, i));
    if (n.length > 2 && !used.has(n)) return [n, i];
  }
  const [a, b] = [pick(w, IDEAS[why]), pick(w, IDEAS.alone)];
  return [cap(say(w.langs, lang, a) + say(w.langs, lang, b)), `${a} and ${b}`];
}
function gemNear(w: World, p: Polity | null): number | undefined {
  if (!p) return undefined;
  for (let k = idx.start[p.id]; k < idx.start[p.id + 1]; k++) {
    if (w.res[idx.list[k]] === R.Gems) return idx.list[k];
  }
  return undefined;
}
const WHY: Record<Reason, (o: string, p: Polity | null) => string> = {
  court: (_, p) => (p ? `It was ordered by ${p.ruler.name} of ${P(p)}` : 'It was ordered by a court'),
  war: (_, p) => (p ? `${P(p)} was at war, or about to be` : 'There was a war'),
  beast: () => 'There was something in the hills that ordinary iron did not trouble',
  star: () => 'Nobody had asked for it. The metal was there, and would not let anybody sleep',
  temple: () => 'The temple paid, late and in small coins',
  study: () => 'It was made to find something out, and did',
  alone: () => 'Nobody ordered it. It was the last large thing the master made',
};
function forge(w: World, m: Master, c: City, cul: Culture, p: Polity | null) {
  const H = begin(w);
  const why = wpick(w, reasons(w, c, p, m), x => x[1])?.[0];
  if (!why) return;
  const key = wpick(
    w,
    FORM_KEYS.filter(k => FORMS[k].craft === m.craft),
    k => FORMS[k].for[SIDE[why]],
  );
  if (!key) return;
  const f: Form = FORMS[key];
  const metal = metalFor(w, cul, f);
  if (metal < 0) return;
  const stuff = metalOf(w, metal);
  const first = w.metals!.first[metal];
  const from = first?.cell ?? c.cell;
  const place = nearCity(w, from).replace(/\[\[\w+\|([^\]]*)\]\]/g, '$1');
  const [name, gloss] = christen(w, cul.lang, why);
  const gem = chance(w, 0.5) ? gemNear(w, p) : undefined;
  const texts = (Object.keys(SAYINGS) as SayingKey[]).filter(k => {
    const s: Saying = SAYINGS[k];
    if (k === 'owner') return why === 'court';
    if (k === 'star') return stuff.name.includes('iron') && metal >= 64;
    return !s.on || s.on.includes(key);
  });
  const text = pick(w, texts);
  const hum = w.m.mana ? w.m.mana[c.cell] : 0;
  const good = clamp(
    0.35 + (m.skill - 0.8) * 0.7 + USES[f.use].fit(stuff) * 0.25 + (gem !== undefined ? 0.08 : 0),
  );
  const x: Relic = {
    id: ++H.n,
    name,
    gloss,
    form: key,
    metal,
    from,
    gem,
    y: w.year,
    by: m.id,
    maker: m.name,
    cul: cul.id,
    lang: cul.lang,
    city: c.id,
    why,
    runes: { key: text, maker: m.name, place, owner: p?.ruler.name },
    good,
    force: w.m.nat?.mana
      ? clamp((0.2 + hum * 0.5 + stuff.mana * 0.6 + (stuff.holy ? 0.2 : 0)) * f.holds) *
        num(w, 'relics.words')
      : 0,
    keep: { in: 'town', id: c.id },
    since: w.year,
    fame: 0.2 + good * 0.25 + (metal >= 64 ? 0.15 : 0),
    seed: rint(w, 1e6),
    told: [],
  };
  H.all.push(x);
  note(w, x, `Made in ${V(c)} by [[m${m.id}|${m.name}]]. ${WHY[why](name, p)}`);
  if (p && (why === 'court' || why === 'war' || why === 'beast') && p.ruler.beast === undefined) {
    move(w, x, { in: 'realm', id: p.id }, `Given to ${p.ruler.name}, who ruled ${P(p)}`, p.ruler.name);
  }
  const of = metalName(w, metal);
  ev(
    w,
    'culture',
    good > 0.85 ? 2 : 1,
    fresh(w, [
      `[[m${m.id}|${m.name}]] of ${V(c)} finishes a ${f.name} of ${of}, and calls it ${I(x)}. The master ${f.last}`,
      `A ${f.name} leaves the workshop of [[m${m.id}|${m.name}]] in ${V(c)}. Its name is ${I(x)}, which means “${gloss}”. Other masters come to look, and go home and sweep their floors`,
      `[[m${m.id}|${m.name}]] spends ${2 + rint(w, 9)} years on one ${f.name} of ${of}. There are words on it. ${V(c)} knows it as ${I(x)}`,
    ]),
    c.cell,
  );
}

/** What lies lost at a place, the most famous first. */
export const lostAt = (w: World, cell: number): Relic[] =>
  (w.relics?.all ?? [])
    .filter(x => !x.gone && x.keep.in === 'lost' && x.keep.id === cell)
    .sort((a, b) => b.fame - a.fame || a.id - b.id);
/** Something lost is found, and a town keeps it. */
export function raise(w: World, x: Relic, city: number, how: string) {
  x.fame = clamp(x.fame + 0.25);
  move(w, x, { in: 'town', id: city }, how);
}

/* ---- Carrying ---- */
function lose(w: World, x: Relic, cell: number, s: string) {
  move(w, x, { in: 'lost', id: cell }, s);
}
const NEW = [
  (x: Relic, n: string) =>
    `${n} is crowned with ${I(x)} in the room, and looks at it more than at the priest`,
  (x: Relic, n: string) => `${n} takes ${I(x)} from the wall on the first day`,
  (x: Relic, n: string) => `${I(x)} passes to ${n}, who has practised in secret`,
];
/** One line for a long run of heirs. */
function handDown(w: World, x: Relic, to: string) {
  x.heirs = (x.heirs ?? 0) + 1;
  const at = x.told.findIndex(t => t[0] >= x.since && /^(Went to|Handed down) /.test(t[1]));
  if (at >= 0) x.told.splice(at, 1);
  note(
    w,
    x,
    x.heirs > 1 ? `Handed down through ${x.heirs} rulers. The last to take it up was ${to}` : `Went to ${to}`,
  );
}
/** Ruling hands. What a ruler does with a thing in their hand is done by the thing as well. */
function withRealm(w: World, x: Relic) {
  const p = w.pol[x.keep.id];
  const f: Form = FORMS[x.form];
  const home = seat(w, p);
  if (p.died || !home) {
    const o = w.own[p.cap];
    const q = o ? w.pol[o] : null;
    if (q && !q.died && q.ruler.beast === undefined && chance(w, 0.7)) {
      move(
        w,
        x,
        { in: 'realm', id: q.id },
        `${P(p)} was gone. ${P(q)} had it from the treasury`,
        q.ruler.name,
      );
      return ev(
        w,
        'war',
        loud(x),
        `${P(q)} finds ${I(x)} in the empty palace of ${P(p)}. Somebody had hidden it in the flour`,
        q.cap,
      );
    }
    return lose(w, x, p.cap, `Not seen again after the end of ${P(p)}`);
  }
  if (x.bearer !== p.ruler.name) {
    const past = p.reigns[p.reigns.length - 1];
    const before = x.bearer;
    x.bearer = p.ruler.name;
    if (f.fight > 0.5 && past?.name === before && DIED.battle.test(past?.how ?? '')) {
      x.fame = clamp(x.fame + 0.08);
      if (chance(w, 0.45)) {
        lose(w, x, p.cap, `Lost on the field where ${before} fell`);
        return ev(w, 'war', loud(x), `${before} is brought home from the battle. ${I(x)} is not`, p.cap);
      }
    }
    handDown(w, x, p.ruler.name);
    if (x.fame > 0.55 && chance(w, 0.2)) {
      ev(w, 'ruler', 0, `${pick(w, NEW)(x, `${p.ruler.name} of ${P(p)}`)}`, p.cap);
    }
  }
  p.legit += (1 - p.legit) * 0.012 * f.crown * (0.4 + x.fame) * num(w, 'relics.weight');
  const calm = has_(x, 'calm') * 0.02;
  if (calm) w.unrest[p.cap] *= 1 - calm * 4;
  if (has_(x, 'curse') && x.told.some(t => /took it/.test(t[1]) && t[0] === x.since)) {
    p.legit *= 1 - 0.012 * x.force;
    if (chance(w, 0.012)) {
      ev(
        w,
        'state',
        loud(x),
        `${P(p)} has had nothing but trouble since it took ${I(x)}. The words on it say as much, now that somebody has read them`,
        p.cap,
      );
    }
  }
  if (has_(x, 'home') && x.city !== home && !w.cities[x.city].dead && chance(w, 0.006 * x.force)) {
    const t = w.cities[x.city];
    move(
      w,
      x,
      { in: 'town', id: t.id },
      `Was gone from the treasury of ${P(p)}, and found in ${V(t)}, where it was made`,
    );
    return ev(
      w,
      'culture',
      loud(x),
      `${I(x)} is not in its case. A week later it lies on a workbench in ${V(t)}, where it was made ${w.year - x.y} years ago. The locks were never opened`,
      t.cell,
    );
  }
  if (p.gold < -5 && chance(w, 0.03)) {
    const rich = w.alive
      .map(i => w.pol[i])
      .filter(q => q !== p && q.gold > 40 && q.ruler.beast === undefined);
    const q = rich.sort((a, b) => b.gold - a.gold || a.id - b.id)[0];
    if (q) {
      const price = Math.min(q.gold * 0.3, 20 + x.fame * 60);
      q.gold -= price;
      p.gold += price;
      p.legit *= 0.94;
      move(
        w,
        x,
        { in: 'realm', id: q.id },
        `Sold by ${P(p)}, which was out of money, to ${P(q)}`,
        q.ruler.name,
      );
      ev(
        w,
        'trade',
        loud(x),
        `${P(p)} is out of money, and sells ${I(x)} to ${P(q)}. The bill of sale calls it “one ${f.name}, used”`,
        p.cap,
      );
    }
  }
  // Behind glass, when nobody fights with such things any more.
  if (has(p.k0, p.k1, TK.science) && chance(w, 0.01)) {
    move(w, x, { in: 'town', id: home }, `Put behind glass in ${V(w.cities[home])}`);
    ev(
      w,
      'culture',
      loud(x),
      `${P(p)} gives ${I(x)} to a museum in ${V(w.cities[home])}. ${FORMS[x.form].fight > 0.7 ? 'School classes are told how sharp it is, and one child always checks' : 'The label is wrong by a hundred years, and nobody dares to say so'}`,
      p.cap,
    );
  }
}
function withTown(w: World, x: Relic) {
  const c = w.cities[x.keep.id];
  if (c.dead) return lose(w, x, c.cell, `Left behind when ${c.name} was given up`);
  const o = w.own[c.cell];
  const s = c.scars?.[c.scars.length - 1];
  const p = o ? w.pol[o] : null;
  if (
    s &&
    s[0] === w.year &&
    s[1] > 0.1 &&
    p &&
    !p.died &&
    p.ruler.beast === undefined &&
    seat(w, p) !== c.id &&
    chance(w, 0.5)
  ) {
    move(w, x, { in: 'realm', id: p.id }, `${p.ruler.name} of ${P(p)} took it from ${V(c)}`, p.ruler.name);
    return ev(
      w,
      'war',
      loud(x),
      `${P(p)} takes ${I(x)} from ${V(c)}. The people of the town can describe every scratch on it, and will, for generations`,
      c.cell,
    );
  }
  if (
    p &&
    !p.died &&
    p.ruler.beast === undefined &&
    !has(p.k0, p.k1, TK.science) &&
    chance(w, 0.004 * (0.5 + x.fame))
  ) {
    move(w, x, { in: 'realm', id: p.id }, `${V(c)} gave it to ${p.ruler.name} of ${P(p)}`, p.ruler.name);
    return;
  }
  const luck = has_(x, 'luck');
  if (luck) thrive(c, 0.004 * luck);
}
function withLine(w: World, x: Relic) {
  const h = w.bloods?.[x.keep.id - 1];
  if (!h || h.died) {
    const at = h && w.cities[h.city] && !w.cities[h.city].dead ? h.city : x.city;
    if (w.cities[at].dead) {
      return lose(w, x, w.cities[at].cell, 'The family died out, and nobody asked what was in the chest');
    }
    return move(w, x, { in: 'town', id: at }, `The last of the family left it to ${V(w.cities[at])}`);
  }
  if (h.dyn === undefined) return;
  const p = w.alive.map(i => w.pol[i]).find(q => q.dyn === h.dyn);
  if (p) {
    move(w, x, { in: 'realm', id: p.id }, `Came to the throne of ${P(p)} with the ${Line_(h)}`, p.ruler.name);
  }
}
function withLair(w: World, x: Relic) {
  const q = (w.lairs ?? []).find(l => l.id === x.keep.id);
  if (!q || q.gone) {
    lose(w, x, q?.cell ?? w.cities[x.city].cell, `Left in the empty lair of ${q?.name ?? 'a beast'}`);
  }
}
const FINDERS = [
  'someone digging a well',
  'a child looking for a goat',
  'a ploughman, with the plough',
  'two brothers who were digging for something else',
  'a fisherman, who threw it back once',
  'a woman planting beans',
];
function whileLost(w: World, x: Relic) {
  const i = x.keep.id;
  const long = w.year - x.since;
  if (long < 15) return;
  // Earth keeps things and gives them back where people dig.
  if (!w.m.land[i] || w.pop[i] < 0.5) return;
  if (!chance(w, 0.006 * clamp(0.3 + w.pop[i] / 12))) return;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const who = pick(w, FINDERS);
  x.fame = clamp(x.fame + 0.1);
  const near = nearCity(w, i);
  const heir = (w.bloods ?? []).find(
    (h: Line) => !h.died && h.dyn === undefined && w.cul[w.cities[h.city]?.cell] === w.cul[i],
  );
  if (heir && chance(w, 0.35)) {
    move(
      w,
      x,
      { in: 'line', id: heir.id },
      `Found near ${near} by ${who}, and claimed by the ${Line_(heir)}`,
    );
  } else if (p && !p.died && p.ruler.beast === undefined) {
    p.legit = clamp(p.legit + 0.1 * x.fame);
    move(
      w,
      x,
      { in: 'realm', id: p.id },
      `Found near ${near} by ${who}, and brought to ${p.ruler.name} of ${P(p)}`,
      p.ruler.name,
    );
  } else {
    const t = w.cities.find(c => c && !c.dead && w.cul[c.cell] === w.cul[i]);
    if (!t) return;
    move(w, x, { in: 'town', id: t.id }, `Found near ${near} by ${who}`);
  }
  ev(
    w,
    'culture',
    Math.max(1, loud(x)),
    fresh(w, [
      `Near ${near}, ${who} finds a ${FORMS[x.form].name} with words on it. It takes a year until somebody says it aloud: this is ${I(x)}, lost ${long} years ago`,
      `${I(x)} is found, ${long} years after it was last seen, by ${who} near ${near}. It needs cleaning, and then it does not look old at all`,
    ]),
    i,
  );
}
const HELD: Record<Keep['in'], (w: World, x: Relic) => void> = {
  realm: withRealm,
  town: withTown,
  line: withLine,
  lair: withLair,
  lost: whileLost,
};

/* ---- What others tell this file ---- */
/** How much the best thing in the hands of a realm helps whoever goes out to fight with it. */
export function inHand(w: World, p: Polity): { x: Relic; good: number } | null {
  let o: { x: Relic; good: number } | null = null;
  for (const x of w.relics?.all ?? []) {
    if (x.gone || x.keep.in !== 'realm' || x.keep.id !== p.id) continue;
    const good =
      FORMS[x.form].fight *
      (0.12 * x.good + 0.22 * Math.max(has_(x, 'edge'), has_(x, 'ward') * 0.6)) *
      num(w, 'relics.weight');
    if (good > 0.02 && (!o || good > o.good)) o = { x, good };
  }
  return o;
}
/** A beast is dead. What was in the hand is remembered, and what lay in the hoard is out again. */
export function slain(w: World, q: Lair, p: Polity, who: string) {
  const hand = inHand(w, p);
  if (hand) {
    note(w, hand.x, `Killed [[b${q.id}|${q.name}]] in the hand of ${who}`);
    hand.x.fame = clamp(hand.x.fame + 0.35);
  }
  for (const x of heldBy(w, 'lair', q.id)) {
    x.fame = clamp(x.fame + 0.2);
    move(
      w,
      x,
      { in: 'realm', id: p.id },
      `Taken out of the hoard of [[b${q.id}|${q.name}]] by ${who}`,
      p.ruler.name,
    );
    ev(
      w,
      'culture',
      Math.max(1, loud(x)),
      `Under the gold of [[b${q.id}|${q.name}]] lies ${I(x)}. It had been there for ${w.year - x.told[Math.max(0, x.told.length - 2)][0]} years`,
      q.cell,
    );
  }
}
/** A hunt went wrong, and what was carried stays where it fell. */
export function swallowed(w: World, q: Lair, p: Polity) {
  const hand = inHand(w, p);
  if (!hand || !chance(w, 0.5)) return;
  move(w, hand.x, { in: 'lair', id: q.id }, `Lost to [[b${q.id}|${q.name}]] when the army of ${P(p)} ran`);
  ev(
    w,
    'nature',
    loud(hand.x),
    `${I(hand.x)} stays behind in the lair of [[b${q.id}|${q.name}]]. It lies down on it, as it does on everything that shines`,
    q.cell,
  );
}
/** A war is over. The winner remembers what the loser was proud of. */
export function spoils(w: World, won: Polity, lost: Polity, name: string) {
  const mine = inHand(w, won);
  if (mine) {
    // One line for a long run of wars, or the page would be a list of them.
    const n = (mine.x.wars = (mine.x.wars ?? 0) + 1);
    const at = mine.x.told.findIndex(t => t[0] >= mine.x.since && /^Carried in /.test(t[1]));
    if (n > 1 && at >= 0) mine.x.told.splice(at, 1);
    note(
      w,
      mine.x,
      n > 1
        ? `Carried in ${n} wars, all of them won. The last was ${name}`
        : `Carried in ${name}, which was won`,
    );
    mine.x.fame = clamp(mine.x.fame + 0.1);
  }
  if (lost.died || won.died || won.ruler.beast !== undefined) return;
  const x = heldBy(w, 'realm', lost.id).sort((a, b) => b.fame - a.fame || a.id - b.id)[0];
  if (!x || !chance(w, 0.2 + 0.3 * x.fame)) return;
  move(
    w,
    x,
    { in: 'realm', id: won.id },
    `${P(won)} took it from ${P(lost)} at the end of ${name}`,
    won.ruler.name,
  );
  ev(
    w,
    'war',
    Math.max(1, loud(x)),
    fresh(w, [
      `The peace has eleven articles. The ninth says that ${P(lost)} hands over ${I(x)}, and it is the only one anybody in ${P(lost)} can quote`,
      `${P(won)} carries ${I(x)} home from ${P(lost)}. Along the road people come out to look, and take their hats off to it and not to the riders`,
    ]),
    won.cap,
  );
}
/** One year of making and carrying. */
export function relics(w: World) {
  const H = begin(w);
  if (H.all.length < MOST) {
    for (const m of w.learning?.masters ?? []) {
      if (m.died || m.skill < 0.75 || (m.craft !== 'smith' && m.craft !== 'mage')) continue;
      const c = w.cities[m.city];
      const cul = w.cultures[w.cul[c.cell]];
      if (c.dead || !cul?.metal) continue;
      if (!chance(w, 0.014 * (m.skill - 0.6) * num(w, 'relics.made')) || H.all.some(x => x.by === m.id)) {
        continue;
      }
      const o = w.own[c.cell];
      forge(w, m, c, cul, o ? w.pol[o] : null);
    }
  }
  for (const x of H.all) {
    if (x.gone) continue;
    HELD[x.keep.in](w, x);
    // A thing nobody talks about is a thing.
    if (x.fame > 0.25) x.fame *= 0.9985;
  }
  if (H.all.length >= MOST) {
    // Room for the new ones: whatever has been lost longest and was known least is forgotten for good.
    const old = H.all
      .filter(x => x.keep.in === 'lost' && w.year - x.since > 200)
      .sort((a, b) => a.fame - b.fame || a.id - b.id)[0];
    if (old) H.all = H.all.filter(x => x !== old);
  }
}
