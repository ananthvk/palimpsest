// Does it pay to let the strain out on people for ever? One god of a world is played three ways from the same year on.
// npx tsx scripts/vents.ts <first seed> <last seed> [years] [nature]
import { createWorld } from '../src/sim/create';
import { letGo, raiseLesser, vent, worst } from '../src/sim/divine/strain';
import type { NatureKind } from '../src/sim/nature';
import type { God, Pan } from '../src/sim/pantheon';
import { freeze, thaw } from '../src/sim/snapshot';
import { step } from '../src/sim/step';
import { buildMap } from '../src/sim/terrain';
import type { World } from '../src/sim/types';

type Way = (w: World, pan: Pan, g: God) => void;
const WAYS: Record<string, Way> = {
  nothing: () => {},
  'vents for ever': (w, pan, g) => {
    if ((g.strain ?? 0) > 0.6) vent(w, pan, g);
  },
  'vents once, in need': (w, pan, g) => {
    if ((g.strain ?? 0) > 0.85 && !(g.dread ?? 0)) vent(w, pan, g);
  },
  balanced: (w, pan, g) => {
    const x = worst(g);
    if ((g.strain ?? 0) < 0.5 || !x || (g.auth?.length ?? 0) < 2) return;
    const k = g.auth![0].k === x.a ? x.b : x.a;
    if (g.share > 0.3) raiseLesser(w, pan, g, k);
    else letGo(w, pan, g, k);
  },
};
const [from, to, years] = [+(process.argv[2] ?? 1), +(process.argv[3] ?? 3), +(process.argv[4] ?? 500)];
const nature = (process.argv[5] ?? 'magic') as NatureKind;
const sum: Record<string, number[]> = {};
for (let seed = from; seed <= to; seed++) {
  const cfg = { seed, shape: 'continents' as const, w: 96, h: 60, land: 0.38, nature };
  const map = buildMap(cfg);
  const start = createWorld(cfg, map);
  const largest = () =>
    start.pan?.gods.filter(g => !g.fell && (g.auth?.length ?? 0) > 1).sort((a, b) => b.share - a.share)[0];
  while (start.year < 1200 && !(start.year > 600 && (largest()?.strain ?? 0) > 0.2)) {
    step(start);
    start.out.length = 0;
  }
  const id = largest()?.id;
  if (!id) continue;
  const kept = freeze(start);
  for (const [name, way] of Object.entries(WAYS)) {
    const w = thaw(kept, map);
    const pan = w.pan!;
    pan.you = id;
    const g = pan.gods.find(x => x.id === id)!;
    let held = 0;
    for (let y = 0; y < years; y++) {
      step(w);
      w.out.length = 0;
      // A player spends points. Here they only go away, for every way alike.
      g.power = Math.min(g.power, 14);
      if (!g.fell) way(w, pan, g);
      held += g.fell ? 0 : g.share;
    }
    (sum[name] ??= []).push((100 * held) / years);
  }
}
for (const [name, v] of Object.entries(sum)) {
  console.log(
    `${name}: holds ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)}% of all souls on average (${v.map(x => x.toFixed(0)).join(' ')})`,
  );
}
