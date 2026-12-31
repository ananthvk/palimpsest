// Somebody who was not born to it sits down on a throne: a captain, a banker. The realm goes on under a new house.
import type { Person } from './nobles';
import { closeReign, crown, monarchic, newDyn, newRuler, rename } from './realm';
import type { Polity, World } from './types';

/** `how` is what is written down about the end of the old ruler. A republic is one no longer. */
export function enthrone(w: World, p: Polity, who: Person, how: string, legit: number) {
  closeReign(w, p, how);
  const dyn = newDyn(w, who.cul, p.id, who.name);
  const r = newRuler(w, who.cul, dyn, w.year - who.born);
  const { name, fem, born, amb } = who;
  crown(w, p, { ...r, name, fem, born, amb, mart: Math.max(r.mart, who.mart), dyn });
  if (!monarchic(p.gov) && p.gov !== 'theocracy') {
    p.gov = 'kingdom';
    rename(w, p);
  }
  p.legit = legit;
}
