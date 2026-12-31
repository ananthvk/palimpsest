// Whether the peoples of a world live on the real Earth today. Then nothing is made up about them: no tales, no traits, no
// customs, no jokes. That holds in "Our own past", and in a world of fiction that is set among real countries.
import { packOf } from '../sim/fiction';
import { isReal } from '../sim/real';
import type { World } from '../sim/types';

export const livingPeoples = (w: Pick<World, 'cfg'>) => isReal(w) || !!packOf(w.cfg)?.living;
/** The pages that make things up about a people. The other invented pages are about gods and faiths. */
export const OF_PEOPLES = new Set(['myth', 'skyPeoples', 'sacred', 'ways', 'peopleNames']);
