// Says whether a change made the worlds better or worse. The same seeds are held against each other, one by one. A change to a
// law also changes the luck of every world, so a difference counts only when it is larger than what luck does to so many worlds.
import type { Result, Run, Verdict } from './runs';

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);

/** What happened to one number, over all pairs of the same seed before and after. */
export interface Change {
  pairs: number;
  mean: number;
  median: number;
  /** Standard deviation of the differences. */ sd: number;
  /** With 95% confidence the true mean lies between these. */ ci95: [low: number, high: number];
  /** The world that lost most and the one that gained most. */ worst: { world: string; by: number };
  best: { world: string; by: number };
  /** Part of the worlds that gained, from 0 to 1. */ gained: number;
}
/** How many standard errors a 95% interval reaches when the spread itself is only known from so many pairs (Student’s t). */
function reach(pairs: number): number {
  const free = pairs - 1;
  if (free < 1) return Infinity;
  // Close to the tables from four pairs on: 3.18 at 3 degrees of freedom, 2.26 at 9, 2.05 at 29.
  return 1.96 + 2.37 / free + 2.8 / free ** 2 + 2.5 / free ** 3;
}
export function changeOf(d: { world: string; by: number }[]): Change {
  const by = d.map(q => q.by).sort((a, b) => a - b);
  const n = by.length;
  const m = mean(by);
  const sd = n > 1 ? Math.sqrt(by.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1)) : 0;
  const wide = n > 1 ? (reach(n) * sd) / Math.sqrt(n) : Infinity;
  const sorted = [...d].sort((a, b) => a.by - b.by);
  return {
    pairs: n,
    mean: m,
    median: (by[(n - 1) >> 1] + by[n >> 1]) / 2,
    sd,
    ci95: [m - wide, m + wide],
    worst: sorted[0],
    best: sorted[n - 1],
    gained: by.filter(v => v > 0).length / Math.max(1, n),
  };
}
/** Every number of a run against the one before: the score, the grades of what is graded, and the numbers about drama. */
export interface Changes {
  score: Change;
  grades: Record<string, Change>;
  drama: Record<string, Change>;
}
/** Is the difference larger than luck? Many numbers are looked at together, and some would jump by chance, so theirs is stricter. */
const sure = (c: Change, strict = 1) => {
  const half = (c.ci95[1] - c.ci95[0]) / 2;
  return c.pairs > 2 && Math.abs(c.mean) > strict * half;
};
const STRICT = 1.5;
/** Differences below these are not worth a word, however sure they are. */
const WORTH = { score: 0.5, grade: 0.06, drama: 0.15 };
/** One world that falls by this much has broken in some way, whatever the others do. */
const FALL = 15;

/** For these a larger number is a duller world. */
const DULL_WHEN_HIGH = new Set(['quiet', 'stale']);

