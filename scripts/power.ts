// Where the power of a world comes from, century by century. npx tsx scripts/power.ts <seed> <years> [nature]
import { createWorld } from '../src/sim/create';
import { SOURCES, matter } from '../src/sim/energy/choices';
import type { NatureKind } from '../src/sim/nature';
import { step } from '../src/sim/step';

const [seed, years] = [+(process.argv[2] ?? 1), +(process.argv[3] ?? 3000)];
const nature = process.argv[4] as NatureKind | undefined;
const w = createWorld({ seed, shape: 'continents', w: 88, h: 56, land: 0.38, ...(nature ? { nature } : {}) });
console.log(`seed ${seed} ${nature ?? 'plain'}, heat in matter ${matter(w)}`);
while (w.year < years) {
  step(w);
  w.out.length = 0;
  if (w.year % 250 || !w.energy) continue;
  const e = w.energy;
  const parts = SOURCES.map((k, i) => ({ k, v: Math.round((100 * e.by[i]) / Math.max(1, e.need)) })).filter(
    x => x.v > 0,
  );
  console.log(
    `${w.year}`.padStart(5),
    `${w.stats.techs} things known, people ${Math.round(w.stats.pop / 1000)}M,`,
    parts.map(x => `${x.k} ${x.v}`).join(', '),
    `, without ${100 - parts.reduce((s, x) => s + x.v, 0)}`,
  );
}
