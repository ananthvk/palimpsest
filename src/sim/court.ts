// Who stands behind the throne. A realm of any size has great houses with seats in real cities, and parties that grow out
// of what the realm is: trade makes merchants, war makes captains, hunger makes a party of the poor. Each wants something
// that its own condition makes it want. They ask, are bought, marry in, plot and rebel, and the realm feels it.
import { feudEnds, marriesIn, refused, splits } from './court-told';
import { undying } from './fiction/shadow';
import { SPLITS } from './tellings';
import { hooks } from './hooks';
import { apart } from './around';
import { badgeOf, sorePoints } from './occasions';
import { chance, pick, rint, rnd, wpick } from './rng';
import { clamp } from './dmath';
import { P, V, cellsOf, ev, fresh, woven, the } from './core';
import { TK, has } from './tech';
import { B, R, RESOURCES } from './terrain';
import { cap as upperFirst, wordFor, type Concept } from './language';
import { INTRIGUE, kinName, loud, mortal, note, person, type Person } from './nobles';
import { seemingEnd } from './ends';
import { houseFalls, closeReign, crown, life, mend, monarchic, newDyn, newRuler, relOf, revolt } from './realm';
import type { City, Polity, Ruler, World } from './types';
import type { Temple } from './clergy';

export type PartyKind =
  'house' | 'merchants' | 'soldiers' | 'priests' | 'poor' | 'foreign' | 'reformers' | 'pretender';
export type WishKey =
  | 'throne'
  | 'hand'
  | 'office'
  | 'dues'
  | 'pay'
  | 'war'
  | 'peace'
  | 'rest'
  | 'land'
  | 'bread'
  | 'judges'
  | 'home'
  | 'law'
  | 'vote'
  | 'toll';
export interface Wish {
  k: WishKey;
  /** The realm it is about, if any. */ of?: number;
  /** Which office, by its place in POSTS. */ post?: number;
}
export interface Plot {
  k: 'murder' | 'coup' | 'revolt';
  y: number;
  until: number;
  why: string;
}
export interface Party {
  id: number;
  kind: PartyKind;
  name: string;
  /** A house is a line in `w.dyn`, so it can come to rule. */ dyn: number;
  cul: number;
  /** Where it has its seat, a cell with a city. */ at: number;
  head: Person;
  since: number;
  raw: number;
  /** Its share of all the weight at court, the throne included. */ power: number;
  mood: number;
  wish: Wish;
  how: string;
  /** Married into the ruling house in this year. */ kin?: number;
  /** Quiet until this year, because it was paid. */ bought?: number;
  /** The last thing done to it that it has not forgiven. */ sore?: { y: number; s: string };
  plot?: Plot;
  past: { name: string; from: number; to: number; how: string }[];
}
export interface Feud {
  a: number;
  b: number;
  y: number;
  why: string;
  dead: number;
}
export interface Court {
  next: number;
  parties: Party[];
  feuds: Feud[];
  log: [number, string][];
  /** The throne's own share of the weight. */ crown: number;
  /** When the ruler it last saw came to power. */ seen: number;
  /** The line it last saw on the throne. */ line: number;
  /** In a republic, the party that holds office. */ office?: number;
  temple: Temple;
}

/** What a court looks at before it does anything. All of it is read off the realm. */
interface Sight {
  w: World;
  p: Polity;
  c: Court;
  r: Ruler;
  towns: City[];
  /** Share of the people that is of each people and each faith. */
  peoples: Map<number, number>;
  faiths: Map<number, number>;
  knows: (t: string) => boolean;
  foe: number;
}

export const courtOf = (w: World, p: number): Court | undefined => w.courts?.[p];
export const partyName = kinName;

// Looking ------------------------------------------------------------------------------------------------------------

function townsBy(w: World): Map<number, City[]> {
  const by = new Map<number, City[]>();
  for (const t of w.cities) {
    if (!t || t.dead) continue;
    const o = w.own[t.cell];
    if (!o) continue;
    const l = by.get(o);
    if (l) l.push(t);
    else by.set(o, [t]);
  }
  for (const l of by.values()) l.sort((a, b) => b.pop - a.pop || a.id - b.id);
  return by;
}
function look(w: World, p: Polity, c: Court, towns: City[]): Sight {
  const peoples = new Map<number, number>();
  const faiths = new Map<number, number>();
  const all = p.pop + 0.01;
  for (const i of cellsOf(p.id)) {
    peoples.set(w.cul[i], (peoples.get(w.cul[i]) ?? 0) + w.pop[i] / all);
    faiths.set(w.rel[i], (faiths.get(w.rel[i]) ?? 0) + w.pop[i] / all);
  }
  let foe = 0;
  let worst = -0.1;
  for (const [q, r] of p.relto) {
    if (r.border > 0.5 && r.op < worst && !w.pol[q].died && !r.ally) {
      worst = r.op;
      foe = q;
    }
  }
  return { w, p, c, r: p.ruler, towns, peoples, faiths, knows: t => has(p.k0, p.k1, TK[t]), foe };
}
/** How much of the realm lives around a seat. */
function around(w: World, p: Polity, at: number): number {
  const m = w.m;
  let s = 0;
  for (const i of cellsOf(p.id)) {
    if (apart(m, i, at) < 26) s += w.pop[i];
  }
  return s / (p.pop + 0.01);
}
const minority = (x: Sight): [number, number] => {
  let best = 0;
  let most = 0;
  for (const [k, v] of x.peoples) {
    if (k !== x.p.cul && v > most) {
      most = v;
      best = k;
    }
  }
  return [best, most];
};
const townOf = (x: Sight, cul: number) => x.towns.find(t => x.w.cul[t.cell] === cul);

// The parties --------------------------------------------------------------------------------------------------------

