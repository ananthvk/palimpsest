// Ideas about how to be ruled. Somebody in a crowded town looks at what is wrong and writes a book about it. The book is
// read across the border. Where the same trouble is found, people act on it.
import { because, besides, ground, weigh, type Ground, type Lean } from './causes';
import { clamp } from './dmath';
import { P, V, ev, fresh, know } from './core';
import { formOf } from './forms';
import { cap, langDist, personName, word } from './language';
import { hash, chance, pick, rnd, wpick } from './rng';
import { monarchic } from './realm';
import { TK } from './tech';
import { HOW, OWNS, WHO, allowed, type Axes, type How, type Owns } from './axes';
import { turn } from './rule';
import type { Gov, Polity, World } from './types';

export interface Idea {
  id: number;
  /** What its followers call it. */ name: string;
  by: string;
  /** The book, in the founder's own language, and what the title means. */ book: string;
  gloss: string;
  y: number;
  city: number;
  cul: number;
  want: Partial<Axes>;
  gov: Gov;
  /** Troubles it speaks to, and the one it was written about. */ lean: Lean;
  why: string;
  /** Realms that took it up: [realm, year]. */ won: [number, number][];
  /** The year the last reader put it down. */ gone: number;
}
export const IDEAS = {
  /** Chance a year that somebody writes one, in a world with many towns. */ birth: 0.03,
  /** Living ideas, at most. */ most: 7,
  /** Years between looks at one realm. */ every: 5,
  /** Chance that a neighbour picks one up, per look. */ spread: 0.09,
  /** How sure people must be before they act. */ act: 0.4,
};

