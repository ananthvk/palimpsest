// Soldiers for hire come out of real armies, are paid by realms that exist, and survive being saved.
import { HOLES } from '../scripts/setup';
import { expect, test } from 'vitest';
import { realmCompanies } from '../src/game/companies';
import { createWorld } from '../src/sim/create';
import { companies, hiredSwords } from '../src/sim/companies';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

test('armies without wages find work', { timeout: 120000 }, () => {
  const rules = { 'companies.begin': 3 };
  const w = createWorld({ seed: 12, w: 110, h: 70, shape: 'continents', land: 0.4, rules } as MapConfig);
  let served = 0;
  for (let k = 0; k < 1250; k++) {
    step(w);
    for (const c of companies(w)) {
      expect(c.men).toBeGreaterThan(0);
      expect(w.m.land[c.cell]).toBeTruthy();
      if (!c.serves) continue;
      served++;
      expect(hiredSwords(w, w.pol[c.serves.pol])).toBeGreaterThan(0);
    }
  }
  expect(w.companies!.next).toBeGreaterThan(5);
  expect(served).toBeGreaterThan(20);
  expect(companies(w).length).toBeLessThan(16);
  for (const p of w.pol) if (p) expect(JSON.stringify(realmCompanies(w, p.id))).not.toMatch(HOLES);
  const later = thaw(freeze(w), w.m);
  for (let k = 0; k < 40; k++) {
    step(w);
    step(later);
  }
  expect(JSON.stringify(later.companies)).toBe(JSON.stringify(w.companies));
});