/** How much weight a party has, before it is weighed against the others. Below 0.05 there is no such party. */
const WEIGHT: Record<PartyKind, (x: Sight, f?: Party) => number> = {
  house: (x, f) =>
    f
      ? around(x.w, x.p, f.at) * (1.25 - 0.7 * x.w.ctl[f.at]) +
        0.05 +
        0.1 * x.p.rot +
        (f.kin ? 0.05 : 0) +
        0.05 * f.head.amb
      : 0,
  merchants: x =>
    0.5 *
    clamp((x.p.trade * 0.3) / (x.p.income + 1)) *
    (x.knows('coinage') ? 1 : 0.5) *
    (x.knows('banking') ? 1.4 : 1),
  soldiers: x =>
    x.knows('bronze') || x.knows('riding')
      ? 0.03 +
        (x.p.wars ? 0.08 : 0) +
        0.08 * x.p.exhaust +
        0.1 * x.w.cultures[x.p.cul].tr[0] * x.p.asab +
        (x.p.gov === 'horde' ? 0.12 : 0)
      : 0,
  priests: x => {
    const f = x.w.religions[x.p.rel];
    const share = x.faiths.get(x.p.rel) ?? 0;
    return f.folk
      ? 0.09 * x.w.cultures[x.p.cul].tr[1] * share
      : share * (0.05 + 0.2 * f.hier) * (0.6 + f.zeal) + x.c.temple.land * 0.5;
  },
  poor: x =>
    (x.towns[0]?.pop ?? 0) > 12
      ? 0.55 * x.p.unrest + 0.1 * x.p.exhaust + (x.knows('enlighten') ? 0.06 : 0) - 0.07
      : 0,
  foreign: x => {
    const [k, v] = minority(x);
    return v > 0.1 && townOf(x, k) ? v * 0.6 * (x.knows('enlighten') ? 1.3 : 1) : 0;
  },
  reformers: x =>
    !x.knows('philosophy')
      ? 0
      : 0.05 +
        (x.knows('printing') ? 0.05 : 0) +
        (x.knows('enlighten') ? 0.05 : 0) +
        0.16 * x.p.rot +
        (monarchic(x.p.gov) ? 0 : -0.05),
  pretender: (x, f) =>
    f ? (0.05 + 0.2 * (1 - x.p.legit)) * Math.max(0, 1 - (x.w.year - f.since) / 90) + 0.05 * f.head.amb : 0,
};
/** Colour and thing a party goes by, from the country round the seat of the realm. */
const badge = ({ w, p }: Sight) => {
  const [colours, things] = badgeOf(w, p.cap);
  return `the ${pick(w, colours)} ${pick(w, things)}`;
};
/** Parties name themselves after a colour, a place, a good, or a word of their own. */
const own = (x: Sight, k: Concept) =>
  `the ${upperFirst(wordFor(x.w.langs, x.w.cultures[x.p.cul].lang, k))} party`;
const NAME: Record<Exclude<PartyKind, 'house' | 'pretender'>, (x: Sight, t: City) => string> = {
  merchants: (x, t) => {
    const goods: string[] = [];
    for (let i = 1; i < RESOURCES.length; i++) {
      if ((x.p.goods >> i) & 1) goods.push((x.w.m.nat?.goods ?? RESOURCES)[i]);
    }
    return pick(x.w, [
      ...(goods.length ? [`the ${pick(x.w, goods)} Circle`, `the ${pick(x.w, goods)} Table`] : []),
      `the counting houses of ${t.name}`,
      `the Exchange at ${t.name}`,
      own(x, 'market'),
    ]);
  },
  soldiers: (x, t) =>
    x.p.gov === 'horde'
      ? pick(x.w, ['the First Riders', `the tents of ${t.name}`, own(x, 'horse')])
      : pick(x.w, [
          `the captains of ${t.name}`,
          x.knows('science') ? 'the General Staff' : 'the Old Guard',
          'the wall commanders',
          own(x, 'fort'),
        ]),
  priests: (x, t) => {
    const f = x.w.religions[x.p.rel];
    return f.folk
      ? pick(x.w, [`the elders of ${t.name}`, `the keepers of ${f.god}`, own(x, 'temple')])
      : pick(x.w, [`the clergy of ${t.name}`, `the servants of ${f.god}`, own(x, 'temple')]);
  },
  poor: (x, t) =>
    pick(x.w, [
      badge(x),
      `the lower wards of ${t.name}`,
      'the Empty Bowls',
      'the Bare Hands',
      own(x, 'grain'),
    ]),
  foreign: x => `the ${x.w.cultures[minority(x)[0]].name} party`,
  reformers: (x, t) =>
    pick(x.w, [
      badge(x),
      `the reading room of ${t.name}`,
      'the Friends of the Law',
      'the Open Letter',
      own(x, 'new'),
    ]),
};
const BORN: Record<Exclude<PartyKind, 'house' | 'pretender'>, string> = {
  merchants: 'Grew rich on the roads',
  soldiers: 'Came home from the frontier with opinions',
  priests: 'Speaks for the temples',
  poor: 'Began in a queue for bread',
  foreign: 'Speaks for those who were here under other rulers',
  reformers: 'Began as people reading the same book',
};
const freeName = (c: Court, make: () => string) => {
  let s = make();
  for (let k = 0; k < 6 && c.parties.some(f => f.name === s); k++) s = make();
  return s;
};
function join(c: Court, f: Omit<Party, 'id' | 'raw' | 'power' | 'mood' | 'wish' | 'past'>): Party {
  const x: Party = {
    ...f,
    id: c.next++,
    raw: 0.1,
    power: 0.05,
    mood: 0,
    wish: { k: 'office', post: 0 },
    past: [],
  };
  c.parties.push(x);
  return x;
}
function found(x: Sight, kind: PartyKind, t: City) {
  const { w, p, c } = x;
  const cul = kind === 'foreign' ? minority(x)[0] : w.cul[t.cell];
  const head = person(w, cul);
  if (kind === 'house') {
    const name = freeName(c, () => `House of ${person(w, cul).name}`);
    const dyn = newDyn(w, cul, p.id, name.slice(9));
    join(c, {
      kind,
      name,
      dyn,
      cul,
      at: t.cell,
      head,
      since: w.year,
      how: fresh(w, [
        `Holds the land around ${V(t)}, and has for as long as the records go`,
        `Lent grain to ${V(t)} in a bad year, and was never quite paid back`,
        `Owns the walls, the mill and most of the debts of ${V(t)}`,
      ]),
    });
  } else if (kind !== 'pretender') {
    const name = freeName(c, () => NAME[kind](x, t));
    join(c, { kind, name, dyn: 0, cul, at: t.cell, head, since: w.year, how: BORN[kind] });
  }
}
/** The party of someone who thinks the throne is theirs, for a reason that is on record. */
function claim(w: World, c: Court, dyn: number, cul: number, at: number, how: string) {
  const old = c.parties.find(f => f.dyn === dyn && dyn);
  if (old) {
    old.kind = 'pretender';
    old.since = w.year;
    old.how = how;
    return old;
  }
  const line = w.dyn[dyn];
  return join(c, {
    kind: 'pretender',
    name: line.name,
    dyn,
    cul,
    at,
    head: person(w, cul, 18 + rint(w, 20)),
    since: w.year,
    how,
  });
}
const PARTY_KINDS = Object.keys(BORN) as (keyof typeof BORN)[];
function gather(x: Sight) {
  const { w, p, c, towns } = x;
  const seats = towns.filter(t => t.cell !== p.cap);
  const houses = c.parties.filter(f => f.kind === 'house');
  const want = Math.min(seats.length, p.cells > 260 ? 3 : p.cells > 60 ? 2 : 1);
  if (houses.length < want) {
    const t = seats.slice(0, 6).find(s => !c.parties.some(f => f.at === s.cell));
    if (t) found(x, 'house', t);
  }
  for (const kind of PARTY_KINDS) {
    if (c.parties.length >= INTRIGUE.parties) break;
    if (c.parties.some(f => f.kind === kind) || WEIGHT[kind](x) < 0.085) continue;
    const t = kind === 'foreign' ? townOf(x, minority(x)[0]) : towns[0];
    if (t && chance(w, 0.5)) found(x, kind, t);
  }
}
/** Weighs everyone again. Parties that nothing feeds any more go quiet and are gone. */
function weigh(x: Sight) {
  const { w, p, c, r } = x;
  for (const f of c.parties) f.raw += (WEIGHT[f.kind](x, f) - f.raw) * 0.4;
  c.parties = c.parties.filter(f => {
    if (f.kind === 'foreign' && !x.peoples.get(f.cul)) return false;
    return f.raw > 0.045 || w.year - f.since < 6;
  });
  c.parties.sort((a, b) => b.raw - a.raw || a.id - b.id);
  if (c.parties.length > INTRIGUE.parties) c.parties.length = INTRIGUE.parties;
  const throne =
    0.08 + 0.32 * p.legit + (p.gold > 0 ? 0.08 : 0) + 0.12 * r.dipl + 0.1 * p.asab + (r.great ? 0.3 : 0);
  const all = c.parties.reduce((s, f) => s + f.raw, throne);
  c.crown = throne / all;
  for (const f of c.parties) f.power = f.raw / all;
}

