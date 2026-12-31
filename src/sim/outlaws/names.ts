// What people who live outside the law are called by those who run from them. A byname comes from what somebody did
// before, from a beast of that country, from a thing that is missing or doubled, or from a habit.
import { earthBeasts } from '../life';
import { nearTown } from '../land';
import { chance, pick, wpick } from '../rng';
import { look, open, WORKERS } from '../trades';
import type { World } from '../types';

const PARTS = ['Finger', 'Tooth', 'Ear', 'Eye', 'Thumb', 'Knee'];
const THINGS = ['Coat', 'Boot', 'Hat', 'Knife', 'Lamp', 'Glove', 'Spoon', 'Bell', 'Key', 'Shirt'];
const COUNT = ['Two', 'Three', 'Four', 'Seven', 'Nine'];
const SORT = ['Left', 'Wet', 'Old', 'Cold', 'Late', 'Half', 'Borrowed', 'Quiet', 'Slow', 'Clean', 'Lost'];
const KIN = ['Aunt', 'Uncle', 'Widow', 'Orphan', 'Godmother', 'Cousin', 'Bride', 'Saint', 'Judge', 'Guest'];
const big = (s: string) => s.replace(/(^| )\p{Ll}/gu, x => x.toUpperCase());

export function byname(w: World, cell: number): string {
  const way = wpick(w, [0, 1, 2, 3, 4, 5], k => [3, 2, 2, 2, 2, 1][k])!;
  if (way === 0) {
    const town = nearTown(w, cell);
    if (town) return `the ${big(pick(w, open(WORKERS, look(w, town)))[0])}`;
  }
  if (way <= 1) {
    const all = (w.m.nat?.beasts ?? earthBeasts()).filter(b => !b.died && b.biomes.includes(w.m.biome[cell]));
    if (all.length) return `the ${big(pick(w, all).name)}`;
  }
  if (way === 2) return `${pick(w, COUNT)} ${pick(w, chance(w, 0.5) ? PARTS : THINGS)}s`.replace('Tooths', 'Teeth').replace('Knifes', 'Knives');
  if (way === 3) return `${pick(w, SORT)} ${pick(w, chance(w, 0.3) ? PARTS : THINGS)}`;
  if (way === 4) return `the ${chance(w, 0.4) ? `${pick(w, SORT)} ` : ''}${pick(w, KIN)}`;
  return `No ${pick(w, THINGS)}`;
}
