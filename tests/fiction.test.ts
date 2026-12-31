import { describe, expect, it } from 'vitest';
import { createWorld } from '../src/sim/create';
import { FICTIONS, openingOf, packOf, sizeOf } from '../src/sim/fiction';
import { HOLDS } from '../src/sim/fiction/paths';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';
import type { World } from '../src/sim/types';

const open = (key: (typeof FICTIONS)[number]) =>
  createWorld({
    seed: 5,
    shape: 'continents',
    land: 0.38,
    ...sizeOf(key, 0),
    ...openingOf(key),
  } as MapConfig);
const pass = (w: World, years: number) => {
  for (let y = 0; y < years; y++) {
    step(w);
    w.out.length = 0;
  }
  return `${w.rng} ${w.pol.length} ${w.pop.reduce((a, b) => a + b, 0)} ${JSON.stringify(w.fiction)}`;
};

describe.each(FICTIONS)('%s', key => {
  it('opens with every realm and town of its pack where it can stand', () => {
    const w = open(key);
    const pack = packOf(w.cfg)!;
    expect(w.alive.map(id => w.pol[id].name).sort()).toEqual(pack.realms.map(r => r.name).sort());
    const towns = new Set(w.cities.filter(c => c).map(c => c.name));
    for (const r of pack.realms) expect(towns).toContain(r.seat.name);
    for (const c of pack.cities) if (c.pop) expect(towns).toContain(c.name);
  });
  it('refers only to things that are in the pack', () => {
    const pack = packOf({ fiction: key })!;
    const peoples = pack.peoples.map(p => p.name);
    const stems = pack.realms.map(r => r.stem);
    for (const r of pack.realms) {
      expect(peoples).toContain(r.people);
      if (r.under) expect(stems).toContain(r.under);
    }
    for (const [a, b] of pack.feelings ?? []) expect(stems).toEqual(expect.arrayContaining([a, b]));
  });
  it('lives the same history from a saved moment', () => {
    const w = open(key);
    pass(w, 25);
    const again = thaw(freeze(w), w.m);
    expect(pass(again, 25)).toBe(pass(w, 25));
  }, 60000);
});

describe('the paths of the Beyonders', () => {
  it('never make or lose any of what makes people strong', () => {
    const w = open('mysteries');
    for (let k = 0; k < 4; k++) {
      pass(w, 20);
      const s = w.fiction!.paths!;
      const held = s.loose.map((free, way) => {
        const people = s.people.filter(b => b.way === way).reduce((sum, b) => sum + HOLDS[b.seq], 0);
        const things = s.sealed.filter(x => x.way === way).reduce((sum, x) => sum + x.amount, 0);
        return free + people + things + (s.top[way] ? HOLDS[0] : 0);
      });
      expect(held).toEqual(s.whole);
    }
  }, 60000);
});

describe('the incarnations', () => {
  it('never share a first name while they are alive', () => {
    const w = open('omniscient');
    for (let year = 0; year < 120; year++) {
      pass(w, 1);
      const names = w.fiction!.stream!.people.map(x => x.name);
      expect(new Set(names).size).toBe(names.length);
    }
  }, 60000);
});
