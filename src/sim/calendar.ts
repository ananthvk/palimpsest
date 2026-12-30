// How a people counts time. A calendar begins with whatever is plainest in its land: a moon over open grass, a flood, the
// harvest, a bright wandering star, or a round of named days where every season is alike. The count never fits, because no
// sky is made of whole numbers, and so calendars slip, are mended by those who know the sky, and spread with crowns and creeds.
import { C, F, V } from './core';
import { cap, word } from './language';
import { hash, hash01, pick, type HasRng } from './rng';
import { B } from './kinds';
import { heavensOf, latOf, roundOf, type Heavens } from './sky';
import type { Culture, Polity, World } from './types';

export type CalKind = 'moon' | 'sun' | 'both' | 'wanderer' | 'harvest' | 'flood' | 'count';
export interface Calendar {
  id: number;
  seed: number;
  /** The people that made it, and when. */ by: number;
  y: number;
  kind: CalKind;
  /** The moon or the wandering star it follows. */ body: number;
  /** The land it was made for, which decides what its months are called. */ home: number;
  /** How well it is mended: 0 by eye, 1 a simple rule, 2 a good one, 3 better than anyone needs. */ level: number;
  /** Share of the year at which its year begins, and what is seen on that day. */ start: number;
  /** How its years are told apart. Without writing they have names and no numbers. */ years:
    'names' | 'reign' | 'era';
  /** The first year of its count, and what happened then. */ epoch: number;
  since: string;
  /** Days it has slipped against the seasons. */ slip: number;
  /** Times it was mended: year and days dropped or added. */ mended: [number, number][];
  /** The faith it belongs to, if one made it its own. */ faith?: number;
}
export const CALENDAR = {
  /** Days a calendar may slip before anyone important notices. */ bear: 9,
  /** Longest rule that each level of learning can find: so many years before the leaps repeat. */ rule: [
    1, 6, 34, 160,
  ],
};
const NEW_YEAR = [
  ['the shortest day', 0],
  ['the day when light and dark are equal, in spring', 0.25],
  ['the longest day', 0.5],
  ['the day when light and dark are equal, in autumn', 0.75],
] as const;

// ---- what the sky allows
/** Moons are grouped when they are very quick, so that a month is worth naming. */
function monthOf(h: Heavens, body: number): { days: number; group: number } {
  const m = h.moons[body]?.month ?? 30;
  let group = 1;
  while (h.year / (m * group) > 18) group++;
  return { days: m * group, group };
}
/** Best fraction for a leftover, with a denominator no larger than `most`. The oldest problem in astronomy. */
export function ruleFor(part: number, most: number): [number, number] {
  let best: [number, number] = [part >= 0.5 ? 1 : 0, 1];
  let low = Math.abs(part - best[0]);
  for (let q = 2; q <= most; q++) {
    const p = Math.round(part * q);
    const e = Math.abs(part - p / q);
    if (e < low - 1e-7) {
      low = e;
      best = [p, q];
    }
  }
  return best;
}
export interface Layout {
  /** Days of each month in a common year. */ months: number[];
  /** Days that belong to no month. */ outside: number;
  /** Mean length of its year in days. */ length: number;
  /** The rule for leaps: so many times in so many years, and what is added. */ leap:
    [number, number, 'day' | 'month'] | null;
  /** Days it gains or loses on the seasons each year. A calendar that ignores the seasons slips by nothing. */ err: number;
  /** The two rounds of day names, for a calendar made of rounds. */ rounds?: [number, number];
}
const split = (total: number, n: number) =>
  Array.from(
    { length: n },
    (_, i) => Math.floor(((i + 1) * total) / n + 1e-6) - Math.floor((i * total) / n + 1e-6),
  );

