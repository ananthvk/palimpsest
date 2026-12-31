// The Pantheon: four gods live on what people believe. Each year of worship is power, and power is spent on the same
// miracles the player has. A god is nothing but the faiths that descend from the voice its first people heard.
import { SIGN } from './words/signs';
import { heardAs } from './bends';
import { apart } from './around';
import { clamp, dpow } from './dmath';
import { MINDS, worth } from './minds';
import { hash, rnd, rint, chance, pick, wpick } from './rng';
import { C, F, P, addRel, ev, index } from './core';
import { foundFaith, hook, nearCity } from './land';
import { godName } from './language';
import { PW, act, fee, type Act, type PowerKey } from './powers';
import { plot } from './plots';
import { answered, asked, listen, menace, type Prayer } from './prayers';
import { HARM, angry, bargain, betray, friends, league, mine, self, type Offer } from './pacts';
import {
  allied,
  allowed,
  felt,
  forget,
  heaven,
  newSky,
  reservoir,
  rivalOf,
  spiteFor,
  type Sky,
} from './heaven';
import { reachOf, type Held } from './divine/authority';
import type { Told, Was } from './divine/cult';
import type { Mask } from './divine/theft';
import type { World } from './types';

export type Temper = 'war' | 'harvest' | 'craft' | 'shadow';
export const TEMPER: Record<Temper, { name: string; note: string }> = {
  war: { name: 'god of war', note: 'Anoints heroes and starts holy wars.' },
  harvest: { name: 'god of the harvest', note: 'Feeds its people and sends them out to settle.' },
  craft: { name: 'god of the lamp', note: 'Whispers inventions and buys kings.' },
  shadow: { name: 'god of shadows', note: 'Sends plague, madness and doubt to whoever leads.' },
};
export interface God {
  id: number;
  name: string;
  temper: Temper;
  color: number;
  power: number;
  income: number;
  souls: number;
  share: number;
  cells: number;
  realms: number;
  best: number;
  fell: number;
  cul: number;
  rel: number;
  deeds: number;
  last: string;
  lastY: number;
  next: number;
  /** Its latest miracles, so that it does not repeat itself. */ did?: string[];
  /** The bred mind it thinks with, if any. See minds.ts. */ mind?: number[];
  /** What it means to do next. Only in the Pantheon sandbox, where it can be seen and stopped. */ aim?: Plan;
  /** Its step in heaven, see divine/ranks.ts. */ rank?: number;
  /** The province it came from, for those that came from one. */ root?: number;
  /** The year it woke, if later than the others. */ born?: number;
  /** What it was before it was a god, what it is a god of, and the story so far. See divine/. */ was?: Was;
  /** How close it is to coming apart, 0 to 1, and how many of its calamities are still remembered. See divine/strain.ts. */
  strain?: number;
  dread?: number;
  /** How well it hears its people over the noise of engines, around 1. See divine/engines.ts. */ heard?: number;
  /** Said more closely, as “the bees”. */ what?: string;
  auth?: Held[];
  tale?: Told[];
  /** Dead gods whose prayers it answers in their name. */ masks?: Mask[];
  /** It expects thieves until this year. */ wary?: number;
  /** How it ended, when it did not simply fade. */ end?: string;
  /** Played by a person. */ player?: boolean;
  /** How tired the world is of each of its miracles. */ worn?: Partial<Record<PowerKey, number>>;
}
export interface Pan {
  gods: God[];
  of: number[];
  by: number;
  /** The colour of the god whose first faith is being founded. */ dye?: number;
  phase: 'choose' | 'live' | 'won' | 'lost';
  why: string;
  when: number;
  cands: number[];
  end: number;
  goal: number;
  hist: number[][];
  hard: number;
  wise?: boolean;
  /** Breeding only: the first god is played like a rival. */ pilot?: boolean;
  prayers?: Prayer[];
  prayerId?: number;
  nextPrayer?: number;
  lastKind?: string;
  answered?: number;
  offer?: Offer;
  pacts?: number[];
  grudge?: number[];
  nextOffer?: number;
  /** The gods sworn against one of their own. */ league?: { g: number; from: number };
  nextLeague?: number;
  nextStrike?: number;
  nextPlot?: number;
  lastPlot?: number;
  foiled?: number;
  /** The Pantheon sandbox: no price, no end, and the gods have relations of their own. */ free?: boolean;
  /** The player pays for miracles there like any god, and orders nobody about. */ fair?: boolean;
  /** Which god the player is there, or 0 for an unnamed hand. Absent in the Pantheon, where it is the first. */ you?: number;
  sky?: Sky;
}
export const PAN_FIRST = 240;
export const PAN_SPAN = 1100;
export const PAN_GOAL = 0.6;
export const PAN_CAP = 40;
const START = 4;
/** The first four belong to the Pantheon. The rest are for a fuller sky. */
export const HUE = [0xe0a92e, 0xb23f5c, 0x2f8f93, 0x7d5fb0, 0x5a8f3c, 0xd06a2c, 0x3f68b5, 0x8c5a44];
const shade = (c: number, k: number) => {
  const q = (s: number) =>
    Math.min(255, Math.max(0, Math.round(((c >> s) & 255) * k + (k > 1 ? 14 * (k - 1) * 4 : 0))));
  return (q(16) << 16) | (q(8) << 8) | q(0);
};

