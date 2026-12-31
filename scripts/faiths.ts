// How the great faiths do over a long time: the share of the largest, how many are alive, how many were ever founded.
// Usage: npx tsx scripts/faiths.ts <seed> <years> [every=500]
import { keepPrinted } from './score/history';
import { MAPS } from './setup';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';

const [seed, years, every = 500] = process.argv.slice(2).map(Number);
keepPrinted('faiths', `The great faiths over a long time: seed ${seed}, ${years} years`);
const w = createWorld({ seed, ...MAPS.score });
while (w.year < years) {
  step(w);
  w.out.length = 0;
  if (w.year % every) continue;
  const alive = w.religions.filter(r => r && !r.died && !r.folk).sort((a, b) => b.pop - a.pop);
  const part = (n: number) => ((100 * n) / w.stats.pop).toFixed(0);
  console.log(
    `${w.year}: ${alive.length} alive of ${w.religions.length - 1} ever, largest ${alive.slice(0, 4).map(r => `${part(r.pop)}% (${w.year - r.born} years old)`).join(', ')}`,
  );
}
