// Turns one number in the laws up and down and shows what really follows. Two worlds differ by luck alone, so a score from
// three of them can move by seven points when nothing has changed. This runs many worlds for each value and marks only what
// moved further than luck does. Use it before scripts/tune.ts, to learn which number is worth turning.
// Usage: npx tsx scripts/sweep.ts <law.number> <values> [seeds=1-8] [years=1500] [natures=earth]
//   npx tsx scripts/sweep.ts regions.pull 0.7,1,1.4 1-8 1500
import { keepPrinted } from './score/history';
import { DRAMA } from './score/drama';
import { ASIDE, METRICS } from './score/metrics';
import { judgeAll, type Card } from './score';

if (!process.send) keepPrinted('sweep', `One number of a law, turned up and down: ${process.argv.slice(2).join(' ')}`);

const [path, list = '', span = '1-8', years = '1500', natures = 'earth'] = process.argv.slice(2);
const values = list.split(',').map(Number);
if (!path || !values.length || values.some(Number.isNaN))
  {throw new Error('Name a number and some values: regions.pull 0.7,1,1.4');}
const [first, last = first] = span.split('-').map(Number);
const jobs = natures
  .split(',')
  .flatMap(n => Array.from({ length: last - first + 1 }, (_, i): [number, string] => [first + i, n]));

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
/** How far a mean of these is off by luck. */
function luck(a: number[]): number {
  const m = mean(a);
  return Math.sqrt(
    a.reduce((s, v) => s + (v - m) * (v - m), 0) / Math.max(1, a.length - 1) / Math.max(1, a.length),
  );
}
const runs: Card[][] = [];
for (const v of values) {
  runs.push(await judgeAll(jobs, +years, { [path]: v }));
  console.error(`${path}=${v} is done`);
}
const show = (v: number) => (Math.abs(v) < 10 ? v.toFixed(2) : v.toFixed(0));
/** One line for a measure: its mean at each value, and a star where the ends are further apart than luck explains. */
function line(name: string, of: (c: Card) => number | undefined, good = '') {
  const got = runs.map(cards => cards.map(of).filter((v): v is number => v !== undefined));
  if (got.some(a => a.length < 2)) return;
  const ends = [got[0], got[got.length - 1]];
  const gap = Math.abs(mean(ends[0]) - mean(ends[1]));
  const noise = Math.sqrt(luck(ends[0]) ** 2 + luck(ends[1]) ** 2);
  console.log(
    `${gap > 2 * noise ? '*' : ' '} ${got.map(a => show(mean(a)).padStart(8)).join('')}   ±${show(noise).padEnd(7)} ${good.padEnd(13)} ${name}`,
  );
}
console.log(`${path}: ${jobs.length} worlds of ${years} years for each value\n`);
console.log(`  ${values.map(v => String(v).padStart(8)).join('')}   luck     good range    what`);
line('score', c => c.score);
for (const m of METRICS)
  {line(`${m.key}: ${m.says}`, c => c.grades[m.key]?.v, `${m.range[1]} to ${m.range[2]}`);}
for (const m of ASIDE) line(`${m.key}: ${m.says}`, c => c.aside?.[m.key]);
for (const d of DRAMA) line(d.says, c => c.drama?.[d.key]);
