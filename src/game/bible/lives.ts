// People without a crown: those who stood before a court, and those who went to look at the world.
import type { World } from '../../sim/types';
import { casePage, casesPage } from '../trials';
import { journeyPage, journeysPage } from '../journeys';
import { prose, said } from './write';

const MOST = 6;
/** Cases that ended wrong first, because those are the ones a story needs. */
export function courts(w: World): string[] {
  const all = casesPage(w).flatMap(r => casePage(w, r.id) ?? []);
  const worth = (c: (typeof all)[number]) => (c.later.length > 1 ? 3 : 0) + (c.wrong ? 2 : 0) + (c.truth.did ? 0 : 1) + c.y / 1e5;
  return all
    .sort((a, b) => worth(b) - worth(a))
    .slice(0, MOST)
    .flatMap(c => [
      `### The case of ${c.name}`,
      '',
      prose([c.who, c.charge]),
      '',
      ...c.heard.map(h => `- ${h.against ? 'Against' : 'For'}: ${said(h.s)}`),
      '',
      prose([c.verdict ? `The court: ${c.verdict}` : 'The court is still sitting', `The truth: ${c.truth.s}`]),
      ...(c.later.length ? ['', prose(c.later.map(q => `In ${q.y}: ${q.s}`))] : []),
      '',
    ]);
}
export function travellers(w: World): string[] {
  return journeysPage(w)
    .flatMap(r => journeyPage(w, r.id) ?? [])
    .filter(j => j.notes.length > 2)
    .slice(0, MOST)
    .flatMap(j => [
      `### ${j.name} of ${j.from}`,
      '',
      prose([j.who, ...j.facts]),
      '',
      ...j.notes.slice(0, 6).map(n => `- ${n.y}: ${said(n.s)}${n.lie ? ` At home it was told like this: “${said(n.lie)}”` : ''}`),
      '',
    ]);
}
