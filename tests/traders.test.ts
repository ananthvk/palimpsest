// Houses of trade lend real money, end in one of four ways, and survive being saved.
import { HOLES, holesOr } from '../scripts/setup';
import { expect, test } from 'vitest';
import { realmDebts, tradersPage } from '../src/game/traders';
import { createWorld } from '../src/sim/create';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import { houses } from '../src/sim/traders';
import type { MapConfig } from '../src/sim/terrain';

test('money travels, and sometimes does not come back', { timeout: 120000 }, () => {
  const w = createWorld({ seed: 14, w: 110, h: 70, shape: 'continents', land: 0.4 } as MapConfig);
  let loans = 0;
  for (let k = 0; k < 1300; k++) {
    step(w);
    for (const h of houses(w)) {
      expect(h.offices.length).toBeLessThan(15);
      expect(h.gold).toBeLessThan(1e5);
      for (const l of h.loans) {
        expect(l.sum).toBeGreaterThan(0);
        loans++;
      }
    }
  }
  expect(loans).toBeGreaterThan(10);
  expect(w.traders!.all.some(h => h.end)).toBe(true);
  expect(JSON.stringify(tradersPage(w))).not.toMatch(holesOr('null'));
  for (const id of w.alive) expect(realmDebts(w, id).join()).not.toMatch(HOLES);
  const later = thaw(freeze(w), w.m);
  for (let k = 0; k < 40; k++) {
    step(w);
    step(later);
  }
  expect(JSON.stringify(later.traders)).toBe(JSON.stringify(w.traders));
});
