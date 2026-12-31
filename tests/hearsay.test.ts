// What peoples say about each other must rest on something, and never be said of real peoples.
import { MAPS, holesOr } from '../scripts/setup';
import { expect, test } from 'vitest';
import { hearsayOf } from '../src/game/hearsay';
import { livingPeoples } from '../src/game/living';
import { openingOf, sizeOf } from '../src/sim/fiction';
import type { MapConfig } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { ready } from '../src/sim/earth';
import { step } from '../src/sim/step';

test('every saying is whole, said once, and has a reason', () => {
  const w = createWorld({ seed: 42, ...MAPS.score });
  while (w.year < 700) {
    step(w);
    w.out.length = 0;
  }
  let heard = 0;
  for (const c of w.cultures) {
    const all = c && hearsayOf(w, c.id);
    if (!all) continue;
    heard += all.length;
    expect(new Set(all.map(q => q.s)).size).toBe(all.length);
    for (const q of all) expect(`${q.of} ${q.s} ${q.grain}`).not.toMatch(holesOr('null'));
  }
  expect(heard).toBeGreaterThan(5);
});
test('nothing is said about peoples who are real', async () => {
  await ready({ seed: 1, w: 132, h: 82, shape: 'earth', land: 0.3 });
  const own = createWorld({ seed: 1, w: 132, h: 82, shape: 'earth', land: 0.3, real: true });
  const story = createWorld({ seed: 1, ...sizeOf('omniscient', 0), ...openingOf('omniscient') } as MapConfig);
  for (const w of [own, story]) {
    for (let i = 0; i < 3; i++) step(w);
    expect(livingPeoples(w)).toBe(true);
    expect(w.cultures.every(c => !c || hearsayOf(w, c.id) === null)).toBe(true);
  }
  const rings = createWorld({
    seed: 1,
    ...sizeOf('middle-earth', 0),
    ...openingOf('middle-earth'),
  } as MapConfig);
  expect(livingPeoples(rings)).toBe(false);
});
