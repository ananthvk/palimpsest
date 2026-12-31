// What is said in and around a court. Everything here is about one case: who is accused, of what, what speaks for and
// against them, and what became of it. Lines may use only what they are given.
import { TK } from '../tech';
import { know } from '../core';
import type { City, World } from '../types';

type Parts = string[][];
/** What somebody did for a living. The second field is what has to be known, the third what makes an end of it. */
const TRADES: [name: string, needs?: string, until?: string, where?: 'coast' | 'river'][] = [
  ['a baker'],
  ['a potter', 'pottery', 'electric'],
  ['a midwife'],
  ['a shepherd', 'herding', 'electric'],
  ['a net mender', 'boats', 'electric', 'coast'],
  ['a pilot in the harbour', 'sailing', undefined, 'coast'],
  ['a ferryman', 'boats', 'steam', 'river'],
  ['a smith', 'bronze', 'electric'],
  ['a miller', 'wheel', 'electric'],
  ['a scribe', 'writing', 'printing'],
  ['a mason', 'masonry'],
  ['a servant in a large house', 'coinage', 'radio'],
  ['a moneychanger', 'coinage', 'banking'],
  ['a copyist of maps', 'math', 'printing'],
  ['a printer', 'printing', 'computers'],
  ['a clerk', 'banking'],
  ['a student', 'universities'],
  ['an engine driver', 'railways', 'computers'],
  ['a telegraph clerk', 'telegraph', 'radio'],
  ['a nurse', 'medicine'],
  ['a tram conductor', 'electric', 'computers'],
  ['a radio announcer', 'radio', 'minds'],
  ['a programmer', 'computers', 'minds'],
  ['somebody who looks after machines that look after themselves', 'minds'],
];
export function tradesIn(w: World, c: City): string[] {
  const has = (t?: string) => !!t && know(w, c.cell, TK[t]);
  return TRADES.filter(
    ([, needs, until, where]) =>
      (!needs || has(needs)) &&
      !has(until) &&
      (!where || (where === 'coast' ? w.m.coast[c.cell] > 0 : w.m.flux[c.cell] > 14)),
  ).map(q => q[0]);
}
/** What a witness or a thing says. `out` speaks for the accused. `needs` and `until` as above. */
interface Hint {
  s: (who: string) => string;
  needs?: string;
  until?: string;
}
export const AGAINST: Hint[] = [
  { s: () => 'A neighbour saw it from a window, by candlelight', until: 'electric' },
  { s: () => 'A neighbour saw it from a window, and has told it better every day since' },
  { s: who => `${who} left town the same night, and had to be fetched back` },
  { s: () => 'Two people tell the same story, in the same words' },
  { s: who => `${who} had said in the inn, a week before, that something like this would happen` },
  { s: who => `${who} has given three different answers to one question` },
  { s: who => `The boots of ${who} fit the marks in the mud. They are the usual size` },
  { s: who => `${who} smiled when it was read out` },
  { s: () => 'It has happened twice before, in the same street' },
  { s: who => `A letter was found. The hand is a little like that of ${who}`, needs: 'writing', until: 'computers' },
  { s: who => `The marks of two fingers on a glass are those of ${who}`, needs: 'electric' },
  { s: who => `A camera over a door has seen a coat like the one ${who} wears`, needs: 'computers' },
  { s: who => `There is a hair, and the hair says ${who}`, needs: 'genes' },
];
export const FOR: Hint[] = [
  { s: who => `Three people say that ${who} was at work all that day` },
  { s: who => `The only witness owes ${who} money` },
  { s: () => 'It was dark, and the witness will not say how good those eyes are' },
  { s: () => 'Nobody can say on which day it happened' },
  { s: who => `${who} had a broken arm that month` },
  { s: () => 'The witness has gone to live with a cousin, and nobody knows the cousin' },
  { s: who => `The old teacher of ${who} walks two days to say a good word` },
  { s: who => `The times in the book of the gatekeeper put ${who} outside the walls`, needs: 'writing', until: 'gunpowder' },
  { s: () => 'The doctor finds that it cannot have been done like that', needs: 'medicine' },
  { s: who => `The telephone of ${who} was at the other end of town`, needs: 'computers' },
];
export const hints = (w: World, c: City, list: Hint[]) =>
  list.filter(h => (!h.needs || know(w, c.cell, TK[h.needs])) && !(h.until && know(w, c.cell, TK[h.until])));

/** Why somebody stands there who did not do it. */
export const WHY_NOT = {
  stranger: ['Somebody had to be found, and the stranger in the street was the first to be thought of', 'People said it was one of those others, and this was the one they knew by name'],
  other: ['It was somebody else, who sat in the second row every day and brought an apple', 'Whoever did it had helped to look, and held the lamp'],
  grudge: ['A cousin wanted the house, and knew which story the court would like', 'There had been a quarrel about a wall. The wall is still there'],
  hurry: ['The court had been told to be done by the holiday', 'Somebody in an office had promised a culprit by the end of the week'],
  box: ['The masters of the town made a list of those who had started it, and somebody turned the list into a charge'],
};

