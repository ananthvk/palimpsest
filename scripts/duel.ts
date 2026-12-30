// Do bred minds beat the plain rivals? Two of each share a world, and seats and tempers take turns. An even match gives 0.50.
// Usage: npx tsx scripts/duel.ts <minds.json> <which> <games> [first seed]
import { readFileSync } from 'node:fs';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { index } from '../src/sim/core';
import { PAN_FIRST, choosePeople, openPantheon } from '../src/sim/pantheon';
const [file, which, n, from] = process.argv.slice(2);
const minds: number[][] = JSON.parse(readFileSync(file, 'utf8')).minds;
const T = ['war', 'harvest', 'craft', 'shadow'] as const;
for (const m of which.split(',').map(Number)) {
  let sum = 0;
  let won = 0;
  let games = 0;
  const each: number[] = [];
  for (let i = 0; i < +n; i++) {
    const w = createWorld({
      seed: +(from ?? 500) + (i >> 1),
      w: 100,
      h: 64,
      shape: i % 6 < 4 ? 'continents' : 'pangaea',
      land: 0.38,
    });
    while (w.year < PAN_FIRST) {
      step(w);
      w.out.length = 0;
    }
    openPantheon(w, 1);
    index(w);
    if (!w.pan!.cands.length) continue;
    choosePeople(w, w.pan!.cands[0], '');
    const G = w.pan!.gods;
    if (G.length < 4) continue;
    // The same world twice, with the seats swapped, so a lucky seat cancels out.
    const bred = (k: number) => (k + i) % 2 === 0;
    G.forEach((g, k) => {
      g.mind = bred(k) ? minds[m] : undefined;
      g.temper = T[(k + (i >> 1)) % 4];
      g.power = 8;
    });
    w.pan!.goal = 2;
    w.pan!.pilot = true;
    const end = w.year + 600;
    while (w.year < end) {
      step(w);
      w.out.length = 0;
    }
    const tot = G.reduce((s, g) => s + g.share, 0) + 1e-6;
    const mine = G.reduce((s, g, k) => s + (bred(k) ? g.share : 0), 0) / tot;
    const top = G.indexOf([...G].sort((a, b) => b.share - a.share)[0]);
    sum += mine;
    if (bred(top)) won++;
    games++;
    each.push(mine);
  }
  const mean = sum / games;
  const sd = Math.sqrt(each.reduce((s, x) => s + (x - mean) ** 2, 0) / games / games);
  console.log(
    `mind ${m}: ${mean.toFixed(3)} of the worship, give or take ${sd.toFixed(3)}, first in ${won} of ${games}`,
  );
}
