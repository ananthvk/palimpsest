// Who writes, on what, and who taught them. Writing is hard to think of and easy to borrow, so most peoples take their
// letters from a parent, a holy book or a neighbour, and change them. What they write on follows from their land, their
// tools and their trade (surfaces.ts), and every change of it is kept in `steps`, because each one bends the letters.
// Uses no dice, so it can never alter a history.
import { C, ev, know, woven } from './core';
import { lettersCast } from './small-told';
import { hash, hash01 } from './rng';
import { TK } from './tech';
import { R } from './kinds';
import { CONCEPTS, wordFor, type Lang } from './language';
import { natureOf } from './nature';
import { WRITING, surfaces, type Surface } from './surfaces';
import type { Culture, World } from './types';

/** What one sign stands for. */
export type Kind = 'alphabet' | 'consonants' | 'marks' | 'syllables' | 'blocks' | 'words';
/** One change in the life of a script. */
export interface Step {
  y: number;
  /** The people whose hands it was in. */ c: number;
  /** Key of a surface, see surfaces.ts. */ on: string;
  kind: Kind;
  why: 'made' | 'taught' | 'land' | 'rule' | 'trade' | 'paper' | 'print' | 'screen';
  /** Whose way it was, when it came from someone. */ by?: number;
}
export interface Script {
  /** Shapes grow from this number. */ seed: number;
  /** One number for each time it passed to another people. */ chain: number[];
  /** Taught by this people, or 0. */ from: number;
  how: 'own' | 'parent' | 'faith' | 'neighbour';
  y: number;
  /** The year the last of them forgot how. */ lost?: number;
  /** The year scholars worked it out again after its people died. */ read?: number;
  /** Everything that has bent these letters, oldest first, its teachers' part included. */ steps: Step[];
  /** What each sign began as a picture of: "k3,ma7" says k was concept 3. The inventors' own words decide. */ pics: string;
  /** The year they had paper. */ paper?: number;
}

const VOWELS = 'aeiouy';
/** Splits a word into sounds. Letters that make one sound together stay together. */
export const sounds = (s: string) =>
  (s.toLowerCase().match(/ch|sh|th|kh|ph|gh|ng|ts|tz|tl|y(?=[aeiou])|[a-z]/g) ?? []).map((x, i, a) =>
    x === 'y' && a[i + 1] && /[aeiou]/.test(a[i + 1]) ? 'Y' : x,
  );
/** The first letter of the word for a thing becomes the sound its picture stands for. */
function pictures(langs: Lang[], id: number): string {
  const o = new Map<string, number>();
  CONCEPTS.forEach((c, i) => {
    const a = sounds(wordFor(langs, id, c));
    if (!a.length) return;
    if (!o.has(a[0])) o.set(a[0], i);
    if (a[1] && VOWELS.includes(a[1]) && !o.has(a[0] + a[1])) o.set(a[0] + a[1], i);
  });
  return [...o].map(([k, v]) => k + v).join();
}

/** How a language wants to be written. Taken from its sound system. */
function ear(l: Lang) {
  return {
    /** Syllables end in a vowel. */ open: l.codP < 0.34,
    /** Most words are one syllable. */ short: l.syl < 1.95,
    /** Few vowels, so leaving them out costs little. */ spare: l.nuc.length < 4,
    /** Words like to begin with a vowel, which has to be shown. */ bare: l.onsP < 0.85,
  };
}
/** The kind of script a people ends up with, given the kind it was shown. Each step makes sense for some language. */
function kindFor(l: Lang, shown: Kind | null, s: Surface): Kind {
  const e = ear(l);
  const few = s.hard > 0.5;
  if (!shown) return few ? (e.open ? 'syllables' : 'consonants') : e.open && !e.short ? 'syllables' : 'words';
  switch (shown) {
    case 'words':
      return e.open ? 'syllables' : e.short && !few ? 'words' : 'consonants';
    case 'syllables':
      return e.open ? 'syllables' : e.short ? 'blocks' : 'alphabet';
    case 'consonants':
      return e.bare ? 'alphabet' : e.spare ? 'consonants' : 'marks';
    default:
      return shown;
  }
}

