// Every sea and river with people on it has a name, the names differ, and the page says why.
import { expect, test } from 'vitest';
import { waterMap, waterNames, waterPage } from '../src/game/waters';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { waters } from '../src/sim/waters';

test('waters are named by those who live on them', () => {
  const w = createWorld({ seed: 5, w: 100, h: 64, shape: 'continents', land: 0.38 });
  for (let y = 0; y < 250; y++) step(w);
  const names = waterNames(w);
  expect(names.length).toBeGreaterThan(5);
  expect(new Set(names.map(n => n.name)).size).toBe(names.length);
  for (const n of names) {
    const page = waterPage(w, n.id)!;
    expect(page.called.some(c => c.name === n.name)).toBe(true);
    expect(page.called.every(c => c.why.length > 0)).toBe(true);
    expect(JSON.stringify(page)).not.toMatch(/undefined|NaN/);
  }
  const { of } = waterMap(w);
  for (const q of waters(w.m)) for (const i of q.cells) if (q.kind !== 'river') expect(w.m.land[i]).toBe(0);
  expect(of.filter(x => x > 0).length).toBeGreaterThan(0);
});
