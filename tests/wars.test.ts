// Every war has a page that reads whole, and letters that nobody writes before writing exists.
import { HOLES } from '../scripts/setup';
import { expect, test } from 'vitest';
import { allWars, realmWars, warPage } from '../src/game/war';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { cfg, map } from './world';

test('wars leave letters behind', { timeout: 60000 }, () => {
  const w = createWorld(cfg, map);
  while (w.year < 900) {
    step(w);
    w.out.length = 0;
  }
  const dice = w.rng;
  const wars = w.wars.filter(x => x);
  expect(wars.length).toBeGreaterThan(20);
  for (const x of wars) {
    const d = warPage(w, x.id)!;
    expect(d.letters.length).toBeGreaterThan(1);
    expect(JSON.stringify(d)).not.toMatch(HOLES);
    for (const l of d.letters) {
      expect(l.y).toBeGreaterThanOrEqual(d.from);
      if (!w.firsts.writing || l.y < w.firsts.writing) expect(l.head).toMatch(/messenger|carried by/);
    }
    expect(warPage(w, x.id)).toEqual(d);
  }
  expect(allWars(w).count).toBe(wars.length);
  expect(realmWars(w, wars[0].a[0]).length).toBeGreaterThan(0);
  expect(w.rng).toBe(dice);
});
