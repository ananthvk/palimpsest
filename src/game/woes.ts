// What the calamities page and the pages of towns show.
import { woesOf } from '../sim/calamity';
import { logOf } from '../sim/calamity/log';
import type { World } from '../sim/types';

export interface WoesD {
  worst: { y: number; name: string; at: string; cell: number; dead: number }[];
  kinds: { name: string; n: number; own: boolean }[];
  ships: number;
  gone: { beast: number; y: number; why: string }[];
}
export function woesPage(w: World): WoesD {
  const all = woesOf(w);
  const l = logOf(w);
  return {
    worst: [...l.worst]
      .sort((a, b) => b.dead - a.dead)
      .slice(0, 24)
      .map(b => ({ y: b.y, name: all[b.k]?.name ?? b.k, at: b.at, cell: b.c, dead: b.dead })),
    kinds: Object.entries(all)
      .map(([k, c]) => ({ name: c.name, n: l.count[k] ?? 0, own: !!c.only }))
      .sort((a, b) => b.n - a.n),
    ships: l.ships,
    gone: l.gone,
  };
}
/** What a town has built against the next time. */
export function guardsOf(w: World, id: number): { what: string; y: number }[] {
  const all = woesOf(w);
  return Object.entries(w.cities[id]?.guards ?? {}).map(([k, y]) => ({ what: all[k]?.guard ?? '', y }));
}
