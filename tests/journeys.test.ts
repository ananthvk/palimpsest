// People set out over land that exists, come home or do not, and leave a larger map behind.
import { HOLES } from '../scripts/setup';
import { expect, test } from 'vitest';
import { journeyPage, journeysPage, townJourneys, worldKnown } from '../src/game/journeys';
import { createWorld } from '../src/sim/create';
import { travelling } from '../src/sim/journeys';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

test('somebody goes to see what is there', { timeout: 120000 }, () => {
  const rules = { 'journeys.begin': 3 };
  const w = createWorld({ seed: 12, w: 110, h: 70, shape: 'continents', land: 0.4, rules } as MapConfig);
  for (let k = 0; k < 900; k++) {
    step(w);
    expect(travelling(w).length).toBeLessThan(8);
    for (const j of travelling(w)) expect(w.m.land[j.at]).toBeTruthy();
  }
  const all = w.journeys!.all;
  const ends = new Set(all.map(j => j.end?.how));
  expect(ends.has('home')).toBe(true);
  expect(ends.has('lost')).toBe(true);
  for (const j of all) {
    const said = j.notes.map(n => n.s);
    expect(new Set(said).size).toBe(said.length);
    expect(JSON.stringify(journeyPage(w, j.id))).not.toMatch(HOLES);
  }
  expect(journeysPage(w).length).toBe(all.length);
  expect(townJourneys(w, all[0].home).length).toBeGreaterThan(0);
  const folk = Object.keys(w.journeys!.seen)
    .map(k => worldKnown(w, +k))
    .filter(d => d);
  expect(folk.length).toBeGreaterThan(0);
  for (const d of folk) expect(d!.part).toBeLessThanOrEqual(1);
  const later = thaw(freeze(w), w.m);
  for (let k = 0; k < 40; k++) {
    step(w);
    step(later);
  }
  expect(JSON.stringify(later.journeys)).toBe(JSON.stringify(w.journeys));
});
