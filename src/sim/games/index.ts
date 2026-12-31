// Games. A people with full barns and long evenings makes one up from the ground it stands on. Neighbours watch, copy it, and
// get a rule wrong, and after three hundred years the two sides cannot agree what the game was. When enough realms play the
// same one, somebody invites the others, and for a week every few years they beat each other without anybody dying of it.
import { C, P, V, ev, know, upper, woven } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { cap, personName, wordFor, type Concept } from '../language';
import { meetEvery } from '../occasions';
import { chance, hash, hash01, pick, rint, rnd, wpick } from '../rng';
import { num } from '../rules';
import { TK } from '../tech';
import type { City, Culture, Polity, Rel, World } from '../types';
import { AIMS, GROUNDS, ODD, THINGS, type AimKey, type GroundKey, type ThingKey } from './kinds';
import { heldThere, itSpreads, madeUp } from './told';

export interface Game {
  id: number;
  name: string;
  /** The two words in the name. */ gloss: [Concept, Concept];
  y: number;
  cul: number;
  ground: GroundKey;
  thing: ThingKey;
  aim: AimKey;
  /** How many on a side. 0 means everybody. */ side: number;
  /** Which rows of ODD. */ odd: number[];
  /** The game it was copied from, and what was got wrong. */ from?: number;
  bent?: string;
  /** How much each people loves it, 0 to 1. */ fans: Record<number, number>;
  died?: number;
}
export interface Meet {
  id: number;
  game: number;
  city: number;
  since: number;
  /** Years between two of them. */ every: number;
  why: string;
  held: number;
  missed: number;
  /** How often each realm has won. */ wins: Record<number, number>;
  /** The last few times, newest last. */ last: Result[];
  died?: number;
  end?: string;
}
export interface Result {
  y: number;
  who: string;
  pol: number;
  /** How many realms came. */ came: number;
  /** What it is remembered for, if anything. */ s?: string;
}
export interface Play {
  all: Game[];
  meets: Meet[];
  /** The numbers of the games each people has, so that nobody has to look through all of them. */
  known: Record<number, number[]>;
  /** A game a realm has forbidden, by realm. */ bans: Record<number, { g: number; y: number }>;
}
const EVERY = 4;
const LAW = {
  invent: 0.012,
  copy: 0.05,
  bend: 0.22,
  most: 3,
  meet: 0.05,
  /** A meeting that is not held this often in a row is over. */ missed: 3,
  ban: 0.05,
};
export const loves = (g: Game, cul: number) => g.fans[cul] ?? 0;
/** The games of a people, the best loved first. */
export const gamesOf = (w: World, cul: number): Game[] =>
  (w.play?.known[cul] ?? [])
    .map(id => w.play!.all[id - 1])
    .filter(g => !g.died && loves(g, cul) > 0.08)
    .sort((a, b) => loves(b, cul) - loves(a, cul) || a.id - b.id);

/** Two words of their own language run together, and not a name that some other game already has. */
function named(w: World, c: Culture, g: Pick<Game, 'ground' | 'thing' | 'aim'>): [string, [Concept, Concept]] {
  const heads: Concept[] = [GROUNDS[g.ground].word, THINGS[g.thing].word, AIMS[g.aim].word];
  const tails: Concept[] = [AIMS[g.aim].word, 'war', 'great', 'wind', 'king', 'stone'];
  let out: [string, [Concept, Concept]] = ['', ['war', 'great']];
  for (let k = 0; k < 8; k++) {
    const first = pick(w, heads);
    const second = pick(w, tails.slice(0, 3 + k).filter(q => q !== first));
    const name = cap((wordFor(w.langs, c.lang, first) + wordFor(w.langs, c.lang, second)).slice(0, 12));
    out = [name, [first, second]];
    if (!w.play!.all.some(q => q.name === name)) break;
  }
  return out;
}
const oddFor = (w: World, c: Culture, not: number[] = []) => {
  const all = ODD.map((_, i) => i).filter(i => !not.includes(i));
  return wpick(w, all, i => ODD[i].fit(w, c)) ?? all[0];
};
/** A people takes up a game. */
function learns(w: World, g: Game, cul: number, love: number) {
  g.fans[cul] = love;
  const list = (w.play!.known[cul] ??= []);
  if (!list.includes(g.id)) list.push(g.id);
}
function add(w: World, c: Culture, q: Pick<Game, 'ground' | 'thing' | 'aim' | 'side' | 'odd' | 'from' | 'bent'>, love: number) {
  const [name, gloss] = named(w, c, q);
  const all = w.play!.all;
  const g: Game = { ...q, id: all.length + 1, name, gloss, y: w.year, cul: c.id, fans: { [c.id]: love } };
  all.push(g);
  learns(w, g, c.id, love);
  return g;
}
/** How many play on each side: a village, a crew, or two people with a grudge. */
const sizes = (w: World, aim: AimKey) =>
  AIMS[aim].sides ? pick(w, [0, 5, 7, 9, 11, 13, 20, 40]) : pick(w, [0, 1, 1, 2]);
