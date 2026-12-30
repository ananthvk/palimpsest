// Counts the sentences of a chronicle with the names taken out, most repeated first: npx tsx scripts/repeats.ts 5 1400
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
const [seed, years, nature] = process.argv.slice(2);
const w = createWorld({
  seed: +seed,
  w: 132,
  h: 82,
  shape: 'continents',
  land: 0.38,
  ...(nature && nature !== '-' ? { nature: nature as 'magic' } : {}),
});
const seen = new Map<string, { times: number; loud: number }>();
let all = 0;
while (w.year < +years) {
  step(w);
  for (const e of w.out) {
    all++;
    const shape = e.s
      .replace(/\[\[\w+\|([^\]]+)\]\]/g, '#')
      .replace(/[A-Z][\wà-ÿ’']+( [IVX]+\b)?/g, '#')
      .replace(/\d+/g, '0')
      .replace(/(# )+#|#/g, '#');
    const x = seen.get(shape) ?? { times: 0, loud: e.i };
    x.times++;
    seen.set(shape, x);
  }
  w.out.length = 0;
}
console.log(all, 'events in', seen.size, 'shapes');
const most = [...seen].sort((a, b) => b[1].times - a[1].times).slice(0, 45);
for (const [shape, x] of most) console.log(x.times, `level ${x.loud}`, shape.slice(0, 170));
