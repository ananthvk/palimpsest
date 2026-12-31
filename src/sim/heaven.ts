// The Pantheon sandbox: gods with a life of their own. They like and dislike each other for reasons that can be read off
// the world, go to war and make pacts, grow with worship, fade without it, and grow jealous when the player has
// favourites. The ordinary Pantheon never comes here.
import { might } from './divine/ranks';
import { matchup } from './divine/matchup';
import { lastBlow } from './divine/mortality';
import { clamp } from './dmath';
import { chance, rint, wpick } from './rng';
import { ev, fresh } from './core';
import { nearCity } from './land';
import { HARM, friends, self } from './pacts';
import { mindFor, miracle, type God, type Pan, type Plan, type Temper } from './pantheon';
import { PW, type PowerKey } from './powers';
import { BLOWS, type Blow, type BlowKey } from './blows';
import { spoils } from './divine/theft';
import type { World } from './types';

/** Every number worth tuning, in one place. */
export const HEAVEN = {
  /** Below this feeling a war can start, above that one a pact can. */ warAt: -0.5,
  pactAt: 0.22,
  warChance: 0.025,
  pactChance: 0.03,
  /** Years a pact or a truce lasts. */ pact: 90,
  truce: 120,
  /** A war in heaven lasts at least this long, and at most that. */ warMin: 14,
  warMax: 55,
  /** The player's gifts are remembered this long. */ memory: 30,
  jealousAt: 2.2,
  jealousChance: 0.07,
  sulk: 28,
  /** A sky with a gap in it fills after about this long. */ gap: 60,
  most: 8,
  full: 40,
};
export type Cause = 'temper' | 'border' | 'envy' | 'company' | 'harm' | 'favour' | 'order' | 'scar' | 'trust';
/** How two gods stand. `a` is always the smaller id. */
export interface Bond {
  a: number;
  b: number;
  state: '' | 'war' | 'pact';
  from: number;
  /** When a pact ends, or a truce after a war. */ until: number;
  why: Partial<Record<Cause, number>>;
  /** Blows landed by a and by b, their shares when it began, and the year of the next blow. */
  hits: [number, number];
  start: [number, number];
  next: number;
  /** How often they have fought. */ wars?: number;
}
/** One visible act of a god, for the map and its page. */
export interface Touch {
  id: number;
  y: number;
  g: number;
  k: PowerKey | BlowKey | 'rise' | 'fall';
  c: number;
  /** Whose people it fell on. */ v: number;
}
interface Gift {
  y: number;
  c: number;
  v: number;
}
export interface Sky {
  bonds: Bond[];
  touches: Touch[];
  touchId: number;
  /** What the gods remember of the player: good and bad, by god. */ mood: { gift: number; harm: number }[];
  gifts: Gift[];
  /** No god is jealous again before this year. */ sulk: number[];
  /** Miracles no god may work, and realms they must leave alone. */ ban: PowerKey[];
  spare: number[];
  /** How many gods the sky wants. */ want: number;
  gapY: number;
}
export const newSky = (year: number, want: number): Sky => ({
  bonds: [],
  touches: [],
  touchId: 0,
  mood: [],
  gifts: [],
  sulk: [],
  ban: [],
  spare: [],
  want,
  gapY: year,
});
export const skyOf = (w: World, pan: Pan): Sky => (pan.sky ??= newSky(w.year, pan.gods.length || 4));

// ---- What the rest of the Pantheon asks ----------------------------------------------------------------------------

export const forbidden = (pan: Pan, k: PowerKey) => !!pan.sky?.ban.includes(k);
export const spared = (_w: World, pan: Pan, realm: number) => realm > 0 && !!pan.sky?.spare.includes(realm);
export const allowed = (w: World, pan: Pan, [, k, c, a, b]: Plan) =>
  !forbidden(pan, k) &&
  !spared(w, pan, a ?? 0) &&
  !spared(w, pan, b ?? 0) &&
  !(c >= 0 && spared(w, pan, w.own[c]));