/** Works out months and leaps from the sky. Kept apart from the record, so that a mended rule changes everything at once. */
export function layoutOf(c: Calendar, h: Heavens): Layout {
  const Y = h.year;
  const whole = Math.floor(Y);
  if (c.kind === 'moon' || c.kind === 'both') {
    const m = monthOf(h, c.body);
    const n = Math.max(1, Math.floor(Y / m.days));
    const months = split(n * m.days, n);
    if (c.kind === 'moon') return { months, outside: 0, length: n * m.days, leap: null, err: 0 };
    const [p, q] = ruleFor(Y / m.days - n, CALENDAR.rule[c.level] >= 34 ? 40 : CALENDAR.rule[c.level] + 2);
    const length = (n + p / q) * m.days;
    // Without a rule the elders add a month when the seasons look wrong, and that keeps it roughly true.
    if (!c.level) return { months, outside: 0, length: Y, leap: null, err: 0 };
    return { months, outside: 0, length, leap: p ? [p, q, 'month'] : null, err: length - Y };
  }
  if (c.kind === 'wanderer') {
    const length = Math.max(20, Math.round(roundOf(h, h.wanderers[c.body])));
    const n = Math.max(2, Math.min(20, Math.round(length / (24 + (c.seed % 13)))));
    return { months: split(length, n), outside: 0, length, leap: null, err: 0 };
  }
  if (c.kind === 'count') {
    const a = 9 + (c.seed % 6);
    let b = 16 + (hash(c.seed, 2) % 9);
    while (common(a, b) > 1) b++;
    return { months: split(a * b, a), outside: 0, length: a * b, leap: null, err: 0, rounds: [a, b] };
  }
  if (c.kind === 'harvest' || c.kind === 'flood') {
    // Uneven months, each as long as its work. The land itself says when the year begins, so nothing slips.
    const n = Math.max(3, Math.min(9, Math.round(whole / 52) + (c.seed % 3) - 1));
    const share = Array.from({ length: n }, (_, i) => 0.6 + hash01(c.seed, i, 5));
    const sum = share.reduce((a, b) => a + b, 0);
    let past = 0;
    let used = 0;
    const months = share.map(s => {
      past += s;
      const d = Math.round((whole * past) / sum) - used;
      used += d;
      return d;
    });
    return { months, outside: 0, length: Y, leap: null, err: 0 };
  }
  const days = solarMonth(c, h, whole);
  const n = Math.floor(whole / days);
  const [p, q] = ruleFor(Y - whole, CALENDAR.rule[c.level]);
  const length = whole + (c.level ? p / q : 0);
  return {
    months: Array.from({ length: n }, () => days),
    outside: whole - n * days,
    length,
    leap: c.level && p ? [p, q, 'day'] : null,
    err: length - Y,
  };
}
const common = (a: number, b: number): number => (b ? common(b, a % b) : a);
/** A round number of days that nearly divides the year, near the moon if there is one, for old times' sake. */
function solarMonth(c: Calendar, h: Heavens, whole: number): number {
  const like = h.moons.length ? monthOf(h, 0).days : 24;
  let best = 30;
  let low = 1e9;
  for (let d = 16; d <= 45; d++) {
    const n = Math.floor(whole / d);
    if (n < 5 || n > 24) continue;
    const s =
      (whole - n * d) * 0.5 + Math.abs(d - like) * 0.35 + hash01(c.seed, d, 6) * 4 + (d % 10 ? 1.5 : 0);
    if (s < low) {
      low = s;
      best = d;
    }
  }
  return best;
}

