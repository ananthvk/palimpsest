// What a people thinks its magic is, and how it comes to think so. It starts with a guess and a few things that happened to
// be true on the first day: it was raining, somebody faced west, a dog was barking. These become rules. Then years of trying,
// failing and dying change the rules, sometimes towards the truth. Schools, letters and doubt help. A strict faith does not.
import { newRule } from '../words/phrases';
import { F, fresh } from '../core';
import { clamp } from '../dmath';
import { secondThoughts } from '../occasions';
import { chance, pick } from '../rng';
import { TK, has } from '../tech';
import type { Culture, World } from '../types';
import { FACT_KEYS, forceOf, type Fact } from './force';
import { riteAt } from './rites';
import { ASKED, QUESTIONS, SOURCES, type Question, type Source, type SourceKey } from './sources';

/** A rule that is kept because something once happened. */
export interface Rite {
  /** "Nobody works in the rain" */ text: string;
  y: number;
  why: string;
  /** Whether it makes any difference. */ real?: boolean;
}
export interface Lore {
  /** For each question: 0 is the first guess, 1 is half of it, 2 is the truth. */ at: Record<
    Question,
    number
  >;
  /** What fills the gaps in its explanations. */ fill: Record<string, string>;
  rites: Rite[];
  /** What it learned, forgot and got wrong, with years. */ log: [number, string][];
}
/** What it is called when a people finds one of the facts of force.ts out. */
const REAL: Partial<Record<Fact, (f: ReturnType<typeof forceOf>) => [string, string]>> = {
  loud: f => [
    `The great workings are done ${f.loud}`,
    'Somebody wrote the hours down for eleven years, and then counted',
  ],
  stops: f => [`A line of ${f.stops} is laid around the work`, 'Everybody behind it lived'],
  leads: f => [
    `The tools have ${f.leads} in them`,
    'A poor tool with some of it in was better than a good one without',
  ],
};
/** How a mind is changed about one question. */
const CAUSE: Record<Question, string[]> = {
  what: [
    'Two schools that hated each other found that they were doing the same thing',
    'Somebody who believed in nothing at all could do it just as well',
    'A pupil asked why three times in a row, and the third time nobody had an answer',
    'A traveller did it with none of the usual words, and it worked',
    'Somebody tried it in a cellar, with nobody watching, for nine years',
  ],
  limit: [
    'It was tried in one valley after another, and the results were written on a map',
    'It failed in front of a king, who wanted to know why, and did not accept the usual reason',
    'Somebody carried it as far as it would go, and marked the place with a stone',
    'Two of equal skill got different results, and somebody asked what else was different',
    'A bridge that had been held up by it for years came down on a certain day, and the day was looked into',
  ],
  price: [
    'Somebody read the death lists of the masters, and then read them again',
    'A widow asked at the school why there were so many widows',
    'Somebody weighed everything before and after',
    'A tax collector noticed which villages had stopped paying, and where they were',
    'An old master said it on the last day, when there was nothing left to lose by saying it',
  ],
  fail: [
    'After the accident somebody went back and measured where each of them had stood',
    'It went wrong with nobody present who could be blamed',
    'They let it go wrong on purpose, far from any house',
    'The only one who came out alive was asked every day for a year what had been different',
    'The same accident happened in two countries that had never heard of each other',
  ],
};
const least = (l: Lore) => QUESTIONS.reduce((a, q) => a + l.at[q], 0);
/** How much of it a people understands, 0 to 1. */
export const grasp = (l: Lore | undefined, facts = 0) =>
  l ? clamp(least(l) / 8) * 0.75 + (facts / FACT_KEYS.length) * 0.25 : 0;
