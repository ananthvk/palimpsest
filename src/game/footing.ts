// What the pages say about gods and engines: one realm, and the whole world.
import { P } from '../sim/core';
import { engineOf, type Stance } from '../sim/divine/engines';
import type { Polity, World } from '../sim/types';

const WORDS: Record<Stance, string> = {
  engines: 'It has chosen its engines',
  altars: 'It has chosen its altars',
  both: 'It has learned to live with both',
};
export interface FootingD {
  /** 0 is all gods, 1 is all engines. */ at: number;
  says: string;
  why: string[];
}
export function footing(w: World, id: number): FootingD | null {
  const p = w.pol[id];
  const f = p?.footing;
  if (!f || p.died || !w.pan?.free) return null;
  const g = w.pan.gods[(w.pan.of[p.rel] ?? 0) - 1];
  const why: string[] = [];
  if (engineOf(p) < 0.15) why.push('It has hardly any engines to believe in');
  if (f.soot > 0.25) why.push('Smoke, ash and accidents have made people wonder about engines');
  if (g && !g.fell && f.awe > 0.25) why.push(`People remember what ${g.name} did, and it was not long ago`);
  if (f.hurt > 0.25) why.push('Gods have hurt people here, and it has not been forgotten');
  if (f.stance === 'both') why.push('Its towns are calmer for it');
  if (f.stance === 'altars') why.push('New ideas come more slowly for it');
  return {
    at: f.at,
    says: f.stance
      ? `${WORDS[f.stance]}, since ${f.since}`
      : f.at < 0.3
        ? 'Hardly anybody asks how a thing is done'
        : f.at < 0.55
          ? 'Some ask how a thing is done, and some whom to thank'
          : 'Most people would rather see the drawings',
    why,
  };
}
export interface ClashD {
  at: number;
  realms: { name: string; at: number; says: string }[];
  told: { y: number; s: string }[];
}
/** For the page of the gods. */
export function clash(w: World): ClashD | null {
  if (!w.pan?.free) return null;
  const all = w.alive.map(id => w.pol[id]).filter((p): p is Polity & { footing: object } => !!p.footing);
  const pop = all.reduce((s, p) => s + p.pop, 0);
  if (!pop) return null;
  return {
    at: all.reduce((s, p) => s + p.pop * p.footing.at, 0) / pop,
    realms: [...all]
      .sort((a, b) => b.pop - a.pop)
      .slice(0, 10)
      .sort((a, b) => a.footing.at - b.footing.at)
      .map(p => ({ name: P(p), at: p.footing.at, says: p.footing.stance ? WORDS[p.footing.stance] : '' })),
    told: (w.divine?.told ?? []).slice(-14).reverse(),
  };
}
