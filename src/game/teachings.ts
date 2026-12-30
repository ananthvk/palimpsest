// The rules of a faith for its page, each with the side of life it is about and what keeping it does.
import { TEACHINGS, works, type Side, type Works } from '../sim/teachings';
import type { World } from '../sim/types';

const SIDE: Record<Side, string> = {
  food: 'Food',
  fasting: 'Fasting',
  dead: 'The dead',
  after: 'What comes after',
  pictures: 'Pictures',
  war: 'War',
  money: 'Money',
  marriage: 'Marriage',
  rest: 'The day',
  washing: 'Washing',
  strangers: 'Strangers',
  beasts: 'Animals and trees',
  truth: 'Truth',
  learning: 'Learning',
  journeys: 'Journeys',
  offerings: 'Offerings',
  priests: 'Priests',
  land: 'The land',
};
/** More and less of each, in plain words. */
const EFFECT: Record<keyof Works, [string, string]> = {
  food: ['more to eat', 'less to eat'],
  births: ['more children', 'fewer children'],
  health: ['less sickness', 'more sickness'],
  trade: ['more trade', 'less trade'],
  war: ['more soldiers', 'fewer soldiers'],
  learning: ['more new ideas', 'fewer new ideas'],
  calm: ['less unrest', 'more unrest'],
  works: ['more building', 'less building'],
};
const said = (list: [string, number][]) =>
  list
    .filter(([, v]) => Math.abs(v) > 0.015)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .map(([k, v]) => EFFECT[k as keyof Works][v > 0 ? 0 : 1]);

export interface TeachingsD {
  rules: { side: string; say: string; does: string[] }[];
  /** What it all adds up to among those who keep it. */ sum: { what: string; much: number }[];
}
export function teachingsOf(w: World, id: number): TeachingsD | null {
  const r = w.religions[id];
  if (!r?.teach) return null;
  return {
    rules: r.teach.map(k => ({
      side: SIDE[TEACHINGS[k].side],
      say: TEACHINGS[k].say,
      does: said(Object.entries(TEACHINGS[k].does ?? {})),
    })),
    sum: (Object.keys(EFFECT) as (keyof Works)[])
      .map(k => ({ k, v: works(r, k) }))
      .filter(x => Math.abs(x.v) > 0.02)
      .sort((a, b) => Math.abs(b.v) - Math.abs(a.v))
      .map(x => ({ what: EFFECT[x.k][x.v > 0 ? 0 : 1], much: Math.abs(x.v) })),
  };
}
