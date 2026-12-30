// Who lives in a fantasy or creature world, and how they fare. npx tsx scripts/races.ts <seed> <fantasy|creatures> [years] [lowest importance to print, 9 for none]
import { buildMap } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { NatureKind } from '../src/sim/nature';

const seed = +(process.argv[2] ?? 1);
const nature = (process.argv[3] ?? 'fantasy') as NatureKind;
const years = +(process.argv[4] ?? 1500);
const least = +(process.argv[5] ?? 9);
const cfg = { seed, shape: 'continents' as const, w: 176, h: 110, land: 0.38, nature };
const m = buildMap(cfg);
const folk = m.nat!.folk;
console.log(`World ${m.nat!.world}, seed ${seed}`);
if (least < 9 || years < 2) {
  for (const [k, f] of folk.entries()) {
    const r = f.race!;
    const n = (v: number) => v.toFixed(2);
    console.log(
      `${k} ${f.many}${r.later ? ` (later: ${JSON.stringify(r.later)})` : ''}: ${f.tall.toFixed(1)} m, ${Math.round(75 * f.life)} y, breed ${n(f.breed)} dens ${n(r.dens)} might ${n(r.might)} guard ${n(r.guard)} craft ${n(r.craft)} learn ${n(r.learn)} magic ${n(r.magic)} fit ${f.fit}${f.digs ? ' digs' : ''}${f.flies ? ' flies' : ''}${f.swims ? ' swims' : ''}`,
    );
    console.log(`   ${f.ways.join('. ')}. ${r.mind.leader}. ${r.mind.city}`);
    console.log(`   likes ${r.like.map(v => v.toFixed(1)).join(' ')}`);
  }
}
const w = createWorld(cfg, m);
const line = () => {
  const t = folk.map((_, k) => ({ k, pop: 0, cells: 0, realms: 0 }));
  for (const c of w.cultures) if (c) t[c.kind ?? 0].pop += c.pop;
  for (const i of m.landCells) t[w.cultures[w.cul[i]].kind ?? 0].cells++;
  for (const id of w.alive) t[w.cultures[w.pol[id].cul].kind ?? 0].realms++;
  const L = m.landCells.length;
  console.log(
    `${String(w.year).padStart(5)} ${(w.stats.pop / 1000).toFixed(0)}M tech ${w.stats.techs} realms ${w.alive.length} | ${t
      .filter(x => x.pop > 0.1)
      .sort((a, b) => b.cells - a.cells)
      .map(
        x =>
          `${folk[x.k].many} ${((100 * x.cells) / L).toFixed(0)}% ${(x.pop / 1000).toFixed(1)}M ${x.realms}r`,
      )
      .join(', ')}`,
  );
};
const t0 = performance.now();
for (let y = 0; y < years; y++) {
  step(w);
  for (const e of w.out) {
    if (e.i >= least) {
      console.log(`${e.y}`.padStart(5), e.k.padEnd(8), e.s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1'));
    }
  }
  w.out.length = 0;
  if (w.year % 300 === 0 || w.year === years) line();
}
const big = [...w.pol]
  .filter(Boolean)
  .sort((a, b) => b.peak - a.peak)
  .slice(0, 5);
console.log(
  big
    .map(
      p =>
        `${p.name} (${folk[w.cultures[p.cul].kind ?? 0].many}) ${((100 * p.peak) / m.landCells.length).toFixed(0)}%`,
    )
    .join(', '),
);
const K = w.kinds!;
console.log(
  'gone',
  folk
    .filter((_, k) => K.gone[k])
    .map(f => f.many)
    .join(', ') || 'none',
  '| rose late',
  folk
    .map((f, k) => (K.rose[k] > 0 ? `${f.many} ${K.rose[k]}` : ''))
    .filter(Boolean)
    .join(', ') || 'none',
  `| ${((performance.now() - t0) / years).toFixed(1)} ms/y`,
);
