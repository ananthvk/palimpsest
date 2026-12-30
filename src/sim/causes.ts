// Why a realm does what it does. A ground is a set of facts read off the world, each from 0 to 1, together with the words
// for it. Forms of rule and laws are both chosen by weighing such facts, so the reason that is shown is the reason that
// counted.
import { clamp } from './dmath';
import { C, F, P } from './core';
import { TECHS, TK, has } from './tech';
import { disk } from './land';
import type { Polity, World } from './types';

export interface Ground {
  w: World;
  p: Polity;
  /** Where the law is made: the capital, or the chief town of a province. */ at: number;
  cul: number;
  rel: number;
  k0: number;
  k1: number;
  f: Record<string, number>;
}
/** Weights by fact. `t.printing` is a skill, 1 where it is known. */
export type Lean = Record<string, number>;

/** Facts that run both ways: 0.5 is ordinary, and being low is a reason too. */
const BOTH = new Set([
  'martial',
  'pious',
  'open',
  'order',
  'craft',
  'sea',
  'zeal',
  'toler',
  'hier',
  'milit',
  'stew',
]);

/** Sayings of a faith that bear on how people live. Read by their words, so that new tenets find their place too. */
const TENETS: [string, RegExp][] = [
  ['peace', /blood|in anger|peace/i],
  ['life', /living things|one breath|animals were people/i],
  ['sword', /sword|spear/i],
  ['obey', /obedien|high priest/i],
  ['equal', /any believer|no one stands between|every soul/i],
  ['bread', /bread|shared/i],
  ['images', /images/i],
  ['silent', /silent|silence/i],
  ['debt', /debt/i],
  ['wealth', /wealth/i],
  ['fire', /\bfire/i],
  ['dead', /\bdead\b|hearth|ancestor/i],
  ['stars', /\bstars?\b|\bsky\b/i],
  ['water', /spring|river/i],
  ['chosen', /chosen|born, not made/i],
];

export function ground(w: World, p: Polity, at = p.cap): Ground {
  const home = at === p.cap;
  const cul = home ? p.cul : w.cul[at];
  const rel = home ? p.rel : w.rel[at];
  const c = w.cultures[cul];
  const r = w.religions[rel];
  const ru = p.ruler;
  const k0 = w.k0[at];
  const k1 = w.k1[at];
  let trees = 0;
  let near = 0;
  disk(w, at, 4, i => {
    near++;
    const b = w.m.biome[i];
    if (b === 4 || b === 5 || b === 10 || b === 13) trees++;
  });
  const town = w.city[at] ? w.cities[w.city[at]].pop : 0;
  const f: Record<string, number> = {
    always: 1,
    martial: c.tr[0],
    pious: c.tr[1],
    open: c.tr[2],
    order: c.tr[3],
    craft: c.tr[4],
    sea: c.tr[5],
    zeal: r.folk ? 0.35 : r.zeal,
    toler: r.toler,
    hier: r.hier,
    milit: r.milit,
    stew: ru.stew,
    creed: r.folk ? 0 : 1,
    rot: p.rot,
    unrest: clamp(p.unrest * 1.8),
    trusted: clamp(p.legit * 1.5 - 0.5),
    weak: clamp(1 - p.legit * 1.8),
    rich: clamp(p.gold / (p.income * 30 + 8)),
    poor: p.gold <= 0 ? 1 : 0,
    trade: clamp(p.trade / 14),
    war: p.wars ? 1 : 0,
    weary: clamp(p.exhaust * 1.6),
    sick: w.plag[at] || w.immu[at] > 0.7 ? 1 : 0,
    hungry: w.boon[at] < 0.78 ? 1 : 0,
    big: clamp(p.cells / 180),
    far: clamp(p.cells / 260) * (has(k0, k1, TK.railways) ? 0.5 : 1),
    mixed: clamp((p.ncul - 1) / 3),
    town: clamp(town / 60),
    woods: near ? trees / near : 0,
    bare: near ? 1 - Math.min(1, (trees / near) * 3) : 0,
    zealot: clamp(ru.piety * 2 - 1),
    proud: clamp(ru.amb * 2 - 1),
    mad: ru.mad ? 1 : 0,
    mana: w.m.mana?.[at] ?? 0,
    lair: 0,
    fresh: p.rule && w.year - p.rule.y < 12 && p.rule.y > p.born ? 1 : 0,
  };
  if (w.lairs?.length) {
    const own = w.lairs.find(q => !q.gone && w.own[q.cell] === p.id);
    if (own) f.lair = 1;
  }
  const a = p.rule;
  if (a) {
    f[`who.${a.who}`] = 1;
    f[`how.${a.how}`] = 1;
    f[`parts.${a.parts}`] = 1;
    f[`owns.${a.owns}`] = 1;
    f.plan = a.plan;
  }
  for (const s of r.tenets) for (const [k, x] of TENETS) if (x.test(s)) f[`say.${k}`] = 1;
  for (const t of TECHS) if (has(k0, k1, t.id)) f[`t.${t.key}`] = 1;
  return { w, p, at, cul, rel, k0, k1, f };
}
/** How much one fact speaks for something. */
const speaks = (g: Ground, k: string, x: number) => {
  const v = g.f[k] ?? 0;
  return x * (BOTH.has(k) ? (v - 0.5) * 2 : v);
};
/** The weight of all reasons, and the one that weighed most. */
export function weigh(g: Ground, lean: Lean): { sum: number; top: string; by: number } {
  let sum = 0;
  let top = '';
  let by = 0;
  for (const k in lean) {
    const s = speaks(g, k, lean[k]);
    sum += s;
    if (s > by && k !== 'always') {
      by = s;
      top = k;
    }
  }
  return { sum, top, by };
}