/** Where each people lives and what it can do, counted by heads. */
interface Survey {
  all: Float64Array;
  can: Float64Array;
  /** Fourteen kinds of country for each people. */ biome: Float64Array;
  river: Float64Array;
  mana: Float64Array;
  goods: Uint16Array;
  /** People who know a thing, for each of USED. */ knows: Float64Array;
  /** Cells where one people meets another: first * 65536 + second. */ touch: Map<number, number>;
}
const USED = [
  TK.masonry,
  TK.herding,
  TK.pottery,
  TK.coinage,
  TK.bronze,
  TK.printing,
  TK.computers,
  TK.philosophy,
];
function survey(w: World): Survey {
  const m = w.m;
  const n = w.cultures.length;
  const f = (k = 1) => new Float64Array(n * k);
  const s: Survey = {
    all: f(),
    can: f(),
    biome: f(14),
    river: f(),
    mana: f(),
    goods: new Uint16Array(n),
    knows: f(USED.length),
    touch: new Map(),
  };
  for (const i of m.landCells) {
    const c = w.cul[i];
    const p = w.pop[i];
    s.all[c] += p;
    s.biome[c * 14 + m.biome[i]] += p;
    if (m.flux[i] > 14) s.river[c] += p;
    if (m.mana && m.mana[i] > 0.4) s.mana[c] += p;
    if (w.res[i]) s.goods[c] |= 1 << w.res[i];
    if (!know(w, i, TK.writing)) continue;
    s.can[c] += p;
    for (let k = 0; k < USED.length; k++) if (know(w, i, USED[k])) s.knows[c * USED.length + k] += p;
    const add = (o: number) => {
      if (o && o !== c && w.cultures[o].scr) {
        s.touch.set(c * 65536 + o, (s.touch.get(c * 65536 + o) ?? 0) + 1);
      }
    };
    add(w.cul2[i]);
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && m.land[j] && w.pop[j] > 0.3) add(w.cul[j]);
    }
  }
  return s;
}
/** How much of a surface a people has at home, 0 to 1. */
function plenty(w: World, v: Survey, c: number, s: Surface): number {
  const all = v.all[c] || 1;
  const has = (r: R) => (v.goods[c] >> r) & 1;
  let x = 0;
  for (const b of s.biomes) x += v.biome[c * 14 + b] / all;
  if (s.kind === 'reed') x = x * 2 + (v.river[c] / all) * 0.7;
  if (s.kind === 'stone' && has(R.Marble)) x += 0.5;
  if (s.where === 'river') x = (v.river[c] / all) * 2;
  if (s.where === 'metal') x = has(R.Copper) ? 0.6 : 0;
  if (s.where === 'gems') x = has(R.Gems) ? 0.7 : 0;
  if (s.where === 'mana') x = v.mana[c] / all;
  if (s.where === 'nose') x = w.m.nat && nosy(w, w.cultures[c]) ? 0.8 : 0;
  if (s.kind === 'paper') x = w.cultures[c].scr?.paper ? 1 : 0;
  if (s.kind === 'print' || s.kind === 'screen') x = 1;
  return Math.min(1, x);
}
/** Kinds with long noses may write in smells. */
function nosy(w: World, c: Culture): boolean {
  const f = w.m.nat!.folk[c.kind ?? 0];
  return !!f && f.beast >= 0 && w.m.nat!.beasts[f.beast].body.snout > 0.55;
}
interface Choice {
  s: Surface;
  v: number;
  /** Whether it could be had without anyone else. */ own: boolean;
  why: Step['why'];
  by?: number;
}
/** Everything a people could write on, best first. */
function choices(w: World, v: Survey, c: number, near: number[], ruler: number, teacher = 0): Choice[] {
  const o: Choice[] = [];
  const using = (k: number) => {
    const t = w.cultures[k]?.scr;
    return t && !t.lost ? t.steps[t.steps.length - 1].on : '';
  };
  for (const s of surfaces(natureOf(w.cfg, w.m)).values()) {
    const at = s.needs === undefined ? -1 : USED.indexOf(s.needs);
    if (at >= 0 && v.knows[c * USED.length + at] < v.all[c] * 0.3) continue;
    const have = s.kind === 'paper' && w.cultures[teacher]?.scr?.paper ? 1 : plenty(w, v, c, s);
    const ruled = ruler && using(ruler) === s.key;
    const by = near.find(k => using(k) === s.key);
    // Light things are carried in from the neighbours even where they do not grow.
    const get = Math.max(have, (ruled || by) && s.kind !== 'paper' ? s.light * 0.55 : 0);
    if (get < 0.06) continue;
    let q =
      s.worth *
      (0.3 + 0.7 * Math.min(1, get * 1.5)) *
      (0.75 + 0.5 * hash01(w.cultures[c].id, hash(s.key.length, s.color), 61));
    if (ruled) q *= WRITING.ruler;
    else if (by) q *= WRITING.trade;
    const own = have > 0.12;
    const why: Step['why'] =
      s.kind === 'paper' || s.kind === 'print' || s.kind === 'screen'
        ? s.kind
        : ruled
          ? 'rule'
          : own
            ? 'land'
            : 'trade';
    o.push({ s, v: q, own, why, by: ruled ? ruler : why === 'trade' ? by : undefined });
  }
  return o.sort((a, b) => b.v - a.v || (a.s.key < b.s.key ? -1 : 1));
}

