// Courts: cases rest on laws that exist, some verdicts are wrong, and some of those come out and change the law.
import { HOLES } from '../scripts/setup';
import { expect, test } from 'vitest';
import { casePage, casesPage } from '../src/game/trials';
import { theWrongName } from '../src/game/dramas/court';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { SUBJECTS } from '../src/sim/subjects';
import type { MapConfig } from '../src/sim/terrain';

test('courts judge by what they are told', { timeout: 120000 }, () => {
  const rules = { 'trials.often': 6, 'trials.out': 6, 'trials.change': 2 };
  const w = createWorld({ seed: 12, w: 110, h: 70, shape: 'continents', land: 0.4, rules } as MapConfig);
  for (let k = 0; k < 800; k++) {
    step(w);
    w.out.length = 0;
  }
  const all = w.trials!.all;
  const guilty = all.filter(c => c.end?.guilty);
  expect(guilty.length).toBeGreaterThan(5);
  expect(guilty.length).toBeLessThan(all.length);
  expect(guilty.some(c => !c.did)).toBe(true);
  expect(all.some(c => c.out)).toBe(true);
  expect(all.some(c => c.after)).toBe(true);
  for (const c of all) {
    expect(SUBJECTS[c.law].deed).toBeTruthy();
    expect(c.judge).not.toBe(c.who.name);
    if (c.out) expect(c.did).toBe(false);
    expect(JSON.stringify(casePage(w, c.id))).not.toMatch(HOLES);
  }
  expect(casesPage(w).length).toBe(all.length);
  expect(JSON.stringify(theWrongName(w))).not.toMatch(HOLES);
});
