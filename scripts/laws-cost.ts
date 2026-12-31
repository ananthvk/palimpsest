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
/** The file and the line of a function without a name, as it stands after tsx has squeezed the types out. */
const spotOf = (id: number) => {
  const { url, lineNumber, columnNumber } = nodes.get(id)!.callFrame;
  return nameOf(id) || `${url.split('/').slice(-2).join('/')}:${lineNumber + 1}:${columnNumber + 1}`;
};
/** The law a sample belongs to, and the function below it that was running. */
function place(id: number): [string, string] {
  let at: number | undefined = id;

  while (at !== undefined) {
    const up = parent.get(at);
    if (up !== undefined && (nameOf(up) === 'step' || nameOf(up) === 'under') && nameOf(at) !== 'under') {
      return [spotOf(at), spotOf(id)];
    }

    at = up;
  }
  return ['outside', spotOf(id)];
}
const laws = new Map<string, number>();
/** What each function costs by itself, whichever law called it. */
const alone = new Map<string, number>();
const inner = new Map<string, Map<string, number>>();
let all = 0;
profile.samples!.forEach((id, k) => {
  const [law, fn] = place(id);
  const dt = profile.timeDeltas![k] / 1000 / years;
  all += dt;
  alone.set(fn, (alone.get(fn) ?? 0) + dt);
  laws.set(law, (laws.get(law) ?? 0) + dt);
  const m = inner.get(law) ?? new Map<string, number>();
  inner.set(law, m.set(fn, (m.get(fn) ?? 0) + dt));
});
for (const [k, v] of [...laws].sort((a, b) => b[1] - a[1]).slice(0, 24)) {
  const top = [...inner.get(k)!].sort((a, b) => b[1] - a[1]).slice(0, 4);
  console.log(
    `${v.toFixed(2).padStart(6)} ms ${((100 * v) / all).toFixed(1).padStart(5)}%  ${k.padEnd(16)} ${top.map(([f, x]) => `${f} ${x.toFixed(2)}`).join(', ')}`,
  );
}
console.log('\nThe dearest functions, whichever law calls them');
for (const [fn, v] of [...alone].sort((a, b) => b[1] - a[1]).slice(0, 24)) console.log(`${v.toFixed(2).padStart(6)} ms  ${fn}`);
