// How realms begin and why they end, how long those lived that ended so, and how old realms are that still stand.
// Usage: npx tsx scripts/realm-ends.ts [seed=1] [years=1500] [least provinces at their peak=12]
import { keepPrinted } from './score/history';
import { MAPS } from './setup';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { Polity } from '../src/sim/types';

if (!process.send) keepPrinted('realm-ends', `Why realms end: ${process.argv.slice(2).join(' ')}`);

const [seed = 1, years = 1500, least = 12] = process.argv.slice(2).map(Number);
const w = createWorld({ seed, ...MAPS.score });
while (w.year < years) {
  step(w);
  w.out.length = 0;
}
/** A sentence about a realm with the names taken out. */
const bare = (line: string) =>
  line
    .replace(/\[\[[^\]]*\]\]/g, 'X')
    .replace(/\d+/g, '0')
    .replace(/(?<=\s)\p{Lu}[\p{L}’'-]*/gu, 'X')
    .replace(/(X\s*(of\s*)?)+/g, 'X ')
    .slice(0, 60);
const half = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];
/** The number of realms born stays near the number that die, so whoever wants older realms has to look at both. */
function show(title: string, keyOf: (p: Polity) => string) {
  const found = new Map<string, number[]>();
  for (const p of w.pol) {
    if (!p || p.peak < least) continue;
    const key = keyOf(p);
    found.set(key, [...(found.get(key) ?? []), (p.died || w.year) - p.born]);
  }
  console.log(title);
  for (const [key, a] of [...found].sort((x, y) => y[1].length - x[1].length).slice(0, 25)) {
    const mean = (a.reduce((s, v) => s + v, 0) / a.length).toFixed(0);
    console.log(
      `${String(a.length).padStart(4)}  mean ${mean.padStart(4)}  half die by ${String(half(a)).padStart(4)}  ${key}`,
    );
  }
}
show('How they began', p => bare(p.how));
show('How they ended', p => (p.died ? bare(p.end) : 'still stands'));
