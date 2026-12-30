// How different the ready-made worlds turn out. Usage: tsx scripts/worlds.ts <seed> <years> <key>
import { buildMap } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { act } from '../src/sim/powers';
import { WORLDS } from '../src/sim/laws';
import { bitcount } from '../src/sim/tech';
const [seed, years, key] = process.argv.slice(2);
const cfg = { seed: +seed, w: 136, h: 86, shape: 'continents' as const, land: 0.38 };
const w = createWorld(cfg, buildMap(cfg));
WORLDS.find(q => q.key === key)!.set.forEach((v, i) => act(w, { y: 1, k: 'law', c: i * 10 + v }));
let peak = 0;
while (w.year < +years) {
  step(w);
  w.out.length = 0;
  peak = Math.max(peak, ...w.alive.map(i => w.pol[i].cells));
}
console.log(
  key.padEnd(9),
  `${(w.stats.pop / 1000).toFixed(0)}M realms ${w.alive.length} ever ${w.pol.length} peak ${((100 * peak) / w.m.landCells.length).toFixed(0)}% wars ${w.wars.length} peoples ${w.cultures.filter(c => c && !c.died).length} faiths ${w.religions.filter(r => r && !r.died && !r.folk).length} tech ${Math.max(...[...w.m.landCells].map(i => bitcount(w.k0[i]) + bitcount(w.k1[i])))}`,
);
