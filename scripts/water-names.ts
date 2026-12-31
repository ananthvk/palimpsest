// Prints what the seas, straits, bays and rivers of a world are called and why.
// npx tsx scripts/water-names.ts [seed] [years] [shape] [real | nature | fiction key]
import { waterNames, waterPage } from '../src/game/waters';
import { createWorld } from '../src/sim/create';
import { ready } from '../src/sim/earth';
import { packOf, sizeOf } from '../src/sim/fiction';
import { step } from '../src/sim/step';
import type { MapConfig, Shape } from '../src/sim/terrain';

const [seed = '1', years = '600', shape = 'continents', kind = ''] = process.argv.slice(2);
const cfg: MapConfig = { seed: +seed, w: 176, h: 110, shape: shape as Shape, land: 0.38 };
if (kind === 'real') cfg.real = true;
else if (['magic', 'generated', 'fantasy'].includes(kind)) cfg.nature = kind as MapConfig['nature'];
else if (kind) {
  cfg.fiction = kind as MapConfig['fiction'];
  Object.assign(cfg, packOf(cfg)!.setup, sizeOf(cfg.fiction!, 1));
}
await ready(cfg);
const w = createWorld(cfg);
for (let y = 0; y < +years; y++) {
  step(w);
  w.out.length = 0;
}
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
const before = performance.now();
const all = waterNames(w);
console.log(`${all.length} names in ${Math.round(performance.now() - before)} ms`);
for (const { id } of all) {
  const d = waterPage(w, id)!;
  console.log(`${d.name} (${d.kind})`);
  for (const c of d.called) console.log(`   ${plain(c.who)}: ${c.name}, "${c.means}", ${plain(c.why)}`);
}
