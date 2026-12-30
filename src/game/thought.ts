// What the page of great questions shows: who believes what, who said it first, and what is true.
import { C } from '../sim/core';
import { carrierOf, pictureOf, type PictureKey } from '../sim/thought/pictures';
import { QUESTIONS, QUESTION_KEYS, view, type QuestionKey } from '../sim/thought/questions';
import type { World } from '../sim/types';

export interface PeopleView {
  id: number;
  name: string;
  color: number;
  pop: number;
  old: string;
  picture: PictureKey;
  v: number;
}
export interface QuestionD {
  key: QuestionKey;
  ask: string;
  now: string;
  /** Share of all people alive who hold the new answer. */ share: number;
  peoples: PeopleView[];
  log: { y: number; s: string }[];
}
export interface ThoughtD {
  round: boolean;
  truth: { key: PictureKey; say: string } | null;
  /** When people found out what is under a flat world. */ under: number;
  sailed: { who: string; y: number; back: number; way: number[] } | null;
  away: { who: string; y: number } | null;
  lost: number;
  questions: QuestionD[];
}
const MOST = 14;
export function thoughtPage(w: World): ThoughtD {
  const t = w.thought;
  const alive = w.cultures.filter(c => c && !c.died && c.pop > 0).sort((a, b) => b.pop - a.pop);
  const all = alive.reduce((s, c) => s + c.pop, 0) || 1;
  return {
    round: w.m.round,
    truth: carrierOf(w),
    under: t?.under ?? 0,
    sailed: t?.sailed ?? null,
    away: t?.trip ? { who: t.trip.who, y: t.trip.y } : null,
    lost: t?.lost ?? 0,
    questions: QUESTION_KEYS.filter(k => QUESTIONS[k].in?.(w) ?? true).map(k => ({
      key: k,
      ask: QUESTIONS[k].ask,
      now: QUESTIONS[k].now(w),
      share: alive.reduce((s, c) => s + (view(w, k, c.id) >= 0.5 ? c.pop : 0), 0) / all,
      peoples: alive.slice(0, MOST).map(c => ({
        id: c.id,
        name: C(c),
        color: c.color,
        pop: c.pop,
        old: QUESTIONS[k].old(w, c),
        picture: pictureOf(w, c.id).key,
        v: view(w, k, c.id),
      })),
      log: (t?.log ?? []).filter(x => x.k === k).reverse(),
    })),
  };
}
