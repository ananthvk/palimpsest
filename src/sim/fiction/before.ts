// What a world of fiction did before its first day. Its realms are old, so they already have coins, law books and
// calendars. The usual laws make those, over some years that nobody counts, and then the first day comes.
import { economy } from '../economy';
import { heavens } from '../heavens';
import { statutes } from '../statutes';
import type { World } from '../types';
import { under } from '../rules';

/** How many years the old habits had to form. */
const YEARS = 80;

export function before(w: World) {
  if (!w.fiction) return;
  const now = w.year;
  for (let y = now - YEARS; y < now; y++) {
    w.year = y;
    under(w, 'economy', economy);
    under(w, 'statutes', statutes);
    under(w, 'heavens', heavens);
  }
  w.year = now;
  // Nobody was there to see it.
  w.out.length = 0;
}
