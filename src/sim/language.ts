// Languages are sound systems. A word is grown from its meaning and the language's own seed,
// and a daughter language replays the same roots through its own sound changes, so related
// peoples end up with recognisably related names.
import { hash, hash01, rnd, rint, pick, chance, type HasRng } from './rng';
import { FIRST_NAMES } from './real/peoples';
import { speechOf } from './fiction';
import { TOWN_ENDINGS } from './real/cities';

export interface Lang {
  id: number;
  name: string;
  parent: number;
  mix: number;
  born: number;
  seed: number;
  ons: string[];
  nuc: string[];
  cod: string[];
  codP: number;
  onsP: number;
  syl: number;
  shifts: [string, string][];
  suf: Partial<Record<Suffix, string>>;
  /** Which list of first names its speakers use. Only where names are not made up here. */ real?: string;
  /** Those names come from a world of fiction, where gods may be named too. */ told?: boolean;
}
export type Suffix = 'land' | 'city' | 'people' | 'faith' | 'fem' | 'masc';

const ONSETS: string[][] = [
  ['p', 't', 'k', 'm', 'n', 's', 'l', 'r', 'h', 'w', 'y'],
  ['b', 'd', 'g', 'm', 'n', 'z', 'l', 'r', 'v', 'j', 'gh', 'dr'],
  ['t', 'k', 'q', 'kh', 'sh', 's', 'h', 'n', 'm', 'r', 'z', 'ts'],
  ['br', 'gr', 'th', 'f', 'h', 'w', 'st', 'sk', 'm', 'n', 'l', 'r', 'hr', 'b', 'd'],
  ['ch', 'x', 't', 'tl', 'k', 'm', 'n', 'p', 'tz', 'y', 'qu', 'c'],
  ['l', 'v', 's', 'c', 'r', 'm', 'n', 'f', 'd', 't', 'p', 'fl', 'pr', 'cl'],
  ['ph', 'th', 'kh', 'k', 't', 'p', 's', 'l', 'm', 'n', 'r', 'kr', 'd', 'g'],
  ['ng', 'b', 'd', 'k', 'l', 'm', 'mb', 'nd', 'nz', 's', 't', 'w', 'z'],
];
const NUCLEI: string[][] = [
  ['a', 'i', 'u'],
  ['a', 'e', 'i', 'o', 'u'],
  ['a', 'e', 'i', 'o', 'u', 'ae', 'ia'],
  ['a', 'o', 'u', 'ei', 'au', 'e'],
  ['a', 'aa', 'i', 'ee', 'o', 'u'],
  ['e', 'i', 'y', 'a', 'o', 'ea'],
  ['a', 'i', 'o', 'ao', 'ai', 'u'],
  ['a', 'e', 'i', 'o', 'u', 'io', 'eu'],
];
const CODAS: string[][] = [
  ['n', 'm'],
  ['r', 'n', 'l', 's', 'k'],
  ['sh', 'n', 'm', 'r', 'kh', 't'],
  ['nd', 'rn', 'ld', 'rk', 'n', 'r', 'th', 'lf'],
  ['l', 'c', 'x', 'n', 'tl'],
  ['s', 'x', 'r', 'n', 'm', 'nt', 'ns'],
  ['s', 'n', 'r', 'ks', 'on'],
  ['m', 'ng', 'n'],
];
const SHIFTS: [string, string][] = [
  ['p', 'f'],
  ['t', 'd'],
  ['k', 'h'],
  ['k', 'g'],
  ['b', 'v'],
  ['d', 'th'],
  ['g', 'y'],
  ['s', 'sh'],
  ['s', 'h'],
  ['r', 'l'],
  ['l', 'r'],
  ['v', 'w'],
  ['f', 'h'],
  ['z', 's'],
  ['th', 's'],
  ['kh', 'h'],
  ['sh', 's'],
  ['ch', 'sh'],
  ['j', 'y'],
  ['m', 'n'],
  ['a', 'o'],
  ['a', 'e'],
  ['i', 'e'],
  ['u', 'o'],
  ['o', 'u'],
  ['e', 'i'],
  ['ai', 'e'],
  ['au', 'o'],
  ['ei', 'i'],
  ['aa', 'a'],
  ['ee', 'i'],
  ['w', 'v'],
  ['q', 'k'],
  ['tz', 's'],
  ['ts', 'z'],
];
const some = <T>(w: HasRng, a: T[], k: number) => {
  const b = [...a];
  while (b.length > k) b.splice(rint(w, b.length), 1);
  return b;
};

