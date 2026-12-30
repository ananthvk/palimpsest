// What each law does when pushed to its ends. Usage: tsx scripts/laws.ts <seed> <years>
import { buildMap } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { act } from '../src/sim/powers';
import { KNOBS } from '../src/sim/laws';
const [seed = '5', years = '900', only] = process.argv.slice(2);
const cfg = { seed: +seed, w: 136, h: 86, shape: 'continents' as const, land: 0.38 };
const m = buildMap(cfg);
for (let k = 0; k < KNOBS.length; k++) {
  for (const v of [0, 3, 6]) {
    if ((only && +only !== k) || (v === 3 && k)) continue;
    const w = createWorld(cfg, m);
    act(w, { y: 0, k: 'law', c: k * 10 + v });
    const t0 = performance.now();
    let wars = 0;
    for (let y = 0; y < +years; y++) {
      step(w);
      wars += w.active.length;
      w.out.length = 0;
    }
    const big = Math.max(...w.alive.map(i => w.pol[i].cells));
    console.log(
      `${KNOBS[k].name.padEnd(20)} ${v}: pop ${(w.stats.pop / 1000).toFixed(0)}M realms ${w.alive.length} biggest ${((100 * big) / m.landCells.length).toFixed(0)}% wars/yr ${(wars / +years).toFixed(1)} peoples ${w.cultures.filter(c => c && !c.died).length} faiths ${w.religions.filter(r => r && !r.folk && !r.died).length} techs ${w.stats.techs} ${((performance.now() - t0) / +years).toFixed(1)}ms`,
    );
  }
}