/** Gives every people that can write its letters, for worlds that begin long after somebody thought of them. */
export function openLetters(w: World) {
  const v = survey(w);
  for (const cu of w.cultures) if (cu && !cu.scr && v.can[cu.id] > 0) begin(w, v, cu, []);
}
export function letters(w: World) {
  if (w.year % 10 !== 7) return;
  const v = survey(w);
  const near = neighbours(v);
  for (let c = 1; c < w.cultures.length; c++) {
    const cu = w.cultures[c];
    if (cu.died || v.all[c] <= 0) continue;
    const part = v.can[c] / v.all[c];
    if (cu.scr) {
      remember(w, cu, part);
      if (!cu.scr.lost) change(w, v, cu, near.get(c) ?? []);
    } else if (part >= 0.25) begin(w, v, cu, near.get(c) ?? []);
  }
}
/** Peoples who write, met by each people, the most met first. */
function neighbours(v: Survey): Map<number, number[]> {
  const o = new Map<number, number[]>();
  for (const [k] of [...v.touch].sort((a, b) => b[1] - a[1] || a[0] - b[0])) {
    const c = Math.floor(k / 65536);
    const a = o.get(c) ?? [];
    a.push(k % 65536);
    o.set(c, a);
  }
  return o;
}
function remember(w: World, cu: Culture, part: number) {
  const s = cu.scr!;
  if (!s.lost && part < 0.02) {
    s.lost = w.year;
    const was = `The last of the ${C(cu)} who could read is gone. Their old stones are now only stones`;
    ev(w, 'culture', 2, was, cu.home);
  } else if (s.lost && part > 0.25) {
    s.lost = 0;
    ev(w, 'culture', 1, `The ${C(cu)} learn to read their grandparents' letters again`, cu.home);
  }
}
const lang = (w: World, cu: Culture) => w.langs[cu.lang];
const rulerOf = (w: World, cu: Culture) => {
  const p = w.own[cu.home] ? w.pol[w.own[cu.home]] : null;
  return p && p.cul !== cu.id ? p.cul : 0;
};
/** A people that can write but has no letters takes them from someone, or has to think of them. */
function begin(w: World, v: Survey, cu: Culture, near: number[]) {
  const c = cu.id;
  const r = w.religions[w.rel[cu.home]];
  const parent = cu.parents.find(p => w.cultures[p]?.scr && !w.cultures[p].scr!.lost);
  const priest = r && !r.folk && r.cul !== c && w.cultures[r.cul]?.scr ? r.cul : 0;
  const from = parent ?? (priest || near[0] || 0);
  const best = choices(w, v, c, from ? [from, ...near] : near, rulerOf(w, cu), from)[0];
  // Where nothing better offers, a stick and a flat stone will do.
  const s = best?.s ?? surfaces(natureOf(w.cfg, w.m)).get('stone')!;
  if (!from) {
    cu.scr = {
      seed: hash(c, w.cfg.seed, w.year),
      chain: [],
      from: 0,
      how: 'own',
      y: w.year,
      steps: [{ y: w.year, c, on: s.key, kind: kindFor(lang(w, cu), null, s), why: 'made' }],
      pics: pictures(w.langs, cu.lang),
    };
    ev(w, 'culture', 2, `The ${C(cu)} make up a way of writing, on ${s.name}. Nobody taught them`, cu.home);
    return;
  }
  const t = w.cultures[from].scr!;
  const was = t.steps[t.steps.length - 1];
  cu.scr = {
    seed: t.seed,
    chain: [...t.chain, hash(c, t.seed, 31)],
    from,
    how: parent ? 'parent' : priest ? 'faith' : 'neighbour',
    y: w.year,
    steps: [
      ...t.steps,
      {
        y: w.year,
        c,
        on: s.key,
        kind: parent ? was.kind : kindFor(lang(w, cu), was.kind, s),
        why: 'taught',
        by: from,
      },
    ],
    pics: t.pics,
    ...(t.paper ? { paper: w.year } : {}),
  };
  if (parent) return;
  const on = s.key === was.on ? '' : `. They use ${s.name}, and the letters have to bend to it`;
  const line = priest
    ? `The priests of ${r.name} teach the ${C(cu)} to write, in the letters of the ${C(w.cultures[from])}${on}`
    : `The ${C(cu)} learn to write from the ${C(w.cultures[from])}, and change some of the letters${on}`;
  ev(w, 'culture', 1, line, cu.home);
}
/** Paper is thought of rarely and copied quickly. */
function paper(w: World, v: Survey, cu: Culture, near: number[]) {
  const s = cu.scr!;
  const giver = near.find(k => w.cultures[k].scr!.paper);
  const luck = hash01(cu.id, w.year, 83);
  if (giver) {
    if (luck > 0.25) return;
    s.paper = w.year;
    return;
  }
  const wise = v.knows[cu.id * USED.length + USED.indexOf(TK.philosophy)] > v.all[cu.id] * 0.5;
  if (!wise || luck > WRITING.paper) return;
  // It needs something to beat to a pulp.
  const pulp = [...surfaces(natureOf(w.cfg, w.m)).values()].find(
    q => ['bark', 'slips', 'cloth', 'reed', 'wood'].includes(q.kind) && plenty(w, v, cu.id, q) > 0.2,
  );
  if (!pulp) return;
  s.paper = w.year;
  const first = !w.cultures.some(k => k?.scr?.paper && k.id !== cu.id);
  const what = pulp.name.replace(/^(staves|thin slips) of |^pressed | stems$/g, '');
  ev(
    w,
    'tech',
    first ? 2 : 1,
    `The ${C(cu)} beat ${what} to a pulp, dry it in thin sheets and write on it. It weighs nothing, and so does what some of them write`,
    cu.home,
  );
}
/** Now and then something better to write on comes along, or someone who insists. */
function change(w: World, v: Survey, cu: Culture, near: number[]) {
  const s = cu.scr!;
  if (!s.paper) paper(w, v, cu, near);
  const last = s.steps[s.steps.length - 1];
  if (w.year - last.y < WRITING.settle) return;
  const a = choices(w, v, cu.id, near, rulerOf(w, cu));
  const now = a.find(x => x.s.key === last.on)?.v ?? 0.2;
  const to = a[0];
  if (!to || to.s.key === last.on || to.v < now * WRITING.habit) return;
  const step: Step = { y: w.year, c: cu.id, on: to.s.key, kind: last.kind, why: to.why };
  if (to.by) step.by = to.by;
  // Many signs are a burden on a hard surface, and to clerks who write all day on an easy one.
  if (last.kind === 'words' && (to.s.hard > 0.5 || hash01(s.seed, cu.id, 7) < 0.5)) {
    step.kind = kindFor(lang(w, cu), 'words', to.s);
  }
  s.steps = [...s.steps, step];
  const said = tell(w, cu, last, to);
  if (said) ev(w, 'culture', to.why === 'rule' || to.why === 'trade' ? 1 : 0, said, cu.home);
}
function tell(w: World, cu: Culture, last: Step, to: Choice): string {
  const all = surfaces(natureOf(w.cfg, w.m));
  const old = all.get(last.on)?.name ?? 'the old way';
  const pick = (a: string[]) => a[hash(cu.id, w.year, 17) % a.length];
  const by = to.by ? C(w.cultures[to.by]) : '';
  switch (to.why) {
    case 'rule':
      return pick([
        `The ${by} rule the ${C(cu)} and want it in writing, on ${to.s.name}. The letters change to suit`,
        `Clerks of the ${by} will not accept ${old}. The ${C(cu)} learn to use ${to.s.name}`,
      ]);
    case 'trade':
      return pick([
        `The ${C(cu)} buy ${to.s.name} from the ${by} and give up ${old}`,
        `Traders bring the ${C(cu)} ${to.s.name}, as the ${by} use. In a few lifetimes the letters look different`,
      ]);
    case 'land':
      return pick([
        `The ${C(cu)} stop writing on ${old} and use ${to.s.name}. Their letters follow`,
        `Schools of the ${C(cu)} change from ${old} to ${to.s.name}. The old teachers call it the end of good handwriting`,
      ]);
    case 'paper':
      return pick([
        `A sheet of paper costs the ${C(cu)} less than a hen now, and shopping lists survive from that year`,
        `The ${C(cu)} have paper. For the first time a letter can be thrown away and written again`,
        `Merchants bring paper to the ${C(cu)}. The priests say that it will not last, and write that down on it`,
        `The ${C(cu)} now write on paper, and their letters learn to run`,
        `Paper reaches the clerks of the ${C(cu)}, who begin to write faster than they think`,
        `The ${C(cu)} give up ${old} for paper. It is lighter, cheaper, and burns better`,
      ]);
    case 'print':
      return woven(w, ...lettersCast(C(cu)));
    default:
      return '';
  }
}
