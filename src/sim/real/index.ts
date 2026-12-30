// The real Earth with real names. Peoples stand in their homelands, and realms, cities and faiths take their names from
// the place where they arise. Nothing happens because a table says so: the laws of the world still decide who grows, who
// falls and who meets whom. History only leans towards what happened, by where farming began and by how well a realm
// does that did well in truth, and how much it leans is a setting.
import { eastAt, mapX, mapY, northAt } from '../earth';
import { dcos } from '../dmath';
import { dial } from '../make';
import { TECHS, has } from '../tech';
import { placeName, type Lang } from '../language';
import type { City, Culture, Polity, Religion, World } from '../types';
import type { MapConfig, StaticMap } from '../terrain';
import { CITIES, type RealCity } from './cities';
import { FAITHS, OLD_GODS, type RealFaith } from './faiths';
import { PEOPLES, SETTLERS, type RealPeople } from './peoples';
import { REALMS, type RealRealm } from './realms';

/** True in worlds that carry the real names. */
export const isReal = (w: { cfg: MapConfig }) => realNames(w.cfg);
/** Real names belong to the real Earth, and only while nothing there is made up. */
export const realNames = (c: MapConfig) => !!c.real && c.shape === 'earth' && !c.nature;

interface Place {
  lat: number;
  lon: number;
}
const RAD = 0.017453292519943295;
const KM_PER_DEGREE = 111;
/** Where a cell lies, in degrees. */
export const placeAt = (m: StaticMap, i: number): Place => ({
  lat: northAt((Math.floor(i / m.w) + 0.5) / m.h),
  lon: eastAt(((i % m.w) + 0.5) / m.w),
});
/** Kilometres between two places, near enough for choosing a neighbour. */
export function kmApart(a: Place, b: Place): number {
  const turn = Math.abs(a.lon - b.lon);
  const east = Math.min(turn, 360 - turn) * dcos(((a.lat + b.lat) / 2) * RAD);
  const north = a.lat - b.lat;
  return Math.sqrt(east * east + north * north) * KM_PER_DEGREE;
}
/** The land cell nearest to a place, leaving out those already taken. */
export function cellNear(m: StaticMap, p: Place, taken?: Set<number>): number {
  const cx = Math.floor(mapX(p.lon) * m.w);
  const cy = Math.floor(mapY(p.lat) * m.h);
  let best = -1;
  let near = Infinity;
  const look = 6;
  for (let dy = -look; dy <= look; dy++) {
    for (let dx = -look; dx <= look; dx++) {
      const y = cy + dy;
      if (y < 0 || y >= m.h) continue;
      const i = y * m.w + ((cx + dx + m.w) % m.w);
      const d = dx * dx + dy * dy;
      if (d < near && m.land[i] && !taken?.has(i)) {
        near = d;
        best = i;
      }
    }
  }
  return best;
}
/** How far along a place is, from 0 for the first fields to 8 for computers: the latest age it knows two crafts of. */
export function stage(w: World, i: number): number {
  const known: number[] = [];
  for (const t of TECHS) {
    if (!t.off && has(w.k0[i], w.k1[i], t.id)) known[t.era] = (known[t.era] ?? 0) + 1;
  }
  let last = 0;
  known.forEach((n, era) => {
    if (n >= 2) last = era;
  });
  return last;
}
/** The entry with the lowest cost, or nothing when all cost more than `most`. */
function cheapest<T>(all: readonly T[], cost: (x: T) => number, most: number): T | undefined {
  let best: T | undefined;
  let least = most;
  for (const x of all) {
    const c = cost(x);
    if (c < least) {
      least = c;
      best = x;
    }
  }
  return best;
}

/** Peoples who are there when the world begins, with the cells they start from. */
export function firstPeoples(m: StaticMap): Map<number, RealPeople> {
  const homes = new Map<number, RealPeople>();
  const taken = new Set<number>();
  for (const p of PEOPLES) {
    if (p.age > 1) continue;
    const at = cellNear(m, p, taken);
    if (at < 0) continue;
    taken.add(at);
    homes.set(at, p);
  }
  return homes;
}
const SIDES = ['Northern', 'Southern', 'Eastern', 'Western'];
/** Which way one place lies from another. */
function side(from: Place, to: Place): string {
  const north = to.lat - from.lat;
  const east = ((to.lon - from.lon + 540) % 360) - 180;
  if (Math.abs(north) > Math.abs(east)) return SIDES[north > 0 ? 0 : 1];
  return SIDES[east > 0 ? 2 : 3];
}
const FAR_FROM_HOME = 3200;
/**
 * The name of a people that has just come to be, out of the peoples it comes from. Far from home they are settlers and
 * take the name of the new land. Near home they take the name of the nearest cousin that is not in use.
 */
