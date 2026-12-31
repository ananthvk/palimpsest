// Ways of war. How soldiers are arranged and moved is an invention like any other: someone tries it, it works on some
// ground against some enemies, the losers copy it, and a school of war teaches it to people who were never there. Every
// way has something that beats it, so no realm stays clever for long.
import { P, ev, fresh, woven } from './core';
import { learntByDefeat } from './tellings';
import { clamp } from './dmath';
import { ownName } from './naming';
import { chance, hash, wpick } from './rng';
import { has, TK } from './tech';
import type { Polity, World } from './types';

/** The ground of one province, as an army sees it. */
export interface Field {
  open: number;
  hills: number;
  woods: number;
  town: number;
  river: number;
  shore: number;
  cold: number;
}
interface Way {
  name: string;
  what: string;
  tech?: string;
  /** Not used any more once this is known. */ until?: string;
  /** How well it goes on this ground, about 0 to 1. */ fits: (f: Field) => number;
  /** For those who march, for those who wait, or both. */ side: 'march' | 'wait' | 'both';
  beats: string[];
}
const way = (
  name: string,
  what: string,
  side: Way['side'],
  tech: string | undefined,
  until: string | undefined,
  fits: Way['fits'],
  ...beats: string[]
): Way => ({ name, what, side, tech, until, fits, beats });
export const WAYS: Record<string, Way> = {
  ambush: way(
    'Ambush',
    'Wait in the trees until they are past, and then stop waiting',
    'wait',
    undefined,
    undefined,
    f => 0.2 + 0.7 * f.woods + 0.4 * f.hills,
    'column',
    'spears',
    'wedge',
  ),
  hillfort: way(
    'High ground',
    'Stand uphill and let them do the climbing',
    'wait',
    undefined,
    'flight',
    f => 0.15 + 0.9 * f.hills,
    'wedge',
    'volley',
    'crowd',
  ),
  crowd: way(
    'Everyone at once',
    'Run at them shouting. It has the advantage of being simple',
    'march',
    undefined,
    'gunpowder',
    f => 0.3 + 0.2 * f.open,
    'ambush',
  ),
  spears: way(
    'Spear wall',
    'Long spears, close together, and nobody steps back',
    'both',
    'bronze',
    'gunpowder',
    f => 0.25 + 0.6 * f.open - 0.4 * f.woods,
    'wedge',
    'crowd',
    'horsebow',
  ),
  shields: way(
    'Locked shields',
    'Each shield covers the next soldier. It only works if everyone likes each other',
    'both',
    'iron',
    'gunpowder',
    f => 0.35 + 0.3 * f.open + 0.3 * f.town,
    'crowd',
    'volley',
  ),
  column: way(
    'Marching in ranks',
    'Small groups that can turn, wait and take turns being tired',
    'march',
    'iron',
    'rifles',
    f => 0.45 + 0.25 * f.open,
    'spears',
    'crowd',
    'hillfort',
  ),
  wedge: way(
    'Horse wedge',
    'Riders in the shape of an axe, aimed at the thinnest place',
    'march',
    'riding',
    'rifles',
    f => 0.1 + 0.9 * f.open - 0.5 * f.woods - 0.4 * f.hills,
    'column',
    'volley',
    'shields',
  ),
  horsebow: way(
    'Shooting from the saddle',
    'Ride close, shoot, ride off, and come back tomorrow',
    'both',
    'riding',
    'rifles',
    f => 0.1 + 1 * f.open - 0.6 * f.woods,
    'shields',
    'column',
    'feint',
  ),
  feint: way(
    'The false retreat',
    'Run away convincingly. The difficult part is stopping',
    'both',
    'riding',
    undefined,
    f => 0.3 + 0.5 * f.open,
    'wedge',
    'crowd',
    'pike',
  ),
  volley: way(
    'Volleys',
    'Rows that shoot in turn, so that the sky is never empty',
    'wait',
    'steel',
    'flight',
    f => 0.4 + 0.3 * f.open + 0.2 * f.river,
    'crowd',
    'spears',
    'column',
  ),
  engines: way(
    'Siege lines',
    'Dig round the town, bring up the engines, and be patient at people',
    'march',
    'math',
    'flight',
    f => 0.1 + 0.9 * f.town,
    'walls',
    'shields',
  ),
  walls: way(
    'Behind the walls',
    'Fill the granary, close the gate, and wait for winter to fight for you',
    'wait',
    'masonry',
    'gunpowder',
    f => 0.1 + 0.8 * f.town + 0.2 * f.cold,
    'crowd',
    'horsebow',
    'column',
  ),
  scorch: way(
    'Burnt earth',
    'Leave them nothing to eat. It is your own barn, and that is the hard part',
    'wait',
    'law',
    undefined,
    f => 0.3 + 0.35 * f.cold + 0.25 * f.open,
    'engines',
    'lightning',
    'crowd',
  ),
  river: way(
    'Holding the crossing',
    'They have to come through the water one at a time',
    'wait',
    undefined,
    'flight',
    f => 0.05 + 0.95 * f.river,
    'column',
    'wedge',
    'crowd',
  ),
  landing: way(
    'From the sea',
    'Arrive where nobody has built anything to stop you',
    'march',
    'sailing',
    undefined,
    f => 0.05 + 0.85 * f.shore,
    'walls',
    'river',
  ),
  night: way(
    'Night march',
    'Walk all night and be somewhere impossible at breakfast',
    'march',
    'law',
    'electric',
    f => 0.4 + 0.2 * f.hills,
    'river',
    'hillfort',
    'volley',
  ),
  pike: way(
    'Pikes and guns',
    'Long spears to keep the horses off those who are loading',
    'both',
    'gunpowder',
    'rifles',
    f => 0.5 + 0.25 * f.open,
    'wedge',
    'horsebow',
    'shields',
  ),
  line: way(
    'The thin line',
    'Three rows, all shooting, all pretending to be calm',
    'both',
    'gunpowder',
    'rifles',
    f => 0.45 + 0.35 * f.open,
    'column',
    'pike',
    'spears',
  ),
  trench: way(
    'Trenches',
    'Dig. Then dig sideways. Then stay there for four years',
    'wait',
    'rifles',
    'computers',
    f => 0.55 + 0.2 * f.open,
    'line',
    'column',
    'landing',
  ),
  irregulars: way(
    'A war without uniforms',
    'By day they are farmers. There is no army to find',
    'wait',
    'printing',
    undefined,
    f => 0.3 + 0.5 * f.woods + 0.4 * f.hills,
    'lightning',
    'line',
    'engines',
  ),
  lightning: way(
    'Lightning war',
    'Engines, wings and radio, all through one hole, before anybody can telephone',
    'march',
    'radio',
    undefined,
    f => 0.35 + 0.55 * f.open,
    'trench',
    'volley',
    'walls',
  ),
  eyes: way(
    'War by machine',
    'Nobody on the hill, and nobody on the other hill either',
    'both',
    'computers',
    undefined,
    () => 0.75,
    'lightning',
    'trench',
    'feint',
  ),
  wards: way(
    'Circles and wards',
    'The ground itself is asked to hold them',
    'wait',
    'wards',
    undefined,
    f => 0.6 + 0.2 * f.hills,
    'wedge',
    'crowd',
    'engines',
    'lightning',
  ),
  storms: way(
    'Called weather',
    'It only rains on one side',
    'march',
    'battle',
    undefined,
    f => 0.6 + 0.2 * f.open,
    'volley',
    'line',
    'walls',
    'wards',
  ),
};
export interface Known {
  k: string;
  y: number;
  /** What it is called there. */ name: string;
  by: string;
  /** The realm it was learned from, or 0 if it was found by trying. */ from: number;
  used: number;
}
export const TACTICS = {
  most: 6,
  /** What a perfect fit is worth, and what being answered costs. */ gain: 0.42,
  lose: 0.3,
  try: 0.05,
  copy: 0.06,
};
export const waysOf = (p: Polity) => (p.ways ??= []);
const can = (p: Polity, k: string) => {
  const q = WAYS[k];
  return (!q.tech || has(p.k0, p.k1, TK[q.tech])) && !(q.until && has(p.k0, p.k1, TK[q.until]));
};
export function fieldAt(w: World, i: number): Field {
  const m = w.m;
  const rough = clamp((m.rough[i] - 1.2) / 1.5);
  return {
    open: clamp(1 - rough - m.trees[i]),
    hills: rough,
    woods: m.trees[i],
    town: w.city[i] ? 1 : 0,
    river: m.flux[i] > 18 ? 1 : 0,
    shore: m.coast[i] ? 1 : 0,
    cold: clamp(1 - (m.temp[i] + w.warm) * 2.4),
  };
}
const worth = (k: string, f: Field, side: 'march' | 'wait') => {
  const q = WAYS[k];
  return q.side === 'both' || q.side === side ? clamp(q.fits(f)) : 0;
};
/** What each side makes of the ground, and how the two ways meet. More than 1 is good for the one who marches. */
export function clashOf(w: World, a: Polity, d: Polity, i: number): number {
  const A = a.ways;
  const D = d.ways;
  if (!A?.length && !D?.length) return 1;
  const f = fieldAt(w, i);
  const best = (l: Known[] | undefined, side: 'march' | 'wait', p: Polity) =>
    (l ?? [])
      .filter(x => can(p, x.k))
      .reduce<[Known | null, number]>(
        (b, x) => (worth(x.k, f, side) > b[1] ? [x, worth(x.k, f, side)] : b),
        [null, 0],
      );
  const [x, u] = best(A, 'march', a);
  const [y, v] = best(D, 'wait', d);
  if (x) x.used++;
  if (y) y.used++;
  let s = 1 + TACTICS.gain * u - TACTICS.gain * v;
  if (x && y && WAYS[x.k].beats.includes(y.k)) s += TACTICS.lose * u;
  if (x && y && WAYS[y.k].beats.includes(x.k)) s -= TACTICS.lose * v;
  return clamp(s, 0.45, 1.7);
}
function gain(w: World, p: Polity, k: string, from: Polity | null): Known {
  const l = waysOf(p);
  const taught = from?.ways?.find(x => x.k === k);
  // On the Earth these have the names they have. Elsewhere they are called after whoever thought of it.
  const name =
    taught?.name ??
    (w.cfg.nature
      ? `the ${ownName(w, w.cultures[p.cul].lang, p.ruler.name)} way`
      : WAYS[k].name.toLowerCase());
  const x: Known = { k, y: w.year, name, by: taught?.by ?? p.ruler.name, from: from?.id ?? 0, used: 0 };
  l.push(x);
  if (l.length > TACTICS.most) {
    const worst = l
      .slice(0, -1)
      .reduce((a, b) => (can(p, b.k) && a.used > b.used ? b : !can(p, b.k) ? b : a));
    p.ways = l.filter(q => q !== worst);
  }
  return x;
}
/** Those who fight learn, mostly from being beaten. */
export function tactics(w: World) {
  for (const id of w.active) {
    const W = w.wars[id];
    for (const [mine, theirs] of [
      [W.a, W.d],
      [W.d, W.a],
    ]) {
      const p = w.pol[mine[0]];
      const q = w.pol[theirs[0]];
      if (p.died || q.died || p.cells < 3) continue;
      const school = w.city[p.cap] ? (w.cities[w.city[p.cap]].civic?.has.teachWar ?? 0) : 0;
      const seen = (q.ways ?? []).filter(x => can(p, x.k) && !p.ways?.some(y => y.k === x.k));
      if (seen.length && chance(w, TACTICS.copy * (1 + p.ruler.lost * 0.15) * (1 + school))) {
        const x = wpick(w, seen, y => 1 + y.used);
        if (!x) continue;
        gain(w, p, x.k, q);
        ev(w, 'war', 0, woven(w, ...learntByDefeat(P(p), x.name, WAYS[x.k].what)), p.cap);
        continue;
      }
      if (
        !chance(
          w,
          TACTICS.try *
            (0.4 + 1.2 * p.ruler.mart) *
            (1 + 0.8 * school) *
            (p.ruler.great ? 2 : 1) *
            (p.ways?.length ? 0.6 : 1),
        )
      ) {
        continue;
      }
      const f = fieldAt(w, w.battles.length ? w.battles[hash(id, w.year) % w.battles.length] : p.cap);
      const open = Object.keys(WAYS).filter(k => can(p, k) && !p.ways?.some(y => y.k === k));
      const side = mine === W.a ? 'march' : 'wait';
      const k = wpick(
        w,
        open,
        z => worth(z, f, side) * (q.ways?.some(y => WAYS[z].beats.includes(y.k)) ? 2 : 1),
      );
      if (!k) continue;
      const first = !w.firsts[`way ${k}`];
      if (first) w.firsts[`way ${k}`] = w.year;
      const x = gain(w, p, k, null);
      ev(
        w,
        'war',
        first && p.cells > 30 ? 1 : 0,
        `${fresh(w, [`${p.ruler.name} of ${P(p)} tries something new against ${P(q)}`, `${P(q)} expects the usual, and ${p.ruler.name} of ${P(p)} has had an idea`, `The army of ${P(p)} does not behave as ${P(q)} remembers`, `${p.ruler.name} of ${P(p)} draws in the sand before meeting ${P(q)}`, `Against ${P(q)} the captains of ${P(p)} do it differently`])}: ${WAYS[k].what.charAt(0).toLowerCase() + WAYS[k].what.slice(1)}. ${first ? 'Nobody has fought like that before' : fresh(w, ['It has been done elsewhere, but nobody here had heard', 'Others knew it long ago, and had not said', 'It turns out not to be the first time anywhere, only here'])}. ${fresh(w, ['People call it', 'The soldiers call it', 'In the songs it is', 'It goes into the books as'])} ${x.name}`,
        p.cap,
      );
    }
  }
  // Schools of war write to each other, and officers visit.
  if (w.year % 7) return;
  for (const id of w.alive) {
    const p = w.pol[id];
    const t = w.city[p.cap] ? w.cities[w.city[p.cap]].civic?.has.teachWar : 0;
    if (!t || !chance(w, 0.12)) continue;
    for (const [q, r] of p.relto) {
      const o = w.pol[q];
      if (o.died || (!r.ally && r.op < 0.25)) continue;
      const x = o.ways?.find(y => can(p, y.k) && !p.ways?.some(z => z.k === y.k));
      if (!x) continue;
      gain(w, p, x.k, o);
      ev(
        w,
        'war',
        0,
        `Officers from ${P(o)} teach ${x.name} at the school of war in ${P(p)}. Everyone is very polite and takes notes`,
        p.cap,
      );
      break;
    }
  }
}
/** A new realm fights the way its people were taught to. */
export function inherit(n: Polity, from: Polity | null) {
  if (from?.ways?.length) n.ways = from.ways.map(x => ({ ...x, from: from.id, used: 0 }));
}
