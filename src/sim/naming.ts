// How a tongue makes names. Each language has habits: where the word for "land" stands, whether names take an article,
// and what it likes to call foreigners after. A first tongue picks its habits once. A daughter keeps them, and changes
// one now and then. Everything here is worked out from the language itself, never drawn from the world's luck.
import { hash, hash01 } from './rng';
import { CONCEPTS, apply, cap, join, landName, word, wordFor, type Concept, type Lang } from './language';

/** What a foreign country can be named after. */
export type Source =
  'people' | 'river' | 'founder' | 'way' | 'goods' | 'insult' | 'sound' | 'meaning' | 'ghost';
export const SOURCES: Source[] = [
  'people',
  'river',
  'founder',
  'way',
  'goods',
  'insult',
  'sound',
  'meaning',
  'ghost',
];
/** Where the word for land stands: grown onto the end, grown onto the front, or a word of its own. */
export type Order = 'suffix' | 'prefix' | 'before' | 'after';
export interface Habit {
  order: Order;
  /** A small word that country names take, or nothing. */ article: string;
  /** "Red river" or "river red". */ describeFirst: boolean;
  /** How much they like each source of names. */ taste: Record<Source, number>;
}
const ORDERS: Order[] = ['suffix', 'suffix', 'suffix', 'prefix', 'prefix', 'before', 'after'];

/** Ideas that names need and the shared word list does not have. The numbers keep them apart from other words. */
const IDEA = {
  land: 8101,
  people: 8102,
  north: 8103,
  south: 8104,
  sunrise: 8105,
  sunset: 8106,
  beyond: 8107,
  liar: 8108,
  mumbler: 8109,
  thief: 8110,
  smoke: 8111,
  late: 8112,
  debt: 8113,
  hungry: 8114,
  spice: 8115,
  cloth: 8116,
  fur: 8117,
  wine: 8118,
  fish: 8119,
  copper: 8120,
  silver: 8121,
  gem: 8122,
  marble: 8123,
  coal: 8124,
  oil: 8125,
  sand: 8126,
  plain: 8127,
  ice: 8128,
  marsh: 8129,
  tribe: 8130,
  city: 8131,
  chief: 8132,
  empire: 8133,
  league: 8134,
  holy: 8135,
  rider: 8136,
  common: 8137,
  union: 8138,
  me: 8139,
  made: 8140,
  gave: 8141,
  serve: 8142,
  sleep: 8143,
  know: 8144,
  fear: 8145,
  return: 8146,
  eat: 8147,
  drink: 8148,
  hold: 8149,
  stand: 8150,
  fall: 8151,
  blood: 8152,
  night: 8153,
  storm: 8154,
  truth: 8155,
  we: 8156,
  you: 8157,
  peace: 8158,
  friend: 8159,
  stranger: 8160,
  give: 8161,
  come: 8162,
  house: 8163,
  child: 8164,
  bread: 8165,
  see: 8166,
  carry: 8167,
  count: 8168,
  sick: 8169,
  long: 8170,
  empty: 8171,
  full: 8172,
  tree: 8173,
  rain: 8174,
  walk: 8175,
  own: 8176,
} as const;
export type Idea = keyof typeof IDEA | Concept;
const isConcept = (x: string): x is Concept => (CONCEPTS as readonly string[]).includes(x);
/** The word for an idea in a tongue. Cousin tongues have cousin words. */
export const say = (L: Lang[], id: number, x: Idea, syllables?: number): string =>
  L[id].real ? x : isConcept(x) ? wordFor(L, id, x) : word(L, id, IDEA[x], syllables);
/** Every idea a tongue has a word for. */
export const IDEAS: Idea[] = [...CONCEPTS, ...(Object.keys(IDEA) as (keyof typeof IDEA)[])];
export const knows = (x: string): x is Idea => isConcept(x) || x in IDEA;

const born = (l: Lang): Habit => {
  const h = (k: number) => hash01(l.seed, 8200 + k);
  const taste = {} as Habit['taste'];
  SOURCES.forEach((s, k) => (taste[s] = 0.25 + h(20 + k)));
  return {
    order: ORDERS[hash(l.seed, 8200) % ORDERS.length],
    article: h(1) < 0.22 ? l.nuc[0] + (l.cod[0] ?? '') : '',
    describeFirst: h(2) < 0.55,
    taste,
  };
};
const known = new WeakMap<Lang, Habit>();
/** The habits of a tongue: its parent's, with one thing changed in some generations. */
export function habit(L: Lang[], id: number): Habit {
  const l = L[id];
  const had = known.get(l);
  if (had) return had;
  let h: Habit;
  if (l.parent < 0) h = born(l);
  else {
    const p = habit(L, l.parent);
    h = { ...p, taste: { ...p.taste } };
    const roll = hash(l.seed, 8300, id);
    const drift = SOURCES[roll % SOURCES.length];
    h.taste[drift] = 0.25 + hash01(l.seed, 8301, id);
    const change = hash01(l.seed, 8302, id);
    if (change < 0.16) h.order = ORDERS[(roll >>> 8) % ORDERS.length];
    else if (change < 0.26) h.article = h.article ? '' : l.nuc[0] + (l.cod[0] ?? '');
    else if (change < 0.32) h.describeFirst = !h.describeFirst;
    if (h.article) h.article = apply(h.article, l.shifts.slice(-2));
  }
  known.set(l, h);
  return h;
}