export function bond(pan: Pan, x: number, y: number): Bond | undefined {
  const a = Math.min(x, y);
  const b = Math.max(x, y);
  return pan.sky?.bonds.find(q => q.a === a && q.b === b);
}
const bondOr = (w: World, pan: Pan, x: number, y: number): Bond => {
  const old = bond(pan, x, y);
  if (old) return old;
  const n: Bond = {
    a: Math.min(x, y),
    b: Math.max(x, y),
    state: '',
    from: w.year,
    until: 0,
    why: {},
    hits: [0, 0],
    start: [0, 0],
    next: 0,
  };
  skyOf(w, pan).bonds.push(n);
  return n;
};
/** From -1, hatred, to 1, love. It is nothing but the sum of its reasons. */
export function feeling(b: Bond | undefined): number {
  let s = 0;
  for (const k in b?.why) s += b!.why[k as Cause]!;
  return clamp(s, -1, 1);
}
/** The strongest reason on the side the feeling leans to. */
export function reason(b: Bond): Cause {
  const sign = feeling(b) < 0 ? -1 : 1;
  let best: Cause = 'temper';
  let v = 0;
  for (const k in b.why) {
    const x = b.why[k as Cause]! * sign;
    if (x > v) {
      v = x;
      best = k as Cause;
    }
  }
  return best;
}
export const allied = (pan: Pan, x: number, y: number) => bond(pan, x, y)?.state === 'pact';
export const foeOf = (pan: Pan, g: number): number => {
  const b = pan.sky?.bonds.find(q => q.state === 'war' && (q.a === g || q.b === g));
  return b ? (b.a === g ? b.b : b.a) : 0;
};
const NOBODY = { id: -1, share: 0 } as God;
/** Whom a god would like to see smaller: its enemy in a war, or else whoever is most hated and most in the way. */
export function rivalOf(pan: Pan, g: God, foes: God[]): God {
  const enemy = foeOf(pan, g.id);
  if (enemy) return pan.gods[enemy - 1];
  let best = NOBODY;
  let v = -9;
  for (const x of foes) {
    const s = x.share - 0.8 * feeling(bond(pan, g.id, x.id));
    if (s > v) {
      v = s;
      best = x;
    }
  }
  return best;
}
/** Hatred makes harmful miracles likelier, and liking makes them rare. */
export const spiteFor = (pan: Pan, g: God, x: God) =>
  foeOf(pan, g.id) === x.id ? 2.4 : clamp(0.8 - 1.3 * feeling(bond(pan, g.id, x.id)), 0.15, 2);

/** Worship is a well with a depth. A great god can save up for great things, a fading one cannot. */
export const depth = (g: God) => Math.round(12 + 28 * Math.min(1, g.share / 0.25));
export function reservoir(g: God): number {
  const top = depth(g);
  return g.power < top ? Math.min(top, g.power + g.income) : Math.max(top, g.power * 0.97);
}

// ---- What the gods notice ------------------------------------------------------------------------------------------

export function touch(w: World, pan: Pan, g: number, k: Touch['k'], c: number, v = 0) {
  const s = skyOf(w, pan);
  s.touches.push({ id: ++s.touchId, y: w.year, g, k, c, v });
  if (s.touches.length > 60) s.touches.shift();
}
const mood = (s: Sky, g: number) => (s.mood[g] ??= { gift: 0, harm: 0 });
/** After any miracle, by a god or by the player's own hand (`g` is 0). The gods remember who it fell on. */
export function felt(w: World, pan: Pan, g: number, k: PowerKey, c: number, v: number) {
  const s = skyOf(w, pan);
  const weight = 0.05 + PW[k].cost * 0.018;
  const player = g === 0 || g === self(pan);
  if (!player) touch(w, pan, g, k, c, v);
  if (HARM.has(k)) {
    if (!v || v === g) return;
    if (g) blame(w, pan, g, v, weight);
    else mood(s, v).harm += weight * 1.6;
    return;
  }
  if (!player) return;
  if (!g && v) mood(s, v).gift += weight * 1.4;
  if (c >= 0) {
    s.gifts.push({ y: w.year, c, v });
    if (s.gifts.length > 16) s.gifts.shift();
  }
}
/** A god hurt another god's people. A promise between them ends there. */
export function blame(w: World, pan: Pan, g: number, v: number, weight: number) {
  const b = bondOr(w, pan, g, v);
  add(b, 'harm', -weight);
  if (b.state === 'pact') {
    b.state = '';
    b.until = 0;
    add(b, 'harm', -0.2);
    if (g !== self(pan)) say(w, 2, `${name(pan, g)} breaks its word to ${name(pan, v)}`);
  }
}
/** What a god thinks of the player when the player has no god of their own: -1 to 1. */
export const regard = (pan: Pan, g: number) => {
  const m = pan.sky?.mood[g];
  return m ? clamp(m.gift - m.harm, -1, 1) : 0;
};

