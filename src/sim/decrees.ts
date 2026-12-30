// What the player may order in the Pantheon sandbox. Each order is an act of history like any miracle, so it is saved,
// rewound and carried in links. `c` says which order, `a` and `b` say to whom and how much.
import { clamp } from './dmath';
import { P, cellsOf, ev, index } from './core';
import { mostGods } from './fiction/gods';
import { self } from './pacts';
import { POWERS, type Act } from './powers';
import {
  HEAVEN,
  become,
  befriend,
  blame,
  bond,
  declare,
  endWar,
  forget,
  orphan,
  seat,
  setWits,
  skyOf,
  strikeWith,
} from './heaven';
import { TEMPER, count, type God, type Pan, type Temper } from './pantheon';
import { arrive, fromFaith } from './divine/ascend';
import { tell } from './divine/cult';
import { letGo, raiseLesser, vent } from './divine/strain';
import { steal, unmask } from './divine/theft';
import { chance } from './rng';
import type { World } from './types';

/** The number of an order never changes, because it is written into saves and links. Add new ones at the end. */
export const ORDER = {
  give: 0,
  take: 1,
  castDown: 2,
  raise: 3,
  war: 4,
  peace: 5,
  forbid: 6,
  spare: 7,
  number: 8,
  strength: 9,
  become: 10,
  temper: 11,
  /** What a god may do for itself. The others are only for a hand that is above them all. */ steal: 12,
  strike: 13,
  expose: 14,
  lift: 15,
  arrive: 16,
  /** Ways to carry less, see divine/strain.ts. */ letGo: 17,
  lesser: 18,
  vent: 19,
} as const;
const FIRST_OWN = ORDER.steal;
/** Costs, in divine points. Theft has its own in divine/theft.ts, and so has each blow. */
export const OWN = { expose: 5, lift: 6 };
export const TEMPERS: Temper[] = ['war', 'harvest', 'craft', 'shadow'];
type Order = (w: World, pan: Pan, a: number, b: number, x: Act) => string;

const say = (w: World, i: number, s: string, c = -1) => ev(w, 'god', i, s, c);
const alive = (pan: Pan, g: number): God | null => {
  const x = pan.gods[g - 1];
  return x && !x.fell ? x : null;
};
const GONE = 'That god is gone.';
const actor = (pan: Pan, x: Act) => alive(pan, x.g ?? self(pan));
const memory = (w: World, pan: Pan, g: number) => (skyOf(w, pan).mood[g] ??= { gift: 0, harm: 0 });

