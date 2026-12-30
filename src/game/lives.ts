// What the page about a followed life shows, read off the life itself.
import { CALLINGS } from '../sim/lives/callings';
import { NATURE, SECRETS, WANTS, type Fork, type Page } from '../sim/lives/kinds';
import { openCallings } from '../sim/lives';
import { look, words, fill } from '../sim/lives/scene';
import { P, V } from '../sim/core';
import type { World } from '../sim/types';

export interface LifeLine {
  id: number;
  name: string;
  born: number;
  died: number;
  what: string;
}
export interface LifeD extends LifeLine {
  fem: boolean;
  cul: number;
  people: string;
  cell: number;
  where: string;
  gov: string;
  color: number;
  /** What the person is like, by name. */ nature: [string, number][];
  bars: [string, number][];
  want: string;
  wantMet: number;
  secret: string;
  secretOut: number;
  cast: {
    id: number;
    name: string;
    fem: boolean;
    role: string;
    age: number;
    died: number;
    warm: number;
    near: boolean;
    note: string;
  }[];
  fork: Fork | null;
  answered: boolean;
  pages: Page[];
  how: string;
  year: number;
}
const calling = (w: World, key: string, art: number) =>
  CALLINGS[key]?.name.replace('{art}', w.magic?.arts[art - 1]?.name ?? 'the old art') ?? 'child';
export const livesOf = (w: World): LifeLine[] =>
  (w.lives ?? [])
    .map(l => ({ id: l.id, name: l.name, born: l.born, died: l.died, what: calling(w, l.calling, l.art) }))
    .reverse();
export function lifeOf(w: World, id: number): LifeD | null {
  const l = w.lives?.find(q => q.id === id);
  if (!l) return null;
  const x = look(w, l);
  const until = l.died || w.year;
  return {
    id,
    name: l.name,
    fem: l.fem,
    born: l.born,
    died: l.died,
    what: calling(w, l.calling, l.art),
    cul: l.cul,
    people: w.cultures[l.cul].name,
    cell: l.cell,
    where: `${x.city ? V(x.city) : 'a village'}${x.realm ? `, in ${P(x.realm)}` : ''}`,
    gov: x.realm?.gov ?? 'tribe',
    color: x.realm?.color ?? w.cultures[l.cul].color,
    nature: NATURE.map((n, k) => [n, l.nature[k]]),
    bars: [
      ['Health', l.health],
      ['Joy', l.joy],
      ['Money', l.money],
      ['Skill', l.skill],
      ['Known', l.fame],
    ],
    want: l.last.want === undefined && !l.died ? '' : words(x, WANTS[l.want].say),
    wantMet: l.wantMet,
    secret: l.secret ? fill(x, SECRETS[l.secret].begin) : '',
    secretOut: l.secretOut,
    cast: l.people.map(p => ({
      id: p.id,
      name: p.name,
      fem: p.fem,
      role: p.role,
      age: Math.max(0, (p.died || until) - p.born),
      died: p.died,
      warm: p.warm,
      near: p.near,
      note: p.note,
    })),
    fork: l.fork,
    answered: l.answer > 0,
    pages: l.pages,
    how: l.how,
    year: w.year,
  };
}
/** Callings open to somebody from this place, by key and name. */
export const callingsAt = (w: World, cell: number): [string, string][] =>
  w.m.land[cell]
    ? openCallings(w, cell).open.map(k => [k, k === 'mage' ? 'worker of magic' : CALLINGS[k].name])
    : [];
