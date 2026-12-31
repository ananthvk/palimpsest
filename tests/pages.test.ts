import { HOLES, holesOr } from '../scripts/setup';
import { expect, it } from 'vitest';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { digOf } from '../src/game/dig';
import { pairOf } from '../src/game/pair';
import { pairId } from '../src/game/refs';
import { reasons } from '../src/game/reasons';
import type { Ev } from '../src/sim/types';
import { cfg, map } from './world';

it('reads causes, layers and comparisons off a world without gaps or nonsense', () => {
  const w = createWorld(cfg, map);
  const all: Ev[] = [];
  while (w.year < 700) {
    step(w);
    all.push(...w.out);
    w.out.length = 0;
  }
  const told = all.filter(e => e.why);
  expect(told.length).toBeGreaterThan(50);
  for (const e of told) {
    const sum = e.why!.list.reduce((n, c) => n + c[1], 0);
    expect(sum).toBeGreaterThan(60);
    expect(sum).toBeLessThan(105);
    for (const r of reasons(
      e,
      all,
      id => w.pol[id].name,
      () => true,
    )) {
      expect(r.s).not.toMatch(holesOr(String.raw`\[\[p\d+\|\]\]`));
      expect(r.s.replace(/\[\[[^\]]*\]\]/g, 'X')).not.toMatch(/ {2}/);
      for (const o of r.behind) expect(o.y).toBeLessThanOrEqual(e.y);
    }
  }

  // The ground under every town is cut into layers that follow each other without a gap.
  let dug = 0;
  for (const c of w.cities) {
    const layers = c ? digOf(w, c.id) : null;
    if (!layers) continue;
    dug++;
    layers.forEach((l, k) => {
      expect(l.to).toBeGreaterThanOrEqual(l.from);
      expect(l.thick).toBeGreaterThan(0);
      if (k) expect(l.to).toBe(layers[k - 1].from);
      for (const f of l.finds) expect(f.says).not.toMatch(HOLES);
    });
  }
  expect(dug).toBeGreaterThan(10);
  // Two peoples have a page together, and it never says something of nobody.
  const alive = w.cultures.filter(c => c && !c.died);
  const both = pairOf(w, pairId(alive[0].id, alive[1].id))!;
  expect(both.between.length).toBeGreaterThan(3);
  expect(JSON.stringify(both)).not.toMatch(HOLES);
});
