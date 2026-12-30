// What is used against you can be understood. A side that is hurt by something it cannot make picks up the pieces, and
// sometimes there is somebody at home who can put them together again.
import { chance, pick } from './rng';
import { P, ev, fresh, learn } from './core';
import { TECHS, TK, canLearn, has, type Tech } from './tech';
import type { Polity, World } from './types';

const CAPTURE = {
  /** Chance in a war's end that the beaten side has worked something out. The winner learns less, having less reason to. */
  beaten: 0.5,
  winner: 0.22,
};
/** Crafts of war, and the ones that carry war further. */
const OF_WAR = TECHS.filter(t => t.mil || t.def || t.sail || t.key === 'railways' || t.key === 'radio');

/** What one realm fights with that another cannot make, but has everything it needs to understand. */
function gap(mine: Polity, theirs: Polity): Tech[] {
  return OF_WAR.filter(
    t => has(theirs.k0, theirs.k1, t.id) && !has(mine.k0, mine.k1, t.id) && canLearn(mine.k0, mine.k1, t.id),
  );
}
/** After a war, each side may have learned something from what the other brought. */
export function takeApart(w: World, side: Polity, foe: Polity, won: boolean) {
  if (side.died) return;
  const l = gap(side, foe);
  if (!l.length || !chance(w, won ? CAPTURE.winner : CAPTURE.beaten)) return;
  const t = pick(w, l);
  learn(w, side.cap, t.id);
  const what = t.name.toLowerCase();
  const lines = [
    `${P(side)} learns ${what} the hard way, from ${P(foe)}, by being on the wrong end of it`,
    `A smith in ${P(side)} is given what was left on the field and a locked room. A year later ${P(side)} has ${what} of its own, and ${P(foe)} is not told`,
    `A prisoner from ${P(foe)} is fed well and asked about ${what}. ${P(side)} takes notes`,
  ];
  if (has(side.k0, side.k1, TK.science)) {
    lines.push(
      `${P(side)} takes a captured machine from ${P(foe)} apart, draws every piece, and puts it together again. Two pieces are left over. That is how ${what} comes to it`,
    );
  }
  ev(w, 'tech', side.cells > 90 || t.era > 5 ? 2 : 1, fresh(w, lines), side.cap);
}