const give: Order = (w, pan, a, b) => {
  const g = alive(pan, a);
  if (!g) return GONE;
  g.power = Math.min(HEAVEN.full, g.power + clamp(b, 1, HEAVEN.full));
  memory(w, pan, a).gift += b * 0.02;
  say(w, 1, `You fill the hands of ${g.name}. It does not ask why`);
  return '';
};
const take: Order = (w, pan, a, b) => {
  const g = alive(pan, a);
  if (!g) return GONE;
  g.power = Math.max(0, g.power - clamp(b, 1, HEAVEN.full));
  memory(w, pan, a).harm += b * 0.02;
  say(w, 1, `You reach into ${g.name} and take what was there. It noticed`);
  return '';
};
/** Its faith goes on. Rulers who stood on it stand on less, its people are angry, and the other gods draw conclusions. */
const castDown: Order = (w, pan, a) => {
  const g = alive(pan, a);
  if (!g) return GONE;
  const share = Math.round(g.share * 100);
  for (const id of w.alive) {
    const p = w.pol[id];
    if (pan.of[p.rel] !== a) continue;
    p.legit = clamp(p.legit - 0.25, 0.02, 1);
    for (const j of cellsOf(id)) if (pan.of[w.rel[j]] === a) w.unrest[j] = clamp(w.unrest[j] + 0.15);
  }
  pan.of.forEach((x, r) => {
    if (x === a) w.religions[r].zeal *= 0.65;
  });
  for (const x of pan.gods) {
    if (x.fell || x === g) continue;
    const s = bond(pan, a, x.id)?.state;
    if (s === 'pact') memory(w, pan, x.id).harm += 0.45;
    if (s === 'war') memory(w, pan, x.id).gift += 0.25;
  }
  g.fell = w.year;
  const at = seat(w, pan, a);
  say(
    w,
    3,
    share > 0
      ? `You cast ${g.name} down. ${share} in every hundred people still pray to it, and nobody is listening`
      : `You cast ${g.name} down. Hardly anyone was praying to it by then`,
    at,
  );
  forget(w, pan, g);
  count(w);
  return '';
};
const raise: Order = (w, pan, a, b) => {
  if (pan.gods.filter(g => !g.fell).length >= mostGods(w)) {
    return `The sky is full. ${mostGods(w)} gods are enough.`;
  }
  const r = w.religions[a];
  if (!r || r.died) return 'That faith is gone.';
  if (pan.of[a]) return `${r.name} already has a god.`;
  if (r.pop < 1) return `No one follows ${r.name}.`;
  const g = fromFaith(w, pan, a);
  if (!g) return 'Nothing answers.';
  if (TEMPERS[b - 1]) g.temper = TEMPERS[b - 1];
  const sky = skyOf(w, pan);
  sky.want = Math.max(sky.want, pan.gods.filter(g => !g.fell).length);
  count(w);
  return '';
};
const war: Order = (w, pan, a, b) => {
  if (a === b || !alive(pan, a) || !alive(pan, b)) return 'A war in heaven needs two living gods.';
  const old = bond(pan, a, b);
  if (old?.state === 'war') return 'They are already at war.';
  blame(w, pan, a, b, 0);
  bond(pan, a, b)!.why.order = -0.8;
  declare(w, pan, a, b);
  return '';
};
const peace: Order = (w, pan, a, b) => {
  const [x, y] = [alive(pan, a), alive(pan, b)];
  if (a === b || !x || !y) return 'Peace needs two living gods.';
  const old = bond(pan, a, b);
  if (old?.state === 'war') endWar(w, pan, old);
  befriend(w, pan, a, b, HEAVEN.pact);
  const now = bond(pan, a, b)!;
  now.why.order = 0.6;
  delete now.why.harm;
  say(
    w,
    2,
    `You put ${x.name} and ${y.name} in one room and hold the door. They promise ${HEAVEN.pact} years of peace`,
  );
  return '';
};
const forbid: Order = (w, pan, a, b) => {
  const p = POWERS[a - 1];
  if (!p) return 'No such miracle.';
  const sky = skyOf(w, pan);
  sky.ban = sky.ban.filter(k => k !== p.key);
  if (b) sky.ban.push(p.key);
  say(
    w,
    1,
    b
      ? `You forbid the gods one thing: ${p.name.toLowerCase()}`
      : `The gods may use this again: ${p.name.toLowerCase()}`,
  );
  return '';
};
const spare: Order = (w, pan, a, b) => {
  const p = w.pol[a];
  if (!p || p.died) return 'That realm is gone.';
  const sky = skyOf(w, pan);
  sky.spare = sky.spare.filter(x => x !== a);
  if (b) sky.spare.push(a);
  say(w, 1, b ? `You tell the gods to leave ${P(p)} alone` : `The gods may look at ${P(p)} again`, p.cap);
  return '';
};
/** More gods wake at once from the largest faiths that have none. Fewer means that the least worshipped leave. */
const number: Order = (w, pan, a) => {
  const sky = skyOf(w, pan);
  sky.want = clamp(a, 1, mostGods(w));
  const living = () => pan.gods.filter(g => !g.fell);
  while (living().length > sky.want) {
    const g = living()
      .filter(x => x.id !== self(pan))
      .sort((x, y) => x.share - y.share || y.id - x.id)[0];
    if (!g) break;
    say(w, 2, `${g.name} is told that the sky is too full, and goes quietly`, seat(w, pan, g.id));
    g.fell = w.year;
    forget(w, pan, g);
    count(w);
  }
  while (living().length < sky.want) {
    // With no faith left to itself, the new voice is heard among the people of the greatest god.
    const top = living().sort((x, y) => y.share - x.share || x.id - y.id)[0];
    const from = orphan(w, pan, 0.012) || (top?.rel ?? 0);
    if (!from || !fromFaith(w, pan, from)) break;
    count(w);
    index(w);
  }
  return '';
};
/** `a` is ten times how hard they push, `b` is 1 if they think with bred minds. */
const strength: Order = (w, pan, a, b) => {
  const hard = clamp(a / 10, 0.4, 2.5);
  if (hard === pan.hard && !!b === !!pan.wise) return '';
  say(w, 1, hard >= pan.hard ? 'The gods sit up straighter' : 'The gods grow gentler');
  pan.hard = hard;
  setWits(w, pan, !!b);
  return '';
};
const takePlace: Order = (w, pan, a) => {
  if (a && !alive(pan, a)) return GONE;
  if (a === self(pan)) return '';
  become(w, pan, a);
  say(
    w,
    2,
    a
      ? `You put on the mask of ${pan.gods[a - 1].name}`
      : 'You take the mask off. No one prays to you now, and no one can refuse you either',
  );
  return '';
};
const temper: Order = (w, pan, a, b) => {
  const g = alive(pan, a);
  const t = TEMPERS[b - 1];
  if (!g || !t) return GONE;
  if (g.temper === t) return '';
  g.temper = t;
  g.aim = undefined;
  say(w, 2, `${g.name} wakes up as a ${TEMPER[t].name}. Its priests rewrite a few hymns`, seat(w, pan, a));
  return '';
};
/** The god who acts: the player, or in a game for several, whoever signed the deed. */
const steals: Order = (w, pan, a, b, x) => {
  const [g, v] = [actor(pan, x), alive(pan, a)];
  if (!g || !v || g === v) return GONE;
  const h = v.auth?.[b - 1];
  return h ? steal(w, pan, g, v, h.k) : `${v.name} does not have that.`;
};
const strikes: Order = (w, pan, a, b, x) => {
  const [g, v] = [actor(pan, x), alive(pan, a)];
  return !g || !v || g === v ? GONE : strikeWith(w, pan, g, v, b - 1);
};
const expose: Order = (w, pan, a, _b, x) => {
  const [g, v] = [actor(pan, x), alive(pan, a)];
  if (!g || !v || g === v) return GONE;
  if (g.power < OWN.expose) return `That costs ${OWN.expose} divine points. You have ${Math.floor(g.power)}.`;
  g.power -= OWN.expose;
  const k = v.masks?.[0];
  if (k && chance(w, 0.7)) {
    unmask(w, pan, v, k, `${g.name} sends the priests a dream with a question in it, and they go and look`);
  } else {
    blame(w, pan, g.id, v.id, 0.12);
    say(w, 1, `${g.name} accuses ${v.name} of wearing somebody else's face. Nobody finds a mask`);
  }
  return '';
};
const lift: Order = (w, pan, a, _b, x) => {
  const g = actor(pan, x);
  const c = w.divine?.cults.find(q => q.id === a && !q.rose && !q.gone);
  if (!c) return 'Nobody prays to that any more.';
  if (g) {
    if (g.power < OWN.lift) return `That costs ${OWN.lift} divine points. You have ${Math.floor(g.power)}.`;
    g.power -= OWN.lift;
  } else if (pan.fair) return GONE;
  c.heat = clamp(c.heat + 22, 0, 100);
  tell(
    c,
    w.year,
    g ? `${g.name} lent it a light` : 'A light stood over it for three nights, and it was not its own',
  );
  say(
    w,
    1,
    `For three nights a light stands over ${c.name}. People who had stopped believing start again`,
    c.cell,
  );
  return '';
};
const arrives: Order = (w, pan, a, b, x) => arrive(w, pan, a, b, x.s ?? '');
const own = (g: God | null, b: number) => g?.auth?.[b - 1]?.k;
const drops: Order = (w, pan, _a, b, x) => {
  const g = actor(pan, x);
  const k = own(g, b);
  return g && k ? letGo(w, pan, g, k) : GONE;
};
const makesLesser: Order = (w, pan, _a, b, x) => {
  const g = actor(pan, x);
  const k = own(g, b);
  return g && k ? raiseLesser(w, pan, g, k) : GONE;
};
const vents: Order = (w, pan, _a, _b, x) => {
  const g = actor(pan, x);
  return g ? vent(w, pan, g) : GONE;
};
const ORDERS: Order[] = [
  give,
  take,
  castDown,
  raise,
  war,
  peace,
  forbid,
  spare,
  number,
  strength,
  takePlace,
  temper,
  steals,
  strikes,
  expose,
  lift,
  arrives,
  drops,
  makesLesser,
  vents,
];

export function decree(w: World, x: Act): string {
  const pan = w.pan;
  if (!pan?.free || pan.phase !== 'live') return 'There are no gods here to order about.';
  if (pan.fair && x.c < FIRST_OWN) return 'You are one god among others. They do not take orders.';
  const order = ORDERS[x.c];
  if (!order) return 'No such order.';
  index(w);
  const e = order(w, pan, x.a ?? 0, x.b ?? 0, x);
  index(w);
  return e;
}