interface Seed {
  want: Partial<Axes>;
  gov: Gov;
  needs: string;
  /** Troubles it speaks to. */ lean: Lean;
  /** Pointless where it is already so. */ not: (a: Axes) => boolean;
  names: string[];
  titles: string[];
}
/** The familiar quarrels of Earth. Each can only be thought of once the tools it argues about exist. */
const SEEDS: Seed[] = [
  {
    want: { who: 'many', how: 'vote', owns: 'owners' },
    gov: 'nation',
    needs: 'philosophy',
    lean: { 'who.one': 0.5, 'who.few': 0.4, unrest: 0.6, rot: 0.5, 't.printing': 0.2, open: 0.2 },
    not: a => a.who === 'many',
    names: ['the Open Assembly', 'the Citizens', 'the Counted Voices'],
    titles: ['on who asked the king', 'the empty chair', 'a letter to my equals', 'what we owe each other'],
  },
  {
    want: { parts: 'federation', who: 'many', how: 'vote' },
    gov: 'union',
    needs: 'law',
    lean: { mixed: 0.7, far: 0.7, unrest: 0.4, 'parts.empire': 0.3 },
    not: a => a.parts !== 'unitary' && a.parts !== 'empire',
    names: ['the Bound Sheaf', 'the League of Provinces', 'the Many Houses'],
    titles: ['many houses, one roof', 'the far provinces', 'on the use of distance'],
  },
  {
    want: { who: 'many', how: 'vote', owns: 'collectives', plan: 0.45 },
    gov: 'nation',
    needs: 'steam',
    lean: { 'owns.owners': 0.5, 'owns.lords': 0.5, town: 0.4, unrest: 0.6, hungry: 0.4, 'say.bread': 0.3 },
    not: a => a.owns === 'collectives' || a.owns === 'state',
    names: ['the Common Hand', 'the Workshop Councils', 'the Shared Loaf'],
    titles: ['whose hammer', 'the common hand', 'bread and hours', 'the workshop without a master'],
  },
  {
    want: { who: 'few', how: 'chosen', parts: 'unitary', owns: 'state', plan: 0.92 },
    gov: 'nation',
    needs: 'steam',
    lean: {
      weary: 0.6,
      rot: 0.5,
      'owns.lords': 0.4,
      'owns.owners': 0.3,
      unrest: 0.5,
      order: 0.3,
      hungry: 0.3,
      war: 0.3,
    },
    not: a => a.owns === 'state',
    names: ['the Great Plan', 'the One Ledger', 'the Party of the Plan'],
    titles: ['the great plan', 'everything counted', 'after the last owner', 'five years at a time'],
  },
  {
    want: { who: 'many', how: 'vote', owns: 'owners', plan: 0.05 },
    gov: 'nation',
    needs: 'banking',
    lean: { trade: 0.6, 'owns.crown': 0.4, 'owns.state': 0.8, plan: 0.5, poor: 0.3, craft: 0.2 },
    not: a => a.owns === 'owners' && a.plan < 0.15,
    names: ['the Open Market', 'the Free Traders', 'the Unlocked Gate'],
    titles: ['the price of a loaf', 'on leaving people alone', 'the busy harbour'],
  },
  {
    want: { who: 'many', how: 'vote', owns: 'owners', plan: 0.55 },
    gov: 'nation',
    needs: 'medicine',
    lean: { town: 0.4, sick: 0.4, weary: 0.4, 'owns.owners': 0.3, unrest: 0.3, 't.electric': 0.2 },
    not: a => a.plan > 0.4,
    names: ['the Safe Floor', 'the Fair Share', 'the Common Purse'],
    titles: ['a floor for everyone', 'the doctor and the bill', 'old age for beginners'],
  },
  {
    want: { who: 'soldiers', how: 'strength', parts: 'unitary' },
    gov: 'nation',
    needs: 'enlighten',
    lean: { weary: 0.7, weak: 0.7, martial: 0.5, unrest: 0.3, 'say.sword': 0.3 },
    not: a => a.who === 'soldiers',
    names: ['the Iron Order', 'the Straight Line', 'the Veterans'],
    titles: ['the straight line', 'what the regiment knew', 'order'],
  },
  {
    want: { who: 'priests', how: 'prophecy', owns: 'temple' },
    gov: 'theocracy',
    needs: 'writing',
    lean: { pious: 0.5, hier: 0.6, zeal: 0.4, creed: 0.3, rot: 0.5, 'say.obey': 0.3 },
    not: a => a.who === 'priests',
    names: ['the Holy Government', 'the Lamp Above the Throne', 'the Clean Altar'],
    titles: ['the lamp above the throne', 'on obedience', 'the clean altar'],
  },
  {
    want: { who: 'one', how: 'birth', owns: 'crown' },
    gov: 'kingdom',
    needs: 'enlighten',
    lean: { rot: 0.6, weak: 0.6, order: 0.4, 'who.soldiers': 0.3, 'who.few': 0.3, unrest: 0.3 },
    not: a => a.how === 'birth',
    names: ['the Return', 'the Old Crown', 'the Loyal Hearts'],
    titles: ['the empty palace', 'my grandfather bowed', 'the return'],
  },
  {
    want: { owns: 'commons', who: 'many', how: 'vote' },
    gov: 'republic',
    needs: 'law',
    lean: { 'owns.lords': 0.7, hungry: 0.5, unrest: 0.5, 'say.equal': 0.4, 'say.bread': 0.4 },
    not: a => a.owns === 'commons' || a.owns === 'collectives',
    names: ['the Levellers of Fences', 'the Common Field', 'the Barefoot'],
    titles: ['who ploughed it', 'the common field', 'fences'],
  },
  {
    want: { who: 'machines', how: 'chosen', plan: 0.75 },
    gov: 'nation',
    needs: 'minds',
    lean: { rot: 0.7, craft: 0.6, weary: 0.4, weak: 0.3 },
    not: a => a.who === 'machines',
    names: ['the Honest Sum', 'the Steady Hand', 'the Fourth Law'],
    titles: ['a ruler with no cousins', 'the honest sum', 'let it count'],
  },
];
/** Troubles any strange answer can be offered against. */
const ANY: [string, number][] = [
  ['unrest', 0.8],
  ['rot', 0.6],
  ['weak', 0.6],
  ['weary', 0.8],
  ['hungry', 0.7],
  ['craft', 0.4],
  ['mixed', 0.6],
  ['far', 0.6],
  ['war', 0.5],
  ['pious', 0.4],
  ['poor', 0.6],
  ['town', 0.5],
];

