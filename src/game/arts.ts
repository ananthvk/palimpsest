// The kinds of magic, read for the encyclopedia and for the pages of peoples and realms.
import { ACTS, METHODS, PRICES, SOURCES } from '../sim/magic/parts';
import { skillsOf, type Art } from '../sim/magic';
import type { World } from '../sim/types';
import { V } from '../sim/core';

export interface ArtD {
  id: number;
  name: string;
  source: string;
  method: string;
  act: string;
  price: string;
  say: [string, string][];
  found: string;
  built: string;
  wild: number;
  lost?: number;
  who: { id: number; name: string; v: number }[];
}
function read(w: World, a: Art): ArtD {
  const who = Object.entries(w.magic!.skill)
    .filter(([c, s]) => s[a.id] > 0.03 && !w.cultures[+c].died)
    .map(([c, s]) => ({ id: +c, name: w.cultures[+c].name, v: s[a.id] }))
    .sort((x, y) => y.v - x.v);
  const from = a.from?.map(id => w.magic!.arts[id - 1].name);
  return {
    id: a.id,
    name: a.name,
    source: a.source,
    method: a.method,
    act: a.act,
    price: a.price,
    say: [
      ['Drawn from', SOURCES[a.source].say],
      ['Done with', METHODS[a.method].say],
      ['It can', ACTS[a.act].say],
      ['It takes', PRICES[a.price].say],
    ],
    found: `${a.by} of the [[c${a.cul}|${w.cultures[a.cul].name}]] ${from ? `made it out of ${from.join(' and ')}` : 'was the first to do it twice'}, in ${a.y}`,
    built: a.built
      ? `In ${a.built.y} its masters built ${ACTS[a.act].makes} in ${V(w.cities[a.built.city])}. ${ACTS[a.act].made}`
      : '',
    wild: a.wild,
    lost: a.lost,
    who,
  };
}
export const artsOf = (w: World): ArtD[] =>
  (w.magic?.arts ?? [])
    .map(a => read(w, a))
    .sort((a, b) => (b.who[0]?.v ?? 0) * b.who.length - (a.who[0]?.v ?? 0) * a.who.length);
export const knownArts = (w: World, cul: number): { a: ArtD; v: number }[] =>
  skillsOf(w, cul)
    .map(x => ({ a: read(w, x.a), v: x.v }))
    .sort((a, b) => b.v - a.v);
