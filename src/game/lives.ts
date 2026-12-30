// What the page about a followed life shows, read off the life itself.
import { CALLINGS } from '../sim/lives/callings';
import { isOn } from '../sim/rules';
import { NATURE, SECRETS, WANTS, type Fork, type Life, type Page } from '../sim/lives/kinds';
import { openCallings } from '../sim/lives';
import { look, words, fill } from '../sim/lives/scene';
import { P, V } from '../sim/core';
import { GIFTS, TIES } from '../sim/lives';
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
  crowned: boolean;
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
    /** The life in which they are the one who is followed. */ life?: number;
  }[];
  /** Who came after a ruler, to turn to next. */ next?: { who: string; name: string };
  /** Who they were before, and who they are now that they are dead. */ was?: { id: number; name: string };
  then?: { id: number; name: string };
  /** They can be looked for in their next life. */ again: boolean;
  gifts: { name: string; curse: boolean; y: number }[];
  /** What a god could still give: key, name, a line about it, and whether it is a curse. */ offer: [
    string,
    string,
    string,
    boolean,
  ][];
  fork: Fork | null;
  answered: boolean;
  pages: Page[];
  how: string;
  year: number;
}
const calling = (w: World, key: string, art: number, title?: string) =>
  title || (CALLINGS[key]?.name.replace('{art}', w.magic?.arts[art - 1]?.name ?? 'the old art') ?? 'child');
const link = (l?: Life) => l && { id: l.id, name: l.name };
export const livesOf = (w: World): LifeLine[] =>
  (w.lives ?? [])
    .map(l => ({
      id: l.id,
      name: l.name,
      born: l.born,
      died: l.died,
      what: calling(w, l.calling, l.art, l.title),
    }))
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
    what: calling(w, l.calling, l.art, l.title),
    cul: l.cul,
    people: w.cultures[l.cul].name,
    cell: l.cell,
    // A realm named after its town is not said twice.
    where: `${x.city ? V(x.city) : 'a village'}${x.realm && x.realm.name !== x.city?.name ? `, in ${P(x.realm)}` : ''}`,
    gov: x.realm?.gov ?? 'tribe',
    crowned: l.tie?.[0] === 'ruler',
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
      life: p.life,
    })),
    next:
      l.last.heir && !w.pol[l.last.heir].died
        ? { who: `ruler:${l.last.heir}`, name: w.pol[l.last.heir].ruler.name }
        : undefined,
    was: link(w.lives!.find(q => q.id === l.before)),
    then: link(w.lives!.find(q => q.before === l.id)),
    again: !!l.died && isOn(w, 'rebirth'),
    gifts: (l.gifts ?? []).map(g => ({ name: GIFTS[g.k].name, curse: !!GIFTS[g.k].curse, y: g.y })),
    offer: Object.entries(GIFTS)
      .filter(([k]) => k === 'gold' || !l.gifts?.some(g => g.k === k))
      .map(([k, g]) => [k, g.name, g.says, !!g.curse]),
    fork: l.fork,
    answered: l.answer > 0,
    pages: l.pages,
    how: l.how,
    year: w.year,
  };
}
/** People the history knows by name and who can be followed: the strongest rulers and the best masters. */
export function notable(w: World): { who: string; name: string; what: string }[] {
  const rulers = w.alive
    .map(id => w.pol[id])
    .sort((a, b) => b.cells - a.cells)
    .slice(0, 12)
    .map(p => ({ kind: 'ruler' as const, of: p.id }));
  const masters = (w.learning?.masters ?? [])
    .filter(m => !m.died)
    .sort((a, b) => b.skill - a.skill)
    .slice(0, 8)
    .map(m => ({ kind: 'master' as const, of: m.id }));
  return [...rulers, ...masters].flatMap(({ kind, of }) => {
    const s = TIES[kind].find(w, of);
    return s ? [{ who: `${kind}:${of}`, name: s.name, what: s.title }] : [];
  });
}
/** Callings open to somebody from this place, by key and name. */
export const callingsAt = (w: World, cell: number): [string, string][] =>
  w.m.land[cell]
    ? openCallings(w, cell).open.map(k => [k, k === 'mage' ? 'worker of magic' : CALLINGS[k].name])
    : [];
