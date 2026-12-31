// What the pages say about people who stood before a court: one case with all that was heard, and lists of them.
import { C, P, V } from '../sim/core';
import { manner } from '../sim/nobles';
import { PAINS, painOf } from '../sim/statutes';
import { SUBJECTS } from '../sim/subjects';
import type { Case } from '../sim/trials';
import type { World } from '../sim/types';

export interface CaseRow {
  id: number;
  name: string;
  town: string;
  y: number;
  deed: string;
  /** What the court said, in a few words. */ state: string;
  /** It came out that the court was wrong. */ wrong: boolean;
}
export interface CaseD extends CaseRow {
  who: string;
  charge: string;
  heard: { s: string; against: boolean }[];
  verdict?: string;
  /** What only the world knows. */ truth: { did: boolean; s: string };
  /** What came out later, and what it changed. */ later: { y: number; s: string }[];
}
const COURT = {
  elders: 'The oldest people of the place judge here',
  ruler: 'The ruler judges here in person, on market days',
  priests: 'Priests judge here, and take the confession too',
  judges: 'Somebody judges here who has read the law',
  jury: 'Twelve neighbours judge here, who would rather be at home',
};
const deadly = (c: Case) => !!c.end?.guilty && PAINS[c.end.pain].at >= 1;
const row = (w: World, c: Case): CaseRow => ({
  id: c.id,
  name: c.who.name,
  town: w.cities[c.town].name,
  y: c.y,
  deed: SUBJECTS[c.law].deed!,
  state: !c.end ? 'before the court' : c.end.guilty ? `guilty, ${painOf(w, c.end.pain)}` : 'walked free',
  wrong: !!c.out,
});
function truthOf(c: Case): string {
  const name = c.who.name;
  const paid = c.paid ? `. ${c.paid.replace(/^./, a => a.toUpperCase())} had paid the judge` : '';
  if (c.did) return `${name} did it${c.end && !c.end.guilty && !paid ? '. The court could not know' : ''}${paid}`;
  return `${name} did not do it. ${c.why}${paid}`;
}
/** The page of one case. */
export function casePage(w: World, id: number): CaseD | null {
  const c = w.trials?.all.find(q => q.id === id);
  if (!c) return null;
  const from = c.stranger ? `, one of the ${C(w.cultures[c.who.cul])}, who do not rule here` : '';
  const e = c.end;
  return {
    ...row(w, c),
    who: `${c.trade.replace(/^./, a => a.toUpperCase())}${from}. People would say: ${manner(c.who)}`,
    charge: `Accused of ${SUBJECTS[c.law].deed} in ${V(w.cities[c.town])} in ${c.y}, under the law of ${P(w.pol[c.pol])}, before ${c.judge}. ${COURT[c.court]}`,
    heard: c.heard,
    verdict: e
      ? e.guilty
        ? `Guilty, in ${e.y}. The price was ${painOf(w, e.pain)}${deadly(c) ? '' : `, for ${SUBJECTS[c.law].deed}`}`
        : `Not guilty, in ${e.y}. ${c.who.name} went home`
      : undefined,
    truth: { did: c.did, s: truthOf(c) },
    later: [...(c.out ? [c.out] : []), ...(c.after ?? [])],
  };
}
const newest = (a: Case, b: Case) => b.y - a.y || b.id - a.id;
/** All cases anybody remembers. */
export const casesPage = (w: World): CaseRow[] => [...(w.trials?.all ?? [])].sort(newest).map(c => row(w, c));
export const townCases = (w: World, id: number): CaseRow[] =>
  (w.trials?.all ?? []).filter(c => c.town === id).sort(newest).slice(0, 8).map(c => row(w, c));
/** Cases that changed the law of one realm. */
export const realmCases = (w: World, id: number): CaseRow[] =>
  (w.trials?.all ?? [])
    .filter(c => c.pol === id && (c.after || c.out))
    .sort(newest)
    .slice(0, 8)
    .map(c => ({ ...row(w, c), state: c.after ? `${row(w, c).state}. ${c.after[0].s}` : row(w, c).state }));
