// A followed life must not change the world around it, and must be the same life when the world is played again.
import { expect, it } from 'vitest';
import { createWorld } from '../src/sim/create';
import { beginLife } from '../src/sim/lives';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

const cfg: MapConfig = { seed: 4, w: 80, h: 52, shape: 'continents', land: 0.38 };
function play(watched: boolean) {
  const w = createWorld(cfg);
  for (let y = 0; y < 260; y++) {
    if (watched && y === 200) {
      const town = w.cities.filter(c => c && !c.dead).sort((a, b) => b.pop - a.pop)[0];
      expect(beginLife(w, town.cell, '', true)).toBe('');
    }
    step(w);
    w.out.length = 0;
  }
  return w;
}
it('follows a life without touching history', () => {
  const plain = play(false);
  const one = play(true);
  const two = play(true);
  expect(one.rng).toBe(plain.rng);
  expect(one.stats).toEqual(plain.stats);
  expect(one.lives![0].pages.length).toBeGreaterThan(5);
  expect(one.lives).toEqual(two.lives);
});
