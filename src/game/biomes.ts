// What each kind of country is like, in a sentence. In the order of `B` in sim/kinds.ts. It must hold on every world, so it
// speaks of cold, water and cover, and never of a plant or an animal by name.
import { BIOMES } from '../sim/kinds';
import type { StaticMap } from '../sim/terrain';

const SAYS = [
  'Deep salt water',
  'Shallow water over the shelf, where most of the fish are',
  'Ice all year round. Nothing grows and nobody ploughs',
  'Frozen ground under a thin skin of green. It thaws for a few weeks, mostly into mud',
  'Dark woods with long winters. The soil is poor and the summers are short',
  'Woods that lose their leaves. Once somebody has cut them down, it is good farmland',
  'Open land with enough rain. Deep soil and easy walking, for armies too',
  'Dry open land. Too little rain for most fields, plenty for herds',
  'Almost no rain. People live where water comes from somewhere else',
  'Warm grassland with a few trees. Good for herds',
  'Hot, wet and thick with trees. Everything grows here, fevers too',
  'High and steep. Hard to farm, hard to cross and hard to conquer',
  'More water than land. Slow to cross, and rich soil for whoever drains it',
  'Low woods and scrub that put up with drought. Mild enough to live in all year',
];
export interface Country {
  name: string;
  says: string;
  /** How much of all land is like this, 0 to 1. */ share: number;
}
/** The kind of country a province is. */
export function countryAt(m: StaticMap, cell: number): Country {
  const kind = m.biome[cell];
  let same = 0;
  for (const i of m.landCells) if (m.biome[i] === kind) same++;
  return { name: BIOMES[kind], says: SAYS[kind], share: same / m.landCells.length };
}
