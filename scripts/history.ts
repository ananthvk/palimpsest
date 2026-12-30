import { createWorld } from '../src/sim/create';
import { ready } from '../src/sim/earth';
import { step } from '../src/sim/step';
import { TECHS, bitcount, ERAS, eraOf } from '../src/sim/tech';
import type { Shape } from '../src/sim/terrain';
const seed = +(process.argv[2] ?? 42);
const years = +(process.argv[3] ?? 3000);
const shape = (process.argv[4] ?? 'continents') as Shape;
const lv = +(process.argv[5] ?? 3);
const cfg = { seed, w: 176, h: 110, shape, land: 0.38 };
await ready(cfg);
const w = createWorld(cfg);
const t0 = performance.now();
let slow = 0;
for (let y = 0; y < years; y++) {
  const a = performance.now();
  step(w);
  slow = Math.max(slow, performance.now() - a);
  for (const e of w.out) {
    if (e.i >= lv) {
      console.log(`${e.y}`.padStart(5), e.k.padEnd(8), e.s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1'));
    }
  }
  w.out.length = 0;
  if (w.year % 200 === 0) {
    const L = w.m.landCells.length;
    let own = 0;
    let un = 0;
    let dev = 0;
    for (const i of w.m.landCells) {
      if (w.own[i]) own++;
      un += w.unrest[i];
      dev += w.dev[i];
    }
    const big = w.alive
      .map(i => w.pol[i])
      .sort((a, b) => b.cells - a.cells)
      .slice(0, 4)
      .map(p => `${p.name}:${p.cells}`)
      .join(', ');
    console.log(
      `--- ${w.year} pop ${(w.stats.pop / 1000).toFixed(0)}M states ${w.alive.length} owned ${((100 * own) / L) | 0}% wars ${w.active.length} cult ${w.cultures.filter(c => c && !c.died).length} faith ${w.religions.filter(c => c && !c.died && !c.folk).length} cities ${w.cities.filter(c => c && !c.dead).length} routes ${w.routes.length} tech ${w.stats.techs} era ${ERAS[Math.max(...w.alive.map(i => eraOf(w.pol[i].k0, w.pol[i].k1)), 0)]} unrest ${(un / L).toFixed(2)} dev ${(dev / L).toFixed(2)} asab ${(w.alive.reduce((s, i) => s + w.pol[i].asab, 0) / w.alive.length).toFixed(2)} | ${big} [${((performance.now() - t0) / w.year).toFixed(1)}ms/y max ${slow.toFixed(0)}]`,
    );
    slow = 0;
  }
}
console.log(
  'polities',
  w.pol.length,
  'wars',
  w.wars.length,
  'cultures',
  w.cultures.length,
  'faiths',
  w.religions.length,
);
console.log(
  Object.entries(w.firsts)
    .filter(([k]) => TECHS.some(t => t.key === k))
    .map(([k, v]) => `${k}:${v}`)
    .join(' '),
);
void bitcount;
