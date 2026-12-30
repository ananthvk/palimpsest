// Extra sections for the inspector and the encyclopedia. Each system keeps its own file and adds one line here.
import type { ComponentType } from 'react';
import { useEffect, useState } from 'react';
import { E, useEngine, type Sel } from './engine';
import { CourtPart, FriendsPart, SeePart, TemplePart } from './Court';
import { Alliances } from './Alliances';

/** Asks the simulation, and again as years pass. Pair it with a line in game/answers.ts. */
export function useAnswer<T>(kind: string, ref: number, every = 1): T | null {
  const e = useEngine();
  const [d, setD] = useState<{ k: string; v: T | null }>({ k: '', v: null });
  const k = `${kind}${ref}`;
  const y = Math.floor((e.f?.year ?? 0) / every);
  useEffect(() => {
    let live = true;
    void E.ask<T>(kind, ref).then(v => {
      if (live) setD({ k, v });
    });
    return () => {
      live = false;
    };
  }, [k, y]);
  return d.k === k ? d.v : null;
}
type Section = ComponentType<{ id: number }>;
/** Sections shown on each kind of page, in this order, before the history at the end. */
export const SECTIONS: Record<Sel['kind'], Section[]> = {
  polity: [CourtPart, FriendsPart, TemplePart],
  culture: [],
  religion: [SeePart],
  city: [],
  cell: [],
};
export function More({ s }: { s: Sel }) {
  return (
    <>
      {SECTIONS[s.kind].map((C, i) => (
        <C key={`${i}${s.id}`} id={s.id} />
      ))}
    </>
  );
}
/** Extra tabs of the encyclopedia. `when` hides a tab that has nothing to show yet. */
export const TABS: { key: string; name: string; when?: () => boolean; page: ComponentType }[] = [
  {
    key: 'alliances',
    name: 'Alliances',
    when: () => (E.f?.pols ?? []).filter(p => !p.died).length > 2,
    page: Alliances,
  },
];
