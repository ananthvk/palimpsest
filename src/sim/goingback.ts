// A second try. The player lets a dead ruler open their eyes on the first day of the reign, with everything that is going
// to happen already in their head. The history before that day stays as it is. What follows is written again, by somebody
// who has read it. The engine turns the world back first, and then this happens to it.
import { DIED } from './words/endings';
import { P, ev } from './core';
import { clamp } from './dmath';
import { hash } from './rng';
import type { Polity, World } from './types';

const LEARNED = { mart: 0.14, stew: 0.18, dipl: 0.14, amb: 0.2 };
/** `ends` is the year the first try ended, and `how` is what the chronicle said about it. */
export function goBack(w: World, pol: number, ends: number, how: string): string {
  const p = w.pol[pol];
  if (!p || p.died || p.ruler.beast !== undefined || p.ruler.mind) return 'There is nobody there to wake up.';
  if (ends <= w.year) return 'That day has not come yet.';
  const r = p.ruler;
  r.mart = clamp(r.mart + LEARNED.mart);
  r.stew = clamp(r.stew + LEARNED.stew);
  r.dipl = clamp(r.dipl + LEARNED.dipl);
  r.amb = clamp(r.amb + LEARNED.amb);
  r.again = { to: ends, how: how.replace(/[[\]|]/g, '').slice(0, 80) };
  // From here on nothing falls the way it fell.
  w.rng = hash(w.rng, pol, ends) | 0;
  ev(
    w,
    'ruler',
    2,
    `${r.name} of ${P(p)} wakes up on the first morning of the reign and counts all ten fingers. ${r.name} has done this before, until ${ends}, and the chronicle said: ${r.again.how}. ${first(r.again.how)}`,
    p.cap,
  );
  return '';
}
const first = (how: string) =>
  DIED.poison.test(how)
    ? 'The cook is let go before breakfast'
    : DIED.murder.test(how)
      ? 'By noon three people have been sent abroad, with a pension, and do not know why'
      : DIED.battle.test(how)
        ? 'The first order is for better helmets'
        : DIED.horse.test(how)
          ? 'The horse is given to a friend of the family who is not liked'
          : DIED.drowned.test(how)
            ? 'The first order is for a bridge'
            : 'The first order is to bring every map there is';
/** They know the day. Nothing that only comes by chance will find them before it. */
export const spared = (w: World, p: Polity) => !!p.ruler.again && w.year < p.ruler.again.to;
/** The day they died last time, seen from the other side. */
export function secondTries(w: World) {
  for (const id of w.alive) {
    const p = w.pol[id];
    const a = p.ruler.again;
    if (!a || w.year < a.to) continue;
    delete p.ruler.again;
    ev(
      w,
      'ruler',
      2,
      `This is the year in which ${p.ruler.name} of ${P(p)} died the last time. The day comes, and nothing happens. ${p.ruler.name} goes for a walk without a coat. From here on nobody knows anything`,
      p.cap,
    );
  }
}