export const opened = (who: string, trade: string, town: string, deed: string, judge: string, cas: string): Parts => [
  [
    `${who}, ${trade} in ${town}, is accused of ${deed}`,
    `They come for ${who} before breakfast. In ${town} the charge is ${deed}`,
    `In ${town} ${who}, ${trade}, stands before ${judge}, charged with ${deed}`,
    `The bench in ${town} has been empty for a month. Now ${who} sits on it, ${trade}, accused of ${deed}`,
    `A paper is nailed to the door of ${who}, ${trade} in ${town}. The word on it is ${deed}`,
    `${town} talks about one thing only: ${deed}. The guard has ${who} for it, ${trade}`,
    `Somebody has to have done it, and in ${town} they have ${who}, ${trade}. It is about ${deed}`,
    `${judge} sends for ${who}, ${trade} in ${town}. The question is ${deed}`,
  ],
  [`. People stand on the stairs to hear ${cas}`, `. By evening everybody has a view on ${cas}`, `. It will be called ${cas}`, `. The inn does well out of ${cas}`, `. Bets are taken on ${cas}`, `. A song about ${cas} is ready before the witnesses are`, `. In ${cas} everybody knows somebody who saw something`, `. ${cas.replace(/\|the/, '|The')} takes the seats out of the temple and puts them in the hall`],
];
/** `heavy` is how hard the sentence is, from 0 to 1. */
export const condemned = (who: string, town: string, pain: string, deed: string, judge: string, heavy: number): string[] => [
  `Guilty, says ${judge} in ${town}. For ${deed} ${who} gets ${pain}`,
  `${who} is found guilty of ${deed} in ${town}. The price is ${pain}`,
  `It takes an afternoon in ${town}, and then it is ${pain} for ${who}, for ${deed}`,
  `${town} has its verdict on ${who}: ${pain}, for ${deed}`,
  `${who} hears the word guilty in ${town}, and then a number, and then the rest: ${pain}, for ${deed}`,
  `In ${town} ${judge} reads for an hour and says one thing: ${pain} for ${who}, for ${deed}`,
  ...(heavy > 0.55
    ? [
        `${town} hears the sentence standing: ${pain} for ${who}. ${upperFirst(deed)} is no small thing here`,
        `${who} asks ${judge} to say it again. It is still ${pain}, for ${deed}, and ${town} is very quiet`,
      ]
    : [
        `${who} did it, says ${judge} in ${town}, and it was not so terrible. For ${deed} there is ${pain}`,
        `${pain.replace(/^./, a => a.toUpperCase())}, for ${deed}. ${who} had packed for worse, and ${town} had come for more`,
      ]),
];
const upperFirst = (t: string) => t.replace(/^./, a => a.toUpperCase());
export const freed = (who: string, town: string, deed: string, judge: string): string[] => [
  `${who} walks out of the court in ${town}. There was not enough to call it ${deed}`,
  `Not guilty, says ${judge} in ${town}. ${who} asks for the hat back that they took in as evidence`,
  `The court in ${town} lets ${who} go. Whoever was guilty of ${deed}, it is not written down`,
  `${who} is free. In ${town} half the street brings soup, and the other half closes its shutters`,
  `${judge.replace(/^the jury/, 'The jury')} finds nothing in ${town} that is ${deed}, and a good deal that is gossip. ${who} may go home`,
  `In ${town} the case against ${who} falls apart on the last day. It had been about ${deed}`,
  `${who} is not guilty of ${deed}, in ${town}, by law. In the inn it is still being tried`,
  `They let ${who} go in ${town} for want of proof. ${who} would have liked a different reason`,
];
/** Said after a verdict that nobody outside believes. */
export const UPROAR = [
  '. Nobody in the street believes it',
  '. There is shouting until dark, and glass',
  '. The court goes home by another door',
  '. By morning it is painted on the wall that this is wrong',
  '. People throw bread at the building, which they can hardly afford',
];

/** How the truth gets out about somebody who was punished for nothing. */
export const REVEALED: { needs?: string; s: (who: string, town: string, by: string) => string }[] = [
  { s: (who, town, by) => `${by} is dying in ${town}, sends for a witness, and says: it was me, and not ${who}` },
  { s: (who, town) => `Under a floor in ${town} lies what was never found. It lies where ${who} could not have put it` },
  { s: (who, town, by) => `${by} of ${town} is drunk at a wedding and tells the table what really happened. ${who} had nothing to do with it` },
  { s: (who, town) => `The one who swore against ${who} in ${town} takes it back, twenty paces from a grave` },
  { s: (who, town, by) => `It happens again in ${town}, in just the same way, and this time they catch ${by} at it. Then somebody thinks of ${who}` },
  { needs: 'writing', s: (who, town, by) => `A box of letters is sold in ${town}. In one of them ${by} thanks a friend for keeping quiet about ${who}` },
  { needs: 'universities', s: (who, town, by) => `${by}, a student, reads the papers of an old case in ${town} for practice, and does not sleep. ${who} did not do it` },
  { needs: 'genes', s: (who, town) => `A drop of blood from an old case in ${town} is put into a machine. It is not that of ${who}, and never was` },
];
/** What can still be done about it. */
export const amends = (dead: boolean, held: number): string[] =>
  dead
    ? ['. The court puts up a stone, and spells the name wrong', '. There is nobody left to say sorry to', '. The grave gets flowers from people who had shouted', '. Those who had voted for it cannot remember how they voted']
    : held > 0
      ? [`. After ${held} years a door is opened. Outside, the bread costs more`, `. ${held} years are paid for by the day, at the price of a day long ago`, `. It has taken ${held} years. They give back the shoes`]
      : ['. There is a paper that says sorry, and a fee for the paper', '. The town gives back the good name, as far as it can be found', '. The neighbours say that they had always thought so', '. The hat is returned'];
