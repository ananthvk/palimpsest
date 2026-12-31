// What the calamities page and the pages of towns show.
import { woesOf } from '../sim/calamity';
import { ACCIDENTS } from '../sim/accidents/kinds';
import { careful } from '../sim/accidents';
import { logOf } from '../sim/calamity/log';
import type { World } from '../sim/types';

export interface WoesD {
  worst: { y: number; name: string; at: string; cell: number; dead: number }[];
  kinds: { name: string; n: number; own: boolean }[];
  accidents: { name: string; n: number }[];
  /** What the peoples have learned from them. */ care: { cul: number; name: string; what: string[] }[];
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
      .map(b => ({
        y: b.y,
        name: all[b.k]?.name ?? ACCIDENTS[b.k]?.name ?? (b.k === 'sunk' ? 'Land that sank' : b.k),
        at: b.at,
        cell: b.c,
        dead: b.dead,
      })),
    kinds: Object.entries(all)
      .map(([k, c]) => ({ name: c.name, n: l.count[k] ?? 0, own: !!c.only }))
      .sort((a, b) => b.n - a.n),
    accidents: Object.entries(ACCIDENTS)
      .map(([k, a]) => ({ name: a.name, n: l.count[k] ?? 0 }))
      .filter(a => a.n)
      .sort((a, b) => b.n - a.n),
    care: w.cultures
      .filter(c => c && !c.died && c.pop > 0)
      .sort((a, b) => b.pop - a.pop)
      .map(c => ({ cul: c.id, name: c.name, what: careful(w, c.id).slice(0, 3) }))
      .filter(c => c.what.length)
      .slice(0, 8),
    ships: l.ships,
    gone: l.gone,
  };
}
/** What a town has built against the next time. */
export function guardsOf(w: World, id: number): { what: string; y: number }[] {
  const all = woesOf(w);
  return Object.entries(w.cities[id]?.guards ?? {}).map(([k, y]) => ({ what: all[k]?.guard ?? '', y }));
}