export function answer(source: SourceKey, l: Lore, q: Question): string {
  const a = (SOURCES[source] as Source)[q];
  return fill([a.first, a.half, a.is][l.at[q]], l);
}
export const fill = (s: string, l: Pick<Lore, 'fill'>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => l.fill[k] ?? 'somebody');
const note = (w: World, l: Lore, s: string) => {
  l.log.push([w.year, s]);
  if (l.log.length > 40) l.log.splice(1, 1);
};
function newRite(w: World, l: Lore, i: number): Rite | null {
  const [text, why] = riteAt(w, i, l.fill);
  // One rule of each sort is enough.
  if (l.rites.some(r => r.text.slice(0, 14) === text.slice(0, 14))) return null;
  const r = { text, why, y: w.year };
  l.rites.push(r);
  return r;
}
/** The first explanation, and the first rules, on the day somebody does it twice. */
export function begin(w: World, i: number, words: Record<string, string>): Lore {
  const l: Lore = { at: { what: 0, limit: 0, price: 0, fail: 0 }, fill: words, rites: [], log: [] };
  for (let k = 0; k < 2; k++) newRite(w, l, i);
  return l;
}
/** What is taught to strangers is not quite what is known at home. */
export function retell(w: World, l: Lore, words: Record<string, string>, from: string): Lore {
  const o: Lore = {
    at: { ...l.at },
    fill: { ...l.fill, god: words.god },
    rites: l.rites.filter(() => chance(w, 0.7)).map(r => ({ ...r })),
    log: [[w.year, `Learned from the ${from}`]],
  };
  const q = pick(w, QUESTIONS);
  if (o.at[q] > 0 && chance(w, 0.5)) o.at[q]--;
  return o;
}
/** After something went wrong: a new rule, or, now and then, a new thought. */
export function blame(w: World, l: Lore, c: Culture, i: number, source: SourceKey) {
  if (l.at.fail < 2 && chance(w, 0.12 + 0.35 * c.tr[4])) {
    l.at.fail++;
    note(w, l, `${CAUSE.fail[0]}. Since then they say: “${answer(source, l, 'fail')}”`);
    return;
  }
  const r = newRite(w, l, i);
  if (r) note(w, l, `After an accident: ${r.text[0].toLowerCase()}${r.text.slice(1)}`);
}
/** Five years of trying. `v` is how well they can do it. */
export function ponder(w: World, l: Lore, c: Culture, i: number, v: number, source: SourceKey) {
  const strict = w.religions[w.rel[i]];
  const heavy = strict && !strict.folk && strict.toler < 0.35 && strict.zeal > 0.5;
  const k0 = w.k0[i];
  const k1 = w.k1[i];
  const wits =
    (0.3 + c.tr[4] + 0.4 * c.tr[2]) *
    (has(k0, k1, TK.writing) ? 1.3 : 0.7) *
    (has(k0, k1, TK.universities) ? 1.5 : 1) *
    (has(k0, k1, TK.science) ? 2.5 : 1) *
    (heavy ? 0.35 : 1);
  const facts = (c.force ??= []);
  if (v > 0.2 && chance(w, 0.02 * wits)) {
    const open = QUESTIONS.filter(q => l.at[q] < 2);
    const q = open.length ? pick(w, open) : null;
    // The whole truth takes more than the half of it.
    if (q && (l.at[q] === 0 || chance(w, 0.4))) {
      l.at[q]++;
      note(w, l, `${fresh(w, secondThoughts(w, i, q, CAUSE[q]))}. ${ASKED[q]}, they now say: “${answer(source, l, q)}”`);
      return q;
    }
  }
  if (v > 0.4 && facts.length < FACT_KEYS.length && chance(w, 0.009 * wits)) {
    const f = pick(
      w,
      FACT_KEYS.filter(x => !facts.includes(x)),
    );
    facts.push(f);
    const r = REAL[f]?.(forceOf(w));
    if (r) {
      l.rites.push({ text: r[0], why: r[1], y: w.year, real: true });
      note(w, l, newRule(r[1], r[0]));
    }
  }
  const idle = l.rites.filter(r => !r.real);
  if (idle.length && chance(w, 0.01 * wits * (0.4 + least(l) / 8))) {
    const r = pick(w, idle);
    l.rites = l.rites.filter(x => x !== r);
    note(w, l, `Somebody forgot a rule, “${r.text}”, and nothing changed. It was dropped`);
  } else if (l.rites.length < 6 && chance(w, 0.008)) {
    const r = newRite(w, l, i);
    if (r) note(w, l, newRule(r.why, r.text));
  }
  if (heavy && chance(w, 0.02 * strict.zeal)) {
    const q = pick(w, QUESTIONS);
    if (l.at[q] > 0 && q !== 'price') {
      l.at[q] = 0;
      note(
        w,
        l,
        `The priests of ${F(strict)} settled the question, and the schools teach: “${answer(source, l, q)}”`,
      );
    }
  }
  return null;
}