export function newPeople(
  w: World,
  home: number,
  parents: number[],
): Pick<RealPeople, 'name' | 'adj' | 'pool'> {
  const here = placeAt(w.m, home);
  const old = parents.map(p => w.cultures[p]);
  const roots = old.map(c => PEOPLES.find(p => p.name === c.root)).filter(p => !!p);
  const used = new Set(w.cultures.map(c => c?.name));
  const now = stage(w, home);
  const free = (p: RealPeople) => !used.has(p.name);
  const abroad = roots.length > 0 && roots.every(r => kmApart(r, here) > FAR_FROM_HOME);
  const settler =
    abroad && now >= 4 ? cheapest(SETTLERS.filter(free), p => kmApart(p, here), 1900) : undefined;
  const cousin = cheapest(
    PEOPLES.filter(p => free(p) && p.age <= now + 1 && roots.some(r => r.family === p.family)),
    p => kmApart(p, here) + Math.max(0, p.age - now) * 200,
    1700,
  );
  const found = settler ?? cousin;
  if (found) return { ...found, pool: settler ? (roots[0]?.pool ?? found.pool) : found.pool };
  const from = old[0];
  const way = side(placeAt(w.m, from.home), here);
  const plain = bare(from.name);
  // Those who went far are told apart by the country they went to, the others by where they live from the rest.
  const land = cheapest(
    REALMS.filter(r => r.when[1] === 9),
    r => kmApart(r, here),
    Infinity,
  )!.adj;
  const ways = [...(abroad ? [land] : []), way, ...SIDES, land, 'New', 'Old', 'Far', 'Lower', 'Upper'];
  const mark = ways.find(s => !used.has(`${s} ${plain}`)) ?? `Other ${ways[0]}`;
  return { name: `${mark} ${plain}`, adj: `${mark} ${bare(from.adj)}`, pool: poolOf(w, from.lang) };
}
/** The name without what was put in front of it. Only a people that was told apart before has anything there. */
const bare = (name: string) => {
  const root = [...PEOPLES, ...SETTLERS].find(p => name.endsWith(` ${p.name}`) || name.endsWith(` ${p.adj}`));
  return !root ? name : name.endsWith(` ${root.name}`) ? root.name : root.adj;
};
/** The people of the table that a new people counts as, for finding its cousins later. */
export const rootOf = (name: string, parent?: Culture) =>
  PEOPLES.some(p => p.name === name) ? name : (parent?.root ?? name);
const poolOf = (w: World, lang: number) => w.langs[lang].real ?? 'bantu';

const inUse = (w: World, name: string) =>
  w.cities.some(c => c && (c.name === name || c.past.some(p => p.name === name)));
const called = (c: RealCity, lang: Lang) => c.later.find(([pool]) => pool === lang.real)?.[1] ?? c.name;
const TOO_FAR = 700;
/**
 * The name of a new city: that of the nearest real one of about its age. Where none is left it is named after an older
 * neighbour, as many real towns are.
 */
export function cityName(w: World, i: number, lang: number): string {
  const here = placeAt(w.m, i);
  const now = stage(w, i);
  const speech = w.langs[lang];
  const near = cheapest(
    CITIES,
    c => {
      const km = kmApart(c, here);
      if (km > TOO_FAR || inUse(w, called(c, speech)) || inUse(w, c.name)) return Infinity;
      return km + Math.max(0, c.age - now - 1) * 260 + Math.max(0, now - c.age - 2) * 30;
    },
    TOO_FAR + 200,
  );
  if (near) return called(near, speech);
  const older = cheapest(CITIES, c => kmApart(c, here), Infinity)!;
  const plain = called(older, speech);
  const taken = ['New', 'Upper', 'Lower', 'Old', 'Little', 'Great', 'Far', 'High'].map(x => `${x} ${plain}`);
  return taken.find(n => !inUse(w, n)) ?? placeName(w, w.langs, lang, []).name;
}
/** What new masters call a city they took, when history has a name for it on their tongue. */
export function renamedCity(w: World, c: City, lang: number): string | undefined {
  const known = CITIES.find(q => q.name === c.name || q.later.some(x => x[1] === c.name));
  const name = known?.later.find(([pool]) => pool === w.langs[lang].real)?.[1];
  return name && name !== c.name && !inUse(w, name) ? name : undefined;
}
const realmOf = (stem: string): RealRealm | undefined => REALMS.find(r => r.stem === stem);
/** The adjective of a real country name. One named after its city uses the plain name, as in "Venice council". */
export const realAdjective = (w: World, stem: string): string | undefined =>
  isReal(w) ? (realmOf(stem)?.adj ?? stem) : undefined;
