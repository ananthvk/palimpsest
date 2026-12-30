// How many towns die, how many are built over, and what is dug up. npx tsx scripts/ruins.ts <seed> <years>
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
const [s, y] = process.argv.slice(2).map(Number);
const w = createWorld({ seed: s, w: 136, h: 86, shape: 'continents', land: 0.38 });
const said: string[] = [];
const clean = (t: string) => t.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
while (w.year < y) {
  step(w);
  for (const e of w.out) {
    if (
      /stood, \d|been cut before|laid over|paved floor|library in|shelves of|Children playing|to see why it still|cellars|room full|wall of letters|old coins|Grave robb|men dig in|letters of the|joke|paint still|lamps still|turns out to be|speak at last|Sand and weeds|empties|gone, and the|No one comes back|under the ash|last family|carries off/.test(
        e.s,
      )
    ) {
      said.push(`${e.y} ${e.i} ${clean(e.s)}`);
    }
  }
  w.out.length = 0;
  if (w.year % 200 === 0) {
    let q = 0;
    let u = 0;
    let o = 0;
    for (const i of w.m.landCells) {
      if (w.soil && w.soil[i] >= 2) q++;
      if (w.soil && w.soil[i] > 0.6 && w.soil[i] < 2) u++;
      if (w.pop[i] > 3) o++;
    }
    console.log(
      w.year,
      'dust',
      q,
      'worn',
      u,
      'settled',
      o,
      'pop',
      Math.round(w.stats.pop),
      'realms',
      w.alive.length,
    );
  }
}
const d = w.cities.filter(c => c?.dead);
console.log(
  'towns',
  w.cities.length - 1,
  'dead',
  d.length,
  'peak over 6',
  d.filter(c => c.peak > 6).length,
  'over 25',
  d.filter(c => c.peak > 25).length,
  'built over',
  w.cities.filter(c => c?.over).length,
);
console.log(said.slice(-Number(process.argv[4] ?? 30)).join('\n'));
