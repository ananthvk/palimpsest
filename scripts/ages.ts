// NATURE=magic|wild and OFF=1..7 set the kind of world. When does each age arrive, for the first land and for half of all people? Usage: tsx scripts/ages.ts <seed,seed> <years>
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { ERAS, eraOf } from '../src/sim/tech';
const seeds = (process.argv[2] ?? '1,2,3').split(',').map(Number);
const years = +(process.argv[3] ?? 3000);
for (const seed of seeds) {
  const w = createWorld({
    seed,
    shape: 'continents',
    w: 176,
    h: 110,
    land: 0.36,
    ...(process.env.NATURE ? { nature: process.env.NATURE as 'magic' } : {}),
    ...(process.env.OFF ? { off: +process.env.OFF } : {}),
  });
  const first: number[] = [];
  const half: number[] = [];
  let last = '';
  while (w.year < years) {
    step(w);
    if (w.year % 10) continue;
    const c = new Array(ERAS.length).fill(0);
    let tot = 0;
    for (const i of w.m.landCells) {
      const e = eraOf(w.k0[i], w.k1[i]);
      c[e] += w.pop[i];
      tot += w.pop[i];
    }
    let up = 0;
    for (let e = ERAS.length - 1; e > 0; e--) {
      up += c[e];
      if (up > 0) first[e] ??= w.year;
      if (up > tot / 2) half[e] ??= w.year;
    }
    if (w.year === years) last = c.map((v, e) => `${ERAS[e]} ${Math.round((v / tot) * 100)}%`).join(', ');
  }
  console.log(
    `seed ${seed}\n  first ${ERAS.map((n, e) => (first[e] ? `${n} ${first[e]}` : ''))
      .filter(Boolean)
      .join(', ')}\n  half  ${ERAS.map((n, e) => (half[e] ? `${n} ${half[e]}` : ''))
      .filter(Boolean)
      .join(', ')}\n  at ${years}: ${last}`,
  );
}
