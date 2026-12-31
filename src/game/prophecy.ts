// The Oracle game. You speak prophecies about a world that does not know you are there, then you
// have to make them come true. Odds are measured by actually running the future many times.
import { rnd, rint, pick, hash, type HasRng } from '../sim/rng';
import { upper, cellsOf, index, P, V, F, C } from '../sim/core';
import { TECHS, canLearn, has } from '../sim/tech';
import { step } from '../sim/step';
import { thaw, type Frozen } from '../sim/snapshot';
import type { StaticMap } from '../sim/terrain';
import type { World } from '../sim/types';
import type { Power, PowerKey } from '../sim/powers';

export type Kind =
  | 'fall'
  | 'stand'
  | 'grow'
  | 'shrink'
  | 'capture'
  | 'lose'
  | 'faith'
  | 'crown'
  | 'kneel'
  | 'learn'
  | 'outgrow'
  | 'split';
export interface Prophecy {
  id: number;
  kind: Kind;
  s: string;
  by: number;
  a: number;
  b: number;
  n: number;
  odds: number;
  live: number;
  /** What the last deed did to its odds, once that has been measured. */
  moved?: { k: PowerKey; y: number; from: number; to: number };
  pay: number;
  state: 'hand' | 'open' | 'kept' | 'broken';
  at: number;
  c: number;
}
export interface Boon {
  key: string;
  name: string;
  note: string;
}
export const BOONS: Boon[] = [
  { key: 'well', name: 'Deep well', note: '+4 influence at the start of every chapter.' },
  { key: 'sickle', name: 'Harvest lord', note: 'Powers over land cost half.' },
  { key: 'whisper', name: 'Voice in the crowd', note: 'Powers over people cost half.' },
  { key: 'puppet', name: 'Hand on the throne', note: 'Powers over rulers cost half.' },
  { key: 'borders', name: 'Map maker', note: 'Powers over realms cost 2 less.' },
  { key: 'tongue', name: 'Second tongue', note: 'You may speak one more prophecy each chapter.' },
  {
    key: 'gambler',
    name: "Madman's wager",
    note: 'Prophecies given less than 1 chance in 6 pay half as much again.',
  },
  { key: 'streak', name: 'Growing legend', note: 'Each prophecy kept in a row pays 12% more than the last.' },
  { key: 'martyr', name: 'Generous scribes', note: 'A broken prophecy still pays a third.' },
  { key: 'eyes', name: 'More stars', note: 'Three more prophecies to choose from.' },
  { key: 'hoard', name: 'Patient god', note: 'Unspent influence carries over in full.' },
  { key: 'hand', name: 'First touch', note: 'The first miracle of every chapter is free.' },
  { key: 'echo', name: 'Standing ovation', note: 'Each kept prophecy gives back 3 more influence.' },
  {
    key: 'crow',
    name: 'Friend of crows',
    note: 'Prophecies of ruin pay a third more: falls, losses, splits and shrinking.',
  },
  {
    key: 'laurel',
    name: 'Friend of kings',
    note: 'Prophecies of glory pay a third more: growth, conquest and new crowns.',
  },
  { key: 'slow', name: 'Slow sand', note: 'Every chapter lasts 20 years longer.' },
  {
    key: 'early',
    name: 'Ahead of the clock',
    note: 'A prophecy that comes true with 30 years to spare pays a third more.',
  },
  { key: 'trust', name: 'A true believer', note: 'Win back one lost candle.' },
];
export interface Game {
  on: boolean;
  chapter: number;
  start: number;
  end: number;
  phase: 'choose' | 'live' | 'boon' | 'over' | 'won';
  inf: number;
  candles: number;
  renown: number;
  got: number;
  need: number;
  slots: number;
  hand: Prophecy[];
  said: Prophecy[];
  boons: string[];
  offer: string[];
  streak: number;
  rng: number;
  best: number;
  endless: boolean;
  /** Miracles worked this chapter. */ used?: number;
  past: Prophecy[];
}
export const SPAN = 70;
export const CHAPTERS = 8;
export const FIRST = 520;
export const TARGET = (c: number) => Math.round(14 + 7.5 * (c - 1) + 0.9 * (c - 1) * (c - 1));
export const newGame = (seed: number, year: number): Game => ({
  on: true,
  chapter: 1,
  start: year,
  end: year + SPAN,
  phase: 'choose',
  inf: 12,
  candles: 3,
  renown: 0,
  got: 0,
  need: TARGET(1),
  slots: 3,
  hand: [],
  said: [],
  boons: [],
  offer: [],
  streak: 0,
  rng: hash(seed, 4242) | 0,
  best: 0,
  endless: false,
  past: [],
});
export const priceOf = (g: Game | null, p: Power): number => {
  if (!g?.on) return 0;
  const h = (k: string) => g.boons.includes(k);
  if (h('hand') && !g.used) return 0;
  let c = p.cost;
  if (
    (p.group === 'Land' && h('sickle')) ||
    (p.group === 'People' && h('whisper')) ||
    (p.group === 'Rulers' && h('puppet'))
  ) {
    c = Math.ceil(c / 2);
  }
  if (p.group === 'Realms' && h('borders')) c = Math.max(1, c - 2);
  return c;
};
const RUIN: Kind[] = ['fall', 'shrink', 'lose', 'split'];
const GLORY: Kind[] = ['grow', 'outgrow', 'capture', 'crown', 'kneel'];
export const payFor = (odds: number, g?: Game, kind?: Kind) => {
  const o = Math.max(0.03, Math.min(0.97, odds));
  let p = 7 * Math.pow(1 / o, 0.57);
  if (g?.boons.includes('gambler') && o < 0.167) p *= 1.5;
  if (
    g &&
    kind &&
    ((g.boons.includes('crow') && RUIN.includes(kind)) ||
      (g.boons.includes('laurel') && GLORY.includes(kind)))
  ) {
    p *= 1.33;
  }
  return Math.round(p);
};

