// Calls that go against the order of the files: realms start wars and ask the court, both of which are built on realms.
// Whoever can answer fills these in when the program loads. This file imports nothing that runs, so it is always ready.
import type { Polity, Ruler, World } from './types';

export const hooks = {
  /** Ends a reign. See realm.ts. */ life: (_w: World, _p: Polity, _how: string) => {},
  war: (_w: World, _a: Polity, _b: Polity, _why: string) => {},
  /** Who takes an empty throne, or wins the next vote. Filled in by the court. */
  heir: (_w: World, _p: Polity): Ruler | null => null,
  /** Crowns the next of the family and settles it among them. Nothing when there is none of the blood, or no family is known. */
  next: (_w: World, _p: Polity, _old: Ruler): Ruler | null => null,
  /** Who leads the land `g` out of `p` into the new realm `n`. */
  lead: (_w: World, _p: Polity, _n: Polity, _g: number[]) => {},
};

/** A new faith asks heaven whose it is. Filled in by the pantheon. */
export const hook = { claim: (_w: World, _id: number, _p: number[], _how: string) => {} };