/** The name for a new realm: the nearest that fits its time, sooner one of its own people, sooner a great one. */
export function realmName(w: World, cell: number, cul: number, most = 700, loose = 1): string | undefined {
  const here = placeAt(w.m, cell);
  const now = stage(w, cell);
  const own = w.cultures[cul];
  const others = new Set(w.cultures.filter(c => c && !c.died && c.id !== cul).map(c => c.adj));
  const taken = new Set(w.alive.map(p => w.pol[p].stem));
  return cheapest(
    REALMS,
    r => {
      const off = Math.max(r.when[0] - now, now - r.when[1], 0);
      if (taken.has(r.stem) || off > loose) return Infinity;
      const stranger = r.adj === own.adj ? -160 : others.has(r.adj) ? 260 : 0;
      return kmApart(r, here) + stranger + off * (loose > 1 ? 60 : 330) - r.fate * 45;
    },
    most,
  )?.stem;
}
const PREFIXED = /^(New|Upper|Lower|Old|Little|Great|Far|High) /;
/** What a new realm is called: by the table, or after its people, or after its first city. */
export function newStem(w: World, cell: number, cul: number, city: string): string {
  const known =
    realmName(w, cell, cul) ?? (PREFIXED.test(city) ? realmName(w, cell, cul, 1500, 9) : undefined);
  if (known) return known;
  const people = w.cultures[cul].adj;
  return PREFIXED.test(city) && !w.alive.some(p => w.pol[p].stem === people) ? people : city;
}
/** How much further the orders of a realm reach because the real one went far, while its age lasts. */
export function lean(w: World, p: Polity): number {
  const much = dial(w.cfg, 'lean');
  const r = much && realmOf(p.stem);
  if (!r) return 1;
  const now = stage(w, p.cap);
  return now >= r.when[0] && now <= r.when[1] ? 1 + 0.16 * r.fate * much : 1 - 0.08 * much;
}
/** True when the time that a name belongs to is over. */
export function outdated(w: World, p: Polity): boolean {
  const r = realmOf(p.stem);
  return !!r && stage(w, p.cap) > r.when[1];
}

/** Places where people first learned to farm by themselves. In the first four, crafts and cities came early too. */
const CRADLES: Place[] = [
  { lat: 32.5, lon: 45 },
  { lat: 28.5, lon: 30.8 },
  { lat: 28, lon: 69 },
  { lat: 34.7, lon: 112 },
  { lat: 36.5, lon: 38 },
  { lat: 30.4, lon: 117 },
  { lat: 18.5, lon: -97 },
  { lat: -10.5, lon: -76.5 },
  { lat: -5.8, lon: 144 },
  { lat: 14, lon: -5 },
];
const EARLY = 4;
/** The cells of those places, and whether crafts came early there. */
export const cradles = (m: StaticMap) =>
  CRADLES.map((p, k) => ({ cell: cellNear(m, p), early: k < EARLY })).filter(c => c.cell >= 0);

/** The entry for a faith of the Earth, or nothing for the old rites of a people. */
export const faithOf = (r: Religion): RealFaith | undefined =>
  r.real ? FAITHS.find(f => f.name === r.real) : undefined;
export const oldGod = (c: Culture) => OLD_GODS[c.name] ?? 'the ancestors';
/** Faiths that could begin now, each with the cell where it would. */
export function dawning(w: World): { faith: RealFaith; cell: number }[] {
  const begun = new Set(w.religions.map(r => r?.real));
  return FAITHS.filter(
    f => !begun.has(f.name) && (!f.after.length || f.after.some(a => begun.has(a))),
  ).flatMap(faith => {
    const home = cheapest(
      w.cities.filter(c => c && !c.dead),
      c => kmApart(placeAt(w.m, c.cell), faith),
      600,
    );
    return home && stage(w, home.cell) >= faith.age ? [{ faith, cell: home.cell }] : [];
  });
}
/** What the part of a faith that goes its own way is called. */
export function branchName(w: World, r: Religion, adj: string): string {
  const names = faithOf(r)?.branches ?? [];
  const used = new Set(w.religions.map(q => q?.name));
  const trunk = r.real ?? r.name;
  return [...names, `${adj} ${trunk}`].find(n => !used.has(n)) ?? `${adj} ${trunk} of ${w.year}`;
}
