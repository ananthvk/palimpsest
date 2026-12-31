// Why realms end, how long those lived that ended so, and how old realms are that still stand.
// Usage: npx tsx scripts/realm-ends.ts [seed=1] [years=1500] [least provinces at their peak=12]
import { keepPrinted } from './score/history';
import { MAPS } from './setup';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';

if (!process.send) keepPrinted('realm-ends', `Why realms end: ${process.argv.slice(2).join(' ')}`);

const [seed = 1, years = 1500, least = 12] = process.argv.slice(2).map(Number);
const w = createWorld({ seed, ...MAPS.score });
while (w.year < years) {
  step(w);
  w.out.length = 0;
}
const why = new Map<string, number[]>();
for (const p of w.pol) {
  if (!p || p.peak < least) continue;
  const key = p.died
    ? p.end
        .replace(/\[\[[^\]]*\]\]/g, 'X')
        .replace(/(?<=\s)\p{Lu}[\p{L}’'-]*/gu, 'X')
        .replace(/(X\s*(of\s*)?)+/g, 'X ')
        .slice(0, 60)
    : 'still stands';
  why.set(key, [...(why.get(key) ?? []), (p.died || w.year) - p.born]);
}
const half = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];
for (const [key, a] of [...why].sort((x, y) => y[1].length - x[1].length).slice(0, 25)) {
  console.log(
    `${String(a.length).padStart(4)}  mean ${(a.reduce((s, v) => s + v, 0) / a.length).toFixed(0).padStart(4)}  half die by ${String(half(a)).padStart(4)}  ${key}`,
  );
}
