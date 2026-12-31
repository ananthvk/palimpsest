import { expect, test } from 'vitest';
import { oldGround } from '../src/game/oldground';
import { createWorld } from '../src/sim/create';
import { dig, settleGround } from '../src/sim/dig';
import { R } from '../src/sim/kinds';
import { oldWorld } from '../src/sim/oldworld';
import { step } from '../src/sim/step';
import { buildMap, type MapConfig } from '../src/sim/terrain';

const cfg = (seed: number, more: Partial<MapConfig> = {}): MapConfig => ({
  seed,
  w: 110,
  h: 70,
  shape: 'continents',
  land: 0.4,
  ...more,
});

test('coal lies where swamps were and oil where shallow seas were', () => {
  for (const seed of [1, 2]) {
    const m = buildMap(cfg(seed));
    const { coal, oil } = oldWorld(m);
    const mean = (of: Float32Array, cells: number[]) => cells.reduce((s, i) => s + of[i], 0) / cells.length;
    const all = [...m.landCells];
    for (const [r, bed] of [[R.Coal, coal], [R.Oil, oil]] as const) {
      const fields = all.filter(i => m.res[i] === r);
      expect(fields.length).toBeGreaterThan(3);
      expect(mean(bed.much, fields)).toBeGreaterThan(1.5 * mean(bed.much, all));
      for (const i of fields) expect(oldGround(m, i, r)).toMatch(/million years before the first village/);
    }
  }
});

test('a drowned town is remembered, and can come back', () => {
  const w = createWorld(cfg(3));
  while (w.year < 700) step(w);
  const town = w.cities.filter(c => c && !c.dead && w.m.coast[c.cell]).sort((a, b) => w.pop[b.cell] - w.pop[a.cell])[0];
  w.out.length = 0;
  for (let k = 0; k < 9; k++) dig(w, town.cell, 3, false);
  settleGround(w);
  expect(w.m.land[town.cell]).toBe(0);
  expect(town.sunk?.y).toBe(700);
  expect(w.tales?.some(t => t.k === 'sunk' && t.of)).toBe(true);
  expect(w.flight?.all.some(q => w.cities[q.from].sunk && q.y === 700)).toBe(true);
  while (w.year < 820) step(w);
  const about = w.out.filter(e => e.y > 700 && e.s.includes(`|${town.name}]]`));
  expect(about.length).toBeGreaterThan(0);
  for (let k = 0; k < 18; k++) dig(w, town.cell, 3, true);
  settleGround(w);
  expect(town.sunk).toBeUndefined();
  expect(w.m.land[town.cell]).toBe(1);
  for (let k = 0; k < 20; k++) step(w);
});