function invent(w: World, c: Culture) {
  const used = new Set(gamesOf(w, c.id).map(g => g.ground));
  const ground = wpick(w, Object.keys(GROUNDS) as GroundKey[], k => {
    return GROUNDS[k].fit(w, c) * (used.has(k) ? 0.1 : 1);
  });
  if (!ground) return;
  const thing = pick(w, GROUNDS[ground].things);
  const aim = pick(w, THINGS[thing].aims);
  const g = add(w, c, { ground, thing, aim, side: sizes(w, aim), odd: [oddFor(w, c)] }, 0.35);
  const news = woven(w, ...madeUp(C(c), nearCity(w, c.home), G(g), sentence(g)));
  ev(w, 'culture', c.pop > w.stats.pop * 0.12 && !w.firsts['a game'] ? 1 : 0, news, c.home);
  w.firsts['a game'] ??= w.year;
}
/** A link to a game. */
export const G = (g: Game) => `[[y${g.id}|${g.name}]]`;
/** What the game is, in one line without a full stop. */
export function sentence(g: Pick<Game, 'ground' | 'thing' | 'aim'>): string {
  const a = AIMS[g.aim];
  const with_ = g.thing === 'none' ? a.wins.replace(/, with THING,/, '') : a.wins.replace('THING', THINGS[g.thing].name);
  return `it is played ${GROUNDS[g.ground].name}, and whoever ${with_} has won`;
}
/** How a rule gets lost between two peoples, by how they came to meet and whether they understand each other. */
function misheard(w: World, c: Culture, g: Game): string[] {
  const from = w.cultures[g.cul];
  const ours = w.alive.map(id => w.pol[id]).filter(p => p.cul === c.id);
  const met = (yes: (r: Rel) => unknown) => ours.some(p => [...p.relto].some(([q, r]) => w.pol[q].cul === from.id && yes(r)));
  const fought = w.active.some(x => {
    const has = (side: number[], cul: number) => side.some(q => w.pol[q].cul === cul);
    const { a, d } = w.wars[x];
    return (has(a, c.id) && has(d, from.id)) || (has(d, c.id) && has(a, from.id));
  });
  return [
    'They had come late, and got the point of it wrong',
    ...(c.lang !== from.lang ? [`One word of the ${C(from)} means something else in their language`] : ['They were told, and thought it was a joke']),
    ...(fought ? [`It was taught by prisoners, who had their reasons to leave things out`] : []),
    ...(met(r => r.tie) ? ['A wedding guest explained it, after the wedding'] : []),
    ...(met(r => r.op < -0.3) ? [`Doing it the way the ${C(from)} do was out of the question`] : []),
    ...(c.tr[2] > 0.6 ? ['They tried it the right way once, and got bored'] : []),
    ...(c.tr[1] > 0.6 ? ['A priest looked at the rules, and took one out'] : []),
  ];
}
/** Why the thing they play with is another one. */
function swapped(w: World, c: Culture, was: ThingKey, now: ThingKey): string[] {
  return [
    'having lost the other thing',
    'which hurts more',
    ...(was === 'sack' ? ['because the grain was eaten'] : was === 'torch' ? ['since the fire'] : was === 'boat' ? ['because the boat was needed'] : []),
    ...(now === 'none' ? ['because nobody had brought the other thing'] : now === 'head' ? ['which looks like somebody they know'] : []),
    ...(c.tr[3] > 0.6 ? ['because the other thing was not allowed'] : []),
  ];
}
/** Watching is not the same as understanding. One part of the game comes out differently. */
function bend(w: World, c: Culture, g: Game): Game {
  const q = { ground: g.ground, thing: g.thing, aim: g.aim, side: g.side, odd: [...g.odd] };
  let bent = '';
  const how = rint(w, 4);
  if (how === 0 && GROUNDS[g.ground].fit(w, c) < 0.6) {
    const to = wpick(
      w,
      (Object.keys(GROUNDS) as GroundKey[]).filter(k => k !== g.ground && GROUNDS[k].things.includes(g.thing)),
      k => GROUNDS[k].fit(w, c),
    );
    if (to && GROUNDS[to].fit(w, c) > 0) {
      q.ground = to;
      bent = `They play it ${GROUNDS[to].name}, because that is what they have`;
    }
  } else if (how === 1) {
    const to = THINGS[g.thing].aims.filter(k => k !== g.aim);
    if (to.length) {
      q.aim = pick(w, to);
      q.side = sizes(w, q.aim);
      bent = pick(w, misheard(w, c, g));
    }
  } else if (how === 2) {
    const to = GROUNDS[g.ground].things.filter(k => k !== g.thing && THINGS[k].aims.includes(g.aim));
    if (to.length) {
      q.thing = pick(w, to);
      bent = `They play it with ${THINGS[q.thing].name}, ${pick(w, swapped(w, c, g.thing, q.thing))}`;
    }
  }
  if (!bent) {
    const k = oddFor(w, c, g.odd);
    q.odd = [k];
    bent = pick(w, [
      ...misheard(w, c, g),
      'They kept everything except the one rule that mattered',
      'They found one of the rules ridiculous, and put in one of their own, which is not',
    ]);
  }
  return add(w, c, { ...q, from: g.id, bent }, 0.25);
}
/** Whom a people can watch: those at the other end of its roads and ships, and whoever rules it. */
function watched(w: World, c: Culture): number[] {
  const out = new Set<number>();
  for (const r of w.routes) {
    const [a, b] = [w.cul[w.cities[r.a].cell], w.cul[w.cities[r.b].cell]];
    if (a === c.id && b !== c.id) out.add(b);
    if (b === c.id && a !== c.id) out.add(a);
  }
  const p = w.pol[w.own[c.home]];
  if (w.own[c.home] && p.cul !== c.id) out.add(p.cul);
  return [...out].filter(k => k > 0);
}
function copy(w: World, c: Culture) {
  const far = know(w, c.home, TK.radio);
  const from = far ? w.cultures.filter(q => q && !q.died && q.id !== c.id).map(q => q.id) : watched(w, c);
  if (!from.length) return;
  const other = pick(w, from);
  const g = gamesOf(w, other).find(q => loves(q, c.id) < 0.05);
  if (!g || !chance(w, loves(g, other) * (0.4 + c.tr[2]) * (GROUNDS[g.ground].fit(w, c) > 0.3 ? 1 : 0.4))) return;
  if (!far && chance(w, LAW.bend * num(w, 'games.bend'))) {
    const n = bend(w, c, g);
    ev(w, 'culture', 0, woven(w, ...itSpreads(C(c), C(w.cultures[other]), G(g), n.name === g.name ? '' : G(n), n.bent!)), c.home);
  } else learns(w, g, c.id, 0.2);
}
/** A game is loved more where there is a place for it, and less where there are three others. */
function season(w: World, c: Culture, arenas: number) {
  const mine = gamesOf(w, c.id);
  mine.forEach((g, k) => {
    const fit = clamp(GROUNDS[g.ground].fit(w, c), 0.15, 1);
    const goal = clamp(fit * (0.95 - 0.28 * k) + 0.06 * Math.min(4, arenas) + 0.15 * (hash01(g.id, c.id, 3) - 0.5));
    const v = loves(g, c.id);
    g.fans[c.id] = clamp(v + (goal - v) * 0.12);
    if (g.fans[c.id] >= 0.08) return;
    delete g.fans[c.id];
    w.play!.known[c.id] = w.play!.known[c.id].filter(id => id !== g.id);
  });
  if (mine.length < LAW.most && chance(w, LAW.invent * EVERY * (1.4 - 0.4 * mine.length) * (0.5 + c.tr[4]))) invent(w, c);
  if (mine.length < LAW.most + 1 && chance(w, LAW.copy * EVERY)) copy(w, c);
}

