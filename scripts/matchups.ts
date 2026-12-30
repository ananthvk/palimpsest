// Which authority beats which, as a list, and whether any stands above the rest. npx tsx scripts/matchups.ts [seed]
// With a seed it shows a world made from nothing, which has authorities and facts of its own.
import { authority, type AuthKey } from '../src/sim/divine/authority';
import { PLAIN, edge, pull } from '../src/sim/divine/nature';
import { allHere, factsOf } from '../src/sim/divine/matchup';
import type { World } from '../src/sim/types';

const seed = process.argv[2];
const w = { cfg: { seed: +(seed ?? 1), nature: seed ? 'wild' : undefined } } as unknown as World;
const facts = factsOf(w);
const keys = allHere(w);
const name = (k: AuthKey) => authority(k).name;
let strong = 0;
const nets: number[] = [];
for (const a of keys) {
  const by = (f: (b: AuthKey) => boolean) => keys.filter(b => b !== a && f(b));
  const e = (b: AuthKey) => edge(authority(a).nature, authority(b).nature, facts);
  const beats = by(b => e(b) > PLAIN);
  const loses = by(b => e(b) < -PLAIN);
  const apart = by(b => pull(authority(a).nature, authority(b).nature) > 0.6);
  strong += beats.length;
  nets.push(beats.length - loses.length);
  console.log(
    `${name(a)} (${beats.length - loses.length}) beats ${beats.map(name).join(', ')}; loses to ${loses.map(name).join(', ')}; cannot stand ${apart.map(name).join(', ')}`,
  );
}
console.log(
  `${keys.length} authorities. In ${Math.round((200 * strong) / (keys.length * (keys.length - 1)))} of 100 pairs one is plainly stronger. The best beats ${Math.max(...nets)} more than beat it, the worst ${-Math.min(...nets)} fewer.`,
);