/** Offices worth quarrelling over, and what a realm needs before it has one. */
const POSTS: [string, (x: Sight) => boolean][] = [
  ['the keys of the granaries', () => true],
  ['the command of the palace guard', () => true],
  ['the archives', x => x.knows('writing')],
  ['the mint', x => x.knows('coinage')],
  ['the bench of judges', x => x.knows('law')],
  ['the royal stables', x => x.knows('riding') && monarchic(x.p.gov)],
  ['the harbour dues', x => x.knows('sailing') && x.towns.some(t => x.w.m.coast[t.cell] > 0)],
  ['the upkeep of the roads', x => x.knows('roads')],
  ['the border forts', x => x.knows('masonry')],
  ['the salt tax', x => ((x.p.goods >> R.Salt) & 1) > 0],
  ['the mines', x => ((x.p.goods >> R.Iron) & 1) > 0 || ((x.p.goods >> R.Copper) & 1) > 0],
  ['the ministry of railways', x => x.knows('railways')],
  ["the censor's desk", x => x.knows('printing')],
  ['the radio', x => x.knows('radio')],
];
/** Houses look for work near what they own, so two of them often look for the same work. */
const post = (x: Sight, f: Party): Wish => {
  const open = POSTS.map((_, i) => i).filter(i => POSTS[i][1](x));
  return { k: 'office', post: open[(f.at + Math.floor(x.w.year / 24)) % open.length] };
};

// Wishes ------------------------------------------------------------------------------------------------------------

/** What it says, whether it already has it, and what it does to the realm to be given it. */
interface WishRule {
  say: (w: World, f: Party, p: Polity) => string;
  /** The ruler gives in. False if there is nothing to give. */ give?: (x: Sight, f: Party) => boolean;
}
const spend = (p: Polity, years: number) => {
  if (p.gold < p.income * years) return false;
  p.gold -= p.income * years;
  return true;
};
const soothe = (x: Sight, f: Party, by: number) => {
  const m = x.w.m;
  for (const i of cellsOf(x.p.id)) {
    if (f.kind === 'foreign' ? x.w.cul[i] === f.cul : apart(m, i, f.at) < 26) {
      x.w.unrest[i] *= by;
    }
  }
  return true;
};
export const WISHES: Record<WishKey, WishRule> = {
  throne: { say: (_w, _f, p) => `to rule ${P(p)}` },
  hand: {
    say: () => 'a marriage into the ruling house',
    give: (x, f) => {
      if (x.r.kids < 1 || f.kin) return false;
      f.kin = x.w.year;
      x.p.legit = clamp(x.p.legit + 0.04);
      return true;
    },
  },
  office: {
    say: (_w, f) => POSTS[f.wish.post ?? 0][0],
    give: (x, f) => {
      f.raw += 0.04;
      x.p.rot = clamp(x.p.rot + 0.015);
      return true;
    },
  },
  dues: {
    say: (w, f) =>
      [
        'a larger share of what its land grows',
        'to keep the tolls on its own bridge',
        'its own judges for its own people',
        'the tax on salt to be asked of somebody else',
      ][(f.id + Math.floor(w.year / 25)) % 4],
    give: (x, f) => spend(x.p, 2) && soothe(x, f, 0.7),
  },
  pay: { say: () => 'the soldiers paid, in full and on time', give: x => spend(x.p, 1) },
  war: {
    say: (w, f) => `war with ${P(w.pol[f.wish.of!])}`,
    give: (x, f) => {
      const o = x.w.pol[f.wish.of!];
      const r = relOf(x.p, o.id);
      r.gr = clamp(r.gr + 0.2);
      r.op = clamp(r.op - 0.12, -1, 1);
      return true;
    },
  },
  peace: {
    say: (w, f) => `an end to the war with ${P(w.pol[f.wish.of!])}`,
    give: (x, f) => {
      for (const id of x.w.active) {
        const W = x.w.wars[id];
        if (W.a.includes(x.p.id) && W.d.includes(f.wish.of!)) W.exA += 0.15;
        else if (W.d.includes(x.p.id) && W.a.includes(f.wish.of!)) W.exD += 0.15;
      }
      return true;
    },
  },
  rest: {
    say: () => 'the army home for a few harvests',
    give: x => {
      x.p.exhaust = Math.max(0, x.p.exhaust - 0.1);
      return true;
    },
  },
  land: {
    say: () => 'more land for the temples',
    give: x => {
      x.c.temple.land = clamp(x.c.temple.land + 0.04, 0, 0.4);
      return true;
    },
  },
  bread: { say: () => 'cheap bread', give: (x, f) => spend(x.p, 2) && soothe(x, f, 0.65) },
  judges: {
    say: () => 'judges who speak its own language',
    give: (x, f) => soothe(x, f, 0.7),
  },
  home: { say: (w, f) => `${f.wish.of ? P(w.pol[f.wish.of]) : 'a realm of its own'}, free again` },
  law: {
    say: () => 'a law that binds the ruler too',
    give: x => {
      mend(x.w, x.p, 0.15);
      x.p.legit = clamp(x.p.legit + 0.03);
      return true;
    },
  },
  vote: { say: () => 'an end to crowns' },
  toll: {
    say: () => 'fewer tolls on the roads',
    give: x => {
      if (!spend(x.p, 1)) return false;
      x.p.trade *= 1.1;
      return true;
    },
  },
};
/** What a party wants follows from how things stand for it. */
function want(x: Sight, f: Party): Wish {
  const { w, p, c } = x;
  const war = w.active.map(i => w.wars[i]).find(W => W.a.includes(p.id) || W.d.includes(p.id));
  const against = war ? (war.a.includes(p.id) ? war.d[0] : war.a[0]) : 0;
  switch (f.kind) {
    case 'house':
      if (f.power > 0.17 && f.head.amb > 0.62 && p.legit < 0.75) return { k: 'throne' };
      if (monarchic(p.gov) && !f.kin && x.r.kids > 0 && f.head.wile > 0.45) return { k: 'hand' };
      return w.ctl[f.at] < 0.62 ? { k: 'dues' } : post(x, f);
    case 'merchants':
      return against && w.pol[against] && p.exhaust > 0.1 ? { k: 'peace', of: against } : { k: 'toll' };
    case 'soldiers':
      if (p.gold <= 0) return { k: 'pay' };
      if (p.exhaust > 0.35) return { k: 'rest' };
      return x.foe && !p.wars ? { k: 'war', of: x.foe } : post(x, f);
    case 'priests':
      return c.temple.land < 0.2 ? { k: 'land' } : post(x, f);
    case 'poor':
      return against && p.exhaust > 0.4 ? { k: 'peace', of: against } : { k: 'bread' };
    case 'foreign': {
      const core = w.core[f.at];
      return core && core !== p.id && w.pol[core] ? { k: 'home', of: core } : { k: 'judges' };
    }
    case 'reformers':
      return x.knows('enlighten') && monarchic(p.gov) ? { k: 'vote' } : { k: 'law' };
    case 'pretender':
      return { k: 'throne' };
  }
}
export const wishText = (w: World, f: Party, p: Polity) => WISHES[f.wish.k].say(w, f, p);
/** How a party feels drifts toward what the realm gives it reason to feel. */
function feel(x: Sight, f: Party) {
  const { w, p, c } = x;
  const hard = { throne: 0.4, home: 0.35, vote: 0.2 }[f.wish.k as string] ?? 0.12;
  const sore = f.sore ? 0.45 * Math.max(0, 1 - (w.year - f.sore.y) / 50) : 0;
  const goal =
    0.12 +
    0.55 * (p.legit - 0.5) -
    hard +
    (f.kin ? 0.3 : 0) +
    ((f.bought ?? 0) > w.year ? 0.35 : 0) +
    (c.office === f.id ? 0.4 : 0) -
    sore +
    0.25 * (f.head.loyal - 0.5) -
    (p.ruler.mad ? 0.25 : 0);
  f.mood += (clamp(goal, -1, 1) - f.mood) * 0.3;
}

