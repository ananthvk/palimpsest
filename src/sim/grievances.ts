// What rebels say it is about. Every line is something that is so where they live: whose god they are told to pray to, who burned
// the town and when, how far away the ruler sits, what bread costs. The more there is, the more there is to choose from.
import { C, F, P, V, fresh } from './core';
import type { Polity, World } from './types';

/** The town where it begins, if there is one. */
function ofTown(w: World, p: Polity, cell: number): string[] {
  const c = w.cities[w.city[cell]];
  if (!c || c.dead) return [];
  const lines: string[] = [];
  const hurt = c.scars?.findLast(([, , how]) => how.includes(p.name));
  if (hurt) lines.push(`. The town has not forgotten the year ${hurt[0]}, ${hurt[2]}`);
  const first = w.pol[c.by];
  if (first && first.id !== p.id && first.died && first.stem !== p.stem) {
    lines.push(`. ${V(c)} was founded by ${P(first)}, and there are people who can still recite its rulers`);
  }
  if (c.peak > 8 && c.pop < c.peak * 0.5) lines.push(`. ${V(c)} was once twice as large, and they know whom to blame`);
  if ((c.gap ?? 0) > 0.6) lines.push(`. In ${V(c)} a few own nearly everything, and all of them dine with the governor`);
  if (c.pop > (w.cities[w.city[p.cap]]?.pop ?? 1e9)) lines.push(`. ${V(c)} is larger than the capital, and tired of being told what to do by it`);
  return lines;
}
/** The one who rules them. */
function ofRuler(w: World, p: Polity): string[] {
  const r = p.ruler;
  const lines: string[] = [];
  const reign = w.year - r.from;
  if (p.legit < 0.3) lines.push(`. They say that ${r.name} has no right to the throne`, `. Nobody can explain to them why it should be ${r.name}`);
  if (r.lost > r.won && r.lost > 0) lines.push(`. ${r.name} has lost ${r.lost === 1 ? 'a war' : `${r.lost} wars`}, and does not look so large any more`);
  if (reign < 3) lines.push(`. ${r.name} is new on the throne, and they would rather not wait and see`);
  if (reign > 35) lines.push(`. They have waited ${reign} years for ${r.name} to change`);
  if (r.mad) lines.push(`. ${r.name} talks to the furniture, and they are asked to obey the answers`);
  return lines;
}
/** Everything that could be said, as sentences that begin with a full stop. */
function grievances(w: World, p: Polity, now: Polity | null, cell: number): string[] {
  const seat = w.cities[w.city[p.cap]];
  const lines = [...ofTown(w, p, cell), ...ofRuler(w, p)];
  const faith = now ? now.rel : w.rel[cell];
  if (faith !== p.rel && w.religions[faith]) {
    lines.push(`. They will not pray in ${F(w.religions[p.rel])}`, `. They pray to ${w.religions[faith].god}, and have been told that this will pass`);
  }
  if ((now ? now.cul : w.cul[cell]) !== p.cul) {
    lines.push('. They are tired of judges who need an interpreter', `. The ${C(w.cultures[p.cul])} have the offices, and they have the work`);
  }
  if (p.rot > 0.5) lines.push('. The tax collector came three times in one year', '. Every stamp has two prices, and the lower one is a rumour');
  if (p.exhaust > 0.4) lines.push('. They have sent enough sons to war', '. There are villages with nobody left to call up');
  if (w.boon[cell] < 0.7) lines.push('. There is no bread', '. The harvest was bad, and the tax was not');
  if (w.plag[cell] > 0) lines.push('. There is sickness, and nobody came to help');
  if (w.dist[cell] > 14) {
    lines.push('. The capital is too far away to be believed in');
    if (seat) lines.push(`. Hardly anybody there has seen ${V(seat)}, or knows anybody who has`);
  }
  if (p.cells > 330) lines.push('. The realm is so large that their letters are answered by the wrong office');
  return lines;
}
export function grievance(w: World, p: Polity, now: Polity | null, cell: number): string {
  const lines = grievances(w, p, now, cell);
  return lines.length ? fresh(w, lines) : '';
}
