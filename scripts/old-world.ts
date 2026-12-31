// Where coal and oil end up, for many maps: how much, how deep, how old, and a small picture.
// npx tsx scripts/old-world.ts 1-6 [shape] [nature] [draw]
import { buildMap } from '../src/sim/terrain';
import { oldWorld, shows, hides } from '../src/sim/oldworld';
import { deep } from '../src/sim/seams';
import { R } from '../src/sim/kinds';

const [span = '1-4', shape = 'continents', nature = '', draw = ''] = process.argv.slice(2);
const [first, last = first] = span.split('-').map(Number);
for (let seed = first; seed <= last; seed++) {
  const m = buildMap({ w: 168, h: 96, land: 0.36, seed, shape, ...(nature ? { nature } : {}) } as never);
  const from = performance.now();
  const o = oldWorld(m);
  const ms = Math.round(performance.now() - from);
  const land = [...m.landCells];
  const under = deep(m);
  const mean = (f: (i: number) => number) => land.reduce((a, i) => a + f(i), 0) / land.length;
  const say = (name: 'coal' | 'oil', r: R) => {
    const bed = o[name];
    const has = land.filter(i => bed.much[i] > 0.05);
    const age = has.reduce((a, i) => a + bed.age[i], 0) / Math.max(1, has.length);
    return `${name}: mean ${mean(i => bed.much[i]).toFixed(2)}, on ${Math.round((100 * has.length) / land.length)}% of land, shows ${mean(i => shows(bed, i)).toFixed(2)}, hides ${mean(i => hides(bed, i)).toFixed(2)}, ${Math.round(age)} million years, at the surface ${land.filter(i => m.res[i] === r).length}, below ${land.filter(i => (under[i] & 31) === r).length}`;
  };
  console.log(`map ${seed}, ${land.length} provinces, ${ms} ms\n  ${say('coal', R.Coal)}\n  ${say('oil', R.Oil)}`);
  if (!draw) continue;
  for (let y = 0; y < m.h; y += 3) {
    let row = '';
    for (let x = 0; x < m.w; x += 2) {
      const i = y * m.w + x;
      const c = o.coal.much[i];
      const p = o.oil.much[i];
      row += !m.land[i] ? ' ' : c < 1 && p < 1 ? '.' : c > p ? 'c' : 'o';
    }
    console.log(row);
  }
}
