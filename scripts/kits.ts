// Measures which powers really move each daily goal: npx tsx scripts/kits.ts <goal> <kit,kit> ...  Kits are powers joined by +.
import { buildMap } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { act, PW, type PowerKey } from '../src/sim/powers';
import { index } from '../src/sim/core';
import { freeze, thaw } from '../src/sim/snapshot';
import { FROM, GOALS, trialOf } from '../src/game/trial';
import type { World } from '../src/sim/types';
const seen = (w: World) => ({
  year: w.year,
  land: w.m.landCells.length,
  people: w.stats.pop,
  pols: w.pol.filter(Boolean) as never[],
  rels: w.religions.filter(Boolean) as never[],
  cities: w.cities.filter(Boolean) as never[],
});
const goal = GOALS.find(g => g.key === process.argv[2])!;
const EVERY = goal.key === 'giant' ? 10 : 20;
const kits = ['', ...process.argv.slice(3)];
const sum = kits.map(() => [0, 0]);
for (let day = 900; day < 905; day++) {
  const cfg = trialOf(day).cfg;
  const m = buildMap(cfg);
  const w0 = createWorld(cfg, m);
  while (w0.year < FROM) {
    step(w0);
    w0.out.length = 0;
  }
  const f = freeze(w0);
  const mark = goal.pick?.(seen(w0)) ?? 0;
  kits.forEach((kit, z) => {
    const ks = kit ? (kit.split('+') as PowerKey[]) : [];
    const w = thaw(f, m);
    let n = 0;
    let top = 0;
    let end = 0;
    while (w.year < FROM + goal.years && !end) {
      const r = goal.at(seen(w), mark);
      top = Math.max(top, r.v / goal.need);
      if (r.v >= goal.need) {
        end = w.year;
        break;
      }
      if (ks.length && w.year % EVERY === 0) {
        index(w);
        const k = ks[n % ks.length];
        const cell = PW[k].target === 'cell';
        let c = -1;
        let a = 0;
        const big = [...w.alive].sort((x, y) => w.pol[y].cells - w.pol[x].cells)[0];
        if (big) {
          a = big;
          c = w.pol[big].cap;
        }
        if (goal.kind === 'city' && r.id) {
          c = w.cities[r.id].cell;
          a = w.own[c];
        }
        if (goal.kind === 'polity' && r.id && !w.pol[r.id].died) {
          a = r.id;
          c = w.pol[a].cap;
        }
        if (goal.kind === 'religion' && r.id && k !== 'prophet') {
          const q = w.cities
            .filter(q => q && !q.dead && w.rel[q.cell] !== r.id)
            .sort((x, y) => y.pop - x.pop)[0];
          if (q) c = q.cell;
        }
        if (k === 'crown') {
          c =
            w.m.landCells.filter(i => !w.own[i] && w.pop[i] > 2).sort((x, y) => w.pop[y] - w.pop[x])[0] ?? c;
        }
        if (k === 'revolt') {
          const far = w.m.landCells.filter(i => w.own[i] === big && w.cul[i] !== w.pol[big].cul);
          c = far[Math.floor(far.length / 2)] ?? c;
        }
        if (!(k === 'prophet' && r.id && goal.kind === 'religion')) {
          act(w, { y: w.year, k, c, a: cell ? undefined : a });
        }
        n++;
      }
      step(w);
      w.out.length = 0;
    }
    sum[z][0] += Math.min(1, top);
    sum[z][1] += end ? 1 : 0;
  });
}
kits.forEach((k, z) =>
  console.log(
    goal.key.padEnd(7),
    (k || 'nothing').padEnd(24),
    `${Math.round(sum[z][0] * 20)}%`,
    `${sum[z][1]} of 5 done`,
  ),
);
