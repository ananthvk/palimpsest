import { holesOr } from '../scripts/setup';
import { expect, it } from 'vitest';
import { gazette } from '../src/game/gazette';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { cfg, map } from './world';

it('prints news that reads whole, bends only what it says it bends, and leaves the world alone', () => {
  const w = createWorld(cfg, map);
  let seen = 0;
  while (w.year < 900) {
    step(w);
    w.out.length = 0;
    if (w.year % 100) continue;
    const dice = w.rng;
    for (const c of w.cities) {
      const d = c && gazette(w, c.id);
      if (!d) continue;
      seen++;
      expect(d.items.length).toBeGreaterThan(0);
      for (const q of d.items) {
        expect(`${q.head} ${q.says} ${q.truth}`).not.toMatch(holesOr(String.raw`\{`, 'null'));
        if (!q.bent) expect(q.says).toBe(q.truth);
      }
      expect(gazette(w, c.id)).toEqual(d);
    }
    expect(w.rng).toBe(dice);
  }
  expect(seen).toBeGreaterThan(50);
}, 60000);
