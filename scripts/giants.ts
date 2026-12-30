// Does one realm ever swallow the world? Prints the largest realm's share of the land every hundred years, and what broke it.
// Use: npx tsx scripts/giants.ts '{"seed":1,"w":196,"h":98,"shape":"earth","real":true}' 3200
import { createWorld } from '../src/sim/create';
import { ready } from '../src/sim/earth';
import { step } from '../src/sim/step';
const config = {
  seed: 1,
  w: 132,
  h: 82,
  shape: 'continents',
  land: 0.38,
  ...JSON.parse(process.argv[2] ?? '{}'),
};
const years = +(process.argv[3] ?? 3200);
await ready(config);
const w = createWorld(config);
const land = w.m.landCells.length;
const row: string[] = [];
let above = 0;
let worst = 0;
let last = 0;
for (let y = 0; y < years; y++) {
  step(w);
  w.out.length = 0;
  const top = w.alive.map(i => w.pol[i]).sort((a, b) => b.cells - a.cells)[0];
  const share = top ? top.cells / land : 0;
  if (share > 0.3) above++;
  worst = Math.max(worst, share);
  if (w.year % 100 !== 0 || !top) continue;
  const turn = top.id === last ? '' : `${top.name} (${top.gov}) `;
  last = top.id;
  row.push(`${w.year}: ${turn}${(share * 100) | 0}% of ${w.alive.length}`);
}
console.log(
  `${JSON.stringify(config)}\n${row.join(', ')}\nworst ${(worst * 100) | 0}%, years with one realm over 30%: ${above}\n`,
);
