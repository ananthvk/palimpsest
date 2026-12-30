// Prints a fingerprint of a world after some years, to prove that a change left old worlds alone.
// Usage: npx tsx scripts/hash.ts [years=500] [seeds=3] [nature: earth|magic|wild|all]
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

const years = +(process.argv[2] ?? 500);
const seeds = +(process.argv[3] ?? 3);
const which = process.argv[4] ?? 'all';
const natures = which === 'all' ? ['earth', 'magic', 'wild'] : [which];

/** Folds text into 32 bits (FNV). */
function fold(h: number, s: string) {
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

for (const nature of natures) {
  for (let seed = 1; seed <= seeds; seed++) {
    const cfg: MapConfig = { seed, w: 132, h: 82, shape: 'continents', land: 0.38 };
    if (nature !== 'earth') cfg.nature = nature as MapConfig['nature'];
    const w = createWorld(cfg);
    let h = 2166136261;
    for (let y = 0; y < years; y++) {
      step(w);
      for (const e of w.out) h = fold(h, `${e.y}${e.k}${e.s}`);
      w.out.length = 0;
    }
    h = fold(h, w.own.join());
    h = fold(h, w.pop.join());
    h = fold(h, String(w.rng));
    console.log(nature, seed, h.toString(16));
  }
}
