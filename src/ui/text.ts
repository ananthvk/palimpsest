import type { Gov } from '../sim/types';
export const GOV_LABEL: Record<Gov, string> = {
  tribe: 'Tribal confederacy',
  'city-state': 'City-state',
  chiefdom: 'Chiefdom',
  kingdom: 'Kingdom',
  empire: 'Empire',
  republic: 'Republic',
  theocracy: 'Theocracy',
  horde: 'Horde',
  nation: 'Nation-state',
  union: 'Union of republics',
};
/** Vices and virtues as words in a sentence. */
const VICE_NAMES: Record<string, string> = {
  gratitude: 'gladness for others',
  faithfulness: 'keeping promises',
};
export const vice = (k: string) => VICE_NAMES[k] ?? k;
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** Populations are held in thousands. */
export const millions = (k: number) =>
  k >= 1e6
    ? `${(k / 1e6).toFixed(2)} billion`
    : k >= 1e4
      ? `${Math.round(k / 1e3)} million`
      : k >= 1e3
        ? `${(k / 1e3).toFixed(1)} million`
        : k >= 1
          ? `${Math.round(k)},000`
          : `${Math.max(0, Math.round(k * 1000))}`;
const HIGH: Record<string, string[]> = {
  War: ['wins battles before breakfast', 'sleeps in armour', 'is better at sieges than at small talk'],
  Rule: ['reads every ledger twice', 'knows the price of bread', 'remembers which bridges need mending'],
  Charm: ['could sell sand in the desert', 'is forgiven almost anything', 'never forgets a name'],
  Faith: [
    'prays before every meal, and during some',
    'asks the stars first',
    'gives the temples whatever they ask',
  ],
  Ambition: [
    'has a map with the borders already moved',
    'has never said the word enough',
    'practises signing longer titles',
  ],
};
const LOW: Record<string, string[]> = {
  War: ['faints at the sight of a drawn sword', 'has lost to a toy army'],
  Rule: ['thinks the treasury refills itself', 'has mislaid a province'],
  Charm: ['has insulted every ambassador at least once', 'laughs at the wrong moments'],
  Faith: ['naps through the hymns', 'swears by gods that do not exist'],
  Ambition: ['would rather be fishing', 'has asked whether someone else could do it'],
};
/** One line on what kind of person this is, from the two traits that stand out most. */
export function nature(name: string, t: [string, number][]): string {
  const seed = [...name].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  const a = [...t]
    .sort((p, q) => Math.abs(q[1] - 0.5) - Math.abs(p[1] - 0.5))
    .slice(0, 2)
    .filter(q => Math.abs(q[1] - 0.5) > 0.14)
    .map(([k, v], i) => {
      const o = (v > 0.5 ? HIGH : LOW)[k] ?? [];
      return { s: o[(seed >>> (i * 3)) % o.length], up: v > 0.5 };
    })
    .filter(q => q.s);
  if (!a.length) return `${name} is hard to describe, and the court painters agree`;
  return a.length < 2
    ? `${name} ${a[0].s}`
    : `${name} ${a[0].s}${a[0].up === a[1].up ? ' and' : ', but'} ${a[1].s}`;
}
/** A year, or how long before the first year something was. */
export const when = (y: number) =>
  y < 0 ? `about ${Math.round(-y / 10) * 10} years before the first` : `in year ${y}`;
/** The same for a list or a heading. */
export const since = (y: number) => (y < 0 ? 'from before the first year' : `since year ${y}`);
export const yearIn = (y: number) => (y < 0 ? 'Before' : `${y}`);
