// The story of somebody who was punished for what another had done.
import { PAGE } from '../../words/pages';
import { V } from '../../sim/core';
import { manner } from '../../sim/nobles';
import { PAINS, painOf } from '../../sim/statutes';
import { SUBJECTS } from '../../sim/subjects';
import type { Drama, Finder } from './kinds';

const cap = (s: string) => s.replace(/^./, a => a.toUpperCase());
export const theWrongName: Finder = w =>
  (w.trials?.all ?? [])
    .filter(c => c.end?.guilty && !c.did && PAINS[c.end.pain].at > 0.55)
    .map((c): Drama => {
      const [name, town, e] = [c.who.name, V(w.cities[c.town]), c.end!];
      const deed = SUBJECTS[c.law].deed!;
      const dead = PAINS[e.pain].at >= 1;
      return {
        key: `case${c.id}`,
        kind: 'The wrong name',
        title: [`The case of ${name}`, 'What the court was told', `${name} did not do it`][c.id % 3],
        line: c.out
          ? `${name} of ${town} gets ${painOf(w, e.pain)} for ${deed}. In ${c.out.y}, ${c.out.y - e.y} years later, it comes out that it was somebody else${c.after ? ', and a law falls over it' : ''}`
          : `${name} of ${town} gets ${painOf(w, e.pain)} for ${deed}, and did not do it. Nobody has found out. Somebody in ${town} knows`,
        pull: 1 + (dead ? 0.5 : 0) + (c.after ? 0.6 : 0) + (c.pain ? 0.3 : 0) + (c.out ? 0.2 : 0.35),
        from: c.y,
        to: c.after?.at(-1)?.y ?? c.out?.y ?? w.year,
        cast: [
          { who: name, what: `${c.trade}, ${manner(c.who)}` },
          { who: cap(c.judge), what: 'who has to decide with what there is' },
          { who: 'The one who did it', what: c.why!.replace(/^./, a => a.toLowerCase()) },
        ],
        acts: [
          { name: 'What was heard', from: c.y, to: c.y, text: c.heard.map(h => h.s).join('. ') },
          { name: 'The verdict', from: e.y, to: e.y, text: `Guilty. For ${deed} there is ${painOf(w, e.pain)}` },
          ...(c.out ? [{ name: 'The truth', from: c.out.y, to: c.out.y, text: c.out.s }] : []),
          ...(c.after ?? []).map(a => ({ name: PAGE.whatCame, from: a.y, to: a.y, text: a.s })),
        ],
        asks: c.out ? 'What does a town owe to somebody it was sure about?' : 'How long can one keep quiet about a thing like that?',
        eyes: ['the witness, who was only fairly sure', `the one who did it, who goes on living in ${w.cities[c.town].name}`],
        tags: [`case${c.id}`],
      };
    });
