// Those who watch the sky. Every people has stories in the stars. Towns with writing keep lists, lists become astrology,
// and long lists become astronomy, which foretells eclipses, steers ships and mends calendars. What is seen is real and
// comes from sky.ts. What it means is up to the people, and what they do about it can move a crown, a creed or a war.
import {
  CALENDAR,
  calendarOf,
  countAt,
  layoutOf,
  nameOfCalendar,
  newCalendar,
  realmOf,
  type Calendar,
} from './calendar';
import { C, F, P, V, addRel, cellsOf, ev, fresh, know as knows } from './core';
import { clamp } from './dmath';
import { FIGURES, addFigure, borrowFigure, firstLore, inheritLore, signAt, type Fig } from './figures';
import { invent, nearCity } from './land';
import { personName } from './language';
import { closeReign, crown, monarchic, newDyn, newRuler } from './realm';
import { chance, hash, pick, type HasRng } from './rng';
import { heavensOf, shaded, sightsIn, visit, type Heavens, type Shadow, type Sight } from './sky';
import { TK } from './tech';
import type { City, Culture, Polity, World } from './types';
import { peace, war } from './war';

/** What learning about the sky makes possible, and how strongly signs are felt. */
export const WATCH = {
  /** Learning at which a people names the wandering stars and reads fates in them. */ astrology: 1,
  /** Learning at which an eclipse can be worked out before it comes. */ foretell: 2.3,
  /** Learning at which someone asks what goes round what. */ sun: 4.2,
  /** How fast learning follows what a town could know, each year. */ pace: 0.007,
  /** How strongly signs push on rulers. 0 makes the sky only pretty. */ fear: 1,
  /** Years between sky events in the chronicle, so that it stays a chronicle of people. */ quiet: 7,
};
export interface Post {
  city: number;
  cul: number;
  y: number;
  gone: number;
}
export interface Watch {
  cals: Calendar[];
  posts: Post[];
  /** What was seen, by whom, and what they made of it. The latest sixty. */ seen: {
    y: number;
    kind: Sight['kind'];
    cul: number;
    s: string;
  }[];
  /** Year of the last sky event that made the chronicle. */ last: number;
  /** Returning comets that someone has recognised, and when. */ known: Record<number, number>;
}
const first = (w: World, k: string) => {
  if (w.firsts[k]) return false;
  w.firsts[k] = w.year;
  return true;
};
const living = (w: World) => w.cultures.filter(c => c && !c.died);

export function heavens(w: World) {
  const x = (w.heavens ??= { cals: [], posts: [], seen: [], last: 0, known: {} });
  // Its own dice, so that looking at the sky does not disturb the rest of the world more than it must.
  const g = { rng: hash(w.cfg.seed, w.year, 4747) | 0 };
  const h = heavensOf(w.cfg);
  const all = living(w);
  for (const c of all) if (!c.stars) welcome(w, c, g);
  if (w.year % 5 === 0) learning(w, x, h, all, g);
  memory(w, g);
  for (const s of sightsIn(h, w.cfg.seed, w.year)) {
    if (s.kind === 'eclipse') darkness(w, x, s, g);
    else wonder(w, x, h, s, g);
  }
  calendars(w, x, h, all, g);
}

