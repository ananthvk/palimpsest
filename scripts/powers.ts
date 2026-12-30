// What a power does to its target, year by year: median provinces with the deed / without it, and how many of 10 worlds the realm survives. npx tsx scripts/powers.ts <seed> <power> ...
import { buildMap } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { act, PW, type PowerKey } from '../src/sim/powers';
import { freeze, thaw } from '../src/sim/snapshot';
import { index } from '../src/sim/core';
import { hash } from '../src/sim/rng';
const seed = +process.argv[2];
const cfg = { seed, w: 136, h: 86, shape: 'continents' as const, land: 0.38 };
const m = buildMap(cfg);
const w0 = createWorld(cfg, m);
while (w0.year < 600) {
  step(w0);
  w0.out.length = 0;
}
index(w0);
const f = freeze(w0);
const ts = [...w0.alive].sort((a, b) => w0.pol[b].cells - w0.pol[a].cells);
const T = [1, 5, 10, 25, 50];
const mid = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];
for (const pick of [0, 3]) {
  const t = ts[pick];
  const p = w0.pol[t];
  const run = (k: PowerKey | '') => {
    const c = T.map(() => [] as number[]);
    const war = T.map(() => 0);
    let err = '';
    for (let i = 0; i < 10; i++) {
      const w = thaw(f, m);
      w.rng = hash(w.rng, i) | 0;
      if (k) {
        err = act(w, {
          y: 600,
          k,
          c: p.cap,
          a: PW[k].target === 'cell' ? undefined : t,
          b:
            PW[k].target === 'pair'
              ? [...p.relto]
                  .filter(([q]) => !w0.pol[q].died)
                  .sort((x, y) => y[1].border - x[1].border)[0]?.[0]
              : undefined,
        });
      }
      for (let y = 1; y <= 50; y++) {
        step(w);
        w.out.length = 0;
        const j = T.indexOf(y);
        if (j >= 0) {
          c[j].push(w.pol[t].died ? 0 : w.pol[t].cells);
          if (!w.pol[t].died) war[j]++;
        }
      }
    }
    return (err ? `(${err}) ` : '') + T.map((y, j) => `y${y} ${mid(c[j])} (${war[j]})`).join('  ');
  };
  console.log(seed, pick, 'nothing'.padEnd(8), run(''));
  for (const k of process.argv.slice(3) as PowerKey[]) console.log(seed, pick, k.padEnd(8), run(k));
}