/** 1 when it has come true, -1 when it no longer can, 0 while it is open. */
export function judge(w: World, p: Prophecy): number {
  const a = w.pol[p.a];
  const due = w.year >= p.by;
  const yes = (v: boolean) => (v ? 1 : due ? -1 : 0);
  switch (p.kind) {
    case 'fall':
      return yes(!!a.died);
    case 'stand':
      return a.died ? -1 : due ? 1 : 0;
    case 'grow':
      return a.died ? -1 : yes(a.cells >= p.n);
    case 'shrink':
      return yes(!!a.died || a.cells <= p.n);
    case 'capture':
      return w.pol[p.b].died ? -1 : yes(w.own[w.cities[p.a].cell] === p.b);
    case 'lose':
      return a.died ? 1 : yes(w.own[w.cities[p.b].cell] !== p.a);
    case 'faith':
      return a.died ? -1 : yes(a.rel === p.b);
    case 'crown':
      return yes(w.alive.some(q => w.pol[q].cul === p.a && w.pol[q].cells >= 12));
    case 'kneel':
      return yes(a.over === p.b || (!!a.died && a.end.includes(w.pol[p.b].name)));
    case 'learn':
      return a.died ? -1 : yes(has(w.k0[a.cap], w.k1[a.cap], p.n));
    case 'outgrow':
      return a.died ? -1 : yes(!!w.pol[p.b].died || a.cells > w.pol[p.b].cells);
    case 'split':
      return a.died
        ? -1
        : yes(w.alive.some(q => w.pol[q].parent === p.a && w.pol[q].born > p.at && w.pol[q].cells >= 8));
  }
}
export function candidates(w: World, g: HasRng, by: number, n: number): Prophecy[] {
  index(w);
  const out: Prophecy[] = [];
  const seen = new Set<string>();
  const all = w.alive
    .map(i => w.pol[i])
    .filter(p => p.cells >= 8)
    .sort((a, b) => b.pop - a.pop);
  const top = all.slice(0, 26);
  if (top.length < 3) return out;
  const add = (kind: Kind, s: string, a: number, b = 0, x = 0, c = -1) => {
    const k = `${kind}${a}`;
    if (seen.has(k)) return;
    seen.add(k);
    out.push({
      id: 0,
      kind,
      s: upper(s),
      by,
      a,
      b,
      n: x,
      odds: 0,
      live: 0,
      pay: 0,
      state: 'hand',
      at: w.year,
      c,
    });
  };
  const kinds: Kind[] = [
    'fall',
    'fall',
    'fall',
    'stand',
    'grow',
    'grow',
    'shrink',
    'capture',
    'capture',
    'lose',
    'faith',
    'crown',
    'kneel',
    'learn',
    'outgrow',
    'outgrow',
    'split',
    'split',
  ];
  for (let t = 0; t < n * 12 && out.length < n; t++) {
    const p = top[Math.floor(rnd(g) * rnd(g) * top.length)];
    const k = pick(g, kinds);
    const near = [...p.relto.keys()].map(q => w.pol[q]).filter(q => !q.died && q.cells >= 5);
    if (k === 'fall') add(k, `${P(p)} will be wiped from the map`, p.id, 0, 0, p.cap);
    else if (k === 'stand') {
      if (p.cells < 45) add(k, `${P(p)} will outlast its enemies and still stand`, p.id, 0, 0, p.cap);
    } else if (k === 'grow') {
      const x = Math.ceil((p.cells * (1.35 + rnd(g) * 0.7) + 5) / 5) * 5;
      add(k, `${P(p)} will rule ${x} provinces (now ${p.cells})`, p.id, 0, x, p.cap);
    } else if (k === 'shrink') {
      if (p.cells > 24) {
        const x = Math.floor(p.cells / 2);
        add(k, `${P(p)} will shrink to ${x} provinces or fewer (now ${p.cells})`, p.id, 0, x, p.cap);
      }
    } else if (k === 'capture' && near.length) {
      const q = pick(g, near);
      const c = w.cities[w.city[q.cap]];
      if (c && !c.dead && w.own[c.cell] === q.id) {
        add(k, `The banner of ${P(p)} will fly over ${V(c)}, seat of ${P(q)}`, c.id, p.id, 0, c.cell);
      }
    } else if (k === 'lose') {
      const cs = w.cities.filter(
        c => c && !c.dead && w.own[c.cell] === p.id && c.cell !== p.cap && c.pop > 4,
      );
      if (cs.length) {
        const c = pick(g, cs);
        add(k, `${P(p)} will lose ${V(c)}`, p.id, c.id, 0, c.cell);
      }
    } else if (k === 'faith') {
      const fs = new Set<number>();
      for (const i of cellsOf(p.id)) {
        if (w.rel[i] !== p.rel) fs.add(w.rel[i]);
        if (w.rel2[i] && w.rel2[i] !== p.rel) fs.add(w.rel2[i]);
      }
      const q = [...fs].filter(f => !w.religions[f].folk);
      if (q.length) {
        const f = w.religions[pick(g, q)];
        add(k, `${P(p)} will bow to the ${F(f)} faith`, p.id, f.id, 0, p.cap);
      }
    } else if (k === 'crown') {
      const cs = w.cultures.filter(
        c => c && !c.died && c.cells > 14 && c.cells < 200 && !w.alive.some(q => w.pol[q].cul === c.id),
      );
      if (cs.length) {
        const c = pick(g, cs);
        let i = c.home;
        if (w.cul[i] !== c.id) {
          for (const j of w.m.landCells) {
            if (w.cul[j] === c.id) {
              i = j;
              break;
            }
          }
        }
        add(k, `The ${C(c)}, who have no realm, will rule a realm of 12 provinces`, c.id, 0, 0, i);
      }
    } else if (k === 'kneel' && near.length) {
      const q = pick(g, near);
      if (!p.over && q.over !== p.id && q.cells < p.cells * 1.5) {
        add(k, `${P(q)} will kneel to ${P(p)} or be swallowed by it`, q.id, p.id, 0, q.cap);
      }
    } else if (k === 'learn') {
      const o = TECHS.filter(t => !has(p.k0, p.k1, t.id) && canLearn(p.k0, p.k1, t.id));
      if (o.length) {
        const t = pick(g, o);
        add(k, `${P(p)} will master ${t.name.toLowerCase()}`, p.id, 0, t.id, p.cap);
      }
    } else if (k === 'outgrow' && near.length) {
      const q = pick(g, near);
      if (q.cells > p.cells * 1.25 && q.cells < p.cells * 5) {
        add(k, `${P(p)} (${p.cells} provinces) will outgrow ${P(q)} (${q.cells})`, p.id, q.id, 0, p.cap);
      }
    } else if (k === 'split' && p.cells > 30) {
      add(
        k,
        `${P(p)} will break, and a rebel realm of 8 provinces or more will rise from it`,
        p.id,
        0,
        0,
        p.cap,
      );
    }
  }
  return out;
}
/** Run the future `runs` times and count how often each prophecy comes true unaided. */
export function rollout(f: Frozen, m: StaticMap, ps: Prophecy[], salt: number): number[] {
  const w = thaw(f, m);
  w.rng = hash(w.rng, salt) | 0;
  const r = ps.map(() => 0);
  const last = Math.max(...ps.map(p => p.by));
  while (w.year < last && r.some(x => x === 0)) {
    step(w);
    w.out.length = 0;
    for (let i = 0; i < ps.length; i++) if (r[i] === 0) r[i] = judge(w, ps[i]);
  }
  return r.map(x => (x === 1 ? 1 : 0));
}
export function deal(g: Game, c: Prophecy[], n: number): Prophecy[] {
  // A good hand has something safe, something fair and something mad.
  const usable = c.filter(p => p.odds < 0.93);
  const bins = [
    usable.filter(p => p.odds > 0.45),
    usable.filter(p => p.odds <= 0.45 && p.odds > 0.12),
    usable.filter(p => p.odds <= 0.12),
  ];
  const want = [0, 1, 1, 2, 2, 0, 1, 2, 1, 2];
  const out: Prophecy[] = [];
  const kinds: Record<string, number> = {};
  for (let i = 0; out.length < n && i < 40; i++) {
    const b = bins[want[i % want.length]];
    if (!b.length) continue;
    const p = b.splice(rint(g, b.length), 1)[0];
    if ((kinds[p.kind] ?? 0) >= 2) continue;
    kinds[p.kind] = (kinds[p.kind] ?? 0) + 1;
    out.push(p);
  }
  out.forEach((p, i) => {
    p.id = g.chapter * 100 + i;
    p.pay = payFor(p.odds, g, p.kind);
    p.live = p.odds;
  });
  return out.sort((a, b) => b.odds - a.odds);
}
/** Called after every year. Returns messages for the player. */
export function advance(g: Game, w: World): { p: Prophecy; ok: boolean }[] {
  const news: { p: Prophecy; ok: boolean }[] = [];
  if (g.phase !== 'live') return news;
  for (const p of g.said) {
    if (p.state === 'open') {
      const j = judge(w, p);
      if (!j) continue;
      p.state = j > 0 ? 'kept' : 'broken';
      let v = 0;
      if (j > 0) {
        v =
          p.pay *
          (g.boons.includes('streak') ? 1 + 0.12 * g.streak : 1) *
          (g.boons.includes('early') && p.by - w.year >= 30 ? 1.33 : 1);
        g.streak++;
        if (g.boons.includes('echo')) g.inf += 3;
        g.inf += Math.max(1, Math.round(p.pay / 9));
      } else {
        g.streak = 0;
        if (g.boons.includes('martyr')) v = p.pay / 3;
      }
      p.pay = Math.round(v);
      g.got += p.pay;
      g.renown += p.pay;
      news.push({ p, ok: j > 0 });
    }
  }
  if (w.year >= g.end || (g.said.length > 0 && g.said.every(p => p.state !== 'open'))) endChapter(g);
  return news;
}
function endChapter(g: Game) {
  g.past.push(...g.said);
  if (g.got < g.need) {
    g.candles--;
    if (g.candles <= 0) {
      g.phase = 'over';
      return;
    }
  }
  if (g.chapter === CHAPTERS && !g.endless) {
    g.phase = 'won';
    return;
  }
  offer(g);
}
export function offer(g: Game) {
  const o = BOONS.filter(b =>
    b.key === 'trust' ? g.candles < 3 : !g.boons.includes(b.key) || b.key === 'well',
  );
  g.offer = [];
  while (g.offer.length < 3 && o.length) g.offer.push(o.splice(rint(g, o.length), 1)[0].key);
  g.phase = 'boon';
}
export function nextChapter(g: Game, w: World, boon: string) {
  if (boon === 'trust') g.candles = Math.min(3, g.candles + 1);
  else if (boon) g.boons.push(boon);
  g.chapter++;
  g.used = 0;
  g.start = w.year;
  g.end = w.year + SPAN + (g.boons.includes('slow') ? 20 : 0);
  g.phase = 'choose';
  g.said = [];
  g.hand = [];
  g.got = 0;
  g.need = TARGET(g.chapter);
  g.slots = 3 + (g.boons.includes('tongue') ? 1 : 0);
  g.inf =
    (g.boons.includes('hoard') ? g.inf : Math.floor(g.inf / 2)) +
    10 +
    4 * g.boons.filter(b => b === 'well').length;
}
export const handSize = (g: Game) => 6 + (g.boons.includes('eyes') ? 3 : 0);
export function speak(g: Game, ids: number[], w: World) {
  g.said = g.hand.filter(p => ids.includes(p.id)).slice(0, g.slots);
  for (const p of g.said) {
    p.state = 'open';
    p.at = w.year;
  }
  g.hand = [];
  g.phase = 'live';
}
export type { PowerKey };
