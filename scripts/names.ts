// Prints what countries are called, at home and abroad, to read whether the names make sense.
// Usage: npx tsx scripts/names.ts [seed=3] [years=1200] [nature: earth|magic|wild]
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

const [seed = '3', years = '1200', nature = 'earth'] = process.argv.slice(2);
const cfg: MapConfig = { seed: +seed, w: 132, h: 82, shape: 'continents', land: 0.38 };
if (nature !== 'earth') cfg.nature = nature as MapConfig['nature'];
const w = createWorld(cfg);
const plain = (s: string) => s.replace(/\[\[\w\d+\|([^\]]+)\]\]/g, '$1');
const heard: string[] = [];
for (let y = 0; y < +years; y++) {
  step(w);
  for (const e of w.out) {
    if (/calling it|calls |called |tongue|renamed|old name|vote on a name/.test(e.s)) {
      heard.push(`${e.y} [${e.i}] ${plain(e.s)}`);
    }
  }
  w.out.length = 0;
}
for (const id of [...w.alive].sort((a, b) => w.pol[b].cells - w.pol[a].cells).slice(0, 14)) {
  const p = w.pol[id];
  const n = p.names!;
  console.log(
    `\n${p.name} (${p.cells}): ${plain(n.means)}. Was ${n.styles.map(s => `${s.n} ${s.y}`).join(', ')}`,
  );
  if (n.agreed) {
    console.log(
      `  agreed: ${n.agreed.n} since ${n.agreed.y}. ${plain(n.agreed.why)}. Before: ${n.agreed.past.map(a => a.n).join(', ')}`,
    );
  }
  for (const c of n.called) {
    console.log(
      `  ${w.cultures[c.by].name}: ${c.n} (${c.how}, ${c.y}${c.to ? ` to ${c.to}` : ''}) ${plain(c.means)}; ${plain(c.why)}`,
    );
  }
}
console.log(`\n${heard.slice(-40).join('\n')}`);
const hows: Record<string, number> = {};
for (const p of w.pol) for (const c of p?.names?.called ?? []) hows[c.how] = (hows[c.how] ?? 0) + 1;
console.log(hows, 'trade tongues', w.tongue?.past.length, 'realms', w.pol.length);
