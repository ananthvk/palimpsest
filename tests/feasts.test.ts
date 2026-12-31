// Feasts come from the land and from what happened, lose their reason, and survive being saved.
import { holesOr } from '../scripts/setup';
import { expect, test } from 'vitest';
import { feastsHere, feastInWords } from '../src/game/feasts';
import { createWorld } from '../src/sim/create';
import { feastsOf } from '../src/sim/feasts';
import { CUSTOMS, isSeason } from '../src/sim/feasts/kinds';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

test('peoples keep days, and forget why', { timeout: 90000 }, () => {
  const w = createWorld({ seed: 6, w: 110, h: 70, shape: 'continents', land: 0.4 } as MapConfig);
  for (let k = 0; k < 900; k++) step(w);
  const all = w.feasts!.all;
  expect(all.some(f => isSeason(f.root))).toBe(true);
  expect(all.some(f => !isSeason(f.root))).toBe(true);
  expect(all.some(f => f.told.length)).toBe(true);
  for (const f of all) for (const k of f.does) expect(CUSTOMS[k]).toBeTruthy();
  for (const c of w.cultures) {
    if (!c || c.died) continue;
    expect(feastsOf(w, c.id).length).toBeLessThan(8);
    for (const f of feastsHere(w, c.id)) {
      expect(f.at).toBeGreaterThanOrEqual(0);
      expect(f.at).toBeLessThan(1);
      expect(feastInWords(f)).not.toMatch(holesOr(String.raw`\.\.`));
    }
  }
  const later = thaw(freeze(w), w.m);
  for (let k = 0; k < 40; k++) {
    step(w);
    step(later);
  }
  expect(JSON.stringify(later.feasts)).toBe(JSON.stringify(w.feasts));
});
