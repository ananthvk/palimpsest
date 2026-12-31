import { outcome } from './outcome';
// What happened, and what each side says happened. A war is remembered by those who lost it as well as those who won. The
// numbers grow with every telling, faster where nobody wrote them down, and the reasons improve.
import { know } from '../sim/core';
import { hash } from '../sim/rng';
import { TK } from '../sim/tech';
import type { Polity, War, World } from '../sim/types';
import { wordsOf } from '../sim/divine/omens';

export interface Telling {
  by: string;
  id: number;
  s: string;
  /** How far it has drifted, from 0 (as it was) to 1. */ far: number;
  why: string;
}
export interface BelievedD {
  war: number;
  name: string;
  from: number;
  to: number;
  /** The plain account. */ real: string;
  tellings: Telling[];
}
const people = (k: number) =>
  k < 0.1
    ? 'hardly anyone'
    : k < 1000
      ? `${Math.max(1, Math.round(k))} thousand`
      : `${(k / 1000).toFixed(1)} million`;
const CAUSE: Record<string, [mine: string, theirs: string]> = {
  land: ['We needed the fields, and they were not using them', 'They wanted our fields, and came at night'],
  riches: ['They had been cheating our merchants for years', 'They came for what was in our ground'],
  reclaim: ['We went to bring our own people home', 'They invented some cousins, and came to visit them'],
  revenge: ['They knew what they had done', 'They had waited a lifetime for an excuse'],
  faith: ['Heaven asked us to go', 'They said that heaven had sent them. Heaven has not confirmed this'],
  independence: [
    'We only wanted to be left alone',
    'We had fed them for generations, and this was the thanks',
  ],
  succession: ['The throne was ours by any honest count', 'A cousin nobody had met turned up with an army'],
  league: ['Everyone was against them, so somebody had to begin', 'It took all of them together to dare it'],
  omen: ['The sky had promised it', 'They saw a light in the sky, and blamed us for it'],
  curse: ['Nobody could stand them any more', 'They woke up one day hating us. We had done nothing'],
};
/** How far a story has drifted by now for a realm: years do it, pride does it, and paper stops it. */
function drift(w: World, p: Polity, W: War): { far: number; why: string } {
  const gens = (w.year - W.to) / 28;
  const at = p.died ? -1 : p.cap;
  const c = w.cultures[p.cul];
  const print = at >= 0 && know(w, at, TK.printing);
  const write = at >= 0 && know(w, at, TK.writing);
  const pace = print ? 0.03 : write ? 0.08 : 0.2;
  const pride = 0.7 + 0.6 * c.tr[0];
  const far = Math.min(1, (0.12 + pace * gens) * pride);
  const why = p.died
    ? 'Told by the grandchildren of people who lost the country it was about'
    : print
      ? 'It is in print, so it can only be exaggerated so far'
      : write
        ? 'It was written down, by somebody who was paid to'
        : gens > 3
          ? 'It has been told from memory for generations'
          : 'There are still people who were there, and they do not agree';
  return { far, why };
}
function telling(w: World, p: Polity, foe: Polity, W: War, side: 'a' | 'd'): Telling {
  const { far, why } = drift(w, p, W);
  const won = W.result.startsWith(p.name) ? 1 : W.result.startsWith(foe.name) ? -1 : 0;
  const gone = foe.died && foe.died <= W.to + 1 ? foe.died : 0;
  const pick = <T>(a: T[], k: number): T =>
    a[hash(w.cfg.seed, W.id * 2 + (side === 'a' ? 0 : 1), 900 + k) % a.length];
  const cause = (CAUSE[W.cause] ?? CAUSE.land)[side === 'a' ? 0 : 1];
  const real = Math.max(0.5, W.dead);
  const grown = real * (1 + far * 9);
  const count =
    far < 0.2
      ? `${people(real)} died`
      : `${people(grown)} of theirs died, and ${far > 0.6 ? 'eleven' : people(real * 0.2)} of ours`;
  const end =
    won > 0
      ? pick(
          [
            `We won, and were kind about it`,
            `They asked for peace on their knees${far > 0.5 ? ', all of them, for a week' : ''}`,
            gone
              ? 'There is nobody left to say otherwise'
              : 'They still talk about it over there, in low voices',
          ],
          1,
        )
      : won < 0
        ? pick(
            [
              'We were betrayed, or it would have gone otherwise',
              far > 0.5 ? 'We did not lose. We stopped' : 'The better army lost that day, because of the mud',
              `They were ${far > 0.4 ? 'ten' : 'three'} to one`,
            ],
            2,
          )
        : pick(
            [
              'Nobody won, but we stopped last',
              'It ended when they had had enough',
              'Both sides say they won. Ours is the true one',
            ],
            3,
          );
  return { by: p.name, id: p.id, s: `${cause}. In all ${count}. ${end}`, far, why };
}
const told = (w: World, W: War): BelievedD => {
  const A = w.pol[W.a[0]];
  const D = w.pol[W.d[0]];
  const omen = wordsOf(W);
  const long = Math.max(1, W.to - W.from);
  return {
    war: W.id,
    name: W.name,
    from: W.from,
    to: W.to,
    real: `${A.name} attacked ${D.name} in ${W.from}. It lasted ${long} ${long === 1 ? 'year' : 'years'} and cost ${people(W.dead)} dead. ${outcome(w, W)}.${omen ? ` ${omen.by} had been told: "${omen.say}."` : ''}`,
    tellings: [telling(w, A, D, W, 'a'), telling(w, D, A, W, 'd')],
  };
};
/** The wars a realm still talks about: the bloodiest, and the last. */
export function believed(w: World, id: number): BelievedD[] {
  const mine = w.wars.filter(W => W?.to && W.result && (W.a[0] === id || W.d[0] === id));
  const last = mine[mine.length - 1];
  const worst = [...mine].sort((a, b) => b.dead - a.dead || a.id - b.id).slice(0, 2);
  return [...new Set([...worst, ...(last ? [last] : [])])]
    .sort((a, b) => a.from - b.from)
    .map(W => told(w, W));
}