// What they do ------------------------------------------------------------------------------------------------------

function tell(x: Sight, big: number, s: string, kind: 'ruler' | 'state' = 'ruler', at = x.p.cap) {
  note(x.c.log, [x.w.year, s]);
  ev(x.w, kind, loud(x.p, big), s, at);
}
const headOf = (f: Party) => `${f.head.name} of ${kinName(f)}`;
/** The last wrong done to them, told as the reason for the next one. */
const because = (w: World, f: Party) =>
  f.sore && w.year - f.sore.y < 60 ? `They have not forgotten ${f.sore.s} in ${f.sore.y}` : '';
function lead(w: World, f: Party, how: string) {
  note(f.past, { name: f.head.name, from: f.since, to: w.year, how }, 8);
  f.head = person(w, f.cul, 24 + rint(w, 18));
}
function feud(x: Sight, a: Party, b: Party, why: string) {
  if (
    a.id === b.id ||
    x.c.feuds.some(q => (q.a === a.id && q.b === b.id) || (q.a === b.id && q.b === a.id))
  ) {
    return;
  }
  note(x.c.feuds, { a: a.id, b: b.id, y: x.w.year, why, dead: 0 }, 4);
  tell(
    x,
    1,
    fresh(x.w, [
      `${headOf(b)} crosses the street in the capital of ${P(x.p)} when ${a.head.name} of ${kinName(a)} comes along it, because ${why}`,
      `${upFirst(kinName(b))} and ${kinName(a)} stop greeting each other in ${P(x.p)}, because ${why}`,
      `A feud begins in ${P(x.p)} between ${kinName(b)} and ${kinName(a)}: ${why}`,
      `${headOf(b)} swears never to eat at a table with ${kinName(a)}. The reason is on record: ${why}`,
    ]),
  );
}
const upFirst = (s: string) => (s[0]?.toUpperCase() ?? '') + s.slice(1);

/** A party is paid to be quiet. What it had wanted, or cannot forgive, stands beside the sum. */
function paidOff(x: Sight, f: Party, before?: number): string[][] {
  const { w, p } = x;
  const [who, kin, realm] = [headOf(f), kinName(f), P(p)];
  const why = [`. What they had wanted was ${wishText(w, f, p)}`, `. It is less than ${wishText(w, f, p)}, and it is taken`];
  if (f.sore) why.push(`. It is meant to cover ${f.sore.s}`, `. ${upFirst(f.sore.s)} is not mentioned, but it is in the sum`);
  if (before) why.push(`. The last such payment ran out in ${before}`);
  if (f.power > 0.25) why.push('. Hardly anybody at court could have stopped them otherwise');
  if (p.rot > 0.4) why.push('. It is written down as roof repairs, like the others');
  if (f.head.amb > 0.65) why.push(`. ${f.head.name} takes it, and will be back`);
  return [
    [
      `${x.r.name} of ${realm} pays off ${who}`,
      `${who} comes to court angry in ${realm} and leaves with a pension`,
      `${upFirst(kin)} is given silver by ${x.r.name} of ${realm}, and is quieter for it`,
      `In ${realm} the treasury buys some years of peace from ${kin}`,
    ],
    why,
  ];
}
/** How a party takes a palace depends on who they are. */
const TAKEN: Record<PartyKind, (name: string, was: string, realm: string) => string[]> = {
  soldiers: (n, was, p) => [
    `The guards of ${p} change sides at dawn. ${n} has the palace, and ${was} has a head start`,
    `${n} is asked by ${was} of ${p} why there are so many soldiers in the yard, and explains it`,
  ],
  merchants: (n, was, p) => [
    `${n} asks the guards of ${p} what they earn, and doubles it. ${was} is shown out`,
    `Every supplier of the palace of ${p} stops at the same hour. ${was} gives way by evening, and ${n} moves in`,
  ],
  priests: (n, was, p) => [
    `The bells of ${p} ring at the wrong hour, and the gates are open. ${n} takes the throne from ${was} with a prayer`,
    `${n} says in the temple that ${was} no longer rules ${p}. By evening it is so`,
  ],
  poor: (n, was, p) => [
    `The crowd before the palace of ${p} does not go home. ${was} leaves through the kitchen, and ${n} comes in through the front`,
    `${n} walks into the palace of ${p} with everybody who had been waiting outside it. ${was} is gone`,
  ],
  foreign: (n, was, p) => [
    `${n} was a guest of ${p} until this morning. ${was} is now looking for a host`,
    `Half the guards of ${p} speak the language of ${n}. ${was} learns that at dawn`,
  ],
  reformers: (n, was, p) => [
    `${n} reads a paper aloud in the council of ${p}. At the last line ${was} no longer rules, and nobody calls the guards`,
    `The council of ${p} meets without being asked to, and ${n} has the chair. ${was} is not consulted`,
  ],
  house: (n, was, p) => [
    `${was} of ${p} goes hunting and comes home to find the gates shut. ${n} rules now`,
    `${n} walks into the council of ${p} with forty cousins and walks out as its ruler. ${was} is not consulted`,
    `At a dinner in ${p} all the servants turn out to work for the guest. ${n} rises from the table as ruler, and ${was} leaves without a coat`,
  ],
  pretender: (n, was, p) => [
    `${n} had always said that the throne of ${p} was theirs. Today the guards say so too, and ${was} is out`,
    `Somebody opens the gate of ${p} at night for ${n}. ${was} is told in the morning`,
  ],
};

