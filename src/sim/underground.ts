// What people in a world of spells call the things that lie deep. Nobody there has heard of petroleum. Somebody dug a
// well, something black came up, and a name was needed by evening. The name comes from what it looked like and from what
// people thought it was, and what is said about it follows from the name.
import { R } from './kinds';
import type { Matter } from './life';
import { pick, rint, type HasRng } from './rng';

interface Deep {
  /** What it is seen to be. */ looks: string[];
  /** Whose it is thought to be, and what of theirs. */ whose: string[];
  part: string[];
  /** The plain word, for peoples without imagination. */ thing: string[];
  does: string[];
}
const DEEP: Partial<Record<R, Deep>> = {
  [R.Oil]: {
    looks: ['black', 'slow', 'night', 'bitter', 'burning', 'deep', 'thick', 'old'],
    whose: ['giant', 'wyrm', 'earth', 'titan', 'mountain', 'devil', 'king under the hill', 'leviathan'],
    part: ['blood', 'tears', 'milk', 'sweat', 'spit', 'bile'],
    thing: ['pitch', 'milk', 'wine', 'water', 'honey', 'tar'],
    does: ['Burns on top of water', 'Will not wash off, and will not go out', 'One bucket of it lights a street'],
  },
  [R.Heavy]: {
    looks: ['grave', 'sick', 'warm', 'widow', 'weeping', 'witch', 'silent', 'bone'],
    whose: ['basilisk', 'dead god', 'lich', 'plague', 'last king', 'demon', 'hag'],
    part: ['heart', 'tooth', 'eye', 'finger', 'coal', 'egg'],
    thing: ['stone', 'lead', 'ore', 'glass', 'iron', 'salt'],
    does: ['Warm to the touch in every season', 'Miners who carry it lose their hair, then their teeth', 'Nothing nests near it'],
  },
  [R.Rare]: {
    looks: ['moon', 'changeling', 'whisper', 'mirror', 'odd', 'fey', 'star', 'sleepless'],
    whose: ['pixie', 'magpie', 'moon', 'dreamer', 'fey queen', 'cricket'],
    part: ['dust', 'ash', 'sand', 'crumbs', 'meal'],
    thing: ['earth', 'dust', 'sand', 'clay', 'ash', 'chalk'],
    does: ['Turns up a pinch at a time', 'Pulls at needles', 'Every pinch of it is a little different from the last'],
  },
};
const up = (s: string) => s[0].toUpperCase() + s.slice(1);

/** The same stuff under the name it has in a world with magic in it. Things everybody knows from the hearth keep theirs. */
export function renamed(q: Matter, g: HasRng): Matter {
  const d = DEEP[q.role as R];
  if (!d) return q;
  const does = pick(g, d.does);
  if (rint(g, 2)) {
    const owner = pick(g, d.whose);
    const part = pick(g, d.part);
    const is = part.endsWith('s') && part !== 'moss' ? 'They are' : 'It is';
    return { ...q, name: up(`${owner}’s ${part}`), ways: [does, `${is} said to be just what the name says, and most people have never asked a ${owner.split(' ').pop()}`] };
  }
  const [looks, thing] = [pick(g, d.looks), pick(g, d.thing)];
  return { ...q, name: up(`${looks}${looks.length + thing.length < 11 ? '' : ' '}${thing}`), ways: [does, 'The name was given by the first who dug it up, in a hurry'] };
}