const add = (b: Bond, k: Cause, v: number) => {
  b.why[k] = clamp((b.why[k] ?? 0) + v, -1, 1);
};
const name = (pan: Pan, g: number) => pan.gods[g - 1].name;
const say = (w: World, i: number, s: string, c = -1) => ev(w, 'god', i, s, c);
const living = (pan: Pan) => pan.gods.filter(g => !g.fell);
/** Where a god is most at home: the greatest town that prays to it. */
export function seat(w: World, pan: Pan, g: number): number {
  let best = -1;
  let v = 0;
  for (const t of w.cities) {
    if (t && !t.dead && t.pop > v && pan.of[w.rel[t.cell]] === g) {
      v = t.pop;
      best = t.cell;
    }
  }
  return best >= 0 ? best : (w.religions[pan.gods[g - 1].rel]?.holy ?? -1);
}

// ---- Likes and dislikes --------------------------------------------------------------------------------------------

const AFFINITY: Record<string, number> = {
  'war war': -0.25,
  'harvest war': -0.15,
  'craft war': -0.02,
  'shadow war': 0.05,
  'harvest harvest': 0.12,
  'craft harvest': 0.18,
  'harvest shadow': -0.25,
  'craft craft': 0.04,
  'craft shadow': -0.12,
  'shadow shadow': -0.18,
};
const affinity = (a: Temper, b: Temper) => AFFINITY[[a, b].sort().join(' ')] ?? 0;
/** How fast each reason is forgotten, per year. The others are read afresh from the world. */
const FADES: Partial<Record<Cause, number>> = {
  harm: 0.97,
  favour: 0.96,
  order: 0.98,
  scar: 0.99,
  trust: 0.985,
};
/** Counts, for every pair of gods, the places where both names are spoken. */
function overlaps(w: World, pan: Pan): Map<number, number> {
  const m = new Map<number, number>();
  for (const i of w.m.landCells) {
    if (!w.rel2[i] || w.rmix[i] < 0.08) continue;
    const a = pan.of[w.rel[i]] ?? 0;
    const b = pan.of[w.rel2[i]] ?? 0;
    if (!a || !b || a === b) continue;
    const k = Math.min(a, b) * 1000 + Math.max(a, b);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}
function weigh(w: World, pan: Pan) {
  const near = overlaps(w, pan);
  const gods = living(pan);
  for (const a of gods) {
    for (const b of gods) {
      if (a.id >= b.id) continue;
      const q = bondOr(w, pan, a.id, b.id);
      const both = near.get(a.id * 1000 + b.id) ?? 0;
      q.why.temper = affinity(a.temper, b.temper);
      q.why.border = -Math.min(0.42, (1.6 * both) / (Math.min(a.cells, b.cells) + 25));
      q.why.envy = -Math.min(0.4, 1.3 * Math.max(0, Math.max(a.share, b.share) - 0.24));
      q.why.company = company(pan, a.id, b.id);
    }
  }
}
/** The friend of my enemy, and the enemy of my enemy. */
function company(pan: Pan, a: number, b: number): number {
  const ea = foeOf(pan, a);
  const eb = foeOf(pan, b);
  let s = 0;
  if (ea && ea === eb) s += 0.25;
  if (ea && ea !== b && allied(pan, ea, b)) s -= 0.18;
  if (eb && eb !== a && allied(pan, eb, a)) s -= 0.18;
  return s;
}
function fadeOf(s: Sky) {
  for (const b of s.bonds) {
    for (const k in FADES) {
      const c = k as Cause;
      const v = b.why[c];
      if (v === undefined) continue;
      const n = v * FADES[c]!;
      if (Math.abs(n) < 0.01) delete b.why[c];
      else b.why[c] = n;
    }
  }
  for (const m of s.mood) {
    if (!m) continue;
    m.gift *= 0.97;
    m.harm *= 0.98;
  }
}

// ---- War and peace in heaven ---------------------------------------------------------------------------------------

/** Why two gods feel as they do, in words. True for either side. */
export const BECAUSE: Record<Cause, string> = {
  temper: 'they are what they are',
  border: 'both are prayed to in the same towns',
  envy: 'one of them has too many worshippers',
  company: 'of the company they keep',
  harm: 'of miracles against their peoples',
  favour: 'of the gifts you gave',
  order: 'you told them to',
  scar: 'of an old war between them',
  trust: 'of promises kept',
};
export function declare(w: World, pan: Pan, x: number, y: number) {
  const b = bondOr(w, pan, x, y);
  const why = BECAUSE[reason(b)];
  b.state = 'war';
  b.from = w.year;
  b.until = 0;
  b.hits = [0, 0];
  b.start = [pan.gods[b.a - 1].share, pan.gods[b.b - 1].share];
  b.next = w.year + 1 + rint(w, 3);
  const [A, B] = [name(pan, b.a), name(pan, b.b)];
  say(
    w,
    b.wars ? 2 : 3,
    fresh(w, [
      `War in heaven. ${A} and ${B} turn on each other, because ${why}`,
      `${A} and ${B} are at war, because ${why}. People look up and see weather`,
      `The sky splits between ${A} and ${B}, because ${why}. Their temples begin to stock water and bread`,
    ]),
    seat(w, pan, b.a),
  );
  b.wars = (b.wars ?? 0) + 1;
  tellPlayer(w, pan, b);
}
/** The player's own god keeps its pacts and grudges in the Pantheon's lists. Copy a change there. */
function tellPlayer(w: World, pan: Pan, b: Bond) {
  const you = self(pan);
  if (b.a !== you && b.b !== you) return;
  const other = b.a === you ? b.b : b.a;
  pan.pacts ??= [];
  pan.grudge ??= [];
  pan.pacts[other] = b.state === 'pact' ? b.until : 0;
  pan.grudge[other] = b.state === 'war' ? w.year + HEAVEN.warMax : 0;
}
export function befriend(w: World, pan: Pan, x: number, y: number, years: number) {
  const b = bondOr(w, pan, x, y);
  b.state = 'pact';
  b.from = w.year;
  b.until = w.year + years;
  tellPlayer(w, pan, b);
}
/** The player's god may have made or broken a promise since last year. Copy that the other way. */
function hearPlayer(w: World, pan: Pan) {
  const you = self(pan);
  if (!pan.gods[you - 1]) return;
  for (const g of living(pan)) {
    if (g.id === you) continue;
    const b = bondOr(w, pan, you, g.id);
    const sworn = friends(w, pan, g.id);
    if (sworn && b.state !== 'pact') {
      b.state = 'pact';
      b.from = w.year;
      b.until = pan.pacts![g.id];
    } else if (!sworn && b.state === 'pact') b.state = '';
  }
}
function quarrels(w: World, pan: Pan, s: Sky) {
  const wars = s.bonds.filter(b => b.state === 'war').length;
  const room = Math.floor(living(pan).length / 3) + 1;
  for (const b of s.bonds) {
    if (b.state === 'war') {
      fight(w, pan, b);
      continue;
    }
    const f = feeling(b);
    if (b.state === 'pact') {
      add(b, 'trust', 0.004);
      if (w.year < b.until && f > -0.35) continue;
      b.state = '';
      b.until = w.year + 10;
      say(
        w,
        1,
        `The pact between ${name(pan, b.a)} and ${name(pan, b.b)} ${f > -0.35 ? 'runs out' : 'breaks'}`,
      );
      tellPlayer(w, pan, b);
      continue;
    }
    if (w.year < b.until || foeOf(pan, b.a) || foeOf(pan, b.b)) continue;
    if (f < HEAVEN.warAt && wars < room && chance(w, HEAVEN.warChance * -f * pan.hard)) {
      declare(w, pan, b.a, b.b);
      return;
    }
    const you = self(pan);
    if (f > HEAVEN.pactAt && b.a !== you && b.b !== you && chance(w, HEAVEN.pactChance)) {
      befriend(w, pan, b.a, b.b, HEAVEN.pact);
      const [A, B] = [name(pan, b.a), name(pan, b.b)];
      say(w, 1, `${A} and ${B} promise to leave each other's people alone, because ${BECAUSE[reason(b)]}`);
    }
  }
}
/** One year of a war in heaven. The one with more power strikes more often, and every blow has to be paid for. */
function fight(w: World, pan: Pan, b: Bond) {
  const A = pan.gods[b.a - 1];
  const B = pan.gods[b.b - 1];
  if (w.year >= b.next) {
    b.next = w.year + 3 + rint(w, 5);
    const g = wpick(w, [A, B], x => (x.id === self(pan) ? 0 : (1 + x.power) * might(x)));
    if (g && strikeAt(w, pan, g, g === A ? B : A)) b.hits[g === A ? 0 : 1]++;
  }
  const age = w.year - b.from;
  const tired = A.power + B.power < 14 ? 0.07 : 0.02;
  if (age >= HEAVEN.warMax || (age >= HEAVEN.warMin && chance(w, tired))) settle(w, pan, b);
}
function strikeAt(w: World, pan: Pan, g: God, v: God): boolean {
  const o = BLOWS.filter(q => g.power >= q.cost)
    .map(q => ({ q, c: aimOf(w, pan, g, v, q) }))
    .filter(x => x.c >= 0);
  const x = wpick(w, o, z => z.q.love[g.temper]);
  return !!x && land(w, pan, g, v, x.q, x.c);
}
/** Where a blow would fall, or -1 if it may not or cannot. */
function aimOf(w: World, pan: Pan, g: God, v: God, q: Blow): number {
  if (q.like && forbidden(pan, q.like)) return -1;
  const c = q.find(w, pan, g, v);
  return c >= 0 && !spared(w, pan, w.own[c]) ? c : -1;
}
function land(w: World, pan: Pan, g: God, v: God, q: Blow, c: number): boolean {
  const line = q.strike(w, pan, g, v, c);
  if (!line) return false;
  g.power -= q.cost;
  g.deeds++;
  g.last = q.name;
  g.lastY = w.year;
  blame(w, pan, g.id, v.id, 0.12);
  touch(w, pan, g.id, q.key, c, v.id);
  // Those below hear of every blow. The rest of the world hears of it when one of the two is a person's god.
  say(w, [g.id, v.id].includes(self(pan)) ? 2 : 1, line, c);
  return true;
}
/** A blow chosen by a player, in or out of a war. Out of one, it starts one. */
export function strikeWith(w: World, pan: Pan, g: God, v: God, k: number): string {
  const q = BLOWS[k];
  if (!q) return 'No such blow.';
  if (g.power < q.cost) return `That costs ${q.cost} divine points. You have ${Math.floor(g.power)}.`;
  const c = aimOf(w, pan, g, v, q);
  if (c < 0 || !land(w, pan, g, v, q, c)) {
    return `${v.name} has nothing that ${q.name.toLowerCase()} could hit.`;
  }
  const b = bondOr(w, pan, g.id, v.id);
  if (b.state === 'war') b.hits[g.id === b.a ? 0 : 1]++;
  else if (!foeOf(pan, v.id) && !foeOf(pan, g.id)) declare(w, pan, g.id, v.id);
  return '';
}
/** Whoever landed more blows and lost fewer worshippers has the better of it, and is paid in power. */
function settle(w: World, pan: Pan, b: Bond) {
  const [A, B] = [pan.gods[b.a - 1], pan.gods[b.b - 1]];
  const score =
    b.hits[0] - b.hits[1] + 4 * matchup(w, A, B) + 25 * (A.share - b.start[0] - (B.share - b.start[1]));
  const years = w.year - b.from;
  endWar(w, pan, b);
  if (Math.abs(score) < 1) {
    say(
      w,
      2,
      fresh(w, [
        `After ${years} years ${A.name} and ${B.name} stop fighting. Neither can say who won, and nobody dares to ask`,
        `${A.name} and ${B.name} have fought for ${years} years and are tired. The temples of both hold a feast of victory on the same day`,
        `The war between ${A.name} and ${B.name} ends as weather does. After ${years} years it is simply not there in the morning`,
        `After ${years} years ${A.name} and ${B.name} agree on one thing, which is that the other one started it. There is peace`,
      ]),
    );
    return;
  }
  const [win, lose] = score > 0 ? [A, B] : [B, A];
  spoils(w, pan, win, lose);
  if (lastBlow(w, pan, win, lose)) return;
  const pay = Math.floor(lose.power * 0.4);
  lose.power -= pay;
  win.power = Math.min(HEAVEN.full, win.power + pay);
  say(
    w,
    2,
    fresh(w, [
      `The war in heaven ends after ${years} years. ${lose.name} gives way to ${win.name}${pay ? `, and pays ${pay} power for the peace` : ''}`,
      `${lose.name} has had enough of ${win.name} after ${years} years. The sky clears${pay ? `, for a price of ${pay} power` : ''}`,
    ]),
    seat(w, pan, win.id),
  );
}
export function endWar(w: World, pan: Pan, b: Bond) {
  b.state = '';
  b.until = w.year + HEAVEN.truce;
  b.why.harm = (b.why.harm ?? 0) * 0.3;
  add(b, 'scar', -0.12);
  tellPlayer(w, pan, b);
}

// ---- Jealousy ------------------------------------------------------------------------------------------------------

const CURSE: Record<Temper, PowerKey> = {
  war: 'discord',
  harvest: 'drought',
  craft: 'discord',
  shadow: 'plague',
};
const TOUCHY: Record<Temper, number> = { war: 1.2, harvest: 0.7, craft: 0.7, shadow: 1.4 };
/** The gods count the player's gifts. One who gets none for long enough takes it out on the favourite. */
function jealousy(w: World, pan: Pan, s: Sky) {
  s.gifts = s.gifts.filter(q => w.year - q.y < HEAVEN.memory);
  if (!s.gifts.length) return;
  const you = self(pan);
  for (const g of living(pan)) {
    if (g.id === you || w.year < (s.sulk[g.id] ?? 0)) continue;
    const rival = favourite(s, g.id);
    if (rival.n < 1 || (rival.v && allied(pan, g.id, rival.v))) continue;
    // Looking after one's own is only natural, so a god's gifts to its own people offend less.
    const heat = rival.heat * (rival.v === you ? 0.5 : 1) - Math.min(1, regard(pan, g.id));
    if (heat < HEAVEN.jealousAt) continue;
    if (!chance(w, HEAVEN.jealousChance * TOUCHY[g.temper] * (heat - 1.2))) continue;
    const k = CURSE[g.temper];
    if (!allowed(w, pan, [1, k, rival.c]) || g.power < PW[k].cost * 2) continue;
    s.sulk[g.id] = w.year + HEAVEN.sulk;
    const place = nearCity(w, rival.c);
    if (miracle(w, g.id, k, rival.c)) continue;
    if (rival.v) add(bondOr(w, pan, g.id, rival.v), 'favour', -0.22);
    const whom = rival.v ? `those who pray to ${name(pan, rival.v)}` : 'people who pray to no god at all';
    say(
      w,
      2,
      fresh(w, [
        `${g.name} is jealous. You gave ${rival.n} gifts to ${whom}, and ${place} pays for it`,
        `${g.name} has been counting: ${rival.n} gifts from you to ${whom}. ${place} learns what that costs`,
      ]),
      rival.c,
    );
  }
}
/** Which other flock got the most of late, seen from one god. */
function favourite(s: Sky, g: number) {
  const last = s.gifts[s.gifts.length - 1].y;
  const by = new Map<number, { v: number; n: number; heat: number; c: number }>();
  let own = 0;
  for (const q of s.gifts) {
    const h = 1 - (last - q.y) / HEAVEN.memory;
    if (q.v === g) {
      own += h;
      continue;
    }
    const t = by.get(q.v) ?? { v: q.v, n: 0, heat: 0, c: q.c };
    t.n++;
    t.heat += h;
    t.c = q.c;
    by.set(q.v, t);
  }
  let best = { v: 0, n: 0, heat: 0, c: -1 };
  for (const t of by.values()) if (t.heat > best.heat) best = t;
  return { ...best, heat: best.heat - own };
}

// ---- Birth and death of gods ---------------------------------------------------------------------------------------

/** The faiths of a god go on, but no one is listening any more. Others may win them, or a new god may grow there. */
export function forget(w: World, pan: Pan, g: God) {
  const s = skyOf(w, pan);
  s.bonds = s.bonds.filter(b => b.a !== g.id && b.b !== g.id);
  s.gapY = w.year;
  g.aim = undefined;
  g.share = 0;
  g.realms = 0;
  touch(w, pan, g.id, 'fall', seat(w, pan, g.id));
  pan.of.forEach((x, i) => {
    if (x === g.id) pan.of[i] = 0;
  });
  if (pan.league?.g === g.id) pan.league = undefined;
  if (pan.offer?.g === g.id) pan.offer = undefined;
  pan.prayers = pan.prayers?.filter(q => q.by !== g.id);
  if (self(pan) !== g.id) return;
  become(w, pan, 0);
  say(w, 2, `You have no name any more, but your hand still reaches everywhere`);
}
/** Which god the player is from now on. Pacts and prayers are personal, so they start again. */
export function become(w: World, pan: Pan, g: number) {
  pan.you = g;
  pan.prayers = [];
  pan.offer = undefined;
  pan.pacts = [];
  pan.grudge = [];
  pan.nextOffer = w.year + 30;
  pan.nextPrayer = w.year + 4;
  pan.nextPlot = w.year + 50;
  if (!g) return;
  pan.gods[g - 1].aim = undefined;
  for (const b of skyOf(w, pan).bonds) tellPlayer(w, pan, b);
}
/** The faith without a god that has the most people, if any has enough to wake one. */
export function orphan(w: World, pan: Pan, least: number): number {
  let best = 0;
  let v = least * (w.stats.pop + 1);
  for (const r of w.religions) {
    if (r && !r.died && !pan.of[r.id] && r.pop > v) {
      v = r.pop;
      best = r.id;
    }
  }
  return best;
}
/** When the player changes how clever the gods are. */
export function setWits(w: World, pan: Pan, wise: boolean) {
  pan.wise = wise || undefined;
  for (const g of pan.gods) g.mind = wise ? mindFor(w, g.id) : undefined;
}
/** The year in heaven. */
export function heaven(w: World, pan: Pan) {
  const s = skyOf(w, pan);
  hearPlayer(w, pan);
  fadeOf(s);
  if (w.year % 5 === 0 || !s.bonds.length) weigh(w, pan);
  quarrels(w, pan, s);
  jealousy(w, pan, s);
  if (w.year % 20 === 0) s.spare = s.spare.filter(p => !w.pol[p].died);
}