interface Move {
  key: string;
  odds: (x: Sight, f: Party) => number;
  act: (x: Sight, f: Party) => void;
}
const MOVES: Move[] = [
  {
    key: 'ask',
    odds: (_x, f) =>
      f.wish.k === 'throne' || f.wish.k === 'home' || f.wish.k === 'vote' ? 0 : 1.2 * f.power,
    act: ask,
  },
  {
    key: 'buy',
    // A rich and patient ruler pays, and pays for it later in offices sold.
    odds: (x, f) =>
      f.mood < 0 && x.p.gold > x.p.income * 6 && !((f.bought ?? 0) > x.w.year)
        ? 1.6 * f.power * x.r.dipl * (1.2 - f.head.loyal)
        : 0,
    act: (x, f) => {
      const { w, p } = x;
      p.gold -= p.income * 3;
      p.rot = clamp(p.rot + 0.01);
      const before = f.bought;
      f.bought = w.year + 12 + rint(w, 12);
      f.mood += 0.3;
      tell(
        x,
        0,
        woven(w, ...paidOff(x, f, before)),
      );
    },
  },
  {
    key: 'plot',
    odds: (x, f) =>
      f.plot || f.mood > -0.18 || (f.bought ?? 0) > x.w.year
        ? 0
        : INTRIGUE.plot * 5 * f.power * -f.mood * (0.3 + f.head.amb) * (1.2 - f.head.loyal),
    act: startPlot,
  },
  {
    key: 'split',
    // A party that grows past a third of the court cannot agree with itself.
    odds: (_x, f) => (f.power > 0.3 && f.kind !== 'pretender' ? 0.5 * f.power : 0),
    act: split,
  },
  {
    key: 'boundary',
    // Two houses whose lands touch will find something to disagree about.
    odds: (x, f) => (f.kind === 'house' && neighbour(x, f) ? 0.12 * (0.5 + f.head.amb) : 0),
    act: (x, f) => {
      const o = neighbour(x, f)!;
      const m = x.w.m;
      const mid = between(x, f.at, o.at);
      const b = m.biome[mid];
      const what =
        m.flux[mid] > 14
          ? 'the river crossing'
          : m.elev[mid] > 0.35
            ? 'the high pastures'
            : b === B.Forest || b === B.Taiga || b === B.Jungle
              ? 'the forest'
              : b === B.Marsh
                ? 'the marsh and its eels'
                : 'the good fields';
      const [a, z] = [V(x.w.cities[x.w.city[f.at]]), V(x.w.cities[x.w.city[o.at]])];
      feud(
        x,
        f,
        o,
        fresh(x.w, [
          `both claim ${what} between ${a} and ${z}`,
          `the boundary stones between ${a} and ${z} walk at night, and always in the same direction`,
          `both take a toll on the road from ${a} to ${z}, one at each end`,
          `the cattle of ${a} do not know where ${a} ends and ${z} begins`,
          `a grandmother of one of them was promised land near ${z}, and there is no paper`,
        ]),
      );
    },
  },
  {
    key: 'exile',
    odds: (x, f) => (f.power > 0.2 && f.mood < -0.1 ? 0.35 * x.r.amb * x.p.legit * (1 - x.r.dipl) : 0),
    act: (x, f) => banish(x, f, 'too strong for the comfort of the throne'),
  },
];
const between = (x: Sight, a: number, b: number) => {
  const m = x.w.m;
  let best = a;
  let bd = 1e9;
  for (const i of cellsOf(x.p.id)) {
    const d = apart(m, i, a) + apart(m, i, b);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
};
const neighbour = (x: Sight, f: Party) => {
  const m = x.w.m;
  return x.c.parties.find(
    o =>
      o !== f &&
      o.kind === 'house' &&
      x.w.city[o.at] &&
      x.w.city[f.at] &&
      apart(m, o.at, f.at) < 110 &&
      !x.c.feuds.some(q => (q.a === f.id && q.b === o.id) || (q.b === f.id && q.a === o.id)),
  );
};
function ask(x: Sight, f: Party) {
  const { w, p, c, r } = x;
  const what = wishText(w, f, p);
  const rule = WISHES[f.wish.k];
  const yields = 0.18 + 0.4 * r.dipl + f.power - 0.25 * r.amb;
  if (chance(w, yields) && rule.give?.(x, f)) {
    f.mood = clamp(f.mood + 0.35, -1, 1);
    if (f.sore && w.year - f.sore.y > 10) f.sore = undefined;
    tell(
      x,
      f.power > 0.2 ? 1 : 0,
      f.kin === w.year
        ? woven(w, ...marriesIn(headOf(f), kinName(f), r.name, P(p)))
        : fresh(w, [
            `${headOf(f)} asks ${r.name} of ${P(p)} for ${what}, and gets it`,
            `${r.name} of ${P(p)} gives ${kinName(f)} ${what}. It seemed cheaper than refusing`,
            `After a long dinner in ${P(p)}, the answer to ${kinName(f)} is yes: ${what}`,
          ]),
    );
    // Whoever wanted the same thing now has an enemy.
    const lost = c.parties.find(
      o =>
        o !== f &&
        (o.kind === 'house' || o.kind === 'soldiers') &&
        o.wish.k === f.wish.k &&
        (f.wish.k === 'hand' || (f.wish.k === 'office' && f.wish.post === o.wish.post)),
    );
    if (lost && chance(w, 0.7)) {
      lost.mood -= 0.2;
      feud(
        x,
        f,
        lost,
        f.wish.k === 'hand'
          ? `both had asked for a marriage with the ruling house in ${w.year}, and ${kinName(f)} got it`
          : `both had asked for ${what} in ${w.year}, and ${kinName(f)} was given ${what.endsWith('s') ? 'them' : 'it'}`,
      );
    }
    return;
  }
  f.mood = clamp(f.mood - 0.2, -1, 1);
  f.sore = { y: w.year, s: `being refused ${what}` };
  tell(
    x,
    0,
    upFirst(woven(w, ...refused(headOf(f), kinName(f), r.name, P(p), what))),
  );
}
function startPlot(x: Sight, f: Party) {
  const { w, p } = x;
  const far = f.at !== p.cap && w.dist[f.at] > 3;
  const k: Plot['k'] =
    far && (f.kind === 'foreign' || f.wish.k === 'home' || (f.kind === 'house' && w.ctl[f.at] < 0.6))
      ? 'revolt'
      : (f.kind === 'soldiers' || f.power > 0.2 || f.kind === 'pretender') && chance(w, 0.6)
        ? 'coup'
        : 'murder';
  f.plot = { k, y: w.year, until: w.year + 2 + rint(w, 6), why: because(w, f) };
  note(x.c.log, [w.year, `${headOf(f)} begins to plot against ${p.ruler.name}. ${f.plot.why}`.trim()]);
}
function banish(x: Sight, f: Party, why: string) {
  const { w, p, c, r } = x;
  const name = headOf(f);
  const old = f.head.name;
  // An exile is a present to an enemy.
  const host = x.foe && chance(w, 0.6) ? w.pol[x.foe] : null;
  lead(w, f, host ? `exiled to ${host.name}` : 'executed');
  f.raw *= 0.55;
  f.plot = undefined;
  f.mood = -0.35;
  f.sore = { y: w.year, s: `the ${host ? 'exile' : 'execution'} of ${old}` };
  p.legit = clamp(p.legit + 0.015);
  tell(
    x,
    f.power > 0.18 ? 2 : 1,
    host
      ? fresh(w, [
          `${r.name} drives ${name} out of ${P(p)}, ${why}. ${P(host)} offers a house, a pension and a map table`,
          `${name}, ${why}, leaves ${P(p)} with one trunk and is given rooms at the court of ${P(host)}`,
        ])
      : fresh(w, [
          `${r.name} of ${P(p)} has ${name} executed, ${why}. ${f.head.name} takes over, and keeps very quiet`,
          `${name} is dead by order of ${r.name} of ${P(p)}, ${why}. The family is allowed to keep the boots`,
          `The head of ${name}, ${why}, is shown to the crowd in ${V(x.towns[0])}. ${P(p)} is calm, in a way`,
        ]),
  );
  if (host) relOf(host, p.id).gr = clamp(relOf(host, p.id).gr + 0.08);
  // Someone told. Another house gains by it, and the reason for a feud is made.
  const teller = c.parties.find(o => o !== f && o.kind === 'house' && o.mood > f.mood);
  if (teller && f.kind === 'house' && chance(w, 0.5)) {
    feud(x, teller, f, `${kinName(teller)} spoke against ${old} before the throne in ${w.year}`);
  }
}
function split(x: Sight, f: Party) {
  const { w, p, c } = x;
  if (c.parties.length >= INTRIGUE.parties) {
    f.raw *= 0.7;
    return;
  }
  const t = x.towns.find(q => !c.parties.some(o => o.at === q.cell) && q.cell !== p.cap) ?? x.towns[0];
  const rival = person(w, f.cul);
  const n = join(c, {
    kind: f.kind,
    name:
      f.kind === 'house'
        ? freeName(c, () => `House of ${person(w, f.cul).name}`)
        : freeName(c, () => badge(x)),
    dyn: 0,
    cul: f.cul,
    at: t.cell,
    head: rival,
    since: w.year,
    how: `Broke away from ${kinName(f)} in ${w.year}`,
  });
  if (f.kind === 'house') n.dyn = newDyn(w, f.cul, p.id, n.name.slice(9));
  n.raw = f.raw * 0.45;
  f.raw *= 0.55;
  tell(
    x,
    1,
    upFirst(woven(w, ...splits(kinName(f), kinName(n), rival.name, f.head.name, P(p)))),
  );
  if (f.kind === 'house') feud(x, f, n, `they were one family until ${w.year}, and ${pick(w, sorePoints(w, p, t.cell, SPLITS))}`);
}

/** A leader of a party becomes a ruler, with the nature they already had. */
export function enthrone(w: World, p: Polity, f: Party): Ruler {
  const r = newRuler(w, f.head.cul, f.dyn || p.dyn, w.year - f.head.born);
  r.name = f.head.name;
  r.fem = f.head.fem;
  r.amb = f.head.amb;
  r.mart = f.head.mart;
  r.dipl = clamp(0.4 * r.dipl + 0.6 * f.head.wile);
  if (monarchic(p.gov) || p.gov === 'theocracy') {
    if (!f.dyn) f.dyn = newDyn(w, f.cul, p.id, f.head.name);
    r.dyn = f.dyn;
    w.dyn[f.dyn].to = 0;
  } else r.dyn = p.dyn;
  return r;
}
function coup(x: Sight, f: Party, why: string) {
  const { w, p, c } = x;
  const was = p.ruler.name;
  const line = p.dyn;
  const cul = p.cul;
  const name = headOf(f);
  closeReign(w, p, `overthrown by ${f.head.name}`);
  crown(w, p, enthrone(w, p, f));
  p.legit = clamp(0.3 + 0.4 * f.power);
  if (p.bond === 'union') {
    p.over = 0;
    p.bond = '';
  }
  if (!monarchic(p.gov)) c.office = f.id;
  tell(
    x,
    2,
    `${fresh(w, TAKEN[f.kind](name, was, P(p)))}${why ? `. ${why}` : ''}`,
  );
  if (monarchic(p.gov) && f.dyn !== line) {
    c.parties = c.parties.filter(q => q !== f);
    houseFalls(w, line, p.id);
    const t = x.towns[1] ?? x.towns[0];
    claim(w, c, line, cul, t.cell, `Ruled ${P(p)} until ${f.head.name} threw ${was} out in ${w.year}`);
  }
}
function runPlot(x: Sight, f: Party) {
  const { w, p } = x;
  const q = f.plot!;
  const k = p.ruler;
  if (chance(w, 0.16 * (0.5 + k.dipl) * (1.35 - f.head.wile))) {
    banish(
      x,
      f,
      q.k === 'revolt'
        ? 'caught raising an army'
        : `caught planning ${q.k === 'coup' ? 'to take the throne' : 'a murder'}`,
    );
    return;
  }
  if (w.year < q.until) return;
  f.plot = undefined;
  if (!chance(w, 0.22 + 0.9 * f.power + 0.25 * f.head.wile - 0.25 * p.legit)) {
    note(x.c.log, [w.year, `The plot of ${headOf(f)} comes to nothing. Nobody finds out`]);
    return;
  }
  if (q.k === 'coup') coup(x, f, q.why);
  else if (q.k === 'murder') {
    const was = k.name;
    // How it is entered in the list of rulers is what the realm believes.
    life(
      w,
      p,
      seemingEnd(w, p, k),
    );
    f.mood = clamp(f.mood + 0.3, -1, 1);
    tell(
      x,
      2,
      `${fresh(w, [
        `${was} of ${P(p)} is dead, and the doctors blame the weather. It was ${headOf(f)}`,
        `${headOf(f)} sends ${was} of ${P(p)} a very good wine. The funeral is well attended`,
        `${was} of ${P(p)} does not wake up. ${upFirst(kinName(f))} weeps loudest, having paid for it`,
      ])}${q.why ? `. ${q.why}` : ''}`,
    );
  } else {
    const m = w.m;
    for (const i of cellsOf(p.id)) {
      if (apart(m, i, f.at) < 26 || w.cul[i] === f.cul) {
        w.unrest[i] = clamp(w.unrest[i] + 0.06);
      }
    }
    note(x.c.log, [
      w.year,
      `${headOf(f)} raises the country around ${V(w.cities[w.city[f.at]])}. ${q.why}`.trim(),
    ]);
    if (w.unrest[f.at] > 0.42 && w.own[f.at] === p.id && chance(w, INTRIGUE.rise)) {
      revolt(w, p, cellsOf(p.id), f.at);
    }
  }
}
function feuds(x: Sight) {
  const { w, p, c } = x;
  c.feuds = c.feuds.filter(q => {
    const a = c.parties.find(f => f.id === q.a);
    const b = c.parties.find(f => f.id === q.b);
    if (!a || !b) return false;
    if (chance(w, INTRIGUE.blood * (1.4 - x.p.legit))) {
      const [k, v] = rnd(w) < 0.5 ? [a, b] : [b, a];
      const dead = v.head.name;
      q.dead++;
      v.sore = { y: w.year, s: `the murder of ${dead}` };
      lead(w, v, `killed by ${kinName(k)}`);
      for (const at of [a.at, b.at]) w.unrest[at] = clamp(w.unrest[at] + 0.12);
      const yrs = w.year - q.y;
      tell(
        x,
        1,
        fresh(w, [
          `${dead} of ${kinName(v)} is killed on the stairs in ${P(p)} by the people of ${kinName(k)}. ${yrs > 25 ? `The feud is ${yrs} years old` : `It began because ${q.why}`}`,
          `${upFirst(kinName(k))} settles one more account in ${P(p)}: ${dead} of ${kinName(v)} is dead. It is about something that happened in ${q.y}: ${q.why}`,
          `${dead} of ${kinName(v)} goes out for air in ${P(p)} and is brought back on a door. ${upFirst(kinName(k))} sends no apology. ${yrs > 25 ? `The quarrel began ${yrs} years ago, when ${q.why}` : `All this because ${q.why}`}`,
          `A duel, or something with fewer rules, leaves ${dead} of ${kinName(v)} dead in ${P(p)}. ${upFirst(kinName(k))} counts the feud at ${q.dead} dead so far`,
        ]),
      );
    } else if (w.year - q.y > 15 && chance(w, 0.035)) {
      a.sore = b.sore = undefined;
      tell(
        x,
        q.dead > 1 ? 1 : 0,
        upFirst(woven(w, ...feudEnds(kinName(a), kinName(b), P(p), w.year - q.y, q.dead))),
      );
      return false;
    }
    return true;
  });
}

// Coming, going and succession --------------------------------------------------------------------------------------

export const newTemple = (): Temple => ({ land: 0.03, grip: 0, mode: 'old' });
function open(w: World, p: Polity): Court {
  const c: Court = {
    next: 1,
    parties: [],
    feuds: [],
    log: [],
    crown: 1,
    seen: p.ruler.from,
    line: p.dyn,
    temple: newTemple(),
  };
  (w.courts ??= [])[p.id] = c;
  return c;
}
/** A seat can change hands under a party. Families go with their land, and the rest look for another room. */
function reseat(w: World, p: Polity, c: Court, towns: City[]) {
  c.parties = c.parties.filter(f => {
    const o = w.own[f.at];
    if (o === p.id && w.city[f.at]) return true;
    const to = w.pol[o];
    if (o && w.city[f.at] && !to.died && (f.kind === 'house' || f.kind === 'pretender')) {
      const d = w.courts![o];
      if (d && !d.parties.some(q => q.dyn === f.dyn)) {
        f.sore = { y: w.year, s: `the fall of ${V(w.cities[w.city[f.at]])}` };
        f.how = `Came with ${V(w.cities[w.city[f.at]])}, which ${the(p.name)} lost in ${w.year}`;
        f.kin = f.bought = f.plot = undefined;
        f.since = w.year;
        f.id = d.next++;
        if (f.kind === 'pretender') f.kind = 'house';
        d.parties.push(f);
        note(d.log, [w.year, `${upFirst(kinName(f))} is a subject of ${P(to)} now, with its city`]);
      }
      return false;
    }
    const t = f.kind === 'foreign' ? towns.find(q => w.cul[q.cell] === f.cul) : towns[0];
    if (!t || f.kind === 'house') return false;
    f.at = t.cell;
    return true;
  });
}
/** A fallen realm leaves its houses to the winner, and its ruling line a grievance. */
function bury(w: World, id: number) {
  const p = w.pol[id];
  const c = w.courts![id]!;
  delete w.courts![id];
  reseat(w, p, c, []);
  const o = w.own[p.cap];
  const d = o ? w.courts![o] : undefined;
  if (d && monarchic(p.gov) && p.peak > 30 && w.pol[o].dyn !== p.dyn && w.city[p.cap]) {
    const f = claim(w, d, p.dyn, p.cul, p.cap, `Ruled ${P(p)} until its end in ${p.died}`);
    f.sore = { y: p.died, s: `the end of ${P(p)}` };
  }
}
/** Two crowns on one head share a house: the line that lost the throne is not a claimant then. */
function newFace(x: Sight) {
  const { w, p, c } = x;
  if (c.seen === p.ruler.from) return;
  c.seen = p.ruler.from;
  c.temple.cursed = undefined;
  for (const f of c.parties) {
    f.mood *= 0.6;
    if (f.kin && w.year - f.kin > 30) f.kin = undefined;
  }
  if (c.line !== p.dyn) {
    const old = w.dyn[c.line];
    if (
      old &&
      monarchic(p.gov) &&
      p.bond !== 'union' &&
      !c.parties.some(f => f.dyn === c.line) &&
      chance(w, 0.5) &&
      x.towns.length > 1
    ) {
      claim(w, c, c.line, p.cul, x.towns[1].cell, `Its line held ${P(p)} until ${w.year}`);
    }
    c.line = p.dyn;
  }
}
function pass(w: World, c: Court) {
  for (const f of c.parties) {
    if (chance(w, 1 - (1 - mortal(w, f.head)) * (1 - mortal(w, f.head)) * (1 - mortal(w, f.head)))) {
      lead(w, f, 'died');
    }
  }
}
/** Someone who could rule next, and the true reason. `odds` is what the simulation will use if it comes to that. */
export interface Claim {
  who: string;
  why: string;
  odds: number;
  party?: number;
  pol?: number;
}
const strength = (p: Polity, f: Party) =>
  f.kind === 'pretender'
    ? f.power * (2 - p.legit)
    : f.kind === 'house'
      ? f.power * (f.kin ? 2.2 : 1)
      : f.kind === 'soldiers'
        ? f.power * 0.9
        : f.kind === 'priests' || f.kind === 'foreign'
          ? f.power * 0.25
          : 0;
export function claims(w: World, p: Polity): Claim[] {
  const c = courtOf(w, p.id);
  const out: Claim[] = [];
  const parties = c?.parties ?? [];
  if (!monarchic(p.gov)) {
    if (p.gov === 'theocracy') return [];
    const all = parties.reduce((s, f) => s + f.power, 0);
    for (const f of parties) {
      out.push({
        who: f.head.name,
        why: `${f.id === c!.office ? 'Its party holds office now' : 'Leads'} ${f.id === c!.office ? `(${kinName(f)})` : kinName(f)}`,
        odds: f.power / all,
        party: f.id,
      });
    }
    return out.sort((a, b) => b.odds - a.odds);
  }
  const kids = p.ruler.kids;
  if (kids) {
    return [
      {
        who: `A child of ${p.ruler.name}`,
        why: `There ${kids > 1 ? `are ${kids}, and that is a risk of its own` : 'is one, and no other'}`,
        odds: 1,
      },
    ];
  }
  out.push({ who: `A cousin of ${p.ruler.name}`, why: 'There is no child', odds: 0.35 });
  const ties = [...p.relto].filter(([q, r]) => r.tie && !w.pol[q].died && monarchic(w.pol[q].gov));
  const abroad = ties.length && !p.over ? 0.42 : 0;
  for (const [q] of ties.slice(0, 3)) {
    out.push({
      who: w.pol[q].ruler.name,
      why: `Rules ${P(w.pol[q])}, and the houses are married`,
      odds: abroad / ties.length,
      pol: q,
    });
  }
  const sum = parties.reduce((s, f) => s + strength(p, f), 0);
  for (const f of parties) {
    const s = strength(p, f);
    if (s) {
      out.push({
        who: f.head.name,
        why:
          f.kind === 'pretender'
            ? f.how
            : f.kin
              ? `Leads ${kinName(f)}, married into the ruling house since ${f.kin}`
              : f.kind === 'soldiers'
                ? `Leads ${kinName(f)}, and they have the weapons`
                : `Leads ${kinName(f)}`,
        odds: ((0.65 - abroad) * s) / sum,
        party: f.id,
      });
    }
  }
  return out.sort((a, b) => b.odds - a.odds).slice(0, 5);
}
/** The throne is empty and there is no child: the strongest claim at court takes it. */
/** Nobody puts somebody on a throne who may not live to sit down. */
const TOO_OLD = 0.3;
hooks.heir = (w, p) => {
  const c = courtOf(w, p.id);
  const fit = c?.parties.filter(q => mortal(w, q.head) < TOO_OLD);
  if (!c || !fit?.length) return null;
  if (!monarchic(p.gov)) {
    const f = wpick(w, fit, q => q.power);
    if (!f) return null;
    c.office = f.id;
    return enthrone(w, p, f);
  }
  const f = wpick(w, fit, q => strength(p, q));
  if (!f) return null;
  const r = enthrone(w, p, f);
  c.parties = c.parties.filter(q => q !== f);
  return r;
};
/** A land breaks away. If a great family has its seat there, it is the one that leads it out. */
hooks.lead = (w, p, n, g) => {
  const c = courtOf(w, p.id);
  if (!c) return;
  const here = new Set(g);
  const f = c.parties
    .filter(q => here.has(q.at) && (q.kind === 'house' || q.kind === 'foreign' || q.kind === 'pretender'))
    .sort((a, b) => b.power - a.power)[0];
  if (!f) return;
  c.parties = c.parties.filter(q => q !== f);
  houseFalls(w, n.dyn, n.id);
  n.ruler = enthrone(w, n, f);
  n.ruler.dyn = f.dyn ||= n.dyn;
  n.dyn = f.dyn;
  w.dyn[f.dyn].to = 0;
  note(c.log, [w.year, `${headOf(f)} leads ${P(n)} out of ${P(p)}. ${because(w, f)}`.trim()]);
};

export function courts(w: World) {
  w.courts ??= [];
  for (const key of Object.keys(w.courts)) if (w.courts[+key] && w.pol[+key].died) bury(w, +key);
  let by: Map<number, City[]> | null = null;
  for (const id of [...w.alive]) {
    const p = w.pol[id];
    if ((w.year + id) % INTRIGUE.beat || p.died || undying(w, p)) continue;
    let c = w.courts[id];
    if (!c && p.cells < INTRIGUE.least) continue;
    by ??= townsBy(w);
    const towns = by.get(id) ?? [];
    if (!towns.length || w.own[p.cap] !== id || p.cells < INTRIGUE.least * 0.6) {
      if (c && p.cells < INTRIGUE.least * 0.6) delete w.courts[id];
      continue;
    }
    c ??= open(w, p);
    reseat(w, p, c, towns);
    const x = look(w, p, c, towns);
    newFace(x);
    gather(x);
    weigh(x);
    pass(w, c);
    for (const f of c.parties) {
      f.wish = want(x, f);
      feel(x, f);
    }
    // A court that leans one way holds a throne up, or lets it slip.
    p.legit = clamp(
      p.legit + clamp(c.parties.reduce((s, f) => s + f.power * f.mood, 0) * 0.03, -0.012, 0.012),
      0.02,
    );
    feuds(x);
    const plotter = c.parties.find(f => f.plot);
    if (plotter) runPlot(x, plotter);
    else if (chance(w, INTRIGUE.stir)) {
      const all = c.parties.flatMap(f => MOVES.map(m => ({ m, f, o: m.odds(x, f) })));
      const go = wpick(w, all, q => q.o);
      if (go) go.m.act(x, go.f);
    }
  }
}