/** Elsewhere nobody has heard of our quarrels, so they have their own: an answer put together from what this world has. */
function dreamUp(w: World, g: Ground, a: Axes): Seed | null {
  const folk = w.cultures[g.cul].kind ?? 0;
  const who = pick(
    w,
    allowed(WHO, w, folk).filter(k => k !== a.who && (k !== 'machines' || g.f['t.minds'])),
  );
  let how: How = pick(
    w,
    allowed(HOW, w, folk).filter(k => k !== a.how && k !== 'birth'),
  );
  if (who === 'machines') how = 'chosen';
  if (who === 'eldest') how = 'age';
  const owns: Owns = pick(
    w,
    allowed(OWNS, w, folk).filter(k => k !== 'crown' || who === 'one'),
  );
  const want: Partial<Axes> = { who, how, owns, plan: Math.round(rnd(w) * 9) / 10 };
  if (chance(w, 0.35)) want.parts = pick(w, ['federation', 'confederation', 'unitary'] as const);
  const late = g.f['t.enlighten'];
  const gov: Gov = who === 'priests' || who === 'god' ? 'theocracy' : late ? 'nation' : 'republic';
  const form = formOf(w, g.p, { ...a, ...want });
  const lean: Lean = { 'who.one': 0.2, unrest: 0.3 };
  for (let k = 0; k < 4; k++) {
    const [cause, x] = pick(w, ANY);
    lean[cause] = x;
  }
  return { want, gov, needs: 'writing', lean, not: () => false, names: [form.name], titles: form.titles };
}
export const wants = (q: Idea) => ({ ...q.want });
const strength = (p: Polity, id: number) => p.stir?.find(s => s[0] === id)?.[1] ?? 0;
function stir(p: Polity, id: number, v: number) {
  const s = (p.stir ??= []);
  const at = s.find(x => x[0] === id);
  if (at) at[1] = clamp(v);
  else s.push([id, clamp(v)]);
  p.stir = s.filter(x => x[1] > 0.02).slice(-4);
}
const has = (a: Axes, want: Partial<Axes>) =>
  (want.who === undefined || want.who === a.who) &&
  (want.owns === undefined || want.owns === a.owns) &&
  (want.parts === undefined || want.parts === a.parts) &&
  (want.plan === undefined || Math.abs(want.plan - a.plan) < 0.3);
/** How well an idea speaks to the troubles of this realm. */
const fits = (g: Ground, q: Idea) => weigh(g, q.lean).sum;
/** The people who hold it. On Earth a movement has a name of its own, elsewhere it is called after what it wants. */
const band = (w: World, q: Idea) => (w.cfg.nature ? `the followers of ${q.name}` : q.name);