type Worlds = Pick<Run, 'results'>;
/** Pairs of one and the same world, before and after. */
function pairs(now: Worlds, then: Worlds): [Result, Result][] {
  const old = new Map(then.results.map(r => [r.world, r]));
  return now.results.flatMap(r => {
    const was = old.get(r.world);
    return was && !r.error && !was.error ? [[r, was] as [Result, Result]] : [];
  });
}
function changes(both: [Result, Result][]): Changes {
  const over = (of: (r: Result) => number | undefined) =>
    changeOf(
      both.flatMap(([r, was]) => {
        const by = (of(r) ?? NaN) - (of(was) ?? NaN);
        return Number.isFinite(by) ? [{ world: r.world, by }] : [];
      }),
    );
  const keys = (of: (r: Result) => object) => [...new Set(both.flatMap(([r]) => Object.keys(of(r))))];
  const all = (names: string[], of: (r: Result, key: string) => number | undefined) =>
    Object.fromEntries(names.map(key => [key, over(r => of(r, key))]).filter(([, c]) => (c as Change).pairs)) as Record<string, Change>;
  return {
    score: over(r => r.score),
    grades: all(keys(r => r.numbers), (r, key) => r.numbers[key]?.g),
    drama: all(keys(r => r.drama), (r, key) => r.drama[key]),
  };
}
/** What can never be right, whatever the numbers say. */
function brokenIn(now: Worlds, then: Worlds | undefined): string[] {
  return now.results.flatMap(r => {
    const was = then?.results.find(x => x.world === r.world);
    const news = Object.keys(r.nonsense).filter(what => !was?.nonsense[what]);
    return [
      ...(r.error ? [`${r.world} stopped with an error: ${r.error}`] : []),
      ...news.map(what => `${r.world} has ${what}, ${r.nonsense[what].example}`),
      ...r.runaway.map(what => `Something runs away in ${r.world}, ${what}`),
    ];
  });
}
export function compare(
  now: Worlds,
  then: Worlds | undefined,
  says: Record<string, string>,
): { verdict: Verdict; notes: string[]; change?: Changes } {
  const broken = brokenIn(now, then);
  if (!then) return { verdict: broken.length ? 'broken' : 'first', notes: broken };
  const both = pairs(now, then);
  if (!both.length) return { verdict: 'broken', notes: [...broken, 'No world can be held against an earlier one'] };
  const change = changes(both);
  if (broken.length) return { verdict: 'broken', notes: broken, change };
  if (both.every(([r, was]) => r.end === was.end)) return { verdict: 'same', notes: ['Not a single world changed'], change };

  const bad: string[] = [];
  const fine: string[] = [];
  const { score } = change;
  const moved = sure(score) && Math.abs(score.mean) > WORTH.score ? Math.sign(score.mean) : 0;
  if (moved) (moved > 0 ? fine : bad).push(`The score ${moved > 0 ? 'rose' : 'fell'} by ${Math.abs(score.mean).toFixed(1)}`);
  if (score.worst.by < -FALL) bad.push(`${score.worst.world} fell by ${-score.worst.by.toFixed(0)}`);
  const before = (of: (r: Result) => number | undefined, i: 0 | 1) => mean(both.flatMap(q => of(q[i]) ?? [])).toPrecision(3);
  for (const [key, c] of Object.entries(change.grades)) {
    if (!sure(c, STRICT) || Math.abs(c.mean) < WORTH.grade) continue;
    const told = `${says[key] ?? key}, from ${before(r => r.numbers[key]?.v, 1)} to ${before(r => r.numbers[key]?.v, 0)}`;
    if (c.mean > 0) fine.push(`Better: ${told}`);
    else bad.push(`Worse: ${told}`);
  }
  for (const [key, c] of Object.entries(change.drama)) {
    const usual = Math.abs(mean(both.map(([, was]) => was.drama[key] ?? 0)));
    const duller = DULL_WHEN_HIGH.has(key) ? c.mean > 0 : c.mean < 0;
    if (!duller || !sure(c, STRICT) || Math.abs(c.mean) < WORTH.drama * usual) continue;
    bad.push(`Duller: ${says[key] ?? key}, from ${before(r => r.drama[key], 1)} to ${before(r => r.drama[key], 0)}`);
  }
  const verdict = moved < 0 || (bad.length && moved <= 0) ? 'worse' : bad.length ? 'mixed' : fine.length ? 'better' : 'same';
  return { verdict, notes: [...bad, ...fine], change };
}
const signed = (v: number) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(Math.abs(v) < 10 ? 2 : 0)}`;
/** The change of one number in a line of a table. */
export const inCells = (c: Change) =>
  [
    signed(c.mean),
    signed(c.median),
    c.sd.toFixed(2),
    `${signed(c.ci95[0])} to ${signed(c.ci95[1])}`,
    `${signed(c.worst.by)} (${c.worst.world})`,
    `${Math.round(c.gained * 100)}%`,
  ].join(' | ');
