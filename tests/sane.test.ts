import { describe, expect, it } from 'vitest';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { cfg, map, run } from './world';

describe('the world', () => {
  it('stays sane for two thousand years', () => {
    const w = run(createWorld(cfg, map), 1000);
    const counts: number[] = [];
    for (let k = 0; k < 20; k++) counts.push(run(w, 50).alive.length);
    expect(Math.min(...counts)).toBeGreaterThan(0); // one crown over everyone is rare, and allowed
    expect(counts.filter(n => n > 7).length).toBeGreaterThan(8); // realms merge and shatter in turn
    for (const i of map.landCells) {
      expect(Number.isFinite(w.pop[i]) && w.pop[i] >= 0).toBe(true);
      expect(w.mix[i] >= 0 && w.mix[i] <= 0.5001).toBe(true);
      expect(w.cul[i]).toBeGreaterThan(0);
      if (w.own[i]) expect(w.pol[w.own[i]].died).toBe(0);
    }
    // Whatever helps a market must help a large one less, or one town ends up with more trade than the world.
    for (const c of w.cities) {
      if (!c || c.dead) continue;
      expect(c.trade, c.name).toBeLessThan(3000);
      expect(c.pop, c.name).toBeLessThan(w.stats.pop * 0.25 + 100);
    }
    const ghosts = map.landCells.filter(i => w.occ[i] && w.pol[w.occ[i]].died);
    step(w);
    for (const i of ghosts) expect(w.occ[i] && w.pol[w.occ[i]].died).toBeFalsy();
    for (const id of w.alive) {
      const p = w.pol[id];
      expect(Number.isFinite(p.mil) && Number.isFinite(p.gold)).toBe(true);
      if (p.over) expect(w.pol[p.over].died).toBe(0);
    }
  }, 180000);
});