// ---- figures
/** A new people brings its mother's sky with it. A first people makes its own. */
function welcome(w: World, c: Culture, g: HasRng) {
  const from = c.parents.map(p => w.cultures[p]).filter(p => p?.stars);
  if (!from.length) {
    firstLore(w, c, g);
    c.cal = newCalendar(w, c, g, false).id;
    return;
  }
  inheritLore(w, c, from, g);
  c.cal = from[0].cal;
}
/** What a ruler leaves in the sky, and what is said about it. */
const KEEPSAKES: [string, string][] = [
  ['Spear', 'It points at whatever @ had not conquered yet'],
  ['Empty Chair', 'Nobody else may sit in it. The moon sometimes does, and is forgiven'],
  ['Ring', 'It was not on the hand of @ at the burial. Here it is'],
  ['Last Ride', 'It is a little further west every hour, as it should be'],
  ['Watchfire', 'Old soldiers of @ say that they can smell what is cooking'],
  ['Dog', 'It waits by the door. Nobody has had the heart to tell it'],
  ['Boots', '@ was buried barefoot, so that the feet might rest'],
  ['Long Table', 'One place is free, and every heir is shown it on the night before the crowning'],
  ['Cup', 'It is still half full. @ left in a hurry'],
  ['Laugh', 'It is the only figure that is taught by doing an impression of it'],
];
/** Great deaths and great losses are put where everyone can see them. */
function memory(w: World, g: HasRng) {
  for (const id of w.alive) {
    const p = w.pol[id];
    const r = p.reigns[p.reigns.length - 1];
    if (!r || r.to !== w.year || !r.crown) continue;
    const long = r.to - r.from;
    const great = r.ep === 'the Great';
    if (!(great ? chance(g, 0.7) : long > 44 && p.cells > 45 && chance(g, 0.4))) continue;
    const c = w.cultures[p.cul];
    makeRoom(c, g, 'ruler');
    const [what, tale] = pick(
      g,
      KEEPSAKES.filter(k => !c.stars?.figs.some(f => f.g.endsWith(`'s ${k[0]}`))),
    );
    const f = addFigure(w, c, g, {
      k: 'ruler',
      g: `${r.name}'s ${what}`,
      tale: tale.replace('@', r.name),
      why: `Drawn after the death of ${r.name}, who ruled ${P(p)} for ${long} years`,
    });
    if (f) {
      ev(
        w,
        'culture',
        great ? 1 : 0,
        fresh(w, [
          `The ${C(c)} find ${f.g} in the stars, in the year ${r.name} of ${P(p)} is buried`,
          `Mourners of ${r.name} of ${P(p)} look up, and agree on a shape. The ${C(c)} call it ${f.g}`,
          `A new figure is taught to children of the ${C(c)}: ${f.g}. ${r.name} of ${P(p)} has been dead for a month`,
        ]),
        p.cap,
      );
    }
  }
  for (const t of w.cities) {
    if (!t || t.dead !== w.year || t.peak < 25) continue;
    const c = w.cultures[t.cul ?? 0];
    if (!c || c.died || !c.stars || !chance(g, 0.5)) continue;
    makeRoom(c, g, 'town');
    addFigure(w, c, g, {
      k: 'town',
      g: `the Smoke of ${t.name}`,
      tale: `${t.name} is empty now. In the sky its chimneys are still lit`,
      why: `Named when ${V(t)} was left empty`,
    });
  }
}
/** A sky has room for a few memories of each kind. The oldest gives way, and is forgotten. */
function makeRoom(c: Culture, g: HasRng, kind: Fig['k']) {
  const a = c.stars?.figs;
  if (!a) return;
  const same = a.filter(f => f.k === kind);
  const most = kind === 'ruler' ? 3 : 2;
  if (same.length >= most) a.splice(a.indexOf(same[0]), 1);
  else if (a.length >= FIGURES.most) {
    const plain = a.filter(f => !f.why);
    if (plain.length) a.splice(a.indexOf(pick(g, plain)), 1);
  }
}

