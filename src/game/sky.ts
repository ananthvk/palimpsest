// What the panels can ask about the sky: the figures of a people, its calendar, and what was seen and believed.
import { SIGN } from '../sim/words/signs';
import {
  calendarDate,
  calendarOf,
  howItCounts,
  layoutOf,
  monthsOf,
  nameOfCalendar,
  newYear,
  weekOf,
  type MonthName,
} from '../sim/calendar';
import { figuresOf, highAt, nativeName, signOf, type Figure } from '../sim/figures';
import { WATCH } from '../sim/heavens';
import { hash } from '../sim/rng';
import { heavensOf, latOf } from '../sim/sky';
import type { Culture, World } from '../sim/types';

export interface CalendarD {
  id: number;
  name: string;
  kind: string;
  say: string;
  n: number;
  day: number;
  month: string;
  at: number;
  how: string;
  newYear: string;
  months: MonthName[];
  outside: number;
  week: { days: number; from: string };
  rounds: [number, number] | null;
  /** Share of the sun's year at which its year begins. */ start: number;
  /** Days it is off the seasons now, and the times it was mended. */ slip: number;
  mended: [number, number][];
  made: number;
  /** Others who keep it. */ users: { id: number; name: string }[];
}
export interface FigureD extends Figure {
  /** Share of the year at which it stands highest at midnight. */ high: number;
  from: string;
}
export interface SkyD {
  id: number;
  name: string;
  year: number;
  lat: number;
  home: number;
  band: { name: string; gloss: string; tale: string };
  figures: FigureD[];
  moons: string[];
  wanderers: string[];
  learning: string;
  told: number;
  posts: { id: number; name: string; y: number }[];
  seen: { y: number; s: string }[];
  cal: CalendarD | null;
}
export interface PeopleD {
  id: number;
  name: string;
}
function calendar(w: World, c: Culture): CalendarD | null {
  const cal = calendarOf(w, c);
  const d = calendarDate(w, c);
  if (!cal || !d) return null;
  const h = heavensOf(w.cfg);
  const L = layoutOf(cal, h);
  return {
    id: cal.id,
    name: nameOfCalendar(w, cal),
    kind: cal.kind,
    ...d,
    how: howItCounts(w, cal),
    newYear: newYear(cal, h),
    months: monthsOf(w, cal, c),
    outside: L.outside,
    week: weekOf(w, cal),
    rounds: L.rounds ?? null,
    start: cal.start,
    slip: Math.round(cal.slip),
    mended: cal.mended,
    made: cal.y,
    users: w.cultures
      .filter(q => q && !q.died && q.id !== c.id && q.cal === cal.id)
      .sort((a, b) => b.pop - a.pop)
      .slice(0, 6)
      .map(q => ({ id: q.id, name: q.name })),
  };
}
/** How far a people has come in reading the sky, in one sentence. */
function learning(c: Culture): string {
  const l = c.stars!;
  if (l.sun) return `Since year ${l.sun} its astronomers hold that the world goes round the sun.`;
  if (l.told) {
    return `It foretold its first eclipse in year ${l.told}, and takes signs in the sky more calmly since then.`;
  }
  if (l.know >= WATCH.astrology) {
    return 'Its astrologers write down what they see, and tell rulers what it means.';
  }
  return 'Nobody writes anything down. The old teach the figures to the young, on clear nights.';
}
export function skyD(w: World, ref: number): SkyD | null {
  const c = w.cultures[ref];
  if (!c?.stars) return null;
  const h = heavensOf(w.cfg);
  const l = c.stars;
  const name = (kind: number, i: number) => nativeName(w, c, hash(w.langs[c.lang].seed, kind, i), 2);
  return {
    id: c.id,
    name: c.name,
    year: w.year,
    lat: latOf(w.m, c.home),
    home: c.home,
    band: { name: name(3, 0), gloss: l.band[0], tale: l.band[1] },
    figures: figuresOf(w, c).map(f => ({
      ...f,
      high: highAt(h, f.lines),
      from: f.of ? (w.cultures[f.of]?.name ?? '') : '',
    })),
    moons: h.moons.map((_, i) => name(1, i)),
    wanderers: h.wanderers.map((_, i) => name(2, i)),
    learning: learning(c),
    told: l.told ?? 0,
    posts: (w.heavens?.posts ?? [])
      .filter(p => !p.gone && w.cul[w.cities[p.city].cell] === c.id)
      .map(p => ({ id: p.city, name: w.cities[p.city].name, y: p.y })),
    seen: (w.heavens?.seen ?? [])
      .filter(x => x.cul === c.id && !x.s.startsWith(SIGN.eclipse))
      .slice(-6)
      .reverse()
      .map(x => ({ y: x.y, s: x.s })),
    cal: calendar(w, c),
  };
}
/** Living peoples with a sky, the most numerous first. */
export const skyPeoples = (w: World): PeopleD[] =>
  w.cultures
    .filter(c => c && !c.died && c.stars)
    .sort((a, b) => b.pop - a.pop)
    .map(c => ({ id: c.id, name: c.name }));

export interface CourtD {
  cul: number;
  people: string;
  say: string;
  calendar: string;
  day: number;
  month: string;
  sign: { name: string; gloss: string; tale: string } | null;
  ruler: string;
}
/** The date at court, and the sign the ruler was born under. */
export function skyCourt(w: World, ref: number): CourtD | null {
  const p = w.pol[ref];
  if (!p || p.died) return null;
  const c = w.cultures[p.cul];
  const cal = calendarOf(w, c);
  const d = calendarDate(w, c, w.year, p);
  if (!cal || !d) return null;
  const s = signOf(w, c, p.ruler);
  return {
    cul: c.id,
    people: c.name,
    say: d.say,
    calendar: nameOfCalendar(w, cal),
    day: d.day,
    month: d.month,
    sign: s && { name: s.name, gloss: s.gloss, tale: s.tale },
    ruler: p.ruler.name,
  };
}
