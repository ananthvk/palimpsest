// When peoples change their minds about the great questions. Usage: tsx scripts/thought.ts <seed> <years> [round|flat]
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { plain } from '../src/sim/nobles';
import { carrierOf, pictureOf } from '../src/sim/thought/pictures';
import { QUESTIONS, QUESTION_KEYS } from '../src/sim/thought/questions';
const flat = process.argv[4] === 'flat';
const w = createWorld({
  seed: +(process.argv[2] ?? 7),
  w: 176,
  h: 110,
  shape: 'continents',
  land: 0.38,
  ...(flat ? { nature: 'magic' as const, make: { form: 2 } } : {}),
});
for (let y = 0; y < +(process.argv[3] ?? 2000); y++) step(w);
console.log(w.m.round ? 'round' : carrierOf(w));
console.log(
  w.cultures
    .filter(c => c && !c.died)
    .slice(0, 12)
    .map(c => `${c.name}: ${pictureOf(w, c.id).say}`)
    .join('\n'),
);
for (const x of w.thought?.log ?? []) console.log(x.y, x.k, plain(x.s));
for (const k of QUESTION_KEYS) {
  const v = w.cultures.filter(c => c && !c.died && c.pop > 100).map(c => w.thought?.views[k]?.[c.id] ?? 0);
  console.log(QUESTIONS[k].ask, v.map(x => x.toFixed(1)).join(' '));
}
console.log('lost', w.thought?.lost, w.thought?.sailed);
