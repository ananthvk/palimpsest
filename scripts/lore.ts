// Prints what each living people says and sings, and what each faith believes. Usage: tsx scripts/lore.ts <seed> <years>
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { lore } from '../src/game/lore';
import { creed } from '../src/game/creed';
const [s, y] = process.argv.slice(2).map(Number);
const w = createWorld({ seed: s, w: 136, h: 86, shape: 'continents', land: 0.38 });
while (w.year < y) {
  step(w);
  w.out.length = 0;
}
const cl = (t: string) => t.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
const t0 = performance.now();
let n = 0;
for (const c of w.cultures) {
  if (c && !c.died) {
    const l = lore(w, c.id);
    if (n++ < 7) {
      console.log(`\nThe ${c.name}, born ${c.born}`);
      for (const q of l.sayings) console.log(`  "${cl(q.s)}"  ${cl(q.m)}`);
      if (l.song) {
        console.log(`  Song about ${cl(l.song.about)}. ${l.song.order}`);
        for (const [a, b] of l.song.lines) console.log(`    ${a}  /  ${b}`);
      }
    }
  }
}
console.log(((performance.now() - t0) / n).toFixed(1), 'ms each');
n = 0;
for (const r of w.religions) {
  if (r && !r.folk && !r.died && n++ < 9) {
    const c = creed(w, r)!;
    console.log(`\n${r.name} (${r.kind}), born ${r.born}\n  ${c.story}`);
    for (const d of c.days) console.log(`  * ${d.n}: ${cl(d.s)}`);
    if (c.split) console.log('  ' + cl(c.split));
    for (const k of c.kin) console.log('  ' + cl(k));
  }
}