// ---- making one
/** What a people would count by, given its land, its sky and how it lives. */
export function chooseKind(
  w: World,
  c: Culture,
  g: HasRng,
  written: boolean,
): { kind: CalKind; body: number } {
  const h = heavensOf(w.cfg);
  const m = w.m;
  const i = c.home;
  const lat = Math.abs(latOf(m, i));
  // Seasons one can feel: how much the noon sun moves, far from the equator.
  const seasons = Math.min(1, (h.tilt / 23) * (lat / 40));
  const b = m.biome[i];
  const open = b === B.Desert || b === B.Steppe || b === B.Savanna || b === B.Tundra;
  const moon = h.moons.length ? 1 : 0;
  const bright = h.wanderers.reduce((a, p, k) => (p.mag < h.wanderers[a].mag ? k : a), 0);
  const river = m.flux[i] > 25;
  const fits = moon && h.year / h.moons[0].month > 3;
  const s: Record<CalKind, number> = {
    moon: fits ? (open ? 1.5 : 0.6) + (m.coast[i] ? 0.5 : 0) - (written ? 0.35 * seasons : 0) : 0,
    both: fits && written ? 0.5 + 1.1 * seasons : 0,
    sun: written ? 0.35 + 0.8 * seasons + c.tr[3] * 0.6 : 0.15 * seasons,
    wanderer: h.wanderers.length ? (h.wanderers[bright].mag < -2.5 ? 0.22 : 0.1) + (moon ? 0 : 0.4) : 0,
    harvest: (written ? 0.15 : 0.9) * (0.3 + seasons) * (open ? 0.4 : 1),
    flood: river ? (open ? 1.6 : 0.5) : 0,
    count: (1 - seasons) * (written ? 0.8 : 0.3) * (0.4 + c.tr[1]) + (moon ? 0 : 0.3),
  };
  let kind: CalKind = 'harvest';
  let top = 0;
  for (const k of Object.keys(s) as CalKind[]) {
    const v = s[k] * (0.55 + hash01(g.rng, k.length * 31 + k.charCodeAt(0)));
    if (v > top) {
      top = v;
      kind = k;
    }
  }
  return { kind, body: kind === 'wanderer' ? bright : 0 };
}
export function newCalendar(w: World, c: Culture, g: HasRng, written: boolean): Calendar {
  const cals = w.heavens!.cals;
  const seed = hash(w.cfg.seed, c.id, w.year);
  const cal: Calendar = {
    id: cals.length,
    seed,
    by: c.id,
    y: w.year,
    ...chooseKind(w, c, g, written),
    home: c.home,
    level: 0,
    start: NEW_YEAR[seed % 4][1],
    years: 'names',
    epoch: w.year,
    since: '',
    slip: 0,
    mended: [],
  };
  cals.push(cal);
  if (written) number(w, c, cal, g);
  return cal;
}
/** Starts counting years, from something this people really remembers. */
export function number(w: World, c: Culture, cal: Calendar, g: HasRng) {
  const realm = realmOf(w, c);
  if (realm && c.tr[3] < 0.42 && hash01(cal.seed, 8) < 0.7) {
    cal.years = 'reign';
    return;
  }
  cal.years = 'era';
  const o: [number, string][] = [];
  const town = w.cities.reduce(
    (a, t) => (t && !t.dead && w.cul[t.cell] === c.id && (!a || t.founded < a.founded) ? t : a),
    null as World['cities'][0] | null,
  );
  if (town) o.push([town.founded, `the founding of ${V(town)}`]);
  if (realm) {
    const h = w.dyn[realm.dyn];
    o.push([h.from, `the first year of the ${h.name}`]);
  }
  const r = w.religions[w.rel[c.home]];
  if (r && !r.folk) o.push([r.born, `the first words of ${F(r)}`]);
  const seen = (w.heavens?.seen ?? []).filter(x => x.kind === 'eclipse' && x.cul === c.id);
  if (seen.length) o.push([seen[0].y, 'the day the sun went out']);
  if (!o.length || hash01(cal.seed, 9) < 0.16) {
    const back = 900 + (hash(cal.seed, 10) % 5200);
    o.length = 0;
    o.push([w.year - back, 'the making of the world, as their priests work it out']);
  }
  [cal.epoch, cal.since] = pick(g, o);
}
/** The largest living realm ruled by this people. */
export function realmOf(w: World, c: Culture): Polity | null {
  let best: Polity | null = null;
  for (const id of w.alive) {
    const p = w.pol[id];
    if (p.cul === c.id && (!best || p.cells > best.cells)) best = p;
  }
  return best;
}