export function newLang(w: HasRng, id: number, born: number): Lang {
  const l: Lang = {
    id,
    name: '',
    parent: -1,
    mix: -1,
    born,
    seed: rint(w, 2 ** 31),
    ons: some(w, pick(w, ONSETS), 7 + rint(w, 4)),
    nuc: some(w, pick(w, NUCLEI), 3 + rint(w, 3)),
    cod: some(w, pick(w, CODAS), 2 + rint(w, 3)),
    codP: 0.12 + rnd(w) * 0.6,
    onsP: 0.72 + rnd(w) * 0.27,
    syl: 1.6 + rnd(w) * 1.0,
    shifts: [],
    suf: {},
  };
  sufs(w, l);
  return l;
}
function sufs(w: HasRng, l: Lang) {
  const s = () => pick(w, l.nuc) + (chance(w, 0.65) ? pick(w, l.cod) : '');
  const cs = () => pick(w, l.ons) + s();
  l.suf = {
    land: chance(w, 0.6) ? s() + pick(w, ['ia', 'a', 'an', '']) : cs(),
    city: chance(w, 0.35) ? '' : chance(w, 0.5) ? cs() : s(),
    people: chance(w, 0.5) ? s() : pick(w, ['i', 'ar', 'en', 'ish', 'ari', 'u']),
    faith: pick(w, ['ism', 'ism', 'a', 'eth', 'im', 'aya', 'ath']),
    fem: pick(w, ['a', 'i', 'e', 'is', 'ia', 'eh']),
    masc: chance(w, 0.5) ? '' : s(),
  };
}
export function daughter(w: HasRng, p: Lang, id: number, born: number): Lang {
  const inv = new Set([...p.ons, ...p.nuc, ...p.cod].map(x => apply(x, p.shifts)));
  const can = SHIFTS.filter(([a]) => [...inv].some(x => x.includes(a)));
  const l: Lang = { ...p, id, parent: p.id, mix: -1, born, shifts: [...p.shifts], suf: { ...p.suf } };
  const k = 2 + rint(w, 3);
  for (let i = 0; i < k && can.length; i++) l.shifts.push(can.splice(rint(w, can.length), 1)[0]);
  if (chance(w, 0.5)) {
    const old = l.suf;
    sufs(w, l);
    l.suf = { ...old, [pick(w, ['land', 'city', 'people'] as const)]: l.suf.land };
  }
  return l;
}
/** A mixed tongue: some meanings keep one parent's word and the rest take the other's. */
export function creole(w: HasRng, a: Lang, b: Lang, id: number, born: number): Lang {
  const l = daughter(w, a, id, born);
  l.mix = b.id;
  l.suf = { ...a.suf, land: chance(w, 0.5) ? a.suf.land : b.suf.land, people: b.suf.people };
  return l;
}
export function apply(s: string, sh: [string, string][]): string {
  for (const [a, b] of sh) {
    if (!s.includes(a)) continue;
    let o = '';
    let i = 0;
    while (i < s.length) {
      // Do not break a digraph apart: "sh" is one sound, not s followed by h.
      if (s.startsWith(a, i) && !(a.length === 1 && (s[i + 1] === 'h' || (i > 0 && a === 'h')))) {
        o += b;
        i += a.length;
      } else o += s[i++];
    }
    s = o;
  }
  return s;
}
export function tidy(s: string): string {
  return s
    .replace(/(.)\1\1+/g, '$1$1')
    .replace(/([aeiouy]{2})[aeiouy]+/g, '$1')
    .replace(/hh/g, 'h')
    .replace(/([^aeiouy])\1(?=[^aeiouy])/g, '$1')
    .replace(/([^aeiouy]{3})[^aeiouy]+/g, '$1')
    .replace(/^([^aeiouy])\1/, '$1')
    .replace(/ww|vv|yy/g, m => m[0])
    .replace(/iy|yi/g, 'i')
    .replace(/uw|wu/g, 'u');
}
function root(l: Lang, key: number, syl: number): string {
  let s = '';
  const k = hash(l.seed, key);
  for (let i = 0; i < syl; i++) {
    if (i > 0 || hash01(k, i, 1) < l.onsP) s += l.ons[hash(k, i, 2) % l.ons.length];
    s += l.nuc[hash(k, i, 3) % l.nuc.length];
    if (hash01(k, i, 4) < l.codP * (i === syl - 1 ? 1.25 : 0.55)) s += l.cod[hash(k, i, 5) % l.cod.length];
  }
  return s;
}
/** The word for a meaning. The same key gives cognates across a language family. */
export function word(langs: Lang[], id: number, key: number, syl?: number): string {
  const l = langs[id];
  if (l.mix >= 0 && hash01(l.id, key) < 0.5) {
    return tidy(apply(word(langs, l.mix, key, syl), l.shifts.slice(-1)));
  }
  const n = syl ?? (hash01(l.seed, key, 9) < l.syl - 1 ? 2 : 1);
  return polite(tidy(apply(root(l, key, n), l.shifts)));
}
/** Whether a word came from the other of the two tongues that this one was made of. */
export const isLoan = (langs: Lang[], id: number, c: Concept): boolean =>
  langs[id].mix >= 0 && hash01(langs[id].id, 1000 + CONCEPTS.indexOf(c)) < 0.5;
