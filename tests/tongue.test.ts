// A people's phrases must be made of its own words, in its own order, and asking for them must not touch the world.
import { expect, test } from 'vitest';
import { tongueOf } from '../src/game/tongue';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

test('every people can be heard speaking', { timeout: 60000 }, () => {
  const w = createWorld({ seed: 6, w: 96, h: 60, shape: 'continents', land: 0.4, nature: 'wild' } as MapConfig);
  for (let k = 0; k < 250; k++) step(w);
  const dice = w.rng;
  const heard = w.cultures.filter(c => c).map(c => tongueOf(w, c.id));
  expect(w.rng).toBe(dice);
  expect(heard.length).toBeGreaterThan(3);
  for (const d of heard) {
    if (!d) continue;
    const words = new Set(d.all.map(x => x[1]));
    expect(d.says).toHaveLength(6);
    for (const s of d.says) for (const [word] of s.words) expect(words).toContain(word);
  }
  // Not everybody says the same thing.
  expect(new Set(heard.map(d => d?.says.map(s => s.means).join())).size).toBeGreaterThan(2);
});
