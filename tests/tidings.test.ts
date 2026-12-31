// News must take its time, arrive sooner where people know more, and leave the world as it was.
import { MAPS, holesOr } from '../scripts/setup';
import { expect, test } from 'vitest';
import { newsWays, tidingsOf } from '../src/game/tidings';
import { TK } from '../src/sim/tech';
import { learn } from '../src/sim/core';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import type { Ev } from '../src/sim/types';

test('news travels, is late, and is whole', () => {
  const w = createWorld({ seed: 42, ...MAPS.score });
  const evs: Ev[] = [];
  let came = 0;
  let changed = 0;
  // Some years bring no news at all, so towns are asked now and then and not once.
  const ask = () => {
    const dice = w.rng;
    for (const c of w.cities.filter(q => q && !q.dead)) {
      const d = tidingsOf(w, c.id, evs);
      if (!d) continue;
      came += d.came.length;
      changed += d.came.filter(t => t.heard).length;
      expect(JSON.stringify(d)).not.toMatch(holesOr('null', String.raw`\{at\}`));
    }
    expect(w.rng).toBe(dice);
  };
  while (w.year < 700) {
    step(w);
    evs.push(...w.out);
    w.out.length = 0;
    if (w.year >= 640 && w.year % 20 === 0) ask();
  }
  expect(came).toBeGreaterThan(20);
  expect(changed).toBeGreaterThan(5);
  expect(changed).toBeLessThan(came);
  const home = w.cities.find(q => q && !q.dead)!;
  const before = newsWays(w, home).days;
  for (const i of w.m.landCells) learn(w, i, TK.telegraph);
  const after = newsWays(w, home).days;
  const total = (all: Float32Array) =>
    w.m.landCells.reduce((n, i) => n + (before[i] < Infinity ? all[i] : 0), 0);
  expect(total(after)).toBeLessThan(total(before) / 2);
});
