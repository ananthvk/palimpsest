import { expect, it } from 'vitest';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { reasons } from '../src/game/reasons';
import type { Ev } from '../src/sim/types';
import { cfg, map } from './world';

it('keeps true causes with large events, and finds only earlier events behind them', () => {
  const w = createWorld(cfg, map);
  const all: Ev[] = [];
  while (w.year < 700) {
    step(w);
    all.push(...w.out);
    w.out.length = 0;
  }
  const told = all.filter(e => e.why);
  expect(told.length).toBeGreaterThan(50);
  for (const e of told) {
    const sum = e.why!.list.reduce((n, c) => n + c[1], 0);
    expect(sum).toBeGreaterThan(60);
    expect(sum).toBeLessThan(105);
    for (const r of reasons(
      e,
      all,
      id => w.pol[id].name,
      () => true,
    )) {
      expect(r.s).not.toMatch(/undefined|NaN|\[\[p\d+\|\]\]/);
      expect(r.s.replace(/\[\[[^\]]*\]\]/g, 'X')).not.toMatch(/ {2}/);
      for (const o of r.behind) expect(o.y).toBeLessThanOrEqual(e.y);
    }
  }
});
