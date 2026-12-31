// A benchmark is worth something only as long as nobody changes it.
import { expect, test } from 'vitest';
import { compare } from '../bench/compare';
import { readRuns, readSuite, sealOf, type Result } from '../bench/runs';

test('the worlds and the judges of the fixed benchmark are the ones it was sealed with', () => {
  expect(sealOf('v1'), 'make a new suite instead, see bench/README.md').toBe(readSuite('v1').seal);
  for (const run of readRuns('v1')) expect(run.seal).toBe(readSuite('v1').seal);
});

const world = (seed: number, score: number, grade: number, more: Partial<Result> = {}): Result => ({
  world: `earth ${seed}`,
  plan: { seed, nature: 'earth', years: 1 },
  score,
  numbers: { life: { v: grade * 100, g: grade } },
  aside: {},
  drama: { great: 5 },
  nonsense: {},
  runaway: [],
  end: `${seed} ${score} ${grade}`,
  ms: 1,
  ...more,
});
const run = (results: Result[]) => ({ results });
const says = { life: 'life of a realm' };
const before = run([90, 92, 94, 91, 93].map((s, i) => world(i, s, 0.8)));
const judged = (results: Result[]) => compare(run(results), before, says).verdict;

test('a change is told apart from luck', () => {
  expect(judged(before.results)).toBe('same');
  expect(judged([91, 91, 95, 90, 93.5].map((s, i) => world(i, s, 0.8)))).toBe('same');
  expect(judged([94, 95.5, 98, 94, 97].map((s, i) => world(i, s, 0.8)))).toBe('better');
  expect(judged([86, 89, 90, 88, 88].map((s, i) => world(i, s, 0.8)))).toBe('worse');
});
test('a number that falls is named, also when the score hides it', () => {
  const got = compare(run([90, 92, 94, 91, 93].map((s, i) => world(i, s, 0.5 + i / 100))), before, says);
  expect(got.verdict).toBe('worse');
  expect(got.notes.join()).toContain(says.life);
});
test('one world that falls far, an error or nonsense is never good', () => {
  const others = before.results.slice(1);
  expect(judged([world(0, 70, 0.8), ...others])).toBe('worse');
  expect(judged([world(0, 0, 0, { error: 'Error: no' }), ...others])).toBe('broken');
  expect(judged([world(0, 90, 0.8, { nonsense: { 'a dead king who rules': { n: 1, example: 'in 9' } } }), ...others])).toBe('broken');
});