// ---- names
type Season = 'cold' | 'warming' | 'warm' | 'cooling';
const MONTHS: Record<Season, string[]> = {
  cold: [
    'Deep snow',
    'Long nights',
    'Empty jars',
    'Mended nets',
    'Ice',
    'Old stories',
    'Thin soup',
    'Closed doors',
  ],
  warming: ['Thaw', 'Seed', 'First green', 'Mud', 'Newborns', 'Nests', 'Open doors', 'Rising water'],
  warm: [
    'High sun',
    'Haymaking',
    'Short nights',
    'Long evenings',
    'Dust',
    'First fruit',
    'Thunder',
    'Idle hands',
  ],
  cooling: ['Harvest', 'Full jars', 'Red leaves', 'Slaughter', 'Fog', 'Birds leaving', 'Debts', 'Firewood'],
};
const HOT: Record<Season, string[]> = {
  cold: [
    'Cool wind',
    'Clear nights',
    'Ripe fruit',
    'Weddings',
    'Gathering',
    'Low water',
    'Building',
    'Dry roads',
  ],
  warming: [
    'Heat',
    'White sky',
    'Cracked earth',
    'Burning grass',
    'Waiting',
    'Last wells',
    'Short tempers',
    'Haze',
  ],
  warm: ['First rain', 'Planting', 'Noisy nights', 'Fever', 'High water', 'Mud', 'Wet wood', 'Lightning'],
  cooling: ['Weeding', 'Last rain', 'Green grain', 'Harvest', 'Drums', 'Full jars', 'Birds', 'New roofs'],
};
/** What the work or the weather is at a share of the year, where the calendar was made. */
function seasonAt(w: World, home: number, at: number): Season {
  const s = latOf(w.m, home) < 0 ? (at + 0.5) % 1 : at;
  return s < 0.17 || s >= 0.92 ? 'cold' : s < 0.42 ? 'warming' : s < 0.67 ? 'warm' : 'cooling';
}
export interface MonthName {
  name: string;
  gloss: string;
  days: number;
  season: Season;
}
const monthWord = (w: World, c: Culture, key: number, syl: number) => {
  const s = word(w.langs, c.lang, key, syl);
  return cap(s.length > 2 ? s : word(w.langs, c.lang, key, syl + 1));
};
export function monthsOf(w: World, cal: Calendar, c: Culture): MonthName[] {
  const L = layoutOf(cal, heavensOf(w.cfg));
  const hot = w.m.temp[cal.home] > 0.62;
  const had = new Set<string>();
  const total = L.months.reduce((a, b) => a + b, 0) + L.outside;
  let past = 0;
  return L.months.map((days, i) => {
    const season = seasonAt(w, cal.home, (cal.start + (past + days / 2) / total) % 1);
    past += days;
    const list = (hot ? HOT : MONTHS)[season];
    let k = hash(cal.seed, i, 11) % list.length;
    for (let t = 0; t < list.length && had.has(list[k]); t++) k = (k + 1) % list.length;
    const again = had.has(list[k]);
    had.add(list[k]);
    // Months that go round the seasons cannot be named after them for long, so they carry numbers and old gods.
    const roams = cal.kind === 'moon' || cal.kind === 'wanderer' || cal.kind === 'count';
    return {
      name: monthWord(w, c, 8000 + (hash(cal.seed, i, 12) % 60000), 1 + (i % 2)),
      gloss: roams || again ? `${ORDER[i] ?? `Number ${i + 1}`}` : list[k],
      days,
      season,
    };
  });
}
const ORDER = [
  'First',
  'Second',
  'Third',
  'Fourth',
  'Fifth',
  'Sixth',
  'Seventh',
  'Eighth',
  'Ninth',
  'Tenth',
  'Eleventh',
  'Twelfth',
  'Thirteenth',
  'Fourteenth',
  'Fifteenth',
  'Sixteenth',
  'Seventeenth',
  'Eighteenth',
  'Nineteenth',
  'Twentieth',
];
/** Length of the week and what it is taken from. */
export function weekOf(w: World, cal: Calendar): { days: number; from: string } {
  const h = heavensOf(w.cfg);
  const lights = h.wanderers.length + h.moons.length + h.suns;
  const q = hash01(cal.seed, 21);
  if (h.moons.length && q < 0.4) {
    const d = Math.round(h.moons[cal.kind === 'moon' || cal.kind === 'both' ? cal.body : 0].month / 4);
    if (d >= 3 && d <= 14) return { days: d, from: 'a quarter of the moon' };
  }
  if (q < 0.7 && lights >= 4) return { days: lights, from: 'one day for every light that moves in the sky' };
  if (q < 0.88) return { days: 5, from: 'one day for every finger of a hand' };
  return { days: 4 + (hash(cal.seed, 22) % 7), from: 'the days between two markets' };
}

// ---- reading the date
export const calendarOf = (w: World, c: Culture | undefined): Calendar | null =>
  c?.cal === undefined ? null : (w.heavens?.cals[c.cal] ?? null);
/** Years of a calendar that have begun by a year of the world. A year of moons is short, so it runs ahead. */
export const countAt = (cal: Calendar, h: Heavens, year: number) =>
  Math.max(1, Math.floor(((year - cal.epoch) * h.year) / layoutOf(cal, h).length + 1e-6) + 1);
