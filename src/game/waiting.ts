// What a god can have been, and is not to be had yet in this world: what must happen first. Each line says what the law in
// `sim/divine/cult.ts` asks for, so change the two together.
import { seats, type Seat } from '../sim/divine/ascend';
import { THING_KEYS } from '../sim/divine/things';
import type { World } from '../sim/types';

export interface WaitD {
  what: string;
  needs: string;
}
interface Way extends WaitD {
  has: (s: Seat) => boolean;
  /** Left out where the world can never have it. */ possible?: (w: World) => boolean;
}
const is = (was: Seat['was']) => (s: Seat) => s.was === was;
const WAYS: Way[] = [
  { what: 'A voice', needs: 'A people must have settled a valley or two, so that somebody is there to hear it', has: is('voice') },
  {
    what: 'A river, a storm, a tree, the moon',
    needs: 'People must live beside a thing long enough to give it a name and leave it bread',
    has: s => (THING_KEYS as string[]).includes(s.was),
  },
  { what: 'A hero', needs: 'A ruler must win three wars, and live long enough to be touched for luck', has: is('hero') },
  { what: 'A dead ruler', needs: 'Somebody much loved must die on the throne', has: is('mortal') },
  {
    what: 'A great beast',
    needs: 'A beast must hold its lair for 25 years, with people near enough to lower their voices',
    has: is('beast'),
    possible: w => !!w.lairs?.length,
  },
  { what: 'A disaster', needs: 'Something must kill many thousands at once, and people must ask who did it', has: is('woe') },
  { what: 'A dead city', needs: 'A large town must have been empty for 80 years, with shepherds near the walls', has: is('city') },
  { what: 'The silent god of a faith', needs: 'A faith must grow large, and pray for 60 years to somebody who does not answer', has: is('faith') },
  { what: 'A holy plant', needs: 'Priests must have prayed with the same plant for 60 years', has: is('plant') },
  { what: 'An idea', needs: 'Enough people must want the same thing for long enough', has: is('idea') },
  { what: 'A god that died', needs: 'A god must be forgotten, and leave somebody who does not accept it', has: is('echo') },
  { what: 'A machine', needs: 'Machines must think, and be trusted with something that matters', has: is('machine') },
];
/** The pasts that nobody can choose today, with what would open them. */
export function waitingPage(w: World): WaitD[] {
  const here = seats(w);
  return WAYS.filter(x => !here.some(x.has) && (x.possible?.(w) ?? true)).map(({ what, needs }) => ({ what, needs }));
}
