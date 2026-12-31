// Runs a world of fiction and prints how it goes, then checks that a thawed copy lives the same history.
// PAGE=1 prints the page about the world at the end.
// Usage: npx tsx scripts/fiction.ts <key> [years=300] [seed=7] [size=0]
import { HOLES_IN_TELLING } from './setup';
import { createWorld } from '../src/sim/create';
import { openingOf, sizeOf, type FictionKey } from '../src/sim/fiction';
import { fictionPage } from '../src/game/fiction';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';
import type { World } from '../src/sim/types';

const key = (process.argv[2] ?? 'middle-earth') as FictionKey;
const years = +(process.argv[3] ?? 300);
const seed = +(process.argv[4] ?? 7);
const cfg = {
  seed,
  shape: 'continents',
  land: 0.38,
  ...sizeOf(key, +(process.argv[5] ?? 0)),
  ...openingOf(key),
} as MapConfig;
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]*)\]\]/g, '$1');
const mark = (w: World) =>
  `${w.rng} ${w.pol.length} ${w.pop.reduce((a, b) => a + b, 0)} ${JSON.stringify(w.fiction)}`;
const w = createWorld(cfg);
const standing = () => {
  const rows = [...w.alive].map(id => w.pol[id]).sort((a, b) => b.pop - a.pop);
  const all = w.pop.reduce((a, b) => a + b, 0);
  console.log(
    `== year ${w.year}: ${Math.round(all)} thousand people, ${rows.length} realms, ${w.active.length} wars`,
  );
  console.log(
    rows
      .slice(0, 26)
      .map(p => `${p.name} ${p.cells}/${Math.round(p.pop)}`)
      .join(', '),
  );
};
let half = freeze(w);
const least = +(process.env.WEIGHT ?? 2);
for (let y = 0; y < years; y++) {
  if (y % Math.ceil(years / 6) === 0) standing();
  if (y === years >> 1) half = freeze(w);
  step(w);
  for (const e of w.out) {
    if (HOLES_IN_TELLING.test(e.s)) console.log('BAD TEXT', e.s);
    if (e.i >= least) console.log(e.y, plain(e.s));
  }
  w.out.length = 0;
}
standing();
if (process.env.PAGE) {
  for (const p of fictionPage(w)!.laws) {
    console.log(`-- ${p.name}`);
    for (const [name, says] of p.rows) console.log(`${name}: ${plain(says)}`);
    for (const [y, line] of p.log ?? []) console.log(`${y} ${plain(line)}`);
  }
}
const again = thaw(half, w.m);
while (again.year < w.year) {
  step(again);
  again.out.length = 0;
}
console.log(mark(again) === mark(w) ? 'replay: the same' : 'REPLAY DIFFERS');
