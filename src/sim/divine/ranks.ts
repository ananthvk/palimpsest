// Gods are not all of one rank. Each step asks for more people, more years and more authorities, and gives more strength.
// A god that loses what a step stands on comes down again. To change how heaven is ordered, change the table.
import { ev, fresh } from '../core';
import type { God, Pan } from '../pantheon';
import { packOf } from '../fiction';
import { num } from '../rules';
import type { World } from '../types';
import { tell, type Told } from './cult';

export interface Rank {
  name: string;
  /** Share of all people who pray to it, years since it woke, authorities it holds. */
  share: number;
  years: number;
  auth: number;
  /** What it is worth against another god. */ might: number;
  /** Told when a god arrives there. */ up: (n: string) => string[];
}
export const RANKS: Rank[] = [
  { name: 'new god', share: 0, years: 0, auth: 0, might: 1, up: () => [''] },
  {
    name: 'settled god',
    share: 0.04,
    years: 60,
    auth: 1,
    might: 1.3,
    up: n => [
      `${n} stops answering every prayer. The priests explain that this is what a settled god is like`,
      `There are grandparents now who prayed to ${n} as children. It has begun to take that for granted`,
      `The followers of ${n} stop arguing about whether it exists and begin to argue about the hymns`,
      `${n} is late for a miracle for the first time, and nobody leaves. It is a settled god`,
    ],
  },
  {
    name: 'high god',
    share: 0.12,
    years: 180,
    auth: 2,
    might: 1.8,
    up: n => [
      `${n} is a high god now. Where its name is said aloud indoors, the lamps burn straight up`,
      `Lesser gods have begun to step aside when ${n} comes by. The priests call it a high god`,
      `${n} is a high god from today. Dogs know it before the priests do`,
    ],
  },
  {
    name: 'true god',
    share: 0.27,
    years: 420,
    auth: 3,
    might: 2.8,
    up: n => [
      `${n} has become a true god. It no longer needs a place, a face or a reason. Every other god felt it, and sat down`,
      `For one breath everybody alive thinks of ${n}, whether they have heard of it or not. It is a true god now`,
    ],
  },
];
export const rankOf = (g: God): Rank => RANKS[g.rank ?? 0];
export const might = (g: God) => rankOf(g).might;
/** What stands between a god and the next step, for its page. */
export const nextRank = (g: God) => RANKS[(g.rank ?? 0) + 1];

/** What a step is called in this world. */
export const rankName = (w: World, step: number): string => packOf(w.cfg)?.ranks?.[step] ?? RANKS[step].name;

export function rankGods(w: World, pan: Pan) {
  // Where stories make a god, they decide its step as well. See fiction/stream.ts.
  if (w.fiction?.stream) return;
  const ease = num(w, 'godhood.climb');
  for (const g of pan.gods) {
    if (g.fell) continue;
    const now = g.rank ?? 0;
    const next = RANKS[now + 1];
    const age = w.year - (g.born ?? 0);
    const tale = g as { tale: Told[] };
    tale.tale ??= [];
    if (
      next &&
      ease > 0 &&
      g.share * ease >= next.share &&
      age * ease >= next.years &&
      (g.auth?.length ?? 0) >= next.auth
    ) {
      g.rank = now + 1;
      const line = packOf(w.cfg)?.ranks
        ? `More people pray to ${g.name} than ever before. The priests say ${rankName(w, now + 1)} now, and expect to be asked about it`
        : fresh(w, next.up(g.name));
      tell(tale, w.year, line);
      ev(w, 'god', now + 1 > 2 ? 3 : now + 1 > 1 ? 2 : 1, line, -1);
    } else if (now && g.share * ease < RANKS[now].share * 0.4) {
      g.rank = now - 1;
      const line = `Fewer people pray to ${g.name}, and it is a ${rankName(w, now - 1)} again`;
      tell(tale, w.year, line);
      ev(w, 'god', now > 1 ? 2 : 0, line, -1);
    }
  }
}
