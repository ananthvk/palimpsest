// How dramatic is history? Measures the size of empires, how often borders change hands and how realms rise and fall.
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { Shape } from '../src/sim/terrain';
const seed = +(process.argv[2] ?? 42);
const years = +(process.argv[3] ?? 1800);
const shape = (process.argv[4] ?? 'continents') as Shape;
const w = createWorld({ seed, w: 176, h: 110, shape, land: 0.38 });
const L = w.m.landCells;
let was = w.own.slice();
const row: string[] = [];
const n: string[] = [];
const t0 = performance.now();
let falls = 0;
let rev = 0;
for (let y = 0; y < years; y++) {
  step(w);
  for (const e of w.out) {
    if (e.s.includes('falls apart')) falls++;
    if (e.s.includes('Restored') || e.s.includes('rises again')) rev++;
  }
  w.out.length = 0;
  if (w.year % 150 === 0) {
    const c = w.alive.map(i => w.pol[i].cells).sort((a, b) => b - a);
    const own = c.reduce((a, b) => a + b, 0);
    let ch = 0;
    let had = 0;
    for (const i of L) {
      if (was[i]) {
        had++;
        if (was[i] !== w.own[i]) ch++;
      }
    }
    was = w.own.slice();
    row.push(`${((100 * c[0]) / L.length) | 0}/${((100 * (c[1] ?? 0)) / L.length) | 0}`);
    n.push(`${c.length}:${((100 * own) / L.length) | 0}:${((100 * ch) / (had + 1)) | 0}`);
  }
}
const P = w.pol.filter(Boolean);
const pk = P.map(p => p.peak / L.length);
const life = P.filter(p => p.peak > 40)
  .map(p => (p.died || w.year) - p.born)
  .sort((a, b) => a - b);
console.log(
  `${shape} ${seed} [${((performance.now() - t0) / years).toFixed(1)}ms/y]\n top two %: ${row.join('  ')}\n realms:owned%:changed%  ${n.join('  ')}\n realms ever ${P.length}, over 5% ${pk.filter(x => x > 0.05).length}, over 10% ${pk.filter(x => x > 0.1).length}, over 20% ${pk.filter(x => x > 0.2).length}, max ${(100 * Math.max(...pk)).toFixed(0)}%; collapses ${falls}, restorations ${rev}; life of notable realms median ${life[life.length >> 1]} max ${life[life.length - 1]}; faiths dead ${w.religions.filter(r => r && !r.folk && r.died).length}/${w.religions.filter(r => r && !r.folk).length}; longest reign ${Math.max(...P.flatMap(p => p.reigns.map(r => r.to - r.from)))}; cities ${w.cities.filter(c => c && !c.dead).length}`,
);
