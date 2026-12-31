// Games come from the ground people live on, can be told in a sentence, and mend something between realms that meet.
import { holesOr } from '../scripts/setup';
import { expect, test } from 'vitest';
import { gamePage, gamesPage } from '../src/game/games';
import { createWorld } from '../src/sim/create';
import { gamesOf } from '../src/sim/games';
import { GROUNDS, THINGS } from '../src/sim/games/kinds';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

test('peoples make up games, copy them and meet for them', { timeout: 90000 }, () => {
  const cfg = { seed: 6, w: 110, h: 70, shape: 'continents', land: 0.4 } as MapConfig;
  const w = createWorld(cfg);
  w.rules = { ...w.rules, 'games.meets': 8 };
  for (let k = 0; k < 1000; k++) step(w);
  const { all, meets } = w.play!;
  expect(all.length).toBeGreaterThan(10);
  expect(meets.length).toBeGreaterThan(0);
  for (const g of all) {
    expect(GROUNDS[g.ground].things).toContain(g.thing);
    expect(THINGS[g.thing].aims).toContain(g.aim);
    expect(JSON.stringify(gamePage(w, g.id))).not.toMatch(holesOr('THING'));
  }
  // Nobody loves more games than there are evenings for.
  for (const c of w.cultures) if (c && !c.died) expect(gamesOf(w, c.id).length).toBeLessThan(7);
  expect(gamesPage(w)!.made).toBe(all.length);
  const later = thaw(freeze(w), w.m);
  for (let k = 0; k < 40; k++) {
    step(w);
    step(later);
  }
  expect(JSON.stringify(later.play)).toBe(JSON.stringify(w.play));
});
