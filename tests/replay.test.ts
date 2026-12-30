import { describe, expect, it } from 'vitest';
import { createWorld } from '../src/sim/create';
import { act } from '../src/sim/powers';
import { freeze, thaw } from '../src/sim/snapshot';
import { cfg, map, run, sig } from './world';

describe('the world', () => {
  it('replays the same history from the same seed', () => {
    expect(sig(run(createWorld(cfg), 600))).toBe(sig(run(createWorld(cfg, map), 600)));
  });
  it('continues identically from a saved moment, which rewinding depends on', () => {
    const a = run(createWorld(cfg, map), 400);
    const f = freeze(a);
    expect(sig(run(thaw(f, map), 300))).toBe(sig(run(a, 300)));
  });
  it('bends to changed laws, and keeps them in a saved moment', () => {
    const a = createWorld(cfg, map);
    const b = createWorld(cfg, map);
    act(b, { y: 0, k: 'law', c: 60 });
    run(a, 300);
    run(b, 300);
    expect(b.stats.pop).toBeLessThan(a.stats.pop * 0.6);
    expect(thaw(freeze(b), map).laws).toEqual(b.laws);
  });
});
