// The page about a world of fiction: what the pack says about it, and what its own laws have to report today.
import { movesOf } from '../sim/fiction/hand';
import type { Move } from '../sim/fiction/moves';
import { packOf } from '../sim/fiction';
import type { Page } from '../sim/fiction/page';
import { pathsPage } from '../sim/fiction/paths';
import { streamPage } from '../sim/fiction/stream';
import { shadowPage } from '../sim/fiction/shadow';
import type { World } from '../sim/types';

export interface FictionD {
  name: string;
  from: string;
  note: string;
  today: string;
  /** What a player can do that only makes sense here. */ moves: Omit<Move, 'does'>[];
  /** Laws at work here, with their state. */ laws: Page[];
  /** What was true before the first year. */ lore: Page[];
}
export function fictionPage(w: World): FictionD | null {
  const pack = packOf(w.cfg);
  if (!pack) return null;
  const { about, calendar } = pack;
  const realms = pack.realms.map(r => [r.name, `${r.how}. Its seat is ${r.seat.name}`] as [string, string]);
  const peoples = pack.peoples.map(
    p => [p.name, p.rites ? `${p.rites}, for ${p.god}` : ''] as [string, string],
  );
  return {
    name: about.name,
    from: about.from,
    note: about.note,
    today: `${calendar.era} ${calendar.first + w.year}`,
    moves: movesOf(w).map(({ key, name, says, picks, ask }) => ({ key, name, says, picks, ask })),
    laws: [...shadowPage(w), ...pathsPage(w), ...streamPage(w)],
    lore: [
      ...about.pages.map(p => ({ name: p.name, rows: p.rows.map(([a, b]) => [a, b] as [string, string]) })),
      { name: 'Realms on the first day', rows: realms },
      ...(pack.kinds ? [{ name: 'Peoples and what they keep', rows: peoples }] : []),
    ],
  };
}
