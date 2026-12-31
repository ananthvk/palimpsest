// News must take its time, arrive sooner where people know more, and leave the world as it was.
import { expect, test } from 'vitest';
import { newsWays, tidingsOf } from '../src/game/tidings';
import { TK } from '../src/sim/tech';
import { learn } from '../src/sim/core';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { Ev } from '../src/sim/types';

test('news travels, is late, and is whole', () => {
  const w = createWorld({ seed: 42, w: 132, h: 82, shape: 'continents', land: 0.38 });
  const evs: Ev[] = [];
  while (w.year < 700) {
    step(w);
    evs.push(...w.out);
    w.out.length = 0;
  }
  const dice = w.rng;
  const towns = w.cities.filter(c => c && !c.dead);
  let came = 0;
  let changed = 0;
  for (const c of towns) {
    const d = tidingsOf(w, c.id, evs);
    if (!d) continue;
    came += d.came.length;
    changed += d.came.filter(t => t.heard).length;
    expect(JSON.stringify(d)).not.toMatch(/undefined|NaN|null|\{at\}/);
  }
  expect(came).toBeGreaterThan(20);
  expect(changed).toBeGreaterThan(5);
  expect(changed).toBeLessThan(came);
  expect(w.rng).toBe(dice);
  const [home] = towns;
  const before = newsWays(w, home).days;
  for (const i of w.m.landCells) learn(w, i, TK.telegraph);
  const after = newsWays(w, home).days;
  const total = (all: Float32Array) => w.m.landCells.reduce((n, i) => n + (before[i] < Infinity ? all[i] : 0), 0);
  expect(total(after)).toBeLessThan(total(before) / 2);
});