/** Offer the player the strongest peoples of the first age. */
export function openPantheon(w: World, hard = 1, wise = false, free = false) {
  w.pan = {
    gods: [],
    of: [],
    by: 0,
    phase: 'choose',
    why: '',
    when: 0,
    cands: w.cultures
      .filter(c => c && !c.died && c.cells > 25)
      .sort((a, b) => b.pop - a.pop)
      .slice(0, 6)
      .map(c => c.id),
    end: w.year + PAN_SPAN,
    goal: PAN_GOAL,
    hist: [],
    hard,
    ...(wise ? { wise } : {}),
    ...(free ? { free } : {}),
    prayers: [],
    prayerId: 0,
  };
  if (!free) w.bend = 'pantheon';
}
export function choosePeople(w: World, cul: number, name: string) {
  const pan = w.pan!;
  const above = !!pan.free && !cul;
  if (pan.phase !== 'choose' || (!above && !pan.cands.includes(cul))) return;
  if (pan.free) pan.you = above ? 0 : 1;
  const first = above ? pan.cands[0] : cul;
  const m = w.m;
  const tm: Temper[] = ['war', 'harvest', 'craft', 'shadow'];
  // Rivals take peoples of like strength, preferring those who live far from each other.
  const taken = [first];
  const far = (a: number, b: number) => Math.sqrt(apart(m, w.cultures[a].home, w.cultures[b].home));
  const all = w.cultures.filter(c => c && !c.died && c.cells > 14).map(c => c.id);
  while (taken.length < START) {
    let b = 0;
    let bs = -1;
    for (const c of all) {
      if (taken.includes(c)) continue;
      const s = Math.sqrt(w.cultures[c].pop + 1) * (20 + Math.min(...taken.map(t => far(t, c))));
      if (s > bs) {
        bs = s;
        b = c;
      }
    }
    if (!b) break;
    taken.push(b);
  }
  pan.phase = 'live';
  const mean = taken.reduce((s, c) => s + w.cultures[c].pop, 0) / taken.length;
  taken.forEach((c, k) => {
    const cu = w.cultures[c];
    const led = k > 0 || above;
    awaken(w, c, {
      // Smaller peoples hear the voice more clearly, so no one starts far behind.
      ear: clamp(0.62 + 0.3 * (1 - cu.pop / (mean + 1)), 0.4, 0.92),
      name: led ? '' : name.trim(),
      temper: led ? tm[(k + (hash(w.cfg.seed, 5) % 4)) % 4] : 'harvest',
      power: led ? 6 : 10,
      mind: led && !!pan.wise,
    });
  });
  pan.end = w.year + PAN_SPAN;
  if (pan.free) pan.sky = newSky(w.year, pan.gods.length);
  for (const id of w.alive) {
    const p = w.pol[id];
    const r = w.rel[p.cap];
    if (pan.of[r]) p.rel = r;
  }
  count(w);
  for (const g of pan.gods) g.income = worship(pan, g);
}
/** The power a year that worship alone gives a god. */
const worship = (pan: Pan, g: God) => 0.05 + 0.92 * dpow(g.share, 0.62) * (g.id === self(pan) ? 1 : pan.hard);
interface Birth {
  ear: number;
  name: string;
  temper: Temper;
  power: number;
  mind: boolean;
  color?: number;
  /** The faith it grows out of, instead of a whole people. */ from?: number;
  /** Or the place where it is heard. */ at?: number;
  /** What the chronicle says. */ line?: string;
  /** What its faith is called, if not something its people come up with. */ faith?: string;
}
export const mindFor = (w: World, k: number) => MINDS[(k + (hash(w.cfg.seed, 6) & 7)) % MINDS.length];
/** A people hears a voice for the first time. The god is whatever they believe about it. */
export function awaken(w: World, c: number, b: Birth): God {
  const pan = w.pan!;
  const k = pan.gods.length;
  const m = w.m;
  const hears = (i: number) =>
    b.from ? w.rel[i] === b.from : b.at !== undefined ? apart(m, i, b.at) < 90 : w.cul[i] === c;
  let home = b.at ?? w.cultures[c].home;
  for (const i of m.landCells) if (hears(i) && (!hears(home) || w.pop[i] > w.pop[home])) home = i;
  const cu = b.from || b.at !== undefined ? w.cultures[w.cul[home] || c] : w.cultures[c];
  // A voice inside another god's faith is only heard near where it speaks.
  const near = (i: number) => apart(m, i, home) < 80;
  const local = !!b.from && !!pan.of[b.from];
  const color = b.color ?? HUE[k % HUE.length];
  pan.by = k + 1;
  pan.dye = color;
  const r = foundFaith(w, home, [w.religions[w.rel[home]]], 'prophet', true);
  delete pan.dye;
  const nm = b.name ? b.name.slice(0, 28) : godName(w, w.langs, cu.lang);
  r.god = nm;
  if (b.faith) r.name = b.faith;
  r.how = `The first to hear ${nm} were the ${cu.name}`;
  r.zeal = clamp(r.zeal, 0.6, 0.8);
  pan.by = 0;
  const flock = m.landCells.filter(i => hears(i) && (!local || near(i)));
  for (const i of flock) addRel(w, i, r.id, b.ear);
  const g: God = {
    id: k + 1,
    name: nm,
    temper: b.temper,
    color,
    power: b.power,
    income: 0,
    souls: 0,
    share: 0,
    cells: 0,
    realms: 0,
    best: 0,
    fell: 0,
    cul: c,
    rel: r.id,
    deeds: 0,
    last: '',
    lastY: 0,
    next: w.year + 8 + rint(w, 20),
    ...(b.mind && MINDS.length ? { mind: mindFor(w, k) } : {}),
  };
  pan.gods.push(g);
  ev(
    w,
    'god',
    3,
    b.line
      ? `${b.line}. The ${C(cu)} call the new faith ${F(r)}`
      : `${nm} speaks, and the ${C(cu)} listen. They call their faith ${F(r)}`,
    home,
  );
  return g;
}
export function count(w: World) {
  const pan = w.pan!;
  const m = w.m;
  const G = pan.gods;
  const s = G.map(() => 0);
  const c = G.map(() => 0);
  const by = new Map<number, number>();
  let tot = 0;
  for (const i of m.landCells) {
    const p = w.pop[i];
    tot += p;
    const a = pan.of[w.rel[i]];
    const b = w.rel2[i] ? pan.of[w.rel2[i]] : 0;
    const x = w.rmix[i];
    if (a) {
      s[a - 1] += p * (1 - x);
      c[a - 1]++;
      by.set(w.rel[i], (by.get(w.rel[i]) ?? 0) + p);
    }
    if (b) s[b - 1] += p * x;
  }
  for (const g of G) {
    g.souls = s[g.id - 1];
    g.share = g.souls / (tot + 1);
    g.cells = c[g.id - 1];
    if (pan.phase === 'live') g.best = Math.max(g.best, g.share);
    let bp = -1;
    for (const [r, p] of by) {
      if (pan.of[r] === g.id && p > bp) {
        bp = p;
        g.rel = r;
      }
    }
    g.realms = 0;
  }
  for (const id of w.alive) {
    const o = pan.of[w.pol[id].rel];
    if (o) G[o - 1].realms++;
  }
}
export const reaches = (w: World, g: number, c: number) => {
  const pan = w.pan!;
  return c >= 0 && (pan.of[w.rel[c]] === g || (w.rel2[c] > 0 && w.rmix[c] > 0.08 && pan.of[w.rel2[c]] === g));
};
/** What a miracle costs this god here. Far from every shrine it costs double. A repeated one costs more, unless someone prayed for it. */
export function panCost(w: World, g: number, k: PowerKey, c: number, a?: number): number {
  const at = a ? (w.pol[a]?.cap ?? c) : c;
  return (
    (g === self(w.pan!) && asked(w, w.pan!, k, c, a) ? PW[k].cost : fee(w.pan!.gods[g - 1], k)) *
    (reaches(w, g, at) || (c >= 0 && PW[k].target !== 'realm' && reaches(w, g, c)) ? 1 : 2)
  );
}
export function miracle(w: World, g: number, k: PowerKey, c: number, a?: number, b?: number): string {
  const pan = w.pan!;
  const G = pan.gods[g - 1];
  const me = g === self(pan);
  const free = me && !!asked(w, pan, k, c, a);
  // In the Pantheon sandbox the player pays nothing. The other gods still live on worship.
  const cost = me && pan.free && !pan.fair ? 0 : panCost(w, g, k, c, a);
  if (G.power < cost) {
    return `That costs ${cost} power${cost >= 2 * (free ? PW[k].cost : fee(G, k)) ? ', double because no one worships you there' : ''}. You have ${Math.floor(G.power)}.`;
  }
  const v = me || pan.free ? touched(w, k, c, a, b) : 0;
  pan.by = g;
  const e = act(w, { y: w.year, k, c, a, b });
  pan.by = 0;
  if (e) return e;
  G.power -= cost;
  if (!free) G.worn = { ...G.worn, [k]: (G.worn?.[k] ?? 0) + 1 };
  G.deeds++;
  G.last = PW[k].name;
  G.lastY = w.year;
  if (me) answered(w, pan, k, c, a);
  if (me && v && v !== g && HARM.has(k) && friends(w, pan, v)) betray(w, pan, pan.gods[v - 1]);
  if (pan.free) felt(w, pan, g, k, c, v);
  return '';
}
/** Whose people a miracle lands on: a god's id, or 0. */
export function touched(w: World, k: PowerKey, c: number, a?: number, b?: number): number {
  const pan = w.pan!;
  const realm = (id: number) => w.pol[id]?.rel ?? 0;
  if (k === 'hatred') return pan.of[realm(b ?? 0)] ?? 0;
  return pan.of[PW[k].target === 'cell' ? w.rel[c] : realm(a || w.own[c])] ?? 0;
}
const isPower = (x: Act): x is Act & { k: PowerKey } => x.k in PW;
/** Anything the player does to the world, by the rules of the game being played. */
export function perform(w: World, x: Act): string {
  const pan = w.pan;
  if (!pan || !isPower(x)) return act(w, x);
  if (pan.phase === 'choose') return 'Choose your people first.';
  const me = x.g ?? self(pan);
  const god = pan.gods[me - 1];
  if (pan.fair && (!god || god.fell)) return 'You are nobody yet. Be born as a god first.';
  if (!pan.free || (god && !god.fell)) return miracle(w, me, x.k, x.c, x.a, x.b);
  const v = x.c >= 0 || x.a ? touched(w, x.k, x.c, x.a, x.b) : 0;
  const e = act(w, x);
  if (!e) felt(w, pan, 0, x.k, x.c, v);
  return e;
}
export type Plan = [w: number, k: PowerKey, c: number, a?: number, b?: number];
/** Choose what a rival god does next. Exported so test players can borrow it. */
export function plan(w: World, g: God): Plan | null {
  const pan = w.pan!;
  const m = w.m;
  const o: Plan[] = [];
  const T = g.temper;
  const you = self(pan);
  const rival = g.id !== you;
  const ours = w.alive
    .map(i => w.pol[i])
    .filter(p => pan.of[p.rel] === g.id)
    .sort((a, b) => b.pop - a.pop);
  const sworn = rival && friends(w, pan, g.id);
  const sore = rival && angry(w, pan, g.id);
  /** Gods this one has promised to leave alone. */
  const safe = (x: number) => (sworn && x === you) || (!!pan.free && x > 0 && allied(pan, g.id, x));
  const foes = pan.gods
    .filter(x => x.id !== g.id && !x.fell && !safe(x.id))
    .sort((a, b) => b.share - a.share);
  const oath = pan.league && pan.league.g !== g.id && !safe(pan.league.g);
  const top = sore
    ? pan.gods[you - 1]
    : oath
      ? pan.gods[pan.league!.g - 1]
      : pan.free
        ? rivalOf(pan, g, foes)
        : foes[0];
  if (!top) return null;
  const them = w.alive
    .map(i => w.pol[i])
    .filter(p => pan.of[p.rel] === top.id)
    .sort((a, b) => b.pop - a.pop);
  let own = -1;
  let front = -1;
  let wild = -1;
  let ft = -1;
  const lc = m.landCells;
  for (let k = 0; k < 160; k++) {
    const i = lc[rint(w, lc.length)];
    const a = pan.of[w.rel[i]];
    const b = w.rel2[i] ? pan.of[w.rel2[i]] : 0;
    if (a === g.id) {
      if (own < 0 || w.pop[i] > w.pop[own]) own = i;
    } else if (b === g.id && !safe(a)) {
      if (front < 0 || w.pop[i] > w.pop[front]) front = i;
    } else if (!a) {
      if (wild < 0 || w.pop[i] > w.pop[wild]) wild = i;
    }
    if (a === top.id && (ft < 0 || w.pop[i] > w.pop[ft])) ft = i;
  }
  const R = ours[0];
  const X = them[0];
  const wit = rival ? pan.hard * pan.hard * pan.hard : 1;
  if (front >= 0) o.push([4 * wit, 'convert', front]);
  if (own >= 0) {
    o.push(
      [T === 'harvest' ? 5 : 1.6, 'bless', own],
      [T === 'craft' ? 6 : 1.4, 'inspire', own],
      [T === 'harvest' ? 4 : 1, 'settle', own],
    );
    if (w.plag[own] > 0) o.push([5, 'heal', own]);
  }
  if (wild >= 0 && g.power > 12) o.push([2.6 * wit, 'prophet', wild]);
  if (R) {
    const hurt = R.wars > 0 && R.exhaust > 0.25;
    o.push([T === 'war' ? 4 : 1.6, 'anoint', R.cap, R.id], [T === 'craft' ? 3 : 0.8, 'gold', R.cap, R.id]);
    if (hurt) o.push([3, 'peace', R.cap, R.id]);
    if (R.unrest > 0.35) o.push([3, 'calm', R.cap]);
    const nb = [...R.relto]
      .filter(
        ([q, r]) =>
          r.border > 1 &&
          !w.pol[q].died &&
          pan.of[w.pol[q].rel] !== g.id &&
          !safe(pan.of[w.pol[q].rel]) &&
          w.pol[q].mil < R.mil * 0.9,
      )
      .map(([q]) => w.pol[q]);
    if (nb.length && !R.wars) {
      const q = pick(w, nb);
      o.push([T === 'war' ? 7 : 1.6, 'hatred', R.cap, R.id, q.id]);
    }
  }
  const spite =
    (T === 'shadow' ? 1.9 : T === 'war' ? 0.8 : 0.45) *
    (top.share > g.share * 1.4 ? 1.7 : 1) *
    (top.share > 0.36 ? 2 : 1) *
    (sore ? 2.2 : 1) *
    (oath ? 1.7 : 1) *
    (pan.free ? spiteFor(pan, g, top) : 1);
  if (X) {
    o.push(
      [1.6 * spite, 'madden', X.cap, X.id],
      [2 * spite, 'smite', X.cap, X.id],
      [(X.cells > 90 ? 3 : 0.6) * spite, 'schism', X.cap, X.id],
    );
  }
  if (ft >= 0) {
    o.push(
      [2 * spite, 'drought', ft],
      [(front >= 0 ? 2.4 : 1.2) * spite, 'plague', front >= 0 ? front : ft],
      [1.4 * spite, 'discord', ft],
      [0.5 * spite, 'quake', ft],
    );
    if (g.power > 24) o.push([0.8 * spite, 'meteor', ft]);
  }
  // A temple belongs where people half believe. At home it would only preach to the faithful.
  if (g.power >= PW.shrine.cost) {
    let at: World['cities'][0] | null = null;
    for (const c of w.cities) {
      if (
        c &&
        !c.dead &&
        w.rel2[c.cell] &&
        pan.of[w.rel2[c.cell]] === g.id &&
        w.rmix[c.cell] > 0.08 &&
        pan.of[w.rel[c.cell]] !== g.id &&
        !safe(pan.of[w.rel[c.cell]]) &&
        (!at || c.pop > at.pop) &&
        c.wonders.filter(q => !q.gone).length < 4
      ) {
        at = c;
      }
    }
    if (at) o.push([(T === 'craft' ? 6 : 2.6) * wit, 'shrine', at.cell]);
  }
  if (g.power >= PW.holywar.cost) {
    const prey = w.alive
      .map(i => w.pol[i])
      .filter(
        p =>
          pan.of[p.rel] !== g.id &&
          !safe(pan.of[p.rel]) &&
          [...p.relto].some(
            ([q, r]) =>
              r.border > 1 &&
              !w.pol[q].died &&
              pan.of[w.pol[q].rel] === g.id &&
              !w.pol[q].wars &&
              w.pol[q].mil > p.mil * 0.6,
          ),
      )
      .sort((a, b) => b.pop - a.pop)[0];
    if (prey) o.push([T === 'war' ? 8 : 2.4 * wit, 'holywar', prey.cap, prey.id]);
  }
  // Bred minds would turn hearts all day. A god who says the same thing three times running is a bore.
  const did = rival || g.mind ? (g.did ?? []) : [];
  const bore = g.mind && did.length > 1 ? did.slice(-2).map(q => q.split(' ')[0]) : ['', '.'];
  const can = o.filter(
    x =>
      g.power >= panCost(w, g.id, x[1], x[2], x[3]) &&
      !(bore[0] === bore[1] && x[1] === bore[0]) &&
      (!pan.free || allowed(w, pan, x)),
  );
  const tired = (x: Plan) =>
    (g.auth ? (reachOf(g, x[1]) < 1 ? 2.2 : 0.6) : 1) *
    did.reduce((s, q) => {
      const [k, a] = q.split(' ');
      return s * (k === x[1] ? (+a === (x[3] ?? w.own[x[2]]) ? 0.15 : 0.85) : 1);
    }, 1);
  if (!g.mind) return wpick(w, can, x => x[0] * tired(x)) ?? null;
  const lead = g.share - Math.max(0, ...pan.gods.filter(x => x !== g).map(x => x.share));
  const rich = g.power / PAN_CAP;
  const best = wpick(w, [...can, null], x =>
    x ? x[0] * tired(x) * worth(g.mind!, x[1], lead, rich) : worth(g.mind!, 'wait', lead, rich),
  );
  return best ?? null;
}
export interface Advice {
  k: PowerKey;
  c: number;
  cost: number;
  s: string;
}
/** What the player's own priests would do. Looks only: chance is put back as it was, so asking never changes history. */
export function advise(w: World): Advice | null {
  const pan = w.pan;
  const g = pan && mine(pan);
  if (!pan || !g || pan.phase !== 'live' || g.fell) return null;
  const seed = w.rng;
  const WORTH: Partial<Record<PowerKey, number>> = {
    convert: 9,
    prophet: 8,
    anoint: 7,
    shrine: 6,
    holywar: 5,
    schism: 4,
    settle: 3,
  };
  let b: Plan | null = null;
  const v = (p: Plan) =>
    (WORTH[p[1]] ?? 1) *
    (HARM.has(p[1]) &&
    pan.of[w.rel[p[2]]] > 0 &&
    pan.of[w.rel[p[2]]] !== g.id &&
    friends(w, pan, pan.of[w.rel[p[2]]])
      ? 0
      : 1);
  for (let k = 0; k < 12; k++) {
    const p = plan(w, g);
    if (p && v(p) > 0 && (!b || v(p) > v(b))) b = p;
  }
  w.rng = seed;
  if (!b) return null;
  const [, k, c, a, d] = b;
  const at = nearCity(w, c);
  const R = a ? P(w.pol[a]) : '';
  const why: Partial<Record<PowerKey, string>> = {
    convert: `Turn hearts near ${at}. ${w.rel2[c] && pan.of[w.rel2[c]] === g.id && w.rmix[c] > 0.25 ? 'Many of them believe already' : 'A few of them whisper your name, and that is how it starts'}`,
    prophet: `Send a prophet to ${at}. No god has claimed those people`,
    anoint: `Anoint a hero in ${R}. What it conquers will hear of you`,
    shrine: `Raise a great temple in ${at}. It will win souls long after we are dust`,
    holywar: `Call a holy war on ${R}. Our realms stand all around it`,
    schism: `Split the crown of ${R}. It carries a rival's name`,
    settle: `Send settlers out from ${at}. They will take you with them`,
    bless: `Bless the harvest around ${at}. Full bellies make more believers`,
    inspire: `Inspire a genius near ${at}`,
    heal: `Heal the sick near ${at}`,
    calm: `Calm the people near ${at}`,
    gold: `Rain gold on ${R}. An unpaid army is a short war`,
    peace: `Impose peace on ${R}. It is bleeding`,
    hatred: d ? `Kindle hatred: set ${R} on ${P(w.pol[d])}` : '',
    madden: `Send madness to the ruler of ${R}`,
    smite: `Smite the ruler of ${R}`,
  };
  return { k, c, cost: panCost(w, g.id, k, c, a), s: why[k] || `${PW[k].name} near ${at}` };
}
/** What the god had in mind, if it still can. Otherwise something new. */
function takeAim(w: World, g: God): Plan | null {
  const p = g.aim;
  const holds = p && g.power >= panCost(w, g.id, p[1], p[2], p[3]) && allowed(w, w.pan!, p) && still(w, g, p);
  return holds ? p : plan(w, g);
}
/** Years pass between the thought and the deed. Is this still the same people, and still someone it may touch? */
function still(w: World, g: God, [, k, c, a, b]: Plan): boolean {
  const pan = w.pan!;
  if (a && (!w.pol[a] || w.pol[a].died)) return false;
  if (b && (!w.pol[b] || w.pol[b].died)) return false;
  const v = touched(w, k, c, a, b);
  return HARM.has(k)
    ? v !== g.id && !(v && allied(pan, g.id, v))
    : k === 'prophet'
      ? !v
      : k === 'shrine' || v === g.id;
}
export function pantheon(w: World) {
  const pan = w.pan;
  if (!pan || pan.phase === 'choose') return;
  if (w.year % 2 === 0) count(w);
  const G = pan.gods;
  const you = self(pan);
  if (pan.phase === 'live') league(w, pan);
  const sworn = (g: God) =>
    !!pan.league && pan.league.g !== g.id && !(pan.league.g === you && friends(w, pan, g.id));
  for (const g of G) {
    if (g.fell) continue;
    g.income = worship(pan, g) * (sworn(g) ? 1.4 : 1) * (g.heard ?? 1) * heardAs(w, g.share, G.length);
    g.power = pan.free ? reservoir(g) : Math.min(PAN_CAP, g.power + g.income);
    if (g.worn) {
      for (const k in g.worn) {
        const v = g.worn[k as PowerKey]! * 0.95;
        if (v < 0.05) delete g.worn[k as PowerKey];
        else g.worn[k as PowerKey] = v;
      }
    }
    if (w.year > (g.born ?? pan.end - PAN_SPAN) + 30 && g.share < 0.004) {
      g.fell = w.year;
      if (pan.free) forget(w, pan, g);
      ev(w, 'god', 3, `The last shrine of ${g.name} goes cold. A god no one remembers is not a god`, -1);
    }
    if ((g.id !== you || pan.pilot) && pan.phase === 'live' && w.year >= g.next && !g.fell) {
      index(w);
      const p = pan.free ? takeAim(w, g) : plan(w, g);
      g.next =
        w.year + (sworn(g) ? 2 + rint(w, Math.round(8 / pan.hard)) : 4 + rint(w, Math.round(15 / pan.hard)));
      if (g.mind) g.next = w.year + 2 + rint(w, 3);
      if (p && !miracle(w, g.id, p[1], p[2], p[3], p[4])) {
        g.did = [...(g.did ?? []), `${p[1]} ${p[3] ?? w.own[p[2]]}`].slice(-4);
      }
      if (pan.free) g.aim = plan(w, g) ?? undefined;
    }
  }
  const lead = G[you - 1];
  if (pan.free) {
    index(w);
    heaven(w, pan);
  }
  if (pan.phase === 'live' && !lead && pan.free) menace(w, pan);
  if (pan.phase === 'live' && lead && !lead.fell && !pan.pilot) {
    index(w);
    menace(w, pan);
    listen(w, pan);
    plot(w, pan);
    bargain(w, pan);
  }
  if (w.year % 10 === 0) pan.hist.push(G.map(g => g.share));
  if (pan.phase !== 'live' || pan.free) return;
  const me = G[0];
  const best = [...G].sort((a, b) => b.share - a.share)[0];
  const done = (won: boolean, why: string) => {
    pan.phase = won ? 'won' : 'lost';
    pan.why = why;
    pan.when = w.year;
    ev(w, 'god', 3, why, -1);
  };
  if (me.fell) done(false, `No one alive remembers the name ${me.name}`);
  else if (best.share >= pan.goal) done(best === me, `${SIGN.won} now pray to ${best.name}`);
  else if (w.year >= pan.end) {
    done(best === me, `${SIGN.closes}, and ${best.name} is the name most often spoken`);
  }
}
void rnd;
void chance;
void P;
void nearCity;
void F;
void shade;
/** Who a new faith belongs to: the god who called it, the god of its parent, or no one. */
export function claim(w: World, id: number, parents: number[], how: string) {
  const pan = w.pan!;
  let g = pan.by || (parents.length ? (pan.of[parents[0]] ?? 0) : 0);
  if (!pan.by && how === 'syncretic' && !g) g = pan.of[parents[1]] ?? 0;
  if (!pan.by && how === 'schism' && g && rnd(w) < 0.3) g = 0;
  const k = pan.of.filter(x => x === g).length;
  pan.of[id] = g;
  if (g) {
    w.religions[id].color = shade(
      pan.dye ?? pan.gods[g - 1]?.color ?? HUE[g - 1],
      [1, 0.88, 1.12, 0.8, 1.2, 0.94][k % 6],
    );
  }
}
hook.claim = claim;