// ---- learning
/** Found once a year and never saved. */
let seen: { w: World | null; y: number; at: Map<number, City> } = { w: null, y: -1, at: new Map() };
/** The greatest living town of each people. */
function seats(w: World): Map<number, City> {
  if (seen.w === w && seen.y === w.year) return seen.at;
  const o = new Map<number, City>();
  for (const t of w.cities) {
    if (!t || t.dead) continue;
    const c = w.cul[t.cell];
    const b = o.get(c);
    if (!b || t.pop > b.pop) o.set(c, t);
  }
  seen = { w, y: w.year, at: o };
  return o;
}
function within(w: World, i: number): number {
  let k = 0.4;
  if (knows(w, i, TK.writing)) k = 1.6;
  if (knows(w, i, TK.math)) k = 2.8;
  if (knows(w, i, TK.universities)) k = 3.5;
  if (knows(w, i, TK.science)) k = 4.8;
  if (knows(w, i, TK.electric)) k = 5.4;
  if (knows(w, i, TK.computers)) k = 6;
  return k + (knows(w, i, TK.sight) ? 0.25 : 0);
}
function learning(w: World, x: Watch, h: Heavens, all: Culture[], g: HasRng) {
  const seat = seats(w);
  for (const q of x.posts) if (!q.gone && w.cities[q.city].dead) q.gone = w.cities[q.city].dead;
  for (const c of all) {
    const l = c.stars!;
    const t = seat.get(c.id);
    if (!t || c.still) {
      l.know *= 0.995;
      continue;
    }
    const posts = x.posts.filter(q => !q.gone && w.cul[w.cities[q.city].cell] === c.id).length;
    const goal = within(w, t.cell);
    const pace = 5 * WATCH.pace * (0.6 + 0.4 * c.tr[1] + 0.6 * c.tr[4]) * (1 + Math.min(3, posts));
    const was = l.know;
    l.know += (goal - l.know) * (goal > l.know ? pace : 0.01);
    if (was < WATCH.astrology && l.know >= WATCH.astrology) astrologers(w, h, c, t, g);
    if (l.know > 1.8) build(w, x, c, t, posts, g);
    if (l.know > WATCH.sun && !l.sun && l.told && chance(g, 0.12)) argue(w, c, t, g);
    if (posts && l.know > WATCH.foretell) steer(w, c, t);
    if (l.figs.length < FIGURES.most && chance(g, 0.05)) addFigure(w, c, g);
  }
  // Stories travel with goods.
  if (w.routes.length) {
    const r = pick(g, w.routes);
    const a = w.cultures[w.cul[w.cities[r.a]?.cell ?? 0]];
    const b = w.cultures[w.cul[w.cities[r.b]?.cell ?? 0]];
    if (a && b && a !== b && chance(g, 0.3)) borrowFigure(w, b, a, g);
  }
}
function astrologers(w: World, h: Heavens, c: Culture, t: City, g: HasRng) {
  const n = h.wanderers.length;
  const one = first(w, 'astrology');
  const a = personName(g, w.langs, c.lang, chance(g, 0.5));
  ev(
    w,
    'culture',
    one ? 2 : 0,
    one
      ? `In ${V(t)} the priests of the ${C(c)} write down where the ${n} wandering stars stand each night, and what happened next day. It is the first list of its kind, and nobody asks yet whether the two have anything to do with each other`
      : fresh(w, [
          `${a} of ${V(t)} tells fortunes from the ${n} wandering stars, and is asked back`,
          `The ${C(c)} begin to name children by the stars of the night. ${a} of ${V(t)} keeps the list`,
          `Nobody in ${V(t)} marries now before ${a} has looked up`,
        ]),
    t.cell,
  );
}
function build(w: World, x: Watch, c: Culture, t: City, posts: number, g: HasRng) {
  const p = w.own[t.cell] ? w.pol[w.own[t.cell]] : null;
  if (posts > 1 || !p || p.gold < 25 || t.pop < 18 || x.posts.some(q => !q.gone && q.city === t.id)) return;
  if (!chance(g, 0.045 * (0.5 + c.tr[4]))) return;
  p.gold -= 15;
  x.posts.push({ city: t.id, cul: c.id, y: w.year, gone: 0 });
  const one = first(w, 'observatory');
  const wall = knows(w, t.cell, TK.science);
  ev(
    w,
    'culture',
    one ? 2 : p.cells > 80 ? 1 : 0,
    fresh(w, [
      `${P(p)} builds a house for watching the sky in ${V(t)}. ${wall ? 'It has a long tube of glass and a cold chair' : 'It has thick walls, no roof, and a man who must not fall asleep'}`,
      `A tower goes up in ${V(t)} with nothing in it but a slit in the wall. The stars pass by, and are written down`,
      `${P(p)} pays people in ${V(t)} to stay up all night. The neighbours suspect there is more to it. There is not`,
      `The tallest roof in ${V(t)} is given to the astronomers of the ${C(c)}, who complain about the lamps below`,
    ]) + (one ? '. No people had such a place before' : ''),
    t.cell,
  );
}
/** Whoever knows the stars finds the way back to port. */
function steer(w: World, c: Culture, t: City) {
  const p = w.own[t.cell] ? w.pol[w.own[t.cell]] : null;
  if (!p || !w.m.coast[t.cell]) return;
  p.trade += 0.6 + c.tr[5];
  if (!knows(w, t.cell, TK.compass) || !knows(w, t.cell, TK.ocean)) invent(w, t.cell, 0.004);
}
/** Someone says that the world is the thing that moves. The faith has a view on that. */
function argue(w: World, c: Culture, t: City, g: HasRng) {
  const l = c.stars!;
  const r = w.religions[w.rel[t.cell]];
  const who = personName(g, w.langs, c.lang, chance(g, 0.4));
  const strict = r.folk ? 0 : r.hier * 0.6 + (1 - r.toler) * 0.6;
  const said = `${who} of ${V(t)} works out that the world goes round the sun`;
  if (chance(g, strict * 0.75)) {
    // Silenced, not refuted. The sums are still there for the next one.
    l.know -= 0.6;
    r.toler = clamp(r.toler - 0.04, 0.05, 1);
    ev(
      w,
      'faith',
      w.firsts.sunstill ? 0 : 2,
      fresh(w, [
        `${said}. ${F(r)} asks ${who} to work it out again, in a small room`,
        `${said}. The priests of ${F(r)} burn the book, and one of them keeps a copy`,
        `${said}, and takes it back in front of the priests of ${F(r)}. The world is not informed`,
      ]),
      t.cell,
    );
    first(w, 'sunstill');
    return;
  }
  l.sun = w.year;
  if (!r.folk) {
    r.toler = clamp(r.toler + 0.05);
    r.zeal = clamp(r.zeal - 0.03);
  }
  const one = first(w, 'sun');
  ev(
    w,
    'culture',
    one ? 2 : 0,
    fresh(w, [
      `${said}. The sun, asked for nothing, goes on as before`,
      `${said}, and that the stars must be very far away. Nobody in ${V(t)} sleeps well that week`,
      `${said}. ${r.folk ? 'The old spirits do not seem to mind' : `${F(r)} finds that its books can be read that way too`}`,
    ]),
    t.cell,
  );
}

