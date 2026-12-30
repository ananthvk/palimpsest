// Reads the history of money in a world. Usage: npx tsx scripts/moneys.ts [seed=42] [years=2000] [nature: earth|magic|wild] [lines: 0 table only, 1 news, 2 every story]
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { regionsOf } from '../src/sim/economy/regions';
import { NG, goodsOf } from '../src/sim/economy/goods';
import type { MapConfig } from '../src/sim/terrain';

const [seed = '42', years = '2000', nature = 'earth', lines = '1'] = process.argv.slice(2);
const cfg: MapConfig = { seed: +seed, w: 176, h: 110, shape: 'continents', land: 0.38 };
if (nature !== 'earth') cfg.nature = nature as MapConfig['nature'];
const w = createWorld(cfg);
const R = regionsOf(w.m);
const goods = goodsOf(w.m);
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
const count = <T>(a: T[]) => {
  const n = new Map<T, number>();
  for (const x of a) n.set(x, (n.get(x) ?? 0) + 1);
  return [...n]
    .sort((x, y) => y[1] - x[1])
    .map(([k, v]) => `${k} ${v}`)
    .join(', ');
};
console.log(`${R.n} regions, ${R.links.length} links`);
let spent = 0;
for (let y = 0; y < +years; y++) {
  const t = performance.now();
  step(w);
  spent += performance.now() - t;
  if (+lines) {
    for (const x of w.out) {
      if (
        /mint|coin|money|pric|paper|bank|pay|owe|dues|note|harvest|labour|land to lords|compan|counters|vein|rock/i.test(
          x.s,
        ) &&
        x.k !== 'war' &&
        (x.i > 0 || +lines > 1)
      ) {
        console.log(x.y, x.k, x.i, plain(x.s));
      }
    }
  }
  w.out.length = 0;
  if (w.year % 200 === 0) {
    const e = w.econ!;
    const used = [...e.use].map(u => (u ? e.all[u].form + ':' + (goods[e.all[u].good]?.key ?? '-') : '.'));
    const want = [...e.want].sort((a, b) => a - b);
    const mid = goods.map((q, g) => {
      const v = Array.from({ length: R.n }, (_, r) => e.rel[r * NG + g]).sort((a, b) => a - b);
      return `${q.key} ${v[R.n >> 1].toFixed(1)}`;
    });
    console.log(
      `--- ${w.year} want ${[0.25, 0.5, 0.75, 0.95].map(q => want[Math.floor(q * R.n)].toFixed(2)).join('/')} | ${count(used)}`,
    );
    console.log(`    prices ${mid.join(', ')}`);
    console.log(
      `    dues ${count(w.alive.map(i => w.pol[i].econ?.due))} | alive ${e.all.filter(c => c && !c.died).length} of ${e.all.length - 1}`,
    );
  }
}
const e = w.econ!;
console.log(`${(spent / +years).toFixed(2)} ms a year. firsts`, JSON.stringify(e.first));
for (const c of [...e.all.slice(1)].sort((a, b) => b.peak - a.peak).slice(0, +lines > 1 ? 40 : 10)) {
  console.log(
    `\n${c.name} (${c.form}, ${goods[c.good]?.name}, ${c.shape}, ${c.mark}) ${c.born} to ${c.died || 'now'}; 1 ${c.unit} = ${c.ratio} ${c.sub} ("${c.gloss}"); peak ${c.peak | 0}; replaced by ${e.all[c.over]?.name ?? 'none'}`,
  );
  console.log(
    '  ' +
      c.hist
        .filter((_, i) => i % Math.ceil(c.hist.length / 9) === 0)
        .map(h => `${h[0]}:${h[1]}/${h[2]}`)
        .join('  '),
  );
  if (+lines) for (const [y, s] of c.story) console.log(`  ${y} ${plain(s)}`);
}
