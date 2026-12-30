// The plants, animals and metals of a world, made when first asked for in a plain one.
import { natureOf, type Nature } from '../sim/nature';
import type { StaticMap } from '../sim/terrain';

export const nature = (m: StaticMap): Nature => m.nat ?? natureOf(m.cfg, m);
