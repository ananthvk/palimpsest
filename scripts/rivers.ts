// What the rivers of some worlds do: boats on them, bridges over them, canals, floods, and beds that they leave.
// Usage: npx tsx scripts/rivers.ts [seeds=1-3] [years=1500] [nature: earth|magic|wild] [says=0]
//   says=1 prints every line that is told about rivers, to read them.
import { MAPS } from './setup';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

const [from, to] = (process.argv[2] ?? '1-3').split('-').map(Number);
const years = +(process.argv[3] ?? 1500);
const nature = process.argv[4] ?? 'earth';
const says = process.argv[5] === '1';
const ABOUT = /river|bridge|canal|flood|boat|bed\b/i;
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);

for (let seed = from; seed <= (to || from); seed++) {
  const cfg: MapConfig = { seed, ...MAPS.score };
  if (nature !== 'earth') cfg.nature = nature as MapConfig['nature'];
  const w = createWorld(cfg);
  const falls: Record<string, number> = {};
  let slow = 0;
  while (w.year < years) {
    const before = w.courses?.length ?? 0;
    const t = performance.now();
    step(w);
    if ((w.courses?.length ?? 0) > before) slow = Math.max(slow, performance.now() - t);
    for (const b of Object.values(w.bridges ?? {})) {
      if (b.fell === w.year) falls[b.how!] = (falls[b.how!] ?? 0) + 1;
    }
    for (const e of says ? w.out : []) {
      if (ABOUT.test(e.s)) console.log(e.y, e.i, e.s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1'));
    }
    w.out.length = 0;
    if (w.year % 300 && w.year !== years) continue;
    const up = Object.values(w.bridges ?? {}).filter(b => !b.fell);
    const kinds: Record<string, number> = {};
    for (const b of up) kinds[b.kind] = (kinds[b.kind] ?? 0) + 1;
    const worst = w.bed ? Math.max(...w.bed) : 0;
    console.log(
      `${nature} ${seed} year ${w.year}: ${w.routes.length} routes, ${w.routes.filter(r => (r.afloat ?? 0) > 0.2).length} by river, ` +
        `afloat ${mean(w.routes.map(r => r.afloat ?? 0)).toFixed(2)}, slowed ${mean(w.routes.map(r => r.slow ?? 0)).toFixed(2)}, ` +
        `bridges ${JSON.stringify(kinds)}, ${(w.canals ?? []).filter(c => !c.gone).length} canals, ${Object.keys(w.ports ?? {}).length} ports, ` +
        `highest bed ${worst.toFixed(2)}`,
    );
  }
  const toll = Object.values(w.toll ?? {}).sort((a, b) => b[1] - a[1]);
  console.log(
    `  fallen ${JSON.stringify(falls)}; ${toll.reduce((s, t) => s + t[0], 0)} floods on ${toll.length} rivers, worst ${toll[0]?.[0] ?? 0} floods and ${Math.round(toll[0]?.[1] ?? 0)} thousand dead; ` +
      `left their beds in ${(w.courses ?? []).map(c => c[2]).join(', ') || 'no year'}; dearest such year ${Math.round(slow)} ms`,
  );
}
