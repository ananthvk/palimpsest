import { describe, expect, it } from 'vitest';
import { createWorld } from '../src/sim/create';
import { freeze, thaw } from '../src/sim/snapshot';
import { index } from '../src/sim/core';
import { PAN_FIRST, choosePeople, openPantheon } from '../src/sim/pantheon';
import { cfg, map, run, sig } from './world';

describe('the world', () => {
  it('lets rival gods fight over souls, the same way every time', () => {
    const go = () => {
      const w = run(createWorld(cfg, map), PAN_FIRST);
      openPantheon(w, 1.1);
      index(w);
      choosePeople(w, w.pan!.cands[0], 'Ob');
      run(w, 400);
      return w;
    };
    const w = go();
    expect(sig(go())).toBe(sig(w));
    expect(sig(run(thaw(freeze(w), map), 60))).toBe(sig(run(w, 60)));
    expect(w.pan!.gods).toHaveLength(4);
    expect(w.pan!.gods[0].name).toBe('Ob');
    expect(w.pan!.gods.slice(1).some(g => g.deeds > 5)).toBe(true);
    expect(w.pan!.gods.reduce((s, g) => s + g.share, 0)).toBeLessThan(1.0001);
  });
});
