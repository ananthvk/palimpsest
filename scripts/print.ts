// A fingerprint of a history, to see whether a change to the code changed the worlds. npx tsx scripts/print.ts [years]
import { buildMap } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
const Y = Number(process.argv[2] ?? 500);
for (const [seed, shape] of [
  [42, 'continents'],
  [7, 'archipelago'],
  [99, 'two worlds'],
] as const) {
  const cfg = { seed, shape, w: 136, h: 86, land: 0.38 };
  const w = createWorld(cfg, buildMap(cfg));
  let h = 7;
  for (let y = 0; y < Y; y++) {
    step(w);
    for (const e of w.out) {
      for (let k = 0; k < e.s.length; k++) h = (Math.imul(h, 31) + e.s.charCodeAt(k)) | 0;
    }
    w.out.length = 0;
  }
  console.log(seed, shape, (h >>> 0).toString(16), (w.rng >>> 0).toString(16), w.stats.pop.toFixed(3));
}