/** Sounds are put together by chance, and now and then chance is rude. Such a word is said a little differently. */
const RUDE = new Set([
  'shit',
  'fuk',
  'fuck',
  'cunt',
  'kunt',
  'piss',
  'cok',
  'cock',
  'dik',
  'dick',
  'tit',
  'ass',
  'arse',
  'cum',
  'fag',
  'nig',
  'wank',
  'twat',
  'poop',
  'anus',
]);
const polite = (s: string) => (RUDE.has(s) ? `${s}a` : s);
export const cap = (s: string) =>
  s
    .split(' ')
    .map(x => (x ? x[0].toUpperCase() + x.slice(1) : x))
    .join(' ');
export const join = (a: string, b: string) => {
  if (/[aeiouy]$/.test(a) && /^[aeiouy]/.test(b)) a = a.slice(0, -1);
  return tidy(a + b);
};

export const CONCEPTS = [
  'water',
  'river',
  'hill',
  'stone',
  'forest',
  'sea',
  'sun',
  'moon',
  'fire',
  'mother',
  'king',
  'god',
  'horse',
  'iron',
  'gold',
  'war',
  'grain',
  'wolf',
  'star',
  'wind',
  'salt',
  'bridge',
  'new',
  'old',
  'great',
  'white',
  'red',
  'black',
  'market',
  'fort',
  'temple',
  'valley',
  'island',
  'winter',
  'oak',
  'eagle',
  'reed',
  'marsh',
  'ford',
  'bear',
  'deer',
  'fox',
  'crane',
  'ox',
  'thorn',
  'palm',
  'cloud',
  'thunder',
  'clay',
  'cliff',
] as const;
export type Concept = (typeof CONCEPTS)[number];
export const wordFor = (langs: Lang[], id: number, c: Concept): string =>
  langs[id].real ? c : word(langs, id, 1000 + CONCEPTS.indexOf(c));
const fresh = (w: HasRng) => 5000 + rint(w, 1e6);
const nice = (gen: () => string, lo = 4, hi = 10): string => {
  let s = gen();
  for (let i = 0; i < 12 && (s.length < lo || s.length > hi || !/[aeiouy]/.test(s)); i++) s = gen();
  return cap(s);
};

