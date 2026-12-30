// Who stands still, why, and for how long. Usage: tsx scripts/still.ts <seed,seed> <years>
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
for (const seed of (process.argv[2] ?? '1,2').split(',').map(Number)) {
  const w = createWorld({ seed, shape: 'continents', w: 176, h: 110, land: 0.36 });
  const spans: number[] = [];
  const why: Record<string, number> = {};
  const on = new Map<number, number>();
  const line: string[] = [];
  while (w.year < +(process.argv[3] ?? 2000)) {
    step(w);
    if (w.year % 10) continue;
    let pop = 0;
    let n = 0;
    let all = 0;
    for (const c of w.cultures) {
      if (c && !c.died) {
        all++;
        if (c.still) {
          n++;
          pop += c.pop;
          if (!on.has(c.id)) {
            on.set(c.id, c.still);
            why[c.why!] = (why[c.why!] ?? 0) + 1;
          }
        } else if (on.has(c.id)) {
          spans.push(w.year - on.get(c.id)!);
          on.delete(c.id);
        }
      }
    }
    if (w.year % 250 === 0) {
      line.push(`${w.year}: ${n}/${all} peoples, ${Math.round((100 * pop) / w.stats.pop)}% of people`);
    }
  }
  spans.sort((a, b) => a - b);
  console.log(
    `seed ${seed}\n  ${line.join('\n  ')}\n  reasons ${JSON.stringify(why)}\n  ended ${spans.length}, median ${spans[spans.length >> 1]} years, longest ${spans.at(-1)}, still going ${on.size}`,
  );
  for (const e of w.out
    .filter(e => /nothing new|stop looking|what if|stone|stranger|good enough|invent nothing/.test(e.s))
    .slice(0, 14)) {
    console.log('   ', e.y, e.s.replace(/\[\[\w\d+\|([^\]]+)\]\]/g, '$1'));
  }
}