export interface LocalDate {
  /** For example: year 212 since the founding of Vel. May hold references. */ say: string;
  /** The number of the year, or 0 when years have only names or belong to rulers. */ n: number;
  /** Day and month at the turn of the world's year. */ day: number;
  month: string;
  /** Position in its own year, from 0 to 1. */ at: number;
}
/** What the date is in the calendar of a people, at the first day of a year of the world. Null before it keeps one. */
export function calendarDate(
  w: World,
  c: Culture,
  year = w.year,
  realm: Polity | null = realmOf(w, c),
): LocalDate | null {
  const cal = calendarOf(w, c);
  if (!cal) return null;
  const h = heavensOf(w.cfg);
  const L = layoutOf(cal, h);
  const total = L.months.reduce((a, b) => a + b, 0) + L.outside;
  const roams = Math.abs(L.length - h.year) > 3 && !L.leap;
  const day0 = roams
    ? ((((year - cal.epoch) * h.year) % L.length) + L.length) % L.length
    : ((((1 - cal.start) * h.year - cal.slip) % total) + total) % total;
  let left = Math.min(total - 1, Math.floor(day0));
  let month = 'days outside the months';
  for (const m of monthsOf(w, cal, c)) {
    if (left < m.days) {
      month = m.name;
      break;
    }
    left -= m.days;
  }
  let say = 'a year with a name and no number';
  let n = 0;
  if (cal.years === 'reign') {
    const r = realm?.ruler;
    const k = r ? year - r.from + 1 : 0;
    say = r && k > 0 ? `year ${k} of ${r.name}` : 'a year without a ruler to count by';
  } else if (cal.years === 'era') {
    n = countAt(cal, h, year);
    say = `year ${n} since ${cal.since}`;
  }
  return { say, n, day: left + 1, month, at: day0 / total };
}
/** One plain sentence on what the calendar follows. */
export function howItCounts(w: World, cal: Calendar): string {
  const h = heavensOf(w.cfg);
  const moon = h.moons[cal.body]?.name ?? 'the moon';
  const L = layoutOf(cal, h);
  const n = L.months.length;
  switch (cal.kind) {
    case 'moon': {
      const late = h.year - L.length;
      return late < 0.5
        ? `It follows ${moon} alone.`
        : `It follows ${moon} alone, ${n} months to a year. That year is ${Math.round(late)} days short, so its feasts wander through the seasons and are home again after ${Math.round(L.length / late)} years.`;
    }
    case 'both':
      return L.leap
        ? `Months follow ${moon} and years follow the sun. They do not fit, so ${L.leap[0] === 1 ? 'a month is' : `${L.leap[0]} months are`} added in every ${L.leap[1]} years.`
        : `Months follow ${moon}. When the seasons look wrong the elders add another month, usually after an argument.`;
    case 'sun':
      return `It follows the sun: ${n} months of ${L.months[0]} days${L.outside ? `, and ${L.outside} ${L.outside === 1 ? 'day that belongs' : 'days that belong'} to no month` : ''}. ${L.leap ? `${L.leap[0] === 1 ? 'A day is' : `${L.leap[0]} days are`} added in every ${L.leap[1]} years.` : 'It does not know about leap days, and so it slips.'}`;
    case 'wanderer':
      return `It follows the ${h.wanderers[cal.body].word} wandering star, which comes back to the same place by the sun every ${Math.round(L.length)} days. The seasons are not consulted.`;
    case 'harvest':
      return 'The year begins when the harvest is in. Months are as long as the work in them.';
    case 'flood':
      return 'The year begins when the river rises. Months are as long as the work in them.';
    case 'count':
      return `Two rounds of names turn against each other, one of ${L.rounds![0]} days and one of ${L.rounds![1]}. After ${L.length} days the same pair comes back, and that is a year. The sun has no part in it.`;
  }
}
/** The day on which its year begins, in words. */
export function newYear(cal: Calendar, h: Heavens): string {
  if (cal.kind === 'harvest') return 'the last day of the harvest';
  if (cal.kind === 'flood') return 'the first day of high water';
  if (cal.kind === 'count' || cal.kind === 'wanderer') return 'whenever the round is complete';
  const day = NEW_YEAR.find(x => x[1] === cal.start)![0];
  if (cal.kind === 'moon') return `every ${layoutOf(cal, h).months.length} moons, whatever the season`;
  return cal.kind === 'both' ? `the first new moon after ${day}` : day;
}
export const nameOfCalendar = (w: World, cal: Calendar) =>
  cal.faith ? `the calendar of ${F(w.religions[cal.faith])}` : `the calendar of the ${C(w.cultures[cal.by])}`;
