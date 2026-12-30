// Where a simulated year spends its time. Usage: tsx scripts/profile.ts <seed> <from> <years>
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { Session } from 'node:inspector/promises';
const [seed, from, years] = [process.argv[2] ?? 7, process.argv[3] ?? 1000, process.argv[4] ?? 300].map(
  Number,
);
const w = createWorld({ seed, shape: 'continents', w: 176, h: 110, land: 0.36 });
let t = performance.now();
while (w.year < from) step(w);
console.log(`to ${from}: ${((performance.now() - t) / from).toFixed(2)} ms a year`);
const s = new Session();
s.connect();
await s.post('Profiler.enable');
await s.post('Profiler.start');
t = performance.now();
while (w.year < from + years) step(w);
console.log(`after: ${((performance.now() - t) / years).toFixed(2)} ms a year`);
const { profile } = await s.post('Profiler.stop');
const self = new Map<string, number>();
const dt = profile.timeDeltas!;
const by = new Map(profile.nodes.map(n => [n.id, n]));
let tot = 0;
profile.samples!.forEach((id, i) => {
  const n = by.get(id)!.callFrame;
  const k = `${n.functionName || '(anonymous)'} ${n.url.split('/').pop()}`;
  self.set(k, (self.get(k) ?? 0) + dt[i]);
  tot += dt[i];
});
for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 22)) {
  console.log(`${((100 * v) / tot).toFixed(1).padStart(5)}%  ${k}`);
}
