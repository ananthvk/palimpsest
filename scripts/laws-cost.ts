// What each law of the year costs. Usage: tsx scripts/laws-cost.ts <seed> <from> <years> [nature]
import { keepPrinted } from './score/history';
import { MAPS } from './setup';
import { Session } from 'node:inspector/promises';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { NatureKind } from '../src/sim/nature';

if (!process.send) keepPrinted('laws-cost', `What each law costs in time: ${process.argv.slice(2).join(' ')}`);

const [seed, from, years] = process.argv.slice(2, 5).map(Number);
const nature = process.argv[5] as NatureKind | undefined;
const w = createWorld({
  seed,
  ...MAPS.score,
  ...(nature ? { nature } : {}),
});
while (w.year < from) step(w);
const s = new Session();
s.connect();
await s.post('Profiler.enable');
await s.post('Profiler.setSamplingInterval', { interval: 500 });
await s.post('Profiler.start');
const t = performance.now();
while (w.year < from + years) step(w);
console.log(`${((performance.now() - t) / years).toFixed(2)} ms a year`);
const { profile } = await s.post('Profiler.stop');
const nodes = new Map(profile.nodes.map(n => [n.id, n]));
const parent = new Map<number, number>();
for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
const nameOf = (id: number) => nodes.get(id)!.callFrame.functionName.replace(/\d+$/, '');
/** The law a sample belongs to, and the function below it that was running. */
function place(id: number): [string, string] {
  let at: number | undefined = id;

  while (at !== undefined) {
    const up = parent.get(at);
    if (up !== undefined && (nameOf(up) === 'step' || nameOf(up) === 'under') && nameOf(at) !== 'under') {
      return [nameOf(at) || '(anonymous)', nameOf(id)];
    }

    at = up;
  }
  return ['outside', nameOf(id)];
}
const laws = new Map<string, number>();
const inner = new Map<string, Map<string, number>>();
let all = 0;
profile.samples!.forEach((id, k) => {
  const [law, fn] = place(id);
  const dt = profile.timeDeltas![k] / 1000 / years;
  all += dt;
  laws.set(law, (laws.get(law) ?? 0) + dt);
  const m = inner.get(law) ?? new Map<string, number>();
  inner.set(law, m.set(fn, (m.get(fn) ?? 0) + dt));
});
for (const [k, v] of [...laws].sort((a, b) => b[1] - a[1]).slice(0, 24)) {
  const top = [...inner.get(k)!].sort((a, b) => b[1] - a[1]).slice(0, 4);
  console.log(
    `${v.toFixed(2).padStart(6)} ms ${((100 * v) / all).toFixed(1).padStart(5)}%  ${k.padEnd(16)} ${top.map(([f, x]) => `${f || '(anonymous)'} ${x.toFixed(2)}`).join(', ')}`,
  );
}