// ---- signs
const note = (w: World, x: Watch, kind: Sight['kind'], cul: number, s: string) => {
  x.seen.push({ y: w.year, kind, cul, s });
  if (x.seen.length > 60) x.seen.shift();
};
/** Tells it in the chronicle, unless the sky has been in it lately. */
function tell(
  w: World,
  x: Watch,
  lv: number,
  s: string,
  c: number,
  k: 'ruler' | 'war' | 'faith' | 'culture' = 'culture',
) {
  const loud = lv > 1 || w.year - x.last >= WATCH.quiet;
  if (loud && lv > 0) x.last = w.year;
  ev(w, k, loud ? lv : 0, s, c);
}
/** How much a sign weighs on a realm: a pious court that cannot foretell anything takes it hardest. */
function dread(w: World, p: Polity): number {
  const c = w.cultures[p.cul];
  const l = c.stars;
  const calm = !l ? 1 : l.sun ? 0.1 : l.told ? 0.3 : 1;
  return WATCH.fear * calm * (0.35 + 0.5 * c.tr[1] + 0.4 * p.ruler.piety);
}
/** The day goes dark along a track across the map. */
function darkness(w: World, x: Watch, s: Shadow, g: HasRng) {
  const m = w.m;
  // Where the sun goes out every year, people have got used to it.
  const rare = Math.min(1, 0.7 / heavensOf(w.cfg).dark);
  const under = new Map<number, number>();
  const realms = new Map<number, number>();
  for (const i of m.landCells) {
    if (w.pop[i] < 0.3 || !shaded(s, (i % m.w) / m.w, Math.floor(i / m.w) / m.h)) continue;
    under.set(w.cul[i], (under.get(w.cul[i]) ?? 0) + w.pop[i]);
    if (w.own[i]) realms.set(w.own[i], (realms.get(w.own[i]) ?? 0) + w.pop[i]);
    // A frightened village listens to whoever has an answer.
    if (w.rel2[i] && w.religions[w.rel[i]].folk && !w.religions[w.rel2[i]].folk) {
      addRel(w, i, w.rel2[i], 0.08);
    }
  }
  if (!under.size) return;
  const cul = [...under].sort((a, b) => b[1] - a[1])[0][0];
  foretell(w, x, [...under.keys()], g);
  const stop = w.active
    .map(id => w.wars[id])
    .find(W => realms.has(W.a[0]) && realms.has(W.d[0]) && w.year > W.from && W.cause !== 'succession');
  const A = stop && w.pol[stop.a[0]];
  const D = stop && w.pol[stop.d[0]];
  if (stop && A && D && chance(g, 0.3 * (dread(w, A) + dread(w, D)) * rare)) {
    const at = nearCity(w, D.cap);
    const line = fresh(w, [
      `The sun goes out over the armies of ${P(A)} and ${P(D)}. Both sides put down their weapons, and nobody will be the first to pick them up`,
      `At noon it is night. Soldiers of ${P(A)} and ${P(D)} kneel in the same field, and the ${stop.name} is over before the light is back`,
      `The light fails while ${P(A)} and ${P(D)} are fighting. By the time it returns, the ${stop.name} is something that nobody wants to have started`,
      `The moon walks in front of the sun, and the soldiers of ${P(A)} and ${P(D)} walk home. The ${stop.name} is over`,
      `Two armies near ${at} each see the sun go out, and each believe it is for them. ${P(A)} and ${P(D)} sign what is put in front of them`,
      `Day turns to dark near ${at} in the middle of the ${stop.name}. ${P(A)} and ${P(D)} each take it personally, and make peace`,
    ]);
    note(w, x, 'eclipse', cul, line);
    peace(w, stop, '', 'Both sides stop fighting under a dark sun');
    tell(w, x, A.cells + D.cells > 90 ? 2 : 1, line, D.cap, 'war');
    return;
  }
  const seat = [...realms.keys()]
    .map(id => w.pol[id])
    .filter(p => shaded(s, (p.cap % m.w) / m.w, Math.floor(p.cap / m.w) / m.h))
    .sort((a, b) => b.cells - a.cells)[0];
  if (seat) judge(w, x, 'eclipse', seat, 1.3 * rare, g);
  else note(w, x, 'eclipse', cul, `The sun went out over the ${C(w.cultures[cul])}, and came back`);
}
/** The first time someone names the day beforehand, the sky stops being a voice and becomes a clock. */
function foretell(w: World, x: Watch, culs: number[], g: HasRng) {
  for (const id of culs) {
    const c = w.cultures[id];
    const l = c.stars;
    if (!l || l.told || l.know < WATCH.foretell) continue;
    const home = seats(w).get(id);
    if (!home) continue;
    l.told = w.year;
    const one = first(w, 'eclipse');
    const who = personName(g, w.langs, c.lang, chance(g, 0.4));
    const line = one
      ? `${who} of ${V(home)} tells the ${C(c)} on which day the sun will go dark, and on that day it does. Nobody in the world has done this before, and nobody in ${V(home)} looks at ${who} in quite the same way again`
      : fresh(w, [
          `${who} of ${V(home)} foretells an eclipse to the day. The ${C(c)} bring chairs`,
          `The sun goes dark over the ${C(c)}, as ${who} of ${V(home)} had said it would. Several bets are settled`,
          `${who} of ${V(home)} announces an eclipse for the ${C(c)}, and it comes. It is late by an hour, and ${who} apologises`,
        ]);
    note(w, x, 'eclipse', id, line);
    ev(w, 'tech', one ? 3 : 0, line, home.cell);
    if (one) x.last = w.year;
  }
}
/** Signs that the whole world can see at once. One court makes history of it, the others only talk. */
function wonder(w: World, x: Watch, h: Heavens, s: Exclude<Sight, Shadow>, g: HasRng) {
  if (s.kind === 'comet' && s.id >= 0 && recognise(w, x, h, s.id, g)) return;
  const bright =
    s.kind === 'comet'
      ? s.bright
      : s.kind === 'guest'
        ? 1
        : s.kind === 'moons'
          ? 0.55
          : 0.5 * Math.min(1, h.meet / 18);
  if (s.kind === 'guest') guestFigure(w, x, g);
  const a = w.alive
    .map(id => w.pol[id])
    .filter(p => p.cells > 5 && (w.cultures[p.cul].stars?.know ?? 0) > 0.6);
  if (!a.length || !chance(g, bright * 1.1)) return;
  // Courts with something to worry about look up more often.
  const p = a
    .map(q => ({
      q,
      s: dread(w, q) * (1.4 - q.legit + q.ruler.amb * 0.5) * (0.4 + hash(q.id, w.year) / 4294967296),
    }))
    .sort((u, v) => v.s - u.s)[0].q;
  judge(w, x, s.kind, p, bright, g, h, s);
}
function guestFigure(w: World, x: Watch, g: HasRng) {
  const c = pick(
    g,
    living(w).filter(q => q.stars && q.pop > 20),
  );
  if (!c) return;
  makeRoom(c, g, 'sight');
  addFigure(w, c, g, {
    k: 'sight',
    g: 'the Empty Guest Seat',
    tale: 'A bright star sat there for a season, ate nothing, and left without a word',
    why: 'Drawn around the place where a new star had shone and gone out',
  });
  note(w, x, 'guest', c.id, `A new star shone for a season. The ${C(c)} set a place for it`);
}
/** Lists that are long enough show that some visitors are always the same one. */
function recognise(w: World, x: Watch, h: Heavens, id: number, g: HasRng): boolean {
  const q = h.comets[id];
  if (x.known[id] || visit(q, w.year) < 0) return false;
  const c = living(w)
    .filter(o => (o.stars?.know ?? 0) > 3.9)
    .sort((a, b) => b.stars!.know - a.stars!.know)[0];
  const t = c && seats(w).get(c.id);
  if (!t) return false;
  x.known[id] = w.year;
  const who = personName(g, w.langs, c.lang, chance(g, 0.4));
  const line = fresh(w, [
    `${who} of ${V(t)} goes through the old lists and finds that the comet of this year has been here before, every ${q.every} years. The ${C(c)} put its next visit in the calendar`,
    `The comet is back, as ${who} of ${V(t)} said it would be. It takes ${q.every} years to go round, and has never meant anything at all`,
  ]);
  note(w, x, 'comet', c.id, line);
  tell(w, x, 2, line, t.cell);
  return true;
}
/** What the sign was, in a few words that fit at the start of a sentence. */
function seenAs(w: World, p: Polity, kind: Sight['kind'], h?: Heavens, s?: Exclude<Sight, Shadow>): string {
  const c = w.cultures[p.cul];
  const sign = signAt(w, c, w.year + 0.4);
  const at = sign ? ` near ${sign.gloss}` : '';
  switch (kind) {
    case 'eclipse':
      return fresh(w, [
        'The sun goes dark over',
        'Night falls at noon on',
        'For the length of a prayer there is no sun over',
        'Birds stop singing at midday, and the stars come out over',
        'A bite is taken out of the sun, and then all of it is gone, over',
        'Lamps are lit at noon in',
      ]);
    case 'comet':
      return fresh(w, [
        `A star with long hair stands${at}, and all eyes turn to`,
        `A comet hangs in the evening${at} for a month, over`,
        `Something with a tail crosses the sky${at}. It is seen from`,
      ]);
    case 'guest':
      return fresh(w, [
        'A star that was not there before shines by day over',
        'A new star, brighter than all others, is seen from',
      ]);
    case 'moons':
      return `All ${h!.moons.length === 2 ? 'two' : 'three'} moons are full on one night over`;
    default: {
      const m = s as Extract<Sight, { kind: 'meeting' }>;
      const [a, b] = [h!.wanderers[m.a].word, h!.wanderers[m.b].word];
      return a === b
        ? 'The two slowest of the wandering stars meet, as seen from'
        : `The ${a} wandering star and the ${b} one meet, as seen from`;
    }
  }
}
/** A court reads a sign. What it finds there depends on what it was afraid of already. */
function judge(
  w: World,
  x: Watch,
  kind: Sight['kind'],
  p: Polity,
  bright: number,
  g: HasRng,
  h?: Heavens,
  s?: Exclude<Sight, Shadow>,
) {
  const r = p.ruler;
  const c = w.cultures[p.cul];
  const fear = clamp(dread(w, p) * bright, 0, 1.2);
  const sight = `${seenAs(w, p, kind, h, s)} ${P(p)}`;
  // Before there are lists there are only old people with opinions.
  const wise = (c.stars?.know ?? 0) >= WATCH.astrology ? 'astrologers' : 'elders';
  const say = (lv: number, line: string, k: 'ruler' | 'war' | 'faith' | 'culture' = 'ruler') => {
    const all = `${sight}. ${line.replace(/astrologers/g, wise)}`;
    note(w, x, kind, c.id, all);
    tell(w, x, lv, all, p.cap, k);
  };
  if (c.stars?.told && chance(g, 0.6)) {
    p.legit = clamp(p.legit + 0.01);
    say(
      0,
      fresh(w, [
        'The astronomers are asked what it means, and say that it means what it looks like',
        'Schools are let out to see it',
        `${r.name} has read about it beforehand, and waves at the crowd`,
      ]),
    );
    return;
  }
  const weak = p.legit < 0.42 && monarchic(p.gov) && !p.over;
  if (weak && chance(g, fear * 0.28)) return overthrow(w, p, say, g);
  if (kind !== 'eclipse' && r.amb > 0.55 && chance(g, fear * 0.7) && campaign(w, p, say)) return;
  if (p.wars === 0 && w.year % 2 === 0 && chance(g, fear * 0.5) && holdBack(w, p, say)) return;
  if (p.legit > 0.62 && chance(g, 0.7)) {
    p.legit = clamp(p.legit + 0.06 * fear);
    say(
      1,
      fresh(w, [
        `${r.name} says it is for ${r.name}. After a pause the court agrees`,
        `The astrologers find that it means a long reign. ${r.name} pays them at once`,
        `${r.name} walks out under it bareheaded, and is cheered`,
        `It is painted over the gate, next to the face of ${r.name}`,
      ]),
    );
    return;
  }
  const f = w.religions[p.rel];
  if (!f.folk && chance(g, 0.4)) {
    f.zeal = clamp(f.zeal + 0.03 * fear);
    for (const i of cellsOf(p.id)) if (w.rel[i] !== f.id && w.pop[i] > 0.3) addRel(w, i, f.id, 0.06 * fear);
    say(
      1,
      fresh(w, [
        `The temples of ${F(f)} are full for a month, also with people who had been meaning to come`,
        `Preachers of ${F(f)} explain it in the squares, and are believed`,
        `Doubters come back to ${F(f)} by lamplight, and hope that nobody is counting`,
      ]),
      'faith',
    );
    return;
  }
  p.legit = clamp(p.legit - 0.08 * fear, 0.05, 1);
  say(
    1,
    fresh(w, [
      `People look at the sky, and then at ${r.name}`,
      `${r.name} gives up meat and orders everyone else to. It is not enough`,
      `A substitute is put on the throne for a week, to be in the way of whatever is coming. ${r.name} comes back smaller`,
      `The astrologers are vague about it, which ${r.name} finds worse than bad news`,
      `Bread is dearer by evening, and it is the fault of ${r.name}`,
      `The old remember what happened the last time, and tell everyone except ${r.name}`,
    ]),
  );
}
type Say = (lv: number, line: string, k?: 'ruler' | 'war' | 'faith' | 'culture') => void;
function overthrow(w: World, p: Polity, say: Say, g: HasRng) {
  const old = p.ruler;
  const lord = V(w.cities[w.city[p.cap]] ?? w.cities[1]);
  closeReign(w, p, 'put aside after a sign in the sky');
  const n = newRuler(w, p.cul, 0);
  n.dyn = newDyn(w, p.cul, p.id, n.name);
  w.dyn[p.dyn].to = w.year;
  crown(w, p, n);
  p.legit = 0.5;
  void g;
  say(
    p.cells > 60 ? 2 : 1,
    fresh(w, [
      `The guards of ${old.name} take it as leave to go home. ${n.name} is on the throne before the week is out`,
      `The astrologers say that a ruler will fall. ${n.name} sees to it that they are right, and ${old.name} is gone by morning`,
      `In ${lord} a crowd asks ${old.name} to step down, for everyone's sake. ${n.name} happens to be standing near`,
    ]),
  );
}
/** A sign can always be read as permission. */
function campaign(w: World, p: Polity, say: Say): boolean {
  if (p.wars || p.over || p.exhaust > 0.25 || p.cells < 8 || w.late.council) return false;
  const t = [...p.relto]
    .filter(([q, r]) => r.border > 0.5 && !r.ally && !r.tie && r.op < 0 && r.truce < w.year && !w.pol[q].died)
    .map(([q]) => w.pol[q])
    .filter(o => !o.over && o.mil < p.mil * 1.2)
    .sort((a, b) => a.mil - b.mil)[0];
  if (!t || !war(w, p, t, 'omen')) return false;
  say(
    1,
    fresh(
      w,
      [
        `${p.ruler.name} asks the astrologers whether it points at ${P(t)}. They can see that it had better`,
        `It is agreed that someone is going to lose a kingdom. ${p.ruler.name} would like it to be ${P(t)}`,
        `The tail points at ${P(t)}, if one stands in the right place. ${p.ruler.name} stands there`,
      ].filter(q => !/tail/.test(q)),
    ),
    'war',
  );
  return true;
}
/** Or as a reason to stay at home. */
function holdBack(w: World, p: Polity, say: Say): boolean {
  const t = [...p.relto]
    .filter(([q, r]) => r.border > 0.5 && r.op < -0.15 && r.truce < w.year && !w.pol[q].died)
    .sort((a, b) => a[1].op - b[1].op)[0];
  if (!t || p.over) return false;
  const o = w.pol[t[0]];
  t[1].truce = w.year + 4;
  const back = o.relto.get(p.id);
  if (back) back.truce = Math.max(back.truce, w.year + 4);
  say(
    1,
    fresh(w, [
      `The army that was meant for ${P(o)} is sent home to pray. It does not have to be told twice`,
      `No one will march under such a sky. ${P(o)} is left alone for some years, and never learns why`,
      `${p.ruler.name} puts off the quarrel with ${P(o)} until the sky has calmed down`,
    ]),
    'war',
  );
  return true;
}

