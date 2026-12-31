// What the pages say about the days a people keeps: when, how, what it is for, and what they believe it is for.
import { keptBecause } from '../sim/words/phrases';
import { C, P } from '../sim/core';
import { calendarDate, calendarOf, layoutOf, monthsOf, seasonAt } from '../sim/calendar';
import { fallsAt, feastsOf, keeps, type Feast } from '../sim/feasts';
import { CUSTOMS, SEASONS, isSeason } from '../sim/feasts/kinds';
import { heavensOf, latOf } from '../sim/sky';
import type { Culture, World } from '../sim/types';

export interface FeastD {
  id: number;
  name: string;
  gloss: string;
  /** Where it falls between one midwinter of theirs and the next, from 0 to 1. */ at: number;
  when: string;
  does: string[];
  why: string;
  /** What they say it is for, if that is not the same any more. */ told: { y: number; s: string }[];
  since: number;
  from?: string;
  kept: number;
  notes: string[];
}
const SEASON = { cold: 'in the cold of the year', warming: 'when the days grow', warm: 'in the warm of the year', cooling: 'when the days shrink' };

/** The day it falls on, in their own months if they have any. */
function when(w: World, c: Culture, at: number): string {
  const season = SEASON[seasonAt(w, c.home, at)];
  const cal = calendarOf(w, c);
  const now = calendarDate(w, c);
  if (!cal || !now) return `They have no months yet. It comes ${season}`;
  const h = heavensOf(w.cfg);
  const L = layoutOf(cal, h);
  const total = L.months.reduce((a, b) => a + b, 0) + L.outside;
  let left = Math.floor((now.at * total + at * h.year) % total);
  for (const m of monthsOf(w, cal, c)) {
    if (left < m.days) return `Day ${left + 1} of ${m.name}, ${season}`;
    left -= m.days;
  }
  return `On the days outside the months, ${season}`;
}
/** A day that was meant for one season and has ended up in another, because the calendar does not look at the sun. */
function astray(w: World, c: Culture, f: Feast, at: number): string | null {
  if (!isSeason(f.root)) return null;
  const off = Math.abs(((at - f.at + 1.5) % 1) - 0.5);
  if (off < 0.15) return null;
  return `It is meant for the time when ${SEASONS[f.root].why.split(',')[0]}. Their calendar does not look at the sun, so by now it has wandered off by ${Math.round(off * heavensOf(w.cfg).year)} days`;
}
function feastD(w: World, c: Culture, f: Feast): FeastD {
  const at = fallsAt(w, c, f);
  const from = f.from ? w.feasts!.all[f.from - 1] : null;
  const others = w.cultures.filter(k => k && !k.died && k.id !== c.id && keeps(f, k.id) > 0.08);
  const banned = Object.entries(w.feasts!.bans).filter(([, b]) => b.f === f.id);
  return {
    id: f.id,
    name: f.name,
    gloss: f.gloss[0] === 'great' ? `great ${f.gloss[1]}` : f.gloss.join(' '),
    at: latOf(w.m, c.home) < 0 ? (at + 0.5) % 1 : at,
    when: when(w, c, at),
    does: f.does.map(k => CUSTOMS[k].s),
    why: f.why,
    told: f.told.map(t => ({ y: t.y, s: t.s })),
    since: f.y,
    from: from ? `${from.name}, which the ${C(w.cultures[from.cul])} keep` : undefined,
    kept: keeps(f, c.id),
    notes: [
      astray(w, c, f, at),
      f.loud ? `In year ${f.loud} the day ended in stones` : null,
      ...banned.map(([k, b]) => `${P(w.pol[+k])} has forbidden it since year ${b.y}`),
      others.length ? `Also kept by the ${others.slice(0, 3).map(k => C(k)).join(', the ')}` : null,
    ].filter((s): s is string => !!s),
  };
}
/** The days a people keeps, in the order of the year. */
export const feastsHere = (w: World, cul: number): FeastD[] => {
  const c = w.cultures[cul];
  return c ? feastsOf(w, cul).map(f => feastD(w, c, f)).sort((a, b) => a.at - b.at || a.id - b.id) : [];
};
/** For the guide: one feast in a few sentences. */
export function feastInWords(f: FeastD): string {
  const last = f.told[f.told.length - 1];
  const why = last ? `They say it is because ${last.s}. In truth it is because ${f.why}` : keptBecause(f.why);
  return [`${f.name} (${f.gloss})`, f.when, ...f.does, why, ...f.notes].map(s => s.replace(/\.$/, '')).join('. ');
}
