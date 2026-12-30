// Families that carry something, told for their own page and for the page of the realm they rule.
import { P, V } from '../sim/core';
import type { Line } from '../sim/bloodline';
import { GIFTS } from '../sim/bloodline/gifts';
import type { World } from '../sim/types';

export interface LineD {
  id: number;
  house: string;
  y: number;
  how: string;
  claim: boolean;
  gifts: { says: string; mark: string }[];
  strong: number;
  heirs: { y: number; name: string; v: number; rules: string }[];
  met: string[];
  where: string;
  died?: number;
}
const link = (x: Line) => `[[h${x.id}|${x.house}]]`;
const HOW: Record<Line['source'], (x: Line) => string> = {
  drank: x => `${x.first} killed ${x.of} and drank from the wound`,
  friend: x => `${x.first} was a friend of ${x.of}, and was given a cup of its blood`,
  mana: x => `${x.first} was born on ${x.of}, which hums`,
  god: x => `${x.first} came from the family of ${x.of}, who became a god`,
  claim: x =>
    `${x.first} said that an ancestor drank the blood of ${x.of}. Nobody ever did. There is nothing in this blood`,
};
export function linePage(w: World, id: number): LineD | null {
  const x = w.bloods?.[id - 1];
  if (!x) return null;
  const seat = x.dyn === undefined ? undefined : w.alive.map(k => w.pol[k]).find(p => p.dyn === x.dyn);
  return {
    id,
    house: x.house,
    y: x.y,
    how: HOW[x.source](x),
    claim: x.source === 'claim',
    gifts: x.gifts.map(g => ({ says: GIFTS[g].says, mark: GIFTS[g].mark })),
    strong: x.strong,
    heirs: x.heirs.map(h => ({ y: h.y, name: h.name, v: h.v, rules: h.pol ? P(w.pol[h.pol]) : '' })),
    met: x.met.map(k => link(w.bloods![k - 1])),
    where: seat ? `It rules ${P(seat)}` : `It lives quietly in ${V(w.cities[x.city])}`,
    died: x.died,
  };
}
export const realmBlood = (w: World, id: number) => {
  const p = w.pol[id];
  const x = p && !p.died ? w.bloods?.find(q => !q.died && q.dyn === p.dyn) : undefined;
  return x ? linePage(w, x.id) : null;
};
