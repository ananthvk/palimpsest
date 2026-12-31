// The guide for writers must be writable for every sort of world, at any age, and must leave the world alone.
import { holesOr } from '../scripts/setup';
import { expect, test } from 'vitest';
import { bible } from '../src/game/bible';
import { createWorld } from '../src/sim/create';
import { ready } from '../src/sim/earth';
import { step } from '../src/sim/step';
import type { MapConfig } from '../src/sim/terrain';

const small = { w: 96, h: 60, shape: 'continents', land: 0.4 };
const WORLDS: [string, object, number][] = [
  ['a plain world', { seed: 3 }, 400],
  ['a world with magic', { seed: 4, nature: 'magic' }, 500],
  ['a generated world', { seed: 5, nature: 'wild' }, 300],
  ['a story from a book', { seed: 1, w: 160, h: 100, fiction: 'middle-earth' }, 5],
  ['a story among real peoples', { seed: 1, w: 160, h: 100, fiction: 'omniscient' }, 25],
  ['our own past', { seed: 1, w: 196, h: 98, shape: 'earth', real: true }, 200],
];
for (const [name, cfg, years] of WORLDS) {
  test(`the guide can be written for ${name}`, { timeout: 90000 }, async () => {
    const all = { ...small, ...cfg } as MapConfig;
    await ready(all);
    const w = createWorld(all);
    const empty = bible(w);
    for (let k = 0; k < years; k++) step(w);
    const dice = w.rng;
    const text = bible(w);
    expect(w.rng).toBe(dice);
    for (const t of [empty, text])
      {expect(t).not.toMatch(holesOr(String.raw`\[object`, String.raw`\[\[`, String.raw`\*\*\*\*`));}
    expect(text).toContain('## Realms');
    expect(text.length).toBeGreaterThan(3000);
  });
}
