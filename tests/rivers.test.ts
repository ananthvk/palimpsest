// Rivers move, bridges stand where they can stand, and a world that is woken again has the same rivers as before.
import { MAPS, HOLES_IN_TELLING } from '../scripts/setup';
import { expect, test } from 'vitest';
import { bridgeSites, canalSites, waysAt } from '../src/game/crossings';
import { waterNames, waterPage } from '../src/game/waters';
import { createWorld } from '../src/sim/create';
import { untouched } from '../src/sim/dig';
import { bridgeKind } from '../src/sim/rivers/bridge-kinds';
import { RIVER } from '../src/sim/rivers/water';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import { waters } from '../src/sim/waters';

test('rivers, bridges and canals keep to the land they are on', () => {
  const w = createWorld({ seed: 4, ...MAPS.small });
  // Much mud and wild water, so that a short history has everything in it.
  w.rules = { 'rivers.mud': 4, 'rivers.wild': 8, 'bridges.eager': 3 };
  for (let y = 0; y < 700; y++) step(w);
  const m = w.m;
  const first = untouched(m);

  expect(w.courses?.length).toBeGreaterThan(0);
  expect(m).not.toBe(first);
  // Water never runs in a ring, and none of it is lost on the way.
  for (const from of m.landCells) {
    let at = from;
    for (let k = 0; at >= 0 && m.land[at]; k++) {
      expect(k).toBeLessThan(m.n);
      if (k >= m.n) return;
      at = m.down[at];
    }
  }
  // The rivers that stayed where they were keep their number, and so their name and page.
  const [was, now] = [waters(first), waters(m)];
  const same = now.filter(q => q.kind === 'river' && was[q.id]?.cells.some(i => q.cells.includes(i)));
  expect(same.length).toBeGreaterThan(now.filter(q => q.kind === 'river').length * 0.7);

  const bridges = Object.values(w.bridges ?? {});
  expect(bridges.length).toBeGreaterThan(3);
  for (const b of bridges) {
    expect(m.land[b.cell]).toBe(1);
    if (!b.fell) expect(m.flux[b.cell]).toBeGreaterThanOrEqual(RIVER.ford);
    expect(bridgeKind(b.kind).name).toBeTruthy();
  }
  const said = [
    ...[...bridgeSites(w), ...canalSites(w)].flatMap(s => [s.name, ...s.lines]),
    ...Array.from(m.landCells).flatMap(i => waysAt(w, i)),
    ...waterNames(w).map(n => JSON.stringify(waterPage(w, n.id)!.facts)),
  ];
  for (const s of said) expect(s).not.toMatch(HOLES_IN_TELLING);

  // Woken from the first map, with the rivers in their old beds, it finds its own rivers and goes on in the same way.
  const again = thaw(freeze(w), first);
  expect(Array.from(again.m.down)).toEqual(Array.from(m.down));
  for (const x of [w, again]) for (let y = 0; y < 60; y++) step(x);
  expect(again.pop).toEqual(w.pop);
  expect(again.rng).toBe(w.rng);
  expect(again.courses).toEqual(w.courses);
  expect(again.bridges).toEqual(w.bridges);
});