/** The first names of men and of women among the people who speak this tongue. */
export function firstNames(pool: string): [string[], string[]] {
  const own = speechOf(pool);
  const [men, women] = own ? [own.men, own.women] : FIRST_NAMES[pool];
  return [men.split(' '), women.split(' ')];
}
/** A real first name, from the list of the people who speak this tongue. */
function realName(w: HasRng, pool: string, fem: boolean): string {
  return pick(w, firstNames(pool)[fem ? 1 : 0]);
}
export function personName(w: HasRng, L: Lang[], id: number, fem: boolean): string {
  const real = L[id].real;
  if (real) return realName(w, real, fem);
  // Most people are named from a small common stock, so names recur within a people.
  return nice(
    () =>
      join(
        word(L, id, 2000 + rint(w, 60), 1 + (rnd(w) < 0.6 ? 1 : 0)),
        (fem ? L[id].suf.fem : L[id].suf.masc) ?? '',
      ),
    3,
    9,
  );
}
/** Puts a real first part and a real ending together and leaves both alone, where `join` would smooth them. */
const glue = (a: string, b: string) => {
  const same = a.slice(-1) === b[0];
  const open = /[aeiouyëéíáú]$/.test(a) && /^[aeiouy]/.test(b);
  return (same || open ? a.slice(0, -1) : a) + b;
};
export function placeName(
  w: HasRng,
  L: Lang[],
  id: number,
  /** What is there. */ hints: Concept[],
  /** What is remarkable about it. */ marks: Concept[] = [],
): { name: string; gloss: string } {
  const real = L[id].real;
  if (real) {
    const own = speechOf(real);
    if (own?.land) {
      const first = chance(w, 0.65) ? pick(w, own.land.split(' ')) : realName(w, real, false);
      return { name: glue(first, pick(w, own.town.split('|'))), gloss: '' };
    }
    const who = realName(w, real, false);
    const end = own?.town ?? TOWN_ENDINGS[real];
    return { name: end ? glue(who, pick(w, end.split('|'))) : `${who} Town`, gloss: '' };
  }
  if (hints.length && chance(w, 0.6)) {
    const b = pick(w, hints);
    const first = marks.filter(k => k !== b);
    const adj = first.length ? pick(w, first) : 'new';
    const two = chance(w, 0.55);
    const n = two
      ? join(wordFor(L, id, adj), wordFor(L, id, b))
      : join(wordFor(L, id, b), L[id].suf.city ?? '');
    if (n.length >= 4 && n.length <= 11) return { name: cap(n), gloss: two ? `${adj} ${b}` : `${b} town` };
  }
  return { name: nice(() => join(word(L, id, fresh(w), 1 + rint(w, 2)), L[id].suf.city ?? '')), gloss: '' };
}
export const peopleName = (w: HasRng, L: Lang[], id: number) => nice(() => word(L, id, fresh(w), 2), 4, 8);
export const landName = (L: Lang[], id: number, stem: string) =>
  L[id].real ? stem : cap(join(stem.toLowerCase().replace(/[aeiouy]+$/, ''), L[id].suf.land || 'a'));
export const adjective = (s: string) => {
  const b = s.replace(/[aeiouy]+$/i, '');
  return (
    (b.length < 3 ? s : b) +
    (/[aeiou]$/i.test(s) ? 'an' : /[nrls]$/i.test(s) ? 'ian' : /sh$|ch$/i.test(s) ? 'i' : 'ish')
  );
};
/** How a foreign name sounds after it passes into this language. */
export function borrow(L: Lang[], id: number, name: string): string {
  if (L[id].real) return name;
  const s = tidy(apply(name.toLowerCase(), L[id].shifts.slice(-3)));
  return cap(s.length < 3 ? name.toLowerCase() : s);
}
export const godName = (w: HasRng, L: Lang[], id: number) =>
  L[id].told
    ? personName(w, L, id, chance(w, 0.5))
    : L[id].real
      ? 'the ancestors'
      : nice(() => word(L, id, 3000 + rint(w, 400), 2), 3, 8);
export const faithName = (w: HasRng, L: Lang[], id: number, stem: string) =>
  cap(join(stem.toLowerCase(), L[id].suf.faith ?? 'ism'));
/** Distance between two tongues, 0 for the same and 1 for unrelated. */
export function langDist(L: Lang[], a: number, b: number): number {
  if (a === b) return 0;
  const up = (x: number) => {
    const r = [x];
    while (L[x].parent >= 0) {
      x = L[x].parent;
      r.push(x);
    }
    return r;
  };
  const A = up(a);
  const B = up(b);
  for (let i = 0; i < A.length; i++) {
    const j = B.indexOf(A[i]);
    if (j >= 0) return Math.min(0.9, (i + j) * 0.17);
  }
  return 1;
}
