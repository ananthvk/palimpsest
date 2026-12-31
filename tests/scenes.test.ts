// Somebody who only watches should see great things, the same faces for a while, and nothing old or twice.
import { expect, test } from 'vitest';
import { nextScene, remember, type Cast } from '../src/game/scenes';
import type { Ev } from '../src/sim/types';

const ev = (y: number, k: Ev['k'], i: number, s: string): Ev => ({ y, k, i, s, c: 5 });

test('scenes are chosen well', () => {
  const small = ev(100, 'city', 2, '[[t1|Ab]] builds a tower');
  const great = ev(100, 'state', 3, '[[p2|Cd]] falls apart');
  const cast: Cast = new Map();
  expect(nextScene([small], cast, small, 100, false)).toBeNull();
  expect(nextScene([small, great], cast, null, 100, true)).toBe(great);
  expect(nextScene([small], cast, small, 130, false)).toBeNull();
  remember(cast, great);
  const more = ev(101, 'war', 2, '[[p2|Cd]] is at war');
  const other = ev(101, 'war', 2, '[[p9|Ef]] is at war');
  expect(nextScene([other, more], cast, great, 101, false)).toBe(more);
  for (let k = 0; k < 9; k++) remember(cast, other);
  expect(cast.has('p2')).toBe(false);
});
