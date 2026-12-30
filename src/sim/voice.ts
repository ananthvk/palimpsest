// Lines in the chronicle were written with humans in mind. When a line is about a hive or a stone, this puts the word
// that fits in place of the one that does not. Names in double brackets are never touched.
import type { StaticMap } from './terrain';
import type { Words } from './race';

/** What to look for, and which of a kind's words goes there. */
const SWAPS: [RegExp, keyof Words][] = [
  [/\broyal wedding binds\b/gi, 'wedding'],
  [/\b(?:young men|children|sons|the young)\b/gi, 'young'],
  [/\b(?:child|daughter)\b/gi, 'one'],
  [/\b(?:grandmothers|grandparents)\b/gi, 'elder'],
  [/\bshakes hands\b/gi, 'greets'],
  [/\bhands\b/gi, 'hands'],
  [/\bcradles?\b/gi, 'nest'],
  [/\bbread\b/gi, 'food'],
  [/\bbrothers\b/gi, 'siblings'],
];
/** Words that fit no one but humans, for any other kind. */
const PLAIN: [RegExp, string][] = [
  [/\bthe angry men\b/gi, 'the angry'],
  [/\bthe men who\b/gi, 'those who'],
  [/\bsends out men\b/gi, 'sends out workers'],
  [/\ba man asking\b/gi, 'someone asking'],
];
const cased = (was: string, now: string) =>
  /^[A-Z]/.test(was) ? now[0].toUpperCase() + now.slice(1) : now[0].toLowerCase() + now.slice(1);
export function fit(m: StaticMap, words: Words, s: string): string {
  const parts = s.split(/(\[\[[^\]]*\]\])/);
  for (let k = 0; k < parts.length; k += 2) {
    let t = parts[k];
    for (const [r, w] of SWAPS) {
      const v = words[w] as string | undefined;
      if (!v) continue;
      if (w === 'wedding') t = t.replace(r, () => `${cased('a', v.replace(/^An? /, ''))} binds`);
      else if (w === 'one') t = t.replace(r, q => cased(q, v));
      else if (w === 'young') t = t.replace(r, q => (/^the /i.test(q) ? cased(q, `the ${v}`) : cased(q, v)));
      else t = t.replace(r, q => cased(q, v));
    }
    for (const [r, v] of PLAIN) t = t.replace(r, q => cased(q, v));
    // "A old" and "an sapling" are the price of swapping words.
    t = t.replace(/\b([Aa])n? (?=[A-Za-z])/g, (q, a: string, at: number, all: string) =>
      /^[aeiou]/i.test(all.slice(at + q.length)) && !/^(uni|one|eu|use)/i.test(all.slice(at + q.length))
        ? `${a}n `
        : `${a} `,
    );
    parts[k] = t;
  }
  const out = parts.join('');
  return m.nat?.mount ? out.replace(/\bhorse\b/g, m.nat.mount.name.toLowerCase()) : out;
}
