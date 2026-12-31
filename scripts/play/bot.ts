// A player made of a few rules of thumb, for measuring the Pantheon. `passive` only watches. `kind` answers prayers.
// `smart` looks for the best blow every third year. `smart+` does both. `random` throws miracles about.
import { index } from '../../src/sim/core';
import { reply } from '../../src/sim/pacts';
import { miracle, panCost, plan } from '../../src/sim/pantheon';
import { PW } from '../../src/sim/powers';
import type { World } from '../../src/sim/types';

export type Bot = 'passive' | 'random' | 'smart' | 'kind' | 'smart+';
/** What a plan is worth to somebody who plays for souls. */
const WORTH: Record<string, number> = { convert: 9, prophet: 8, anoint: 7, schism: 6, hatred: 5, settle: 3 };
type Plan = NonNullable<ReturnType<typeof plan>>;
const worth = (q: Plan) => WORTH[q[1]] ?? 1;

/** One year of play. Gives back how many miracles were worked. */
export function playYear(w: World, bot: Bot): number {
  const pan = w.pan!;
  const g = pan.gods[0];
  let casts = 0;
  const answers = bot === 'kind' || bot === 'smart+';
  if (answers && pan.offer) {
    const o = pan.offer;
    reply(w, o.g * 2 + ((o.kind === 'threat' || o.kind === 'bribe') && g.power < 12 ? 0 : 1));
  }
  if (answers) {
    for (const q of [...pan.prayers!]) {
      const k = q.want.find(x => g.power >= panCost(w, 1, x, q.c, q.pol || undefined));
      if (k && !miracle(w, 1, k, q.c, PW[k].target === 'realm' ? q.pol : undefined)) casts++;
    }
  }
  if (bot === 'passive' || bot === 'kind' || w.year % 3) return casts;
  index(w);
  let best: Plan | null = plan(w, g) ?? null;
  if (bot !== 'random') {
    for (let k = 0; k < 6; k++) {
      const q = plan(w, g);
      if (q && (!best || worth(q) > worth(best))) best = q;
    }
    // A cheap blow is not worth it while the power for a good one is not there yet.
    if (best && worth(best) < 5 && g.power < 25) best = null;
  }
  if (best && g.power >= panCost(w, 1, best[1], best[2], best[3]) && !miracle(w, 1, best[1], best[2], best[3], best[4])) casts++;
  return casts;
}