const rulerName = (g: Ground) => g.p.ruler.name;
/** The people in question. "The Vel are wary of strangers" */
const folk = (g: Ground) => `the ${C(g.w.cultures[g.cul])}`;
const faith = (g: Ground) => F(g.w.religions[g.rel]);
const HIGH: Record<string, (g: Ground) => string> = {
  martial: g => `${folk(g)} honour soldiers`,
  pious: g => `${folk(g)} are devout`,
  open: g => `${folk(g)} are used to strangers`,
  order: g => `${folk(g)} like things settled`,
  craft: g => `${folk(g)} like to try new things`,
  sea: g => `${folk(g)} live by the sea`,
  zeal: g => `${faith(g)} takes it seriously`,
  toler: g => `${faith(g)} is mild about such things`,
  hier: g => `the priests of ${faith(g)} asked for it`,
  milit: g => `${faith(g)} honours those who fight`,
  stew: g => `${rulerName(g)} counts everything twice`,
  creed: g => `${faith(g)} asks for it`,
  rot: () => 'offices were being bought and sold',
  unrest: () => 'the streets were angry',
  trusted: g => `people trusted ${rulerName(g)} to do it`,
  weak: () => 'the government was too weak to refuse',
  rich: () => 'the treasury could afford it',
  poor: () => 'the treasury was empty',
  trade: () => 'the merchants wanted it',
  war: () => 'there was a war on',
  weary: () => 'the wars had cost too many lives',
  sick: () => 'sickness had been through the towns',
  hungry: () => 'the harvest had failed',
  big: () => 'the realm had grown too wide to run from memory',
  far: () => 'the far provinces were too far away to be told what to do',
  mixed: () => 'many peoples lived under one government',
  town: () => 'the towns were crowded',
  woods: () => 'the woods were large and everyone used them',
  bare: () => 'there were few trees left to argue over',
  zealot: g => `${rulerName(g)} is devout`,
  proud: g => `${rulerName(g)} wanted more`,
  mad: g => `${rulerName(g)} was mad, and it was an order`,
  mana: () => 'the ground hums there',
  lair: g => {
    const q = g.w.lairs?.find(x => !x.gone && g.w.own[x.cell] === g.p.id);
    return q ? `${q.name} lives in their hills` : 'something lives in their hills';
  },
  fresh: () => 'the new government had promised it',
  plan: () => 'the government plans such things',
  slavery: () => 'people were already being bought and sold',
};
const LOW: Record<string, (g: Ground) => string> = {
  martial: g => `${folk(g)} have little love for soldiers`,
  pious: g => `few of ${folk(g)} are devout`,
  open: g => `${folk(g)} are wary of strangers`,
  order: g => `${folk(g)} do not like being told what to do`,
  craft: g => `${folk(g)} prefer what is already known to work`,
  sea: g => `${folk(g)} live by the land`,
  zeal: g => `${faith(g)} does not press the matter`,
  toler: g => `${faith(g)} does not bend on it`,
  hier: g => `${faith(g)} leaves it to each person`,
  milit: g => `${faith(g)} dislikes violence`,
  stew: g => `${rulerName(g)} did not look into it closely`,
};
const AXIS: Record<string, string> = {
  'who.one': 'one person decides there',
  'who.few': 'a few families decide there',
  'who.many': 'the people themselves decide there',
  'who.priests': 'priests rule there',
  'who.soldiers': 'soldiers rule there',
  'who.guilds': 'merchants rule there',
  'who.scholars': 'scholars rule there',
  'who.machines': 'machines did the sums',
  'who.god': 'their god is thought to want it',
  'who.dead': 'the dead are thought to want it',
  'who.eldest': 'the old ones wanted it',
  'who.mages': 'mages rule there',
  'who.beast': 'the sacred beast seemed to agree',
  'who.dreamers': 'it was dreamt',
  'owns.crown': 'the land belongs to the crown',
  'owns.lords': 'the lords own the land',
  'owns.commons': 'the land is held in common',
  'owns.owners': 'land and workshops have private owners',
  'owns.state': 'the state owns the workshops',
  'owns.collectives': 'the workers own the workshops',
  'owns.temple': 'the temple owns the land',
  'owns.itself': 'the land is thought to own itself',
};
/** The reason in words. It can follow "because" or a colon. */
export function because(g: Ground, k: string, weight = 1): string {
  if (k.startsWith('say.')) {
    const x = TENETS.find(t => t[0] === k.slice(4))![1];
    const s = g.w.religions[g.rel].tenets.find(t => x.test(t));
    if (s) return `it is a teaching of ${faith(g)} that ${s[0].toLowerCase()}${s.slice(1)}`;
  }
  if (k.startsWith('t.')) return `they had ${TECHS[TK[k.slice(2)]].name.toLowerCase()} now`;
  if (AXIS[k]) return AXIS[k];
  if (BOTH.has(k) && weight < 0) return LOW[k](g);
  return HIGH[k]?.(g) ?? `it was already the custom of ${folk(g)}`;
}
/** Neighbours who can be copied: those it shares a border with. */
export const besides = (w: World, p: Polity): Polity[] =>
  [...p.relto].filter(([q, r]) => r.border > 0.5 && w.pol[q] && !w.pol[q].died).map(([q]) => w.pol[q]);
export const copied = (o: Polity) => `it was done that way in ${P(o)}`;