const LONGEST = 13;
/** Two words said together, in the order this tongue likes. */
export function compound(L: Lang[], id: number, describe: string, thing: string): string {
  const [a, b] = habit(L, id).describeFirst ? [describe, thing] : [thing, describe];
  const s = join(a, b);
  return cap(s.length > LONGEST ? `${a} ${b}` : s);
}
/** The name of a country, made out of what it is named after. */
export function countryName(L: Lang[], id: number, stem: string): string {
  if (L[id].real) return stem;
  const h = habit(L, id);
  const low = stem.toLowerCase();
  const land = say(L, id, 'land', 1);
  let s = landName(L, id, stem);
  if (!/ /.test(low) && low.length < 9) {
    if (h.order === 'prefix') s = cap(join(land, low));
    else if (h.order === 'before') s = cap(`${land} ${low}`);
    else if (h.order === 'after') s = cap(`${low} ${land}`);
  }
  return h.article && !/ /.test(s) && s.length < 9 ? cap(`${h.article} ${s}`) : s;
}
/** The name of a people, made out of what they are named after. */
export const folkName = (L: Lang[], id: number, stem: string): string => {
  if (L[id].real) return stem;
  const tail = L[id].suf.people || say(L, id, 'people', 1);
  return cap(join(stem.toLowerCase().replace(/[aeiouy]+$/, ''), tail));
};

// A borrowed name has to be said with the sounds one has. Every consonant is placed by where in the mouth it is made,
// how, and whether the throat hums, and the nearest sound of the borrowing tongue takes its place.
const SOUND: Record<string, [number, number, number]> = {};
const place = (list: string, where: number, how: number, hum: number) => {
  for (const s of list.split(' ')) SOUND[s] = [where, how, hum];
};
place('p', 0, 0, 0);
place('b mb', 0, 0, 1);
place('ph f', 0, 1, 0);
place('v w', 0, 1, 1);
place('m', 0, 2, 1);
place('t tl', 1, 0, 0);
place('d nd', 1, 0, 1);
place('th s ts tz', 1, 1, 0);
place('z nz', 1, 1, 1);
place('n', 1, 2, 1);
place('l r hr', 1, 3, 1);
place('sh ch x', 2, 1, 0);
place('j y', 2, 1, 1);
place('k q c qu', 3, 0, 0);
place('g', 3, 0, 1);
place('kh h', 3, 1, 0);
place('gh', 3, 1, 1);
place('ng', 3, 2, 1);
const apart = (a: string, b: string): number => {
  if (a === b) return 0;
  const x = SOUND[a];
  const y = SOUND[b];
  if (!x || !y) return 9;
  return Math.abs(x[0] - y[0]) + (x[1] === y[1] ? 0 : 1.6) + Math.abs(x[2] - y[2]) * 0.6 + 0.2;
};
const nearest = (s: string, have: string[], far: (a: string, b: string) => number): [string, number] => {
  let best = s;
  let least = 1e9;
  for (const x of have) {
    const d = far(s, x);
    if (d < least) {
      least = d;
      best = x;
    }
  }
  return [best, least];
};
const MOUTH = 'ieaou';
const vowels = (a: string, b: string) =>
  a === b ? 0 : Math.abs(MOUTH.indexOf(a[0]) - MOUTH.indexOf(b[0])) + (b.length > 1 ? 0.5 : 0) + 0.1;
const UNIT = /tz|ts|tl|sh|ch|th|kh|gh|ph|ng|qu|[aeiou]+|y(?=[aeiou])|[bcdfghjklmnpqrstvwxz]|y/g;
/** A foreign name in the mouths of the speakers of another tongue. */
export function bend(L: Lang[], id: number, name: string): string {
  if (L[id].real) return name;
  const l = L[id];
  const shifted = (a: string[]) => a.map(x => apply(x, l.shifts)).filter(x => x);
  const starts = shifted(l.ons).filter(x => SOUND[x]);
  const ends = shifted(l.cod).filter(x => SOUND[x]);
  const middles = shifted(l.nuc).filter(x => MOUTH.includes(x[0]));
  if (!starts.length || !middles.length) return name;
  const helper = middles.find(x => x.length === 1) ?? middles[0];
  const out = name.split(' ').map(part => {
    const units = part.toLowerCase().match(UNIT) ?? [];
    let s = '';
    units.forEach((u, i) => {
      if (MOUTH.includes(u[0]) || (u === 'y' && !MOUTH.includes((units[i + 1] ?? '')[0] ?? '-'))) {
        s += nearest(u === 'y' ? 'i' : u, middles, vowels)[0];
        return;
      }
      const next = units[i + 1];
      if (next && MOUTH.includes(next[0])) {
        s += nearest(u, starts, apart)[0];
        return;
      }
      // Nothing follows that could carry the sound. Either it can close a syllable here, or it is given a vowel to stand on.
      const [end, d] = nearest(u, ends, apart);
      s += d < 1.7 ? end : nearest(u, starts, apart)[0] + helper;
    });
    return s;
  });
  const got = out.join(' ');
  const short = got.length > 10 ? got.slice(0, 11).replace(/[^aeiou]*$/, '') : got;
  return cap(short.length < 3 ? name.toLowerCase() : join(short, ''));
}
/** The name a new country gives itself. Earth keeps its plain old rule, so that old links replay the same. */
export const ownName = (w: { cfg: { nature?: string }; langs: Lang[] }, id: number, stem: string): string =>
  (w.cfg.nature ? countryName : landName)(w.langs, id, stem);