// ---- calendars
function calendars(w: World, x: Watch, h: Heavens, all: Culture[], g: HasRng) {
  const users = new Map<number, Culture[]>();
  for (const c of all) {
    if (c.cal === undefined) continue;
    const u = users.get(c.cal);
    if (u) u.push(c);
    else users.set(c.cal, [c]);
  }
  for (const [id, u] of users) slip(w, x.cals[id], u, h, g);
  if (w.year % 10 === 0) creedCalendar(w, x, g);
  for (const c of all) {
    if ((w.year + c.id) % 10) continue;
    const cal = calendarOf(w, c)!;
    const t = seats(w).get(c.id);
    if (cal.years === 'names' && t && knows(w, t.cell, TK.writing) && chance(g, 0.35)) {
      if (!adopt(w, x, c, g, 6)) writeDown(w, c, t, g);
    } else adopt(w, x, c, g, 1);
  }
}
function writeDown(w: World, c: Culture, t: City, g: HasRng) {
  const cal = newCalendar(w, c, g, true);
  c.cal = cal.id;
  const h = heavensOf(w.cfg);
  const one = first(w, 'calendar');
  const L = layoutOf(cal, h);
  const n = L.months.length;
  const how: Record<Calendar['kind'], string> = {
    moon: `${n} moons to a year, and the seasons may keep up if they can`,
    both: `moons for the months, the sun for the years, and an extra month when the two fall out`,
    sun: `${n} months of ${L.months[0]} days${L.outside ? `, and ${L.outside} left over that belong to nobody` : ''}`,
    wanderer: `a year is as long as the ${h.wanderers[cal.body]?.word} wandering star needs to come back, which is ${Math.round(L.length)} days`,
    harvest: `a year ends when the harvest is in, and not before`,
    flood: 'a year begins when the river says so',
    count: `${L.length} days in two rounds of names, and the sun is not asked`,
  };
  const since =
    cal.years === 'era'
      ? `. They count from ${cal.since}, so this is year ${countAt(cal, h, w.year)}`
      : '. They count by the years of their rulers, and start again with each one';
  ev(
    w,
    'culture',
    one ? 2 : c.pop > w.stats.pop * 0.06 ? 1 : 0,
    `${fresh(w, [`Scribes in ${V(t)} write down the first calendar of the ${C(c)}`, `The ${C(c)} settle in ${V(t)} what day it is`, `In ${V(t)} the ${C(c)} begin to number their days`])}: ${how[cal.kind]}${since}`,
    t.cell,
  );
}
/** Takes over the calendar of the crown, the creed or the world market. True when it did. */
function adopt(w: World, x: Watch, c: Culture, g: HasRng, eager: number): boolean {
  const mine = calendarOf(w, c);
  const o: { cal: Calendar; p: number; how: string }[] = [];
  const p = w.own[c.home] ? w.pol[w.own[c.home]] : null;
  const over = p && calendarOf(w, w.cultures[p.cul]);
  if (over && p.cul !== c.id) o.push({ cal: over, p: 0.035, how: `by order of ${P(p)}` });
  const r = w.religions[w.rel[c.home]];
  const holy = !r || r.folk ? undefined : x.cals.find(q => q.faith === r.id);
  if (holy) o.push({ cal: holy, p: 0.05 * (0.3 + r.zeal + r.hier), how: `with ${F(r)}` });
  if (knows(w, c.home, TK.railways)) {
    const pop = new Map<number, number>();
    for (const q of living(w)) if (q.cal !== undefined) pop.set(q.cal, (pop.get(q.cal) ?? 0) + q.pop);
    const top = [...pop].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
    if (top) o.push({ cal: x.cals[top[0]], p: 0.05, how: 'for the sake of the timetables' });
  }
  for (const q of o) {
    if (q.cal === mine || q.cal.years === 'names') continue;
    if (!chance(g, q.p * eager * (1 + 0.3 * (q.cal.level - (mine?.level ?? 0))))) continue;
    c.cal = q.cal.id;
    const name = nameOfCalendar(w, q.cal);
    ev(
      w,
      'culture',
      c.pop > w.stats.pop * 0.05 ? 1 : 0,
      fresh(w, [
        `The ${C(c)} take up ${name}, ${q.how}. Birthdays have to be worked out again`,
        `The ${C(c)} go to bed in one year and wake up in another: they now keep ${name}, ${q.how}`,
        `From today the ${C(c)} count their years by ${name}, ${q.how}. In the villages two dates are painted on every door`,
      ]),
      c.home,
    );
    return true;
  }
  return false;
}
/** A faith with a clergy sooner or later wants its own feasts on its own days. */
function creedCalendar(w: World, x: Watch, g: HasRng) {
  for (const r of w.religions) {
    if (!r || r.died || r.folk || r.hier < 0.4 || r.pop < w.stats.pop * 0.05) continue;
    if (x.cals.some(q => q.faith === r.id) || !chance(g, 0.05)) continue;
    const c = w.cultures[r.cul];
    const base = calendarOf(w, c);
    if (!base || base.years === 'names') continue;
    const cal: Calendar = {
      ...base,
      id: x.cals.length,
      y: w.year,
      years: 'era',
      epoch: r.born,
      since: `the first words of ${F(r)}`,
      mended: [],
      faith: r.id,
    };
    x.cals.push(cal);
    ev(
      w,
      'faith',
      1,
      fresh(w, [
        `${F(r)} begins to count the years from its own beginning. This is year ${countAt(cal, heavensOf(w.cfg), w.year)}, and everything before it is now before`,
        `The priests of ${F(r)} publish a calendar of their own, with ${r.founder || 'the founder'} at year one and a feast on most days`,
      ]),
      r.holy,
    );
    return;
  }
}
/** Calendars drift off the seasons until someone who can count is asked to mend them. */
function slip(w: World, cal: Calendar, users: Culture[], h: Heavens, g: HasRng) {
  cal.slip += layoutOf(cal, h).err;
  if (cal.years === 'names' || (cal.kind !== 'sun' && cal.kind !== 'both')) return;
  const c = users.reduce((a, b) => ((b.stars?.know ?? 0) > (a.stars?.know ?? 0) ? b : a));
  const can = c.stars?.know ?? 0;
  const level = can > 4.4 ? 3 : can > 2.9 ? 2 : can > 1.7 ? 1 : 0;
  if (!level) return;
  if (Math.abs(cal.slip) < CALENDAR.bear) {
    if (level > cal.level && chance(g, 0.012)) refine(w, cal, c, level, h);
    return;
  }
  if (!chance(g, 0.03 * (level > cal.level ? 2 : 1))) return;
  const days = Math.round(Math.abs(cal.slip));
  const p = realmOf(w, c);
  const late = cal.slip < 0;
  cal.level = Math.max(cal.level, level);
  cal.mended.push([w.year, late ? days : -days]);
  cal.slip = 0;
  const by = p ? `${p.ruler.name} of ${P(p)}` : `A council of the ${C(c)}`;
  const leap = layoutOf(cal, h).leap;
  const rule = leap
    ? ` From now on ${leap[0]} ${leap[2]}${leap[0] > 1 ? 's are' : ' is'} added in every ${leap[1]} years.`
    : '';
  const pop = users.reduce((a, b) => a + b.pop, 0);
  const name = nameOfCalendar(w, cal);
  // A calendar that has run ahead of the sun must wait for it. One that lags has to jump.
  ev(
    w,
    'culture',
    pop > w.stats.pop * 0.2 ? 2 : 1,
    late
      ? fresh(w, [
          `${by} adds ${days} days to ${name}, which had run ahead of the seasons.${rule} Rents for them are disputed`,
          `${name[0].toUpperCase()}${name.slice(1)} is ${days} days ahead of the sun. ${by} makes it wait.${rule}`,
        ])
      : fresh(w, [
          `${by} takes ${days} days out of ${name}, which had fallen behind the seasons.${rule} Some people ask for them back`,
          `${by} mends ${name}. Everyone goes to sleep and wakes up ${days} days later.${rule}`,
        ]),
    c.home,
  );
}
/** Long lists show how often a leap is really needed, before anything has gone wrong. */
function refine(w: World, cal: Calendar, c: Culture, level: number, h: Heavens) {
  const was = layoutOf(cal, h).leap;
  cal.level = level;
  const now = layoutOf(cal, h).leap;
  const t = seats(w).get(c.id);
  if (!now || !t || (was && was[1] === now[1])) return;
  const what = `${now[0]} ${now[2]}${now[0] > 1 ? 's' : ''} in every ${now[1]} years`;
  ev(
    w,
    'culture',
    0,
    fresh(w, [
      `Watchers of the sky in ${V(t)} compare old lists and find the rule: ${what}. The ${C(c)} no longer have to argue about it`,
      `${V(t)} works out how often the year must be stretched, which is by ${what}, and teaches it to children as a rhyme`,
    ]),
    t.cell,
  );
}
