// What happens behind closed doors, in the order it happens: houses and parties, then faiths and thrones, then pacts
// between realms, then the spies who carry it all home.
import { index } from './core';
import { courts } from './court';
import { isReal } from './real';
import { clergy } from './clergy';
import { blocs } from './blocs';
import { spies } from './spies';
import type { World } from './types';

export function intrigue(w: World) {
  courts(w);
  index(w);
  if (!isReal(w)) clergy(w);
  blocs(w);
  spies(w);
}