// ---- when many realms play the same game
/** Realms whose people love this game. */
const players = (w: World, g: Game): Polity[] =>
  [...w.alive].map(i => w.pol[i]).filter(p => loves(g, p.cul) > 0.25 && w.play!.bans[p.id]?.g !== g.id);
const atWar = (w: World, a: number, b: number) =>
  w.active.some(q => {
    const W = typeof q === 'number' ? w.wars[q] : q;
    return !!W && ((W.a.includes(a) && W.d.includes(b)) || (W.a.includes(b) && W.d.includes(a)));
  });
function found(w: World) {
  const live = w.play!.meets.filter(m => !m.died);
  if (live.length >= 4 || !chance(w, LAW.meet * num(w, 'games.meets'))) return;
  const g = wpick(
    w,
    w.play!.all.filter(q => !q.died && !live.some(m => m.game === q.id)),
    q => Object.values(q.fans).reduce((a, b) => a + b, 0),
  );
  if (!g) return;
  const all = players(w, g);
  if (all.length < 3) return;
  const host = wpick(w, all, p => (p.gold > 0 ? p.pop * (0.3 + p.ruler.dipl) : 0));
  if (!host || host.wars || !know(w, host.cap, TK.writing)) return;
  const towns = w.cities.filter(t => t && !t.dead && w.own[t.cell] === host.id && t.pop > 5);
  if (!towns.length) return;
  const t = wpick(w, towns, q => q.pop * (q.civic?.built.arena ? 6 : 1))!;
  const why = reason(w, host, t);
  const m: Meet = {
    id: w.play!.meets.length + 1,
    game: g.id,
    city: t.id,
    since: w.year,
    every: meetEvery(w, t.cell, all.map(p => p.cap)),
    why,
    held: 0,
    missed: 0,
    wins: {},
    last: [],
  };
  w.play!.meets.push(m);
  ev(
    w,
    'culture',
    2,
    `${P(host)} asks everybody who plays ${G(g)} to ${V(t)}. From now on they will meet there every ${m.every} years, because ${why}. For as long as it lasts, no one is to be killed on the roads`,
    t.cell,
  );
}
function reason(w: World, host: Polity, t: City): string {
  const war = w.wars.filter(q => q && q.to > w.year - 12 && q.to && (q.a.includes(host.id) || q.d.includes(host.id))).pop();
  const why: string[] = [`${host.ruler.name} would like to be known for something`, `the inns of ${V(t)} were empty`];
  // The end of a war is the likeliest reason, so it is in the hat twice.
  const idle = war && `the ${war.name} is over, and nobody knew what else to do with the young`;
  if (idle) why.push(idle, idle);
  if (w.religions[host.rel] && !w.religions[host.rel].folk) why.push(`the priests of [[r${host.rel}|${w.religions[host.rel].name}]] had a feast day with nothing in it`);
  return pick(w, why);
}
/** Both ways, so that each remembers it. */
function warm(w: World, a: number, b: number, by: number) {
  for (const [x, y] of [
    [a, b],
    [b, a],
  ]) {
    const r = w.pol[x].relto.get(y);
    if (!r) continue;
    r.op = clamp(r.op + by, -1, 1);
    r.gr = clamp(r.gr - by * 0.6);
  }
}
interface Day {
  w: World;
  g: Game;
  m: Meet;
  t: City;
  host: Polity;
  came: Polity[];
  win: Polity;
  who: string;
  away: Polity[];
}
/** What can happen at a meeting besides the game. Each says how likely it is on this day, and does what it says. */
const TURNS: { odds: (d: Day) => number; s: (d: Day) => string; does?: (d: Day) => void }[] = [
  {
    odds: d => (d.away.length ? 0.5 : 0),
    s: d => `${upper(P(d.away[0]))} is at war with the hosts and stays at home`,
    does: d => warm(d.w, d.host.id, d.away[0].id, -0.05),
  },
  {
    odds: d => (d.win.id !== d.host.id && d.w.unrest[d.t.cell] > 0.3 ? 0.3 : 0),
    s: d => `The crowd in ${V(d.t)} takes it badly, and by midnight the benches are on fire`,
    does: d => {
      d.w.unrest[d.t.cell] = clamp(d.w.unrest[d.t.cell] + 0.08);
      warm(d.w, d.host.id, d.win.id, -0.08);
    },
  },
  {
    odds: d => (d.win.pop < d.host.pop * 0.15 ? 0.6 : 0),
    s: d => `Nobody had thought of ${P(d.win)}, whose whole country could sit in the stands of ${V(d.t)}`,
    does: d => (d.win.legit = clamp(d.win.legit + 0.08)),
  },
  {
    odds: d => (d.win.unrest > 0.3 ? 0.25 : 0),
    s: d => `${d.who} does not go home afterwards, and asks ${P(d.host)} for a room`,
    does: d => warm(d.w, d.host.id, d.win.id, -0.1),
  },
  {
    odds: d => (Object.keys(d.w.cultures[d.win.cul].herbs ?? {}).length > 1 ? 0.12 : 0),
    s: d => `Something is found in the cup of ${d.who}. ${upper(P(d.win))} calls it a cough medicine, and keeps the prize`,
    does: d => {
      for (const p of d.came) if (p.id !== d.win.id) warm(d.w, p.id, d.win.id, -0.03);
    },
  },
  {
    odds: d => (d.g.odd.includes(3) ? 0.2 : 0.03),
    s: () => 'Two players are carried off and do not get up again. The game is changed a little, and not much',
  },
  {
    odds: d => (d.win.id === d.host.id && (d.m.wins[d.host.id] ?? 0) > 2 ? 0.3 : 0),
    s: d => `The hosts win again. The judge is from ${V(d.t)}, as every time, and says that this is a coincidence`,
    does: d => {
      for (const p of d.came) if (p.id !== d.host.id) warm(d.w, p.id, d.host.id, -0.04);
    },
  },
];
function meet(w: World, m: Meet) {
  const g = w.play!.all[m.game - 1];
  const t = w.cities[m.city];
  const stop = (end: string) => {
    m.died = w.year;
    m.end = end;
    if (m.held > 3) ev(w, 'culture', 1, `Nobody comes to ${V(t)} for ${G(g)} any more. ${upper(end)}, after ${w.year - m.since} years`, t.cell);
  };
  if (t.dead) return stop('the town is gone');
  if ((w.year - m.since) % m.every) return;
  const host = w.own[t.cell] ? w.pol[w.own[t.cell]] : null;
  const all = players(w, g);
  const away = host ? all.filter(p => p.id !== host.id && atWar(w, p.id, host.id)) : [];
  const came = all.filter(p => !away.includes(p));
  if (!host || came.length < 2 || host.gold < -host.income * 3) {
    m.missed++;
    if (m.missed >= LAW.missed) stop(!host || came.length < 2 ? 'there is hardly anybody left who plays' : 'there is no money for it');
    return;
  }
  m.missed = 0;
  m.held++;
  const cost = Math.min(host.income * 0.25, 2 + came.length * 0.4);
  host.gold -= cost;
  t.trade += cost * 0.4;
  const might = (p: Polity) => loves(g, p.cul) * (0.4 + w.cultures[p.cul].tr[0]) * (1 + Math.sqrt(p.pop) / 40) * (p.id === host.id ? 1.4 : 1);
  const win = wpick(w, came, might) ?? came[0];
  const who = personName(w, w.langs, w.cultures[win.cul].lang, chance(w, 0.45));
  const first = !m.wins[win.id];
  m.wins[win.id] = (m.wins[win.id] ?? 0) + 1;
  // A week of losing to each other does what a treaty does, a little, for a while.
  const peace = 0.02 * num(w, 'games.peace');
  for (const p of came) if (p.id !== host.id) warm(w, host.id, p.id, peace * 2);
  for (let k = 1; k < came.length; k++) warm(w, came[k - 1].id, came[k].id, peace);
  w.unrest[t.cell] = clamp(w.unrest[t.cell] - 0.05);
  win.legit = clamp(win.legit + 0.03);
  host.legit = clamp(host.legit + 0.02);
  const day: Day = { w, g, m, t, host, came, win, who, away };
  const turn = TURNS.find(q => rnd(w) < q.odds(day));
  turn?.does?.(day);
  const s = turn?.s(day);
  m.last.push({ y: w.year, who, pol: win.id, came: came.length, s });
  if (m.last.length > 12) m.last.shift();
  if (turn || first || m.held % 5 === 1) {
    ev(
      w,
      'culture',
      turn && came.length > 5 ? 1 : 0,
      `${woven(w, ...heldThere(V(t), G(g), who, P(win), came.length))}${s ? `. ${s}` : ''}`,
      t.cell,
    );
  }
}

