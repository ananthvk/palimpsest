// The last hour of the year. The laws run one after the other, and a late one can undo what an early one took for granted.
// Here the loose ends are tied, so that no world stands from one year to the next with something in it that cannot be.
import { cellsOf, index } from './core';
import { highOf } from './heights';
import { neverGone } from './land';
import { landless, moveCapital } from './realm';
import type { World } from './types';
import { widowed } from './war';

/** Somebody always lives outside the walls. */
const WALLED = 0.97;
/** Ends the wars of the dead, finds a seat for whoever lost theirs, and counts the towns again. */
export function yearEnd(w: World) {
  widowed(w);
  index(w);
  for (const id of [...w.alive]) {
    const p = w.pol[id];
    const land = cellsOf(id);
    if (!land.length) landless(w, p);
    else if (w.own[p.cap] !== id) moveCapital(w, p, Int32Array.from(land));
  }
  // Somebody may have lost their last field just now, in the middle of a war.
  widowed(w);
  // The heads were counted early in the year. Whoever was counted out may have won a valley back since.
  for (const i of w.m.landCells) {
    const people = w.cultures[w.cul[i]];
    const faith = w.religions[w.rel[i]];
    if (people?.died) neverGone(w, people);
    if (faith?.died) faith.died = 0;
  }
  // Nobody trades with a town that died this year.
  w.routes = w.routes.filter(r => !w.cities[r.a].dead && !w.cities[r.b].dead);
  for (const c of w.cities) if (c && !c.dead && !highOf(c)) c.pop = Math.min(c.pop, w.pop[c.cell] * WALLED);
}
