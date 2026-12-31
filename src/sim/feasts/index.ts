// Feasts. A people keeps the days when the land gives something, and the days on which something happened to it. The reason is
// forgotten long before the feast is. Then a better one is found, or a priest brings one along. A people that is ruled by
// others keeps its days all the more, and a street full of people who remember something is a street full of people.
import { C, F, P, V, ev, know, woven } from '../core';
import { calendarOf, layoutOf } from '../calendar';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { cap, wordFor, type Concept } from '../language';
import { chance, hash, hash01, pick, wpick } from '../rng';
import { num } from '../rules';
import { heavensOf, latOf } from '../sky';
import { TK } from '../tech';
import type { Culture, Polity, World } from '../types';
import { BELIEVED, CUSTOMS, PAST_WORD, SEASONS, isSeason, type PastKey, type RootKey, type SeasonKey } from './kinds';
import { banned, begun, forgotten, passedOn, taken } from './told';

export interface Feast {
  id: number;
  name: string;
  gloss: [Concept, Concept];
  y: number;
  cul: number;
  root: RootKey;
  /** What it is really about. Comes after "because", and may hold references. */ why: string;
  /** When it falls, as a share of the sun's year, in the year it began. */ at: number;
  /** Rows of CUSTOMS. */ does: number[];
  /** What people have said it is for since, newest last. */ told: { y: number; s: string; rel?: number }[];
  from?: number;
  /** How much each people keeps it, 0 to 1. */ kept: Record<number, number>;
  /** When its day last ended in stones. */ loud?: number;
  died?: number;
}
export interface Feasts {
  all: Feast[];
  known: Record<number, number[]>;
  /** What a people has been through lately: when it was sick, and who ruled it when. */
  felt: Record<number, { sick?: number; under?: [realm: number, since: number, last: number] }>;
  /** Realms that have forbidden the days of a people they rule. */ bans: Record<number, { f: number; y: number }>;
}
const EVERY = 4;
const LAW = {
  begin: 0.014,
  /** How likely a people is to keep a day for something that happened to it. */ remember: 0.4,
  copy: 0.012,
  most: 6,
  forget: 0.02,
  /** Years after which the last who had it from somebody who was there are gone. */ memory: 110,
  claim: 0.02,
  ban: 0.03,
  riot: 0.03,
  /** Years before the same day can go wrong again. */ calm: 40,
};
export const keeps = (f: Feast, cul: number) => f.kept[cul] ?? 0;
/** The feasts of a people, the best kept first. */
export const feastsOf = (w: World, cul: number): Feast[] =>
  (w.feasts?.known[cul] ?? [])
    .map(id => w.feasts!.all[id - 1])
    .filter(f => keeps(f, cul) > 0.08)
    .sort((a, b) => keeps(b, cul) - keeps(a, cul) || a.id - b.id);
/** Where in the sun's year a feast falls by now. Under a calendar that ignores the seasons it wanders through them. */
export function fallsAt(w: World, c: Culture, f: Feast): number {
  const cal = calendarOf(w, c);
  if (!cal || (cal.kind !== 'moon' && cal.kind !== 'wanderer' && cal.kind !== 'count')) return f.at;
  const h = heavensOf(w.cfg);
  const days = layoutOf(cal, h).length;
  const drift = ((w.year - Math.max(f.y, cal.y)) * (days - h.year)) / h.year;
  return (((f.at + drift) % 1) + 1) % 1;
}

