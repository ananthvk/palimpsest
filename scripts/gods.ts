// The history of heaven in one world. npx tsx scripts/gods.ts <seed> <years> [nature] [lowest importance]
import { buildMap } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { openHeaven } from '../src/sim/divine';
import { titleOf } from '../src/sim/divine/authority';
import type { NatureKind } from '../src/sim/nature';

const seed = +(process.argv[2] ?? 1);
const years = +(process.argv[3] ?? 1500);
const nature = (process.argv[4] === '-' ? undefined : process.argv[4]) as NatureKind | undefined;
const least = +(process.argv[5] ?? 2);
const cfg = { seed, shape: 'continents' as const, w: 136, h: 86, land: 0.38, nature };
const w = createWorld(cfg, buildMap(cfg));
if (!nature) openHeaven(w, 1, false, false);
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
const t0 = performance.now();
for (let y = 0; y < years; y++) {
  step(w);
  for (const e of w.out) {
    if ((e.k === 'god' || /shrine|songs about|grave/.test(e.s)) && e.i >= least) {
      console.log(`${e.y}`.padStart(5), plain(e.s));
    }
  }
  w.out.length = 0;
}
console.log(
  `${((performance.now() - t0) / years).toFixed(1)} ms a year. First powers: ${w.divine!.first.map(f => `${f.name}, who made ${f.made}`).join('; ')}`,
);
for (const g of w.pan?.gods ?? []) {
  console.log(
    `${g.name}: ${titleOf(g.auth)}, was ${g.was}, born ${g.born}, ${g.fell ? `gone ${g.fell} ${g.end ?? ''}` : `${(100 * g.share).toFixed(0)}% of souls, ${g.power.toFixed(0)} points`}${g.masks?.length ? `, wears ${g.masks.length} masks` : ''}`,
  );
}
console.log(
  w
    .divine!.cults.filter(c => !c.gone)
    .map(c => `${c.name} (${c.was} ${c.heat.toFixed(0)}/${c.step}${c.rose ? ` rose ${c.rose}` : ''})`)
    .join(', '),
);
