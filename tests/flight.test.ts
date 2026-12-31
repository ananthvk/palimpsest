// People run from what happens to a town, live in quarters elsewhere, and are not lost on the way to a saved world.
import { holesOr } from '../scripts/setup';
import { expect, test } from 'vitest';
import { abroad, townFlight } from '../src/game/flight';
import { createWorld } from '../src/sim/create';
import { quartersIn } from '../src/sim/flight';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

test('people run, settle, teach, go home and are remembered', { timeout: 90000 }, () => {
  const w = createWorld({ seed: 9, w: 110, h: 70, shape: 'continents', land: 0.4 } as MapConfig);
  const ends = new Set<string>();
  for (let k = 0; k < 1000; k++) {
    step(w);
    for (const q of w.flight!.all) if (q.end) ends.add(q.end.how);
  }
  const s = w.flight!;
  expect(s.ran).toBeGreaterThan(10);
  expect(s.died).toBeLessThan(s.ran * 0.45);
  expect(ends.has('melted') && ends.has('home')).toBe(true);
  expect(s.all.some(q => q.gave.length)).toBe(true);
  expect(s.all.filter(q => q.end).length).toBeLessThan(270);
  for (const c of w.cities) {
    if (!c) continue;
    for (const q of quartersIn(w, c.id)) expect(q.n).toBeGreaterThan(0);
    const { here, left } = townFlight(w, c.id);
    for (const q of [...here, ...left]) {
      expect(`${q.name} ${q.town} ${q.end ?? ''} ${q.says.join(' ')}`).not.toMatch(holesOr(String.raw`\.\.`));
    }
  }
  expect(w.cultures.some(c => c && !c.died && abroad(w, c.id))).toBe(true);
  const later = thaw(freeze(w), w.m);
  for (let k = 0; k < 40; k++) {
    step(w);
    step(later);
  }
  expect(JSON.stringify(later.flight)).toBe(JSON.stringify(w.flight));
});
test('nobody runs when the law is off', { timeout: 60000 }, () => {
  const cfg = { seed: 9, w: 90, h: 60, shape: 'continents', land: 0.4, rules: { flight: 0 } } as MapConfig;
  const w = createWorld(cfg);
  for (let k = 0; k < 400; k++) step(w);
  expect(w.flight).toBeUndefined();
});
