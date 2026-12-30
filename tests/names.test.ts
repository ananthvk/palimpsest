import { describe, expect, it } from 'vitest';
import { cityNames, peopleNames, realmNames } from '../src/game/names';
import { createWorld } from '../src/sim/create';
import { newLang, daughter } from '../src/sim/language';
import { bend, countryName, habit } from '../src/sim/naming';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import type { World } from '../src/sim/types';

const cfg = { seed: 5, w: 100, h: 64, shape: 'continents' as const, land: 0.38, nature: 'wild' as const };
const run = (w: World, n: number) => {
  for (let i = 0; i < n; i++) {
    step(w);
    w.out.length = 0;
  }
  return w;
};

describe('names', () => {
  it('follow habits that a daughter tongue mostly keeps', () => {
    const g = { rng: 7 };
    const L = [newLang(g, 0, 0)];
    for (let i = 1; i < 30; i++) L.push(daughter(g, L[i - 1], i, i));
    let same = 0;
    for (let i = 1; i < 30; i++) if (habit(L, i).order === habit(L, i - 1).order) same++;
    expect(same).toBeGreaterThan(20);
    expect(countryName(L, 3, 'Velu')).toBe(countryName(L, 3, 'Velu'));
    expect(bend(L, 3, 'Bratskun')).toMatch(/^[A-Z][a-z]+$/);
  });
  it('are given by others, settle once peoples write to each other, and survive a saved moment', () => {
    const a = run(createWorld(cfg), 900);
    const b = thaw(freeze(a), a.m);
    run(a, 150);
    run(b, 150);
    const all = (w: World) => JSON.stringify(w.alive.map(i => w.pol[i].names));
    expect(all(b)).toBe(all(a));
    const known = a.alive.map(i => a.pol[i].names!).filter(n => n.called.length > 1);
    expect(known.length).toBeGreaterThan(5);
    expect(a.alive.some(i => a.pol[i].names!.agreed)).toBe(true);
    const rng = a.rng;
    for (const i of a.alive) expect(realmNames(a, i)!.own).toBe(a.pol[i].stem);
    for (const c of a.cities) if (c) cityNames(a, c.id);
    for (const c of a.cultures) if (c && !c.died) peopleNames(a, c.id);
    expect(a.rng).toBe(rng);
  });
});
