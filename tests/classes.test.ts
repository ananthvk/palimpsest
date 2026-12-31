// Towns grow uneven within bounds, people band together over work that is done there, and all of it survives being saved.
import { HOLES } from '../scripts/setup';
import { expect, test } from 'vitest';
import { classesPage, realmClasses, townClasses } from '../src/game/classes';
import { bandsNow, gapOf } from '../src/sim/classes';
import { createWorld } from '../src/sim/create';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

test('people of one trade hold together', { timeout: 120000 }, () => {
  const rules = { 'classes.bands': 3, 'classes.soldiers': 2 };
  const w = createWorld({ seed: 12, w: 110, h: 70, shape: 'continents', land: 0.4, rules } as MapConfig);
  let out = 0;
  let shot = 0;
  for (let k = 0; k < 1000; k++) {
    step(w);
    for (const c of bandsNow(w)) {
      if (c.band!.out) out++;
      shot = Math.max(shot, c.band!.dead);
    }
  }
  expect(out).toBeGreaterThan(20);
  expect(shot).toBeGreaterThan(0);
  for (const c of w.cities) {
    if (!c || c.dead) continue;
    expect(gapOf(c)).toBeGreaterThanOrEqual(0);
    expect(gapOf(c)).toBeLessThan(0.95);
    expect(JSON.stringify(townClasses(w, c.id))).not.toMatch(HOLES);
  }
  for (const id of w.alive) expect(JSON.stringify(realmClasses(w, id))).not.toMatch(HOLES);
  expect(JSON.stringify(classesPage(w))).not.toMatch(HOLES);
  const later = thaw(freeze(w), w.m);
  for (let k = 0; k < 40; k++) {
    step(w);
    step(later);
  }
  expect(JSON.stringify(later.classes)).toBe(JSON.stringify(w.classes));
  expect(JSON.stringify(later.cities.map(c => c?.band))).toBe(JSON.stringify(w.cities.map(c => c?.band)));
});