function write(w: World) {
  const live = w.ideas!.filter(q => q && !q.gone);
  if (live.length >= IDEAS.most || !chance(w, IDEAS.birth)) return;
  const t = wpick(
    w,
    w.cities.filter(c => c && !c.dead && c.pop > 8 && w.own[c.cell] && know(w, c.cell, TK.law)),
    c => Math.sqrt(c.pop) * (0.2 + w.unrest[c.cell]) * (know(w, c.cell, TK.printing) ? 2 : 1),
  );
  if (!t) return;
  const p = w.pol[w.own[t.cell]];
  if (!p.rule) return;
  const a = p.rule;
  const g = ground(w, p);
  let s: Seed | null;
  if (w.cfg.nature && !w.cfg.fiction && chance(w, 0.75)) s = dreamUp(w, g, a);
  else {
    const can = SEEDS.filter(
      x => g.f[`t.${x.needs}`] && !x.not(a) && !live.some(q => x.names.includes(q.name)),
    );
    s = wpick(w, can, x => Math.max(0, weigh(g, x.lean).sum - 0.3)) ?? null;
  }
  if (!s) return;
  const q = weigh(g, s.lean);
  if (q.sum < 0.35 || !q.top) return;
  const cu = w.cultures[w.cul[t.cell]];
  const by = personName(w, w.langs, cu.lang, chance(w, 0.45));
  const read = new Set(w.ideas!.map(x => x?.gloss));
  const unread = s.titles.filter(x => !read.has(x));
  const gloss = pick(w, unread.length ? unread : s.titles);
  const used = w.ideas!.map(x => x?.name);
  const named = s.names.filter(n => !used.includes(n));
  const idea: Idea = {
    id: w.ideas!.length,
    name: named.length
      ? pick(w, named).replace(/^The /, 'the ')
      : `the New ${s.names[0].replace(/^the /i, '')}`,
    by,
    book: `the ${cap(word(w.langs, cu.lang, 7000 + (hash(w.cfg.seed, w.ideas!.length) % 900), 3))}`,
    gloss,
    y: w.year,
    city: t.id,
    cul: cu.id,
    want: s.want,
    gov: s.gov,
    lean: s.lean,
    why: because(g, q.top, s.lean[q.top]),
    won: [],
    gone: 0,
  };
  w.ideas!.push(idea);
  stir(p, idea.id, 0.22);
  t.known.push({ name: by, what: `wrote ${idea.book}`, y: w.year });
  if (t.known.length > 8) t.known.shift();
  const first = !w.firsts.idea;
  w.firsts.idea ||= w.year;
  ev(
    w,
    'culture',
    first || p.cells > 90 ? 2 : 1,
    fresh(w, [
      `${by} of ${V(t)} writes ${idea.book}, which means “${gloss}”. The readers call themselves ${band(w, idea)}`,
      `A thin book appears in ${V(t)}: ${idea.book}, or “${gloss}”. ${by}, who wrote it, would like ${P(p)} to be ruled quite differently. ${cap1(band(w, idea))} meet on the second floor`,
      `${by} sees that ${idea.why.replace(/^it was/, 'it is')}, and writes ${idea.book} about it in ${V(t)}. So begins ${idea.name}`,
    ]),
    t.cell,
  );
}
const cap1 = (s: string) => s[0].toUpperCase() + s.slice(1);

/** The strongest call for an end to the crown, if anyone here is calling. */
export function risen(w: World, p: Polity): Idea | null {
  const s = (p.stir ?? [])
    .filter(([id, v]) => v > 0.15 && w.ideas?.[id] && !monarchic(w.ideas[id].gov))
    .sort((a, b) => b[1] - a[1])[0];
  return s ? w.ideas![s[0]] : null;
}
/** An idea that has won somewhere is taken seriously everywhere else. */
export function boost(w: World, p: Polity, q: Idea) {
  q.won.push([p.id, w.year]);
  if (q.won.length > 12) q.won.splice(1, 1);
  stir(p, q.id, 0.3);
  for (const o of besides(w, p)) if (!o.rule || !has(o.rule, q.want)) stir(o, q.id, strength(o, q.id) + 0.1);
}
function rise(w: World, p: Polity, q: Idea) {
  const was = P(p);
  const crowned = monarchic(p.gov);
  const gov = q.gov === 'republic' && know(w, p.cap, TK.enlighten) ? 'nation' : q.gov;
  const why = `the followers of ${q.by} had read ${q.book}`;
  turn(w, p, q.want, why, {
    gov: q.want.parts === 'federation' && gov === 'nation' ? 'union' : gov,
    idea: q.id,
  });
  p.legit = Math.max(p.legit, 0.55);
  p.unrest *= 0.6;
  p.rot *= 0.75;
  boost(w, p, q);
  const say = WHO[p.rule!.who].say;
  const now = w.cfg.nature
    ? say[0].toLowerCase() + say.slice(1, -1)
    : formOf(w, p, p.rule!).name.toLowerCase();
  const they = cap1(band(w, q));
  const again = q.won.length > 1;
  ev(
    w,
    'state',
    p.cells > 60 || (!again && p.cells > 25) ? 2 : 1,
    fresh(w, [
      `${they} take over ${was}. It is to be run like this now: ${now}`,
      `${was === P(p) ? `${was} wakes up under new rulers` : `${was} wakes up as ${P(p)}`}. The walls quote ${q.by}, not always correctly. The new rulers call it this: ${now}`,
      `“${cap1(q.gloss)}”, says the banner over the palace in ${was}. ${they} ${crowned ? 'send the ruler home' : 'move in'}, and ${P(p)} begins`,
    ]),
    p.cap,
  );
}

