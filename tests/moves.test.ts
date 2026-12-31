// Every move in a world of fiction can be made, is refused without its choice, and is replayed the same.
import { HOLES } from '../scripts/setup';
import { expect, test } from 'vitest';
import { createWorld } from '../src/sim/create';
import { openingOf, sizeOf, type FictionKey } from '../src/sim/fiction';
import { sitesOf } from '../src/game/sites';
import { makeMove, movesOf } from '../src/sim/fiction/hand';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

const EXPECTED: Record<string, string[]> = {
  'middle-earth': ['hide', 'unmake', 'darken', 'lighten', 'stay'],
  mysteries: ['potion', 'madden', 'begin', 'unseal'],
  omniscient: ['scenario', 'coins', 'odds', 'hush'],
};
for (const [key, all] of Object.entries(EXPECTED)) {
  test(`moves in ${key}`, { timeout: 90000 }, () => {
    const k = key as FictionKey;
    const w = createWorld({
      seed: 3,
      shape: 'continents',
      land: 0.38,
      ...sizeOf(k, 0),
      ...openingOf(k),
    } as MapConfig);
    // Few years, or the ring may go into the fire without any help.
    for (let n = 0; n < 10; n++) step(w);
    const twin = thaw(freeze(w), w.m);
    // Unmaking the ring takes other moves away, so it comes last.
    const order = [...all].sort((a, b) => +(a === 'unmake') - +(b === 'unmake'));
    for (const name of order) {
      const m = movesOf(w).find(q => q.key === name);
      expect(m, name).toBeTruthy();
      if (m!.picks) expect(makeMove(w, name, -7)).not.toBe('');
      const id = m!.picks?.[0][0] ?? 0;
      expect(makeMove(w, name, id)).toBe('');
      if (m!.picks) makeMove(twin, name, -7);
      expect(makeMove(twin, name, id)).toBe('');
      expect(w.out.map(e => e.s).join()).not.toMatch(HOLES);
      step(w);
      step(twin);
    }
    if (key === 'middle-earth') {
      const back = movesOf(w).find(q => q.key === 'again')!;
      expect(makeMove(w, 'again', back.picks![0][0])).toBe('');
      expect(w.fiction!.shadow!.might).toBe(25);
      expect(makeMove(twin, 'again', back.picks![0][0])).toBe('');
    }
    for (let n = 0; n < 10; n++) {
      step(w);
      step(twin);
    }
    expect(JSON.stringify(twin.fiction)).toBe(JSON.stringify(w.fiction));
    expect(twin.rng).toBe(w.rng);
  });
}

test('what stands on the map of a world of fiction can be listed in any year', () => {
  for (const key of ['middle-earth', 'mysteries', 'omniscient'] as const) {
    const w = createWorld({
      seed: 4,
      shape: 'continents',
      land: 0.38,
      ...sizeOf(key, 0),
      ...openingOf(key),
    } as MapConfig);
    const kinds = new Set<string>();
    for (let y = 0; y < 90; y++) {
      for (const s of sitesOf(w)) {
        expect(w.m.land[s.cell], s.name).toBeDefined();
        kinds.add(s.kind);
      }
      step(w);
    }
    if (key === 'middle-earth') expect(kinds).toContain('ring');
    if (key === 'omniscient') expect(kinds).toContain('trial');
  }
}, 60000);
