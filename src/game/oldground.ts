// What a place was long before anybody lived there, and what that left under it. Read off the same walk through deep time
// that put the coal and the oil where they are. The real Earth is left out: its past is known better than ours.
import type { Bed } from '../sim/oldworld';
import { oldWorld } from '../sim/oldworld';
import { deep } from '../sim/seams';
import { hash } from '../sim/rng';
import { R, RESOURCES } from '../sim/kinds';
import type { StaticMap } from '../sim/terrain';

/** Less than this under a place is not worth a sentence. */
const LEAST = 0.4;
const goodOf = (m: StaticMap, r: R) => (m.nat?.goods ?? RESOURCES)[r].toLowerCase();
const depth = (cover: number) =>
  cover < 0.5 ? 'just under the grass' : cover < 1.2 ? 'under a hill’s worth of mud' : 'under a great deal of stone';
/** Whose bones they are. Only in worlds where something large has died out. */
function whose(m: StaticMap, i: number): string {
  const gone = (m.nat?.beasts ?? []).filter(b => b.died).sort((a, b) => b.size - a.size);
  const big = gone.slice(0, 12);
  return big.length ? big[hash(m.cfg.seed, m.mass[i], 77) % big.length].name : '';
}
/** One or two sentences about the deep past of a place, or nothing where nothing in particular happened. */
export function oldGround(m: StaticMap, i: number, lies: number): string {
  if (m.cfg.shape === 'earth' || !m.land[i]) return '';
  const { coal, oil, graves } = oldWorld(m);
  const most: [R, Bed] = lies === R.Coal ? [R.Coal, coal] : lies === R.Oil || oil.much[i] > coal.much[i] ? [R.Oil, oil] : [R.Coal, coal];
  const [r, bed] = most;
  if (bed.much[i] < (lies === r ? 0.001 : LEAST)) return '';
  const when = `${Math.max(1, Math.round(bed.age[i] / 10)) * 10} million years`;
  const good = goodOf(m, r);
  const under = deep(m)[i];
  const worth = lies === r || (under & 31) === r;
  if (r === R.Oil && graves?.[i]) {
    const beast = whose(m, i);
    return `${beast ? `The ${beast} came here to die` : 'Great beasts came here to die'}, for ages, until about ${when} before the first village. What is left of them lies ${depth(bed.cover[i])}, and is called ${good}.`;
  }
  const was =
    r === R.Oil
      ? `About ${when} before the first village this was the floor of a warm, shallow sea. Its smallest creatures sank by the million, and the mud closed over them.`
      : `About ${when} before the first village this was a wet forest at the edge of the sea. The trees fell into the swamp, and the sea came back over them.`;
  return `${was} ${worth ? `What is left lies ${depth(bed.cover[i])}, and is ${good}.` : `It left some ${good} behind, too little to dig for.`}`;
}
