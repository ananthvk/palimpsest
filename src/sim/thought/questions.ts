// Great questions. Each has an old answer, which every people grows up with, and a new one that some people come to believe
// when what they know and what they have seen speak for it. Temples and guilds that live by the old answer push back.
import { hasMana } from '../nature';
import { clamp } from '../dmath';
import { TK } from '../tech';
import { R } from '../kinds';
import { learnedOf } from './voyage';
import { pictureOf } from './pictures';
import type { Culture, Polity, World } from '../types';

export type QuestionKey = 'shape' | 'middle' | 'sickness' | 'age' | 'kinds' | 'machines';
export interface Question {
  /** The question as people ask it. */ ask: string;
  /** Does it make sense in this world at all? */ in?: (w: World) => boolean;
  old: (w: World, c: Culture) => string;
  now: (w: World) => string;
  /** Skills that speak for the new answer, and how loudly. */ proof: [number, number][];
  /** Something seen with one's own eyes. */ seen?: (w: World, c: Culture, p: Polity) => number;
  /** Who loses by the new answer. */ foe: 'temple' | 'guilds';
  /** The first to say it aloud, how it is told when a people changes its mind, and what is left of it. */
  first: (who: string, w: World) => string[];
  turn: (w: World) => string[];
}
const carries = (p: Polity, good: number) => ((p.goods >> good) & 1 ? 1 : 0);

export const QUESTIONS: Record<QuestionKey, Question> = {
  shape: {
    ask: 'What shape is the world?',
    old: (w, c) => `The world is ${pictureOf(w, c.id).say}`,
    now: w =>
      w.m.round ? 'The world is a ball, and has no edge' : 'The world has an edge, and something is under it',
    proof: [
      [TK.philosophy, 0.12],
      [TK.math, 0.25],
      [TK.sailing, 0.08],
      [TK.compass, 0.2],
      [TK.ocean, 0.35],
      [TK.science, 0.8],
      [TK.flight, 1],
      [TK.space, 3],
    ],
    seen: learnedOf,
    foe: 'temple',
    first: (who, w) =>
      !w.m.round
        ? [
            `${who} watches ships leave through a glass tube. They get smaller and smaller, but the hull never sinks from sight, and ${who} draws a conclusion`,
            `${who} measures the noon shadow in two towns, finds the sun to be small and near, and starts to wonder what is below`,
          ]
        : [
            `${who} watches ships leave, sees the hull go before the sail, and draws a conclusion that nobody asked for`,
            `${who} measures the noon shadow in two towns and gets two answers. It takes a week to say aloud what that means`,
          ],
    turn: w => ['The old maps are kept, for the decorations', w.m.round ? 'Children now ask why nobody falls off' : 'Children now ask who has looked over it'],
  },
  middle: {
    ask: 'Is the world the middle of everything?',
    in: w => w.m.round,
    old: () => 'The sun goes round the world. Anyone can see it',
    now: () => 'The world goes round the sun, with others',
    proof: [
      [TK.math, 0.08],
      [TK.universities, 0.15],
      [TK.printing, 0.15],
      [TK.science, 0.7],
      [TK.space, 3],
    ],
    foe: 'temple',
    first: who => [
      `${who} finds that the sums of the sky come out shorter if the sun stands still. ${who} does not publish at once`,
    ],
    turn: () => ['The sky is much larger than it was, and nobody lives in the middle of it'],
  },
  sickness: {
    ask: 'What makes people ill?',
    old: w =>
      hasMana(w.cfg.nature)
        ? 'Sickness is a curse, or bad air, or both'
        : 'Sickness is bad air and worse behaviour',
    now: () => 'Sickness is alive, and too small to see',
    proof: [
      [TK.universities, 0.1],
      [TK.science, 0.35],
      [TK.medicine, 1.4],
    ],
    // A people that buries many looks harder.
    seen: (w, c) => 0.25 * clamp(w.immu[c.home]),
    foe: 'guilds',
    first: who => [
      `${who} counts the dead by street and well, and asks the doctors to wash their hands. The doctors are insulted`,
    ],
    turn: () => ['Soap becomes a matter of policy', 'Midwives say that they said so'],
  },
  age: {
    ask: 'How old is the world?',
    old: () => 'A few hundred grandmothers old',
    now: () => 'Older than anyone can count, and most of it happened without people',
    proof: [
      [TK.printing, 0.05],
      [TK.science, 0.5],
      [TK.steam, 0.3],
    ],
    // Those who dig see the layers.
    seen: (_w, _c, p) => 0.15 * carries(p, R.Coal) + 0.15 * carries(p, R.Oil),
    foe: 'temple',
    first: who => [
      `${who} counts the layers in a cutting and runs out of numbers. There are shells near the top of a hill`,
    ],
    turn: () => ['Miners shrug. They had been walking past it for years'],
  },
  kinds: {
    ask: 'Were living things always as they are?',
    old: () => 'Every kind was made as it is, and people last',
    now: () => 'Kinds turn into other kinds, and people did too',
    proof: [
      [TK.science, 0.2],
      [TK.enlighten, 0.2],
      [TK.steam, 0.1],
      [TK.genes, 2],
    ],
    seen: (w, c) => 0.3 * view(w, 'age', c.id),
    foe: 'temple',
    first: who => [
      `${who} comes home from the far islands with crates of birds, and an idea that ${who} would rather not have had`,
    ],
    turn: () => ['Family dinners become difficult', 'The family tree now has a good deal more fur in it'],
  },
  machines: {
    ask: 'Should a machine do the work of a hand?',
    old: () => 'Work is for hands, and a good hand takes ten years to make',
    now: () => 'A machine does not get tired, and hands can learn something else',
    proof: [
      [TK.steam, 0.5],
      [TK.railways, 0.5],
      [TK.electric, 0.8],
      [TK.computers, 1],
    ],
    foe: 'guilds',
    first: who => [
      `${who} opens a mill with one boiler and nine workers. Two hundred weavers stand outside and look at it`,
    ],
    turn: () => ['The weavers are now called operators, and are paid by the hour', 'Everyone owns more shirts'],
  },
};
export const QUESTION_KEYS = Object.keys(QUESTIONS) as QuestionKey[];

/** What thinking the world has done, kept on the world. */
export interface Thought {
  /** For each question, how far each people has come to the new answer, 0 to 1. */
  views: Partial<Record<QuestionKey, number[]>>;
  /** What was said, burned and found out. */ log: { k: QuestionKey; y: number; c: number; s: string }[];
  trip?: import('./voyage').Trip;
  /** The first voyage that settled the matter. */ sailed?: import('./voyage').Trip & { back: number };
  lost?: number;
  /** When somebody first saw what is under a flat world. */ under?: number;
}
export const thoughtOf = (w: World): Thought => (w.thought ??= { views: {}, log: [] });
/** How far a people believes the new answer. */
export const view = (w: World, k: QuestionKey, cul: number) => w.thought?.views[k]?.[cul] ?? 0;