// ---- forbidden
/** A ruler who wants one people finds that the other one meets every week to shout, and does not like what it shouts. */
function bans(w: World) {
  const { all, bans: B } = w.play!;
  for (const id of w.alive) {
    if ((w.year + id) % 10) continue;
    const p = w.pol[id];
    const old = B[id];
    if (old) {
      if (p.ruler.dipl > 0.6 || w.year - old.y > 70) {
        delete B[id];
        const g = all[old.g - 1];
        if (Object.keys(g.fans).length) ev(w, 'culture', 0, `${P(p)} allows ${G(g)} again. The field is found to be in very good order, for a field that nobody has used since year ${old.y}`, p.cap);
      }
      continue;
    }
    // Only a people with a region of its own is large enough to be noticed.
    const cul = p.regions?.map(r => w.cul[w.cities[r.city].cell]).find(k => k && k !== p.cul);
    if (!cul || w.cultures[cul]?.died) continue;
    const g = gamesOf(w, cul).find(q => loves(q, cul) > 0.4 && loves(q, p.cul) < 0.15);
    const hard = clamp(p.ruler.mart * 0.5 + p.ruler.amb * 0.5 - p.ruler.dipl * 0.4);
    if (!g || !chance(w, LAW.ban * hard * 4 * num(w, 'games.bans'))) continue;
    B[id] = { g: g.id, y: w.year };
    g.fans[cul] = clamp(g.fans[cul] + 0.2);
    let at = -1;
    for (const i of w.m.landCells) {
      if (w.own[i] !== id || w.cul[i] !== cul) continue;
      w.unrest[i] = clamp(w.unrest[i] + 0.06);
      if (at < 0 || w.pop[i] > w.pop[at]) at = i;
    }
    if (at < 0) continue;
    ev(
      w,
      'culture',
      1,
      woven(
        w,
        [
          `${p.ruler.name} of ${P(p)} forbids ${G(g)}, the game of the ${C(w.cultures[cul])}`,
          `Nobody in ${P(p)} may play ${G(g)} any more, which is the game of the ${C(w.cultures[cul])}`,
          `${P(p)} has soldiers on the field where the ${C(w.cultures[cul])} play ${G(g)}, and they are not there to play`,
        ],
        [
          ': too many people in one place, all wanting the same thing',
          '. The songs of the crowd had begun to have other names in them',
          '. The last match had ended with a flag, and it was not that of the realm',
          ', because it is loud, and in the wrong language',
        ],
        [
          '. It is played at night from now on, and has never been so popular',
          '. Children play it with a stone, and look innocent',
          '. The rules are written down for the first time, so as not to be lost',
          '. By spring there is a team in every cellar',
        ],
      ),
      at,
    );
  }
}
/** Peoples that are gone leave their games to whoever still plays them. */
function forgotten(w: World) {
  for (const g of w.play!.all) {
    if (g.died) continue;
    for (const k in g.fans) {
      if (!w.cultures[k].died) continue;
      delete g.fans[k];
      delete w.play!.known[k];
    }
    if (!Object.keys(g.fans).length) g.died = w.year;
  }
}
export function games(w: World) {
  if (!w.play) w.play = { all: [], meets: [], known: {}, bans: {} };
  const arenas = new Map<number, number>();
  for (const t of w.cities) {
    if (t && !t.dead && t.civic?.built.arena) arenas.set(w.cul[t.cell], (arenas.get(w.cul[t.cell]) ?? 0) + 1);
  }
  for (const c of w.cultures) {
    if (!c || c.died || c.pop < 20 || (w.year + c.id) % EVERY || w.langs[c.lang].real) continue;
    if (hash(w.cfg.seed, c.id, 5) % 60 < w.year - c.born) season(w, c, arenas.get(c.id) ?? 0);
  }
  found(w);
  for (const m of w.play.meets) if (!m.died) meet(w, m);
  bans(w);
  if (w.year % 25 === 0) forgotten(w);
}
