// The family of a ruler and the customs of a people, read off for their pages.
import { livingPeoples } from './living';
import { FORMS, HEIRS, HOMES, OUTSIDE, PAYS, customOf } from '../sim/family/customs';
import { familyOf, type Child, type Kin } from '../sim/family';
import { paceOf } from '../sim/race';
import { isOn } from '../sim/rules';
import type { World } from '../sim/types';

export interface KinD {
  id: number;
  name: string;
  fem: boolean;
  line: string;
  died: boolean;
  /** For the pictures: married, beside the marriage, born in it, born outside, or a brother or sister. */
  kind: 'wed' | 'beside' | 'child' | 'outside' | 'sib';
  /** Can be followed. */ tie?: string;
}
export interface FamilyD {
  ruler: string;
  mates: (KinD & { kids: KinD[] })[];
  /** Children of somebody who is not in the house. */ others: KinD[];
  sibs: KinD[];
  regent?: string;
  heirs: string;
  log: [number, string][];
}
export function familyPage(w: World, id: number): FamilyD | null {
  const p = w.pol[id];
  const f = familyOf(w, id);
  if (!p || p.died || !f) return null;
  const cul = p.ruler.cul;
  const age = (k: Kin) => Math.max(0, Math.round(((k.died ?? w.year) - k.born) / paceOf(w, cul)));
  const card = (k: Kin, kind: KinD['kind'], line: string): KinD => ({
    id: k.id,
    name: k.name,
    fem: k.fem,
    kind,
    died: !!k.died,
    line: k.died ? `Died in ${k.died} at ${age(k)}, of ${k.how}` : line,
    tie: k.died || kind === 'wed' || kind === 'beside' ? undefined : `kin:${id * 100 + k.id}`,
  });
  const child = (k: Child) =>
    card(
      k,
      k.outside ? 'outside' : 'child',
      `${age(k)} years old${k.gone ? `, ${k.gone}` : ''}${k.dear ? '. The favourite, and everybody knows' : ''}${k.outside ? `. The other parent is ${k.who}${k.hidden ? ', which is a secret' : ''}` : ''}`,
    );
  return {
    ruler: p.ruler.name,
    mates: f.mates.map(m => ({
      ...card(
        m,
        m.beside ? 'beside' : 'wed',
        `${m.of}, since ${m.since}${m.parted ? `, until ${m.parted}` : ''}`,
      ),
      kids: f.kids.filter(k => k.by === m.id).map(child),
    })),
    others: f.kids.filter(k => !k.by).map(child),
    sibs: f.sibs.map(k => card(k, 'sib', `${age(k)} years old${k.gone ? `, ${k.gone}` : ', at court'}`)),
    regent: f.regent && `${f.regent.name}, ${f.regent.what}, rules until the child is grown`,
    heirs: HEIRS[customOf(w, cul).heirs].says,
    log: [...f.log].reverse(),
  };
}
/** How the people itself marries and inherits. */
export function marriageOf(w: World, cul: number) {
  const c = w.cultures[cul];
  if (!c || c.died || livingPeoples(w) || !isOn(w, 'family') || !c.wed) return null;
  const q = c.wed;
  return {
    says: [
      FORMS[q.form].says,
      PAYS[q.pays].says,
      HOMES[q.home].says,
      OUTSIDE[q.outside].says,
      HEIRS[q.heirs].says,
    ],
    was: (q.was ?? []).map(x => x.what),
  };
}
