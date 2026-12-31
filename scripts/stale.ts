// Which lines of the chronicle say the same thing most often, with names and numbers left out. The top of the list is
// where new wordings, or a law that notices more, would help most.
// Usage: npx tsx scripts/stale.ts [seed=1] [years=1500] [nature=earth] [least weight of an event=1]
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';
import { bones } from './score/drama';

const [seed = '1', years = '1500', nature = 'earth', least = '1'] = process.argv.slice(2);
const cfg: MapConfig = { seed: +seed, w: 132, h: 82, shape: 'continents', land: 0.38 };
if (nature !== 'earth') cfg.nature = nature as MapConfig['nature'];
const w = createWorld(cfg);
const seen = new Map<string, { n: number; kind: string; one: string }>();
let all = 0;
while (w.year < +years) {
  step(w);
  for (const e of w.out) {
    if (e.i < +least) continue;
    all++;
    const key = bones(e.s);
    const it = seen.get(key) ?? { n: 0, kind: e.k, one: e.s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1') };
    it.n++;
    seen.set(key, it);
  }
  w.out.length = 0;
}
const top = [...seen.values()].sort((a, b) => b.n - a.n).slice(0, 40);
console.log(`${all} lines, ${seen.size} different ones`);
for (const q of top) console.log(`${String(q.n).padStart(4)} ${q.kind.padEnd(8)} ${q.one.slice(0, 170)}`);
