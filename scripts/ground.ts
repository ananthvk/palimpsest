// What the ground laws make of each kind of country, to see that none is absurd. Usage: tsx scripts/ground.ts <seed> <shape>
import { buildMap, type Shape } from '../src/sim/terrain';
const m = buildMap({
  seed: +(process.argv[2] ?? 7),
  w: 176,
  h: 110,
  shape: (process.argv[3] ?? 'continents') as Shape,
  land: 0.38,
});
const names =
  'ocean shallows ice tundra taiga forest grass steppe desert savanna jungle mountain marsh dry'.split(' ');
const keys = ['fert', 'rough', 'trees', 'graze', 'sick', 'toil', 'thin', 'tinder'] as const;
console.log(['', 'cells', ...keys].join('\t'));
names.forEach((name, b) => {
  const cells = [...m.landCells].filter(i => m.biome[i] === b);
  if (!cells.length) return;
  const mean = (f: Float32Array) => (cells.reduce((s, i) => s + f[i], 0) / cells.length).toFixed(2);
  console.log([name.padEnd(8), cells.length, ...keys.map(k => mean(m[k]))].join('\t'));
});
