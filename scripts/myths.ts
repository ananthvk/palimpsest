// Reads the creation stories of a world. Usage: npx tsx scripts/myths.ts [seed=42] [years=900] [nature: earth|magic|wild] [how many=6]
import { MAPS } from './setup';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { mythFor } from '../src/game/myth/tell';
import type { MapConfig } from '../src/sim/terrain';

const [seed = '42', years = '900', nature = 'earth', most = '6'] = process.argv.slice(2);
const cfg: MapConfig = { seed: +seed, ...MAPS.played };
if (nature !== 'earth') {
  cfg.nature = nature as MapConfig['nature'];
}
const w = createWorld(cfg);
for (let y = 0; y < +years; y++) {
  step(w);
}
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
const all = w.religions.filter(r => r && !r.died);
for (const r of all.slice(0, +most)) {
  const m = mythFor(w, r.id)!;
  console.log(`\n${r.name} (${r.kind}). ${m.making}`);
  console.log(m.gods.map(g => `${g.name}: ${g.tie}, ${g.of}`).join('; '));
  console.log(plain(m.story.join('\n')));
  for (const q of m.memories) {
    console.log(`  told: ${plain(q.told)}. real: ${plain(q.real)}`);
  }
}
