// How busy the courts are: parties, plots, pacts, spies and heads of faiths. Usage: tsx scripts/court.ts <seed> <years> [read]
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { live } from '../src/sim/blocs';
import type { Shape } from '../src/sim/terrain';
const seed = +(process.argv[2] ?? 42);
const years = +(process.argv[3] ?? 1500);
const read = process.argv[4];
const w = createWorld({ seed, w: 176, h: 110, shape: 'continents' as Shape, land: 0.38 });
const plain = (s: string) => s.replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
const level = [0, 0, 0, 0];
const rows: string[] = [];
let t = 0;
const seen = new Map<string, number>();
const own = new Map<string, number>();
for (let y = 0; y < years; y++) {
  const a = process.cpuUsage().user;
  step(w);
  t += (process.cpuUsage().user - a) / 1000;
  for (const e of w.out) {
    level[e.i]++;
    const k = plain(e.s).split(' ').slice(0, 3).join(' ');
    seen.set(k, (seen.get(k) ?? 0) + 1);
    if (read && e.i >= +read) console.log(e.y, e.i, e.k, plain(e.s));
  }
  w.out.length = 0;
  if (w.year % 300 === 0) {
    const cs = Object.values(w.courts ?? []);
    const f = cs.flatMap(c => c.parties);
    for (const x of f) own.set(x.kind, (own.get(x.kind) ?? 0) + 1);
    const avg = (g: (x: (typeof f)[0]) => number) => (f.reduce((s, x) => s + g(x), 0) / f.length).toFixed(2);
    rows.push(
      `${w.year}: events ${level.join('/')} courts ${cs.length}/${w.alive.length} parties ${f.length} power ${avg(x => x.power)} mood ${avg(x => x.mood)} plots ${f.filter(x => x.plot).length} feuds ${cs.flatMap(c => c.feuds).length} pacts ${live(
        w,
      )
        .map(b => `${b.kind[0]}${b.members.length}`)
        .join(
          ' ',
        )} rings ${w.spies?.rings.length} heads ${Object.values(w.sees ?? []).length} anti ${Object.values(w.sees ?? []).filter(s => s.anti).length} captive ${Object.values(w.sees ?? []).filter(s => s.captive).length} modes ${['old', 'state', 'apart'].map(m => cs.filter(c => c.temple.mode === m).length).join('/')} cursed ${cs.filter(c => c.temple.cursed).length} land ${(cs.reduce((s, c) => s + c.temple.land, 0) / cs.length).toFixed(2)}`,
    );
    level.fill(0);
  }
}
console.log(rows.join('\n'));
console.log([...own].map(x => x.join(' ')).join(', '), `${(t / years).toFixed(1)}ms of processor a year`);
