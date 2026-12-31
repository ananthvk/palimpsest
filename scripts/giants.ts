// Who is the largest realm of a world over time, how large, and what holds it together. Also how unlike the towns are.
// Usage: npx tsx scripts/giants.ts <seed> <years> [every=100] [from=0]
import { keepPrinted } from './score/history';
import { MAPS } from './setup';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';

const [seed, years, every = 100, from = 0] = process.argv.slice(2).map(Number);
keepPrinted('giants', `The largest realms and the towns over a long time: seed ${seed}, ${years} years`);
const w = createWorld({ seed, ...MAPS.score });
const land = w.m.landCells.length;
while (w.year < years) {
  step(w);
  w.out.length = 0;
  if (w.year % every || w.year < from) continue;
  const top = w.alive.map(id => w.pol[id]).sort((a, b) => b.cells - a.cells);
  const p = top[0];
  const towns = w.cities.filter(c => c && !c.dead).map(c => c.pop).sort((a, b) => b - a);
  // How many times larger the first town of a large realm is than its second.
  const firsts = top.filter(q => q.cells > 40).map(q => {
    const own = w.cities.filter(c => c && !c.dead && w.own[c.cell] === q.id).map(c => c.pop).sort((a, b) => b - a);
    return own.length > 2 ? own[0] / own[1] : 0;
  }).filter(v => v > 0).sort((a, b) => a - b);
  const n = (v: number) => (v < 10 ? v.toFixed(1) : v.toFixed(0));
  console.log(
    `${w.year}: ${top.slice(0, 4).map(q => ((100 * q.cells) / land).toFixed(0)).join(' ')}% | ${p.name}, ${p.gov}, ${w.year - p.born} years old, reach ${n(p.reach)}, legit ${p.legit.toFixed(2)}, rot ${p.rot.toFixed(2)} | ${top.length} realms | ${towns.length} towns: ${[0, 1, 2, 4, 9, 19, 39, 79].map(k => n(towns[k] ?? 0)).join(' ')} | first to second ${n(firsts[firsts.length >> 1] ?? 0)}`,
  );
}
