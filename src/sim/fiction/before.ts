// What a world of fiction did before its first day. Its realms are old, so they already have coins, law books, calendars,
// banners, furnaces, schools and drains. The usual laws make those, over some years that nobody counts, and then the first
// day comes. Without this, a realm of three thousand years would build the first granary anywhere in its second spring.
import { banners } from '../banners';
import { building } from '../building';
import { economy } from '../economy';
import { heavens } from '../heavens';
import { herbs } from '../herbs';
import { openLetters } from '../letters';
import { learning } from '../learning';
import { metals } from '../metals';
import { statutes, TURNS } from '../statutes';
import { civics } from '../town';
import { BUILDINGS } from '../town/buildings';
import { WAYS } from '../tactics';
import { waste } from '../waste';
import type { World } from '../types';
import { under } from '../rules';

/** How many years the old habits had to form. */
const YEARS = 80;
/** The age in which nobody argues about the sun any more. */
const STEAM = 5;

/** Marks what follows from the crafts a world begins with, so that nobody is praised for the first well in an age of steam. */
function taken(w: World) {
  const now = w.year;
  // What these peoples can build stands somewhere already, also where the eighty years did not get to it.
  for (const [key, q] of Object.entries(BUILDINGS)) {
    if (!q.tech || w.firsts[q.tech]) w.firsts[`built ${key}`] ||= now || 1;
  }
  for (const [key, q] of Object.entries(WAYS)) if (!q.tech || w.firsts[q.tech]) w.firsts[`way ${key}`] ||= now || 1;
  if (w.firsts.masonry) w.firsts.banner ||= now || 1;
  // A printing press has carried every opinion on law there is.
  if (w.firsts.printing) for (const turn of TURNS) w.firsts[`law.${turn}`] ||= now || 1;
  // From steam on, everybody has been to a school that says what goes round what.
  if ((w.cfg.age?.from ?? 0) >= STEAM) {
    w.firsts.sun = now || 1;
    for (const c of w.cultures) if (c?.stars) c.stars.sun = now || 1;
  }
}
export function before(w: World) {
  if (!w.fiction) {
    if (w.cfg.age?.from !== undefined || w.cfg.age?.road) {
      taken(w);
      if (w.firsts.writing) openLetters(w);
      w.out.length = 0;
    }
    return;
  }
  const now = w.year;
  for (let y = now - YEARS; y < now; y++) {
    w.year = y;
    under(w, 'economy', economy);
    under(w, 'statutes', statutes);
    under(w, 'heavens', heavens);
    under(w, 'civics', civics);
    under(w, 'waste', waste);
    under(w, 'learning', learning);
    under(w, 'metals', metals);
    under(w, 'building', building);
    under(w, 'banners', banners);
    under(w, 'herbs', herbs);
  }
  w.year = now;
  taken(w);
  // Nobody was there to see it.
  w.out.length = 0;
}