/** Reading, arguing, crossing the border, and now and then a morning when everything changes. */
export function ideas(w: World) {
  w.ideas ??= [null as unknown as Idea];
  write(w);
  if (w.ideas.length < 2) return;
  for (const id of [...w.alive]) {
    const p = w.pol[id];
    if (!p.stir?.length || (w.year + id * 2) % IDEAS.every || !p.rule) continue;
    const g = ground(w, p);
    const loud = (g.f['t.printing'] ? 1.5 : 1) * (g.f['t.radio'] ? 1.5 : 1);
    for (const [k, s] of [...p.stir]) {
      const q = w.ideas[k];
      if (has(p.rule, q.want)) {
        stir(p, k, s - 0.05);
        continue;
      }
      const fit = fits(g, q);
      stir(p, k, s + clamp((fit - 0.65) * 0.09 * loud, -0.06, 0.09));
      if (chance(w, IDEAS.spread * loud * (0.5 + s))) carry(w, p, q);
      if (
        s > IDEAS.act &&
        p.cells > 5 &&
        w.year - p.rule.y > 15 &&
        !p.over &&
        chance(w, 0.12 * s * clamp(0.3 + p.unrest * 1.5 + p.rot * 0.5 + (0.5 - p.legit)))
      ) {
        rise(w, p, q);
        break;
      }
    }
  }
  if (w.year % 10 === 0) forgotten(w);
}
function carry(w: World, p: Polity, q: Idea) {
  const near = besides(w, p).filter(o => o.rule && !has(o.rule, q.want) && !strength(o, q.id));
  const o = wpick(w, near, x => 1.2 - langDist(w.langs, w.cultures[x.cul].lang, w.cultures[p.cul].lang));
  if (!o) return;
  stir(o, q.id, 0.12);
  if (o.cells > 30 && p.cells > 30 && chance(w, 0.5)) {
    ev(
      w,
      'culture',
      1,
      fresh(w, [
        `Copies of ${q.book} cross from ${P(p)} into ${P(o)}, sewn into coats`,
        `${cap1(band(w, q))} have reached ${P(o)}. The censors ask for ${q.book}, and take their time over it`,
        `Someone in ${P(o)} has translated ${q.book}, by ${q.by}, and improved it`,
        `Nobody in ${P(o)} has forbidden ${q.book}. It is only hard to find, and everybody has found it`,
        `A teacher from ${P(p)} is asked at the border of ${P(o)} whether there are books in the cart. There is only one, by ${q.by}`,
        `Students from ${P(o)} come home from ${P(p)} with a new way of tying a scarf, and with ${q.book}`,
        `In a cellar in ${P(o)} eleven people read ${q.book} aloud. Next week there are two cellars`,
      ]),
      o.cap,
    );
  }
}
/** An idea ends when nobody holds it any more. Where it won, it has become ordinary, and that is an ending too. */
function forgotten(w: World) {
  const read = new Set(w.alive.flatMap(id => (w.pol[id].stir ?? []).map(s => s[0])));
  for (const q of w.ideas!) if (q && !q.gone && !read.has(q.id)) q.gone = w.year;
}
