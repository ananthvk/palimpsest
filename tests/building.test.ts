import { beforeAll, describe, expect, it } from 'vitest';
import { lookOf } from '../src/game/looks';
import { createWorld } from '../src/sim/create';
import type { World } from '../src/sim/types';
import { cfg, map, run } from './world';

describe('how people build', () => {
  let w: World;
  beforeAll(() => {
    w = run(createWorld(cfg, map), 1400);
  }, 240000);

  it('leaves the first styles behind', () => {
    const towns = w.cities.filter(c => c && !c.dead && c.built);
    const old = towns.filter(c => w.year - w.styles![c.built!.style - 1].y > 900);
    expect(old.length / towns.length).toBeLessThan(0.35);
  });
  it('gives every style a name of its own', () => {
    const names = w.styles!.map(s => s.name);
    expect(new Set(names).size).toBe(names.length);
  });
  it('mixes only the ways of two different peoples', () => {
    const mixed = w.styles!.filter(s => s.from?.length === 2);
    expect(mixed.length).toBeGreaterThan(0);
    for (const s of mixed) {
      const [a, b] = s.from!.map(id => w.styles![id - 1]);
      expect(a.cul).not.toBe(b.cul);
      // The chronicle says whose roof was put on whose walls.
      expect(s.genes.roof).toBe(b.genes.roof);
      expect(s.genes.door).toBe(a.genes.door);
    }
  });
  it('knows with which tools a quarter was built', () => {
    const style = { name: 'x', genes: w.styles![0].genes, hue: 0, dress: 0.5 };
    const build = { log: [[100, 1, 'stone'] as [number, number, string]], styles: { 1: style } };
    expect(lookOf(build, { i: 1, y: 400, use: 'homes' }, 900, y => (y < 500 ? 3 : 6)).era).toBe(3);
  });
});