function named(w: World, c: Culture, first: Concept): [string, [Concept, Concept]] {
  const tails: Concept[] = ['great', 'fire', 'moon', 'white', 'mother', 'star', 'old', 'red', 'new', 'king'];
  let out: [string, [Concept, Concept]] = ['', [first, 'great']];
  for (let k = 0; k < 8; k++) {
    const second = pick(
      w,
      tails.filter(q => q !== first),
    );
    const name = cap((wordFor(w.langs, c.lang, second) + wordFor(w.langs, c.lang, first)).slice(0, 12));
    out = [name, [second, first]];
    if (!w.feasts!.all.some(q => q.name === name)) break;
  }
  return out;
}
/** A people takes up a feast. */
function learns(w: World, f: Feast, cul: number, how: number) {
  f.kept[cul] = how;
  const list = (w.feasts!.known[cul] ??= []);
  if (!list.includes(f.id)) list.push(f.id);
}
const GRAVE: RootKey[] = ['sickness', 'ruined'];
function customs(w: World, c: Culture, root: RootKey): number[] {
  const mood = GRAVE.includes(root) ? 'glad' : 'grave';
  const had = new Set(feastsOf(w, c.id).flatMap(f => f.does));
  const all = CUSTOMS.map((_, i) => i).filter(i => CUSTOMS[i].mood !== mood || root === 'longnight');
  const weigh = (i: number) => CUSTOMS[i].fit(w, c) * (had.has(i) ? 0.05 : 1);
  const one = wpick(w, all, weigh) ?? 0;
  const two = wpick(
    w,
    all.filter(i => i !== one),
    weigh,
  );
  return two === undefined || chance(w, 0.35) ? [one] : [one, two];
}
type Seed = Pick<Feast, 'root' | 'why' | 'at'> & Partial<Pick<Feast, 'does' | 'from' | 'told'>>;
function add(w: World, c: Culture, q: Seed, how: number): Feast {
  const all = w.feasts!.all;
  const [name, gloss] = named(w, c, isSeason(q.root) ? SEASONS[q.root].word : PAST_WORD[q.root]);
  const f: Feast = {
    does: customs(w, c, q.root),
    told: [],
    ...q,
    id: all.length + 1,
    name,
    gloss,
    y: w.year,
    cul: c.id,
    kept: {},
  };
  all.push(f);
  learns(w, f, c.id, how);
  return f;
}
/** A day that the land asks for. */
function bySeason(w: World, c: Culture) {
  const had = new Set(feastsOf(w, c.id).map(f => f.root));
  const free = (Object.keys(SEASONS) as SeasonKey[]).filter(k => !had.has(k));
  const root = wpick(w, free, k => SEASONS[k].fit(w, c));
  if (!root) return;
  const s = SEASONS[root];
  const at = latOf(w.m, c.home) < 0 ? (s.at + 0.5) % 1 : s.at;
  const f = add(w, c, { root, why: s.why, at }, 0.45);
  if (heard(f, 5)) ev(w, 'culture', 0, woven(w, ...begun(C(c), nearCity(w, c.home), f.name, f.why, false)), c.home);
}
/** Most feasts begin and change without anybody writing it down. One in so many gets into the chronicle. */
const heard = (f: Feast, one: number) => hash(f.id, one, 21) % one === 0;
interface Land {
  /** All of its people, in thousands, and how many of them are sick. */ pop: number;
  sick: number;
  /** How many live under each realm of another people. */ under: Map<number, number>;
  unrest: number;
}
/** What happened to a people lately that is worth a day. The largest thing first. */
function lately(w: World, c: Culture, land: Land): { root: PastKey; why: string; key: string } | null {
  const felt = (w.feasts!.felt[c.id] ??= {});
  const sick = land.sick / Math.max(1, land.pop);
  if (sick > 0.25) felt.sick = w.year;
  let ruler = -1;
  for (const [id, n] of land.under) if (n > land.pop * 0.6) ruler = id;
  const was = felt.under;
  if (ruler >= 0) felt.under = was?.[0] === ruler ? [ruler, was[1], w.year] : [ruler, w.year, w.year];
  else if (was && w.year - was[2] > 3) {
    delete felt.under;
    if (was[2] - was[1] > 25 && [...land.under.values()].every(n => n < land.pop * 0.3)) {
      return { root: 'free', key: `u${was[0]}`, why: `in year ${w.year} ${P(w.pol[was[0]])} no longer ruled them` };
    }
  }
  if (felt.sick && sick < 0.03) {
    const y = felt.sick;
    delete felt.sick;
    if (w.year - y < 30) return { root: 'sickness', key: `s${y}`, why: `the great sickness let go of them, about year ${y + EVERY}` };
  }
  for (const t of w.cities) {
    if (!t || w.cul[t.cell] !== c.id) continue;
    const s = t.scars?.[t.scars.length - 1];
    if (s && s[1] > 0.5 && w.year - s[0] < EVERY && t.peak > 12) {
      return { root: 'ruined', key: `r${t.id}`, why: `much of ${V(t)} was lost in year ${s[0]}, ${s[2]}` };
    }
  }
  for (let k = w.wars.length - 1; k >= Math.max(0, w.wars.length - 60); k--) {
    const q = w.wars[k];
    if (!q?.to || w.year - q.to >= EVERY || q.dead < 20) continue;
    const win = [q.a[0], q.d[0]].map(id => w.pol[id]).find(p => p && q.result.startsWith(`${p.name} `) && !q.result.includes('becomes'));
    if (win?.cul === c.id) {
      return { root: 'won', key: `w${q.id}`, why: `${P(win)} won the ${q.name} in year ${q.to}` };
    }
  }
  const r = w.religions[w.rel[c.home]];
  if (r && !r.folk && r.founder && !feastsOf(w, c.id).some(f => f.root === 'called') && chance(w, r.hier * 0.3)) {
    return { root: 'called', key: `f${r.id}`, why: `${r.founder} first preached ${F(r)} on this day, in year ${r.born}` };
  }
  return null;
}
function copy(w: World, c: Culture) {
  const near = new Set<number>();
  for (let d = 0; d < 8; d++) {
    const j = w.m.nb[c.home * 8 + d];
    if (j >= 0 && w.cul[j] && w.cul[j] !== c.id) near.add(w.cul[j]);
  }
  for (const id of w.alive) {
    const p = w.pol[id];
    if (p.cul !== c.id) continue;
    for (const [other, r] of p.relto) if (r.op > 0.35 && !w.pol[other].died && w.pol[other].cul !== c.id) near.add(w.pol[other].cul);
  }
  const from = [...near].sort((a, b) => a - b).filter(k => w.cultures[k] && !w.cultures[k].died);
  if (!from.length) return;
  const other = w.cultures[pick(w, from)];
  const had = new Set(feastsOf(w, c.id).map(f => f.root));
  const f = feastsOf(w, other.id).find(q => !had.has(q.root) && !keeps(q, c.id));
  if (!f || !chance(w, 0.3 + c.tr[2])) return;
  const does = [f.does[0], ...customs(w, c, f.root).slice(0, 1)].filter((x, i, a) => a.indexOf(x) === i);
  const g = add(w, c, { root: f.root, why: f.why, at: f.at, from: f.id, does, told: f.told.slice(-1) }, 0.3);
  if (heard(g, 3)) ev(w, 'culture', 0, woven(w, ...passedOn(C(c), C(other), f.name, g.name)), c.home);
}
/** The true reason goes with the last who had it from somebody. Books keep it longer, for those who read them. */
function reasons(w: World, c: Culture, f: Feast, mine: Feast[]) {
  if (f.cul !== c.id) return;
  const last = f.told[f.told.length - 1];
  const since = w.year - (last?.y ?? f.y);
  const r = w.religions[w.rel[c.home]];
  if (r && !r.folk && r.founder && !mine.some(q => q.told.some(t => t.rel === r.id)) && f.root !== 'called' && since > 40 && chance(w, LAW.claim * EVERY * r.hier * r.zeal * num(w, 'feasts.claims'))) {
    f.told.push({ y: w.year, s: `it is the day of ${r.founder}, who began ${F(r)}`, rel: r.id });
    if (heard(f, 3)) ev(w, 'faith', 0, woven(w, ...taken(F(r), f.name, r.founder)), c.home);
    return;
  }
  // Rain and harvest explain themselves every year.
  if (isSeason(f.root) || since < LAW.memory * (know(w, c.home, TK.writing) ? 2.5 : 1)) return;
  if (!chance(w, LAW.forget * EVERY * num(w, 'feasts.forgets'))) return;
  const used = new Set(w.feasts!.all.flatMap(q => q.told.map(t => t.s)));
  const free = BELIEVED.filter(s => !used.has(s));
  const s = pick(w, free.length ? free : BELIEVED);
  f.told.push({ y: w.year, s });
  if (heard(f, 5)) ev(w, 'culture', 0, woven(w, ...forgotten(C(c), f.name, s)), c.home);
}
/** How well each feast is kept, and what the day does to the towns that keep it. */
function season(w: World, c: Culture, land: Land, cells: number[]) {
  const mine = feastsOf(w, c.id);
  const ruled = Math.max(0, ...land.under.values()) / Math.max(1, land.pop);
  mine.forEach((f, k) => {
    const proud = !isSeason(f.root) ? 0.35 * ruled : 0;
    const goal = clamp(0.85 - 0.13 * k + proud + 0.2 * (hash01(f.id, c.id, 4) - 0.5) - (land.sick > land.pop * 0.2 ? 0.4 : 0));
    f.kept[c.id] = clamp(keeps(f, c.id) + (goal - keeps(f, c.id)) * 0.12);
    reasons(w, c, f, mine);
  });
  const joy = mine.reduce((s, f) => s + keeps(f, c.id), 0) * 0.004 * EVERY * num(w, 'feasts.joy');
  if (joy) for (const i of cells) w.unrest[i] = clamp(w.unrest[i] - joy * w.unrest[i]);
  const past = mine.length < LAW.most ? lately(w, c, land) : null;
  if (past && !mine.some(f => f.why === past.why) && chance(w, LAW.remember * num(w, 'feasts.remembers'))) {
    const f = add(w, c, { root: past.root, why: past.why, at: (hash(w.year, c.id, 8) % 365) / 365 }, 0.6);
    ev(w, 'culture', past.root === 'called' ? 0 : 1, woven(w, ...begun(C(c), nearCity(w, c.home), f.name, f.why, true)), c.home);
  } else if (mine.filter(f => isSeason(f.root)).length < 3 && chance(w, LAW.begin * EVERY)) bySeason(w, c);
  else if (mine.length < LAW.most && chance(w, LAW.copy * EVERY)) copy(w, c);
  if (mine.length && ruled > 0.5) street(w, c, mine, land, cells);
}
/** A feast under foreign rule: the ruler forbids it, or the square is full on the day and somebody starts to sing. */
function street(w: World, c: Culture, mine: Feast[], land: Land, cells: number[]) {
  const [id] = [...land.under].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  const p: Polity = w.pol[id];
  const B = w.feasts!.bans;
  const f = mine.find(q => !isSeason(q.root) && keeps(q, c.id) > 0.3 && !keeps(q, p.cul));
  if (!f || p.died) return;
  const town = w.cities.reduce<World['cities'][number] | null>(
    (a, t) => (t && !t.dead && w.own[t.cell] === id && w.cul[t.cell] === c.id && t.pop > (a?.pop ?? 2) ? t : a),
    null,
  );
  if (!town) return;
  const anger = land.unrest / Math.max(1, land.pop);
  const stir = (by: number) => {
    for (const i of cells) if (w.own[i] === id) w.unrest[i] = clamp(w.unrest[i] + by);
  };
  const hard = clamp(p.ruler.mart * 0.5 + p.ruler.amb * 0.5 - p.ruler.dipl * 0.4);
  if (!B[id] && chance(w, LAW.ban * EVERY * hard * num(w, 'feasts.bans'))) {
    B[id] = { f: f.id, y: w.year };
    f.kept[c.id] = clamp(keeps(f, c.id) + 0.25);
    stir(0.05);
    ev(
      w,
      'culture',
      1,
      woven(w, ...banned(`${p.ruler.name} of ${P(p)}`, C(c), f.name, f.why.replace(/ on this day,/, ''), V(town))),
      town.cell,
    );
  } else if (anger > 0.3 && w.year - (f.loud ?? -99) > LAW.calm && chance(w, LAW.riot * EVERY * anger * 2 * num(w, 'feasts.riots'))) {
    f.loud = w.year;
    stir(0.14);
    ev(
      w,
      'culture',
      1,
      woven(
        w,
        [
          `${V(town)} is full for ${f.name}, and the soldiers of ${P(p)} are in the way`,
          `On the day of ${f.name} the ${C(c)} walk through ${V(town)} as they do every year, and this time they do not go home`,
          `Somebody in ${V(town)} sings the old song of ${f.name} under the window of the governor`,
        ],
        ['. By evening the customs house is on fire', '. There are stones, then spears', '. It takes four days to clear the streets, and longer to clear the walls'],
      ),
      town.cell,
    );
  }
}
/** A ban is lifted. How it was kept, how long it stood and who lifts it are all known. */
function allowed(w: World, p: Polity, f: Feast, since: number): string[][] {
  const years = w.year - since;
  const [realm, who] = [P(p), p.ruler.name];
  const best = Math.max(0, ...Object.values(f.kept));
  const after = [`. It had been forbidden for ${years} years`];
  if (best > 0.6) after.push(`. The ${C(w.cultures[f.cul])} had not noticed that it was over`, '. It had been held in kitchens all that time');
  else after.push('. Some have to be told how it goes', '. The old ones remember the songs, and the young ones the penalty');
  if (p.ruler.from > since) after.push(`. The ban was older than the reign of ${who}`);
  else after.push(`. ${who} had forbidden it, and now cannot say why`);
  if (years > 40) after.push('. Hardly anybody alive has seen it done in the street');
  return [
    [
      `${realm} allows ${f.name} again`,
      `${who} of ${realm} lifts the ban on ${f.name}`,
      `${f.name} may be kept in ${realm} once more`,
      `The law against ${f.name} is struck out in ${realm}`,
    ],
    after,
  ];
}
/** Realms that change their mind, and feasts that nobody is left to keep. */
function tidy(w: World) {
  const { all, known, bans } = w.feasts!;
  for (const k in bans) {
    const p = w.pol[+k];
    const f = all[bans[k].f - 1];
    if (!p.died && p.ruler.dipl <= 0.6 && w.year - bans[k].y < 70) continue;
    if (!p.died && Object.keys(f.kept).length) {
      ev(w, 'culture', 0, woven(w, ...allowed(w, p, f, bans[k].y)), p.cap);
    }
    delete bans[k];
  }
  for (const f of all) {
    if (f.died) continue;
    for (const k in f.kept) if (w.cultures[k].died) delete f.kept[k];
    if (!Object.keys(f.kept).length) f.died = w.year;
  }
  for (const k in known) if (w.cultures[k].died) delete known[k];
}
/** One year of feasts. A quarter of the peoples is looked at each year. */
export function feasts(w: World) {
  w.feasts ??= { all: [], known: {}, felt: {}, bans: {} };
  const due = new Map<number, { land: Land; cells: number[] }>();
  for (const c of w.cultures) {
    if (!c || c.died || c.pop < 15 || (w.year + c.id) % EVERY || w.langs[c.lang].real) continue;
    due.set(c.id, { land: { pop: 0, sick: 0, under: new Map(), unrest: 0 }, cells: [] });
  }
  for (const i of due.size ? w.m.landCells : []) {
    const d = due.get(w.cul[i]);
    if (!d || w.pop[i] <= 0) continue;
    const by = w.pop[i];
    d.cells.push(i);
    d.land.pop += by;
    d.land.unrest += by * w.unrest[i];
    if (w.plag[i] > 0) d.land.sick += by;
    const p = w.own[i] ? w.pol[w.own[i]] : null;
    if (p && p.cul !== w.cul[i]) d.land.under.set(p.id, (d.land.under.get(p.id) ?? 0) + by);
  }
  for (const [id, d] of due) if (d.cells.length) season(w, w.cultures[id], d.land, d.cells);
  if (w.year % 10 === 0) tidy(w);
}
