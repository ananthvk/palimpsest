// What each miracle is worth in the Pantheon: the player's share of worship with it, less the share without it, 40 years on.
// Usage: npx tsx scripts/worth.ts [seeds] [dice per case]
import { keepPrinted } from './score/history';
import { MAPS } from './setup';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { index } from '../src/sim/core';
import { freeze, thaw } from '../src/sim/snapshot';
import { MOVES } from '../src/sim/minds';
import { PW, type PowerKey } from '../src/sim/powers';
import { PAN_FIRST, choosePeople, miracle, openPantheon, panCost, plan } from '../src/sim/pantheon';

if (!process.send) keepPrinted('worth', `What each miracle is worth: ${process.argv.slice(2).join(' ')}`);
const [seeds = '1,2,3,4,5,6', D = '6'] = process.argv.slice(2);
const sum = new Map<string, number[]>();
const lead = new Map<string, number[]>();
for (const s of seeds.split(',').map(Number)) {
  const w = createWorld({ seed: s, ...MAPS.small });
  const go = (x: typeof w, n: number) => {
    for (let i = 0; i < n; i++) {
      step(x);
      x.out.length = 0;
    }
  };
  go(w, PAN_FIRST);
  openPantheon(w, 1);
  index(w);
  choosePeople(w, w.pan!.cands[0], '');
  w.pan!.goal = 2;
  w.pan!.pilot = true;
  for (const at of [120, 250, 300]) {
    go(w, at);
    index(w);
    if (w.pan!.gods[0].fell) break;
    const f = freeze(w);
    // Where would it go? Ask the rivals' own judgement, many times over, for one good spot per miracle.
    const spot = new Map<PowerKey, NonNullable<ReturnType<typeof plan>>>();
    const t = thaw(f, w.m);
    index(t);
    t.pan!.gods[0].power = 40;
    for (let i = 0; i < 400; i++) {
      const p = plan(t, t.pan!.gods[0]);
      if (p && !spot.has(p[1])) spot.set(p[1], p);
    }
    const run = (d: number, p?: NonNullable<ReturnType<typeof plan>>) => {
      const x = thaw(f, w.m);
      index(x);
      x.rng = (x.rng ^ Math.imul(d + 1, 7919)) | 0;
      x.pan!.gods[0].power = 40;
      if (p && miracle(x, 1, p[1], p[2], p[3], p[4])) return null;
      x.pan!.pilot = false;
      x.pan!.prayers = [];
      x.pan!.nextPrayer = 1e9;
      go(x, 40);
      const G = x.pan!.gods;
      return [G[0].share, G[0].share - Math.max(...G.slice(1).map(q => q.share))];
    };
    const base = Array.from({ length: +D }, (_, d) => run(d));
    for (const [k, p] of spot) {
      for (let d = 0; d < +D; d++) {
        const v = run(d, p);
        const c = panCost(w, 1, k, p[2], p[3]);
        if (v) {
          (sum.get(k) ?? sum.set(k, []).get(k)!).push((100 * (v[0] - base[d]![0])) / c);
          (lead.get(k) ?? lead.set(k, []).get(k)!).push((100 * (v[1] - base[d]![1])) / c);
        }
      }
    }
  }
}
const rows = [...sum]
  .map(([k, a]) => {
    const m = a.reduce((x, y) => x + y, 0) / a.length;
    return { k, m, se: Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0)) / a.length, n: a.length };
  })
  .sort((a, b) => b.m - a.m);
console.log('points of worship won per point of power, 40 years on');
for (const r of rows) {
  console.log(
    r.m.toFixed(3).padStart(7),
    '±',
    r.se.toFixed(3),
    r.k.padEnd(9),
    'lead',
    (lead.get(r.k)!.reduce((x, y) => x + y, 0) / r.n).toFixed(3).padStart(6),
    ' cost',
    PW[r.k as PowerKey].cost,
    `(${r.n})`,
  );
}
void MOVES;
