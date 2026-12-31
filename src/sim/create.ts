import { amongFirst } from './words/phrases';
import { NAME } from './words/names';
import { headstart } from './ages';
import {
  cradles,
  firstPeoples,
  isReal,
  kmApart,
  realNames,
  placeAt,
  newPeople,
  oldGod,
  rootOf,
} from './real';
import type { PackPeople } from './fiction/pack';
import type { RealPeople } from './real/peoples';
import { packOf } from './fiction';
import { before } from './fiction/before';
import { packPeople, packPeoples, ritesOf, settle } from './fiction/settle';
import { ashes } from './after/ashes';
import { teach } from './teachings';
import { OPEN } from './ground';
import { apart } from './around';
import { buildMap, type MapConfig, type StaticMap } from './terrain';
import { clamp, sq } from './dmath';
import { dress } from './nature';
import { dial } from './make';
import { STRENGTH } from './laws';
import { rnd, rint, gauss, hash, pick, chance, wpick } from './rng';
import { newLang, peopleName, adjective, godName } from './language';
import { TK } from './tech';
import { ink, learn, setFood } from './core';
import { B } from './terrain';
import type { Culture, Religion, World } from './types';
import { tables, type Tables } from './race';

export function traitsFor(w: World, cell: number, base?: number[]): number[] {
  const b = w.m.biome[cell];
  const t = base ? [...base] : Array.from({ length: 6 }, () => clamp(0.5 + gauss(w) * 0.2, 0.05, 0.95));
  const n = (i: number, d: number) => {
    t[i] = clamp(t[i] + d, 0.05, 0.95);
  };
  if (b === B.Steppe || b === B.Mountain) n(0, 0.14);
  if (b === B.Desert) n(1, 0.12);
  if (w.m.coast[cell]) {
    n(5, 0.2);
    n(2, 0.08);
  }
  if (w.m.flux[cell] > 25) n(3, 0.15);
  return t;
}
/** A people of a pack, as the shape that names take here. */
const told = (p: PackPeople) => ({ name: p.name, adj: p.adj, pool: p.speech });
export function addCulture(
  w: World,
  o: Partial<Culture> & { lang: number; home: number; parents: number[]; how: string; tr: number[] },
  given?: Pick<RealPeople, 'name' | 'adj' | 'pool'>,
): Culture {
  const real = isReal(w)
    ? (given ?? newPeople(w, o.home, o.parents))
    : packOf(w.cfg)
      ? (given ?? told(packPeople(w, o.home, o.parents)))
      : undefined;
  if (real) w.langs[o.lang].real = real.pool;
  if (w.cfg.fiction) w.langs[o.lang].told = true;
  let name = real?.name ?? peopleName(w, w.langs, o.lang);
  for (let i = 0; !real && i < 8 && w.cultures.some(c => c?.name === name); i++) {
    name = peopleName(w, w.langs, o.lang);
  }
  const id = w.cultures.length;
  const kind = o.parents[0] ? w.cultures[o.parents[0]].kind : undefined;
  const c: Culture = {
    id,
    name,
    adj: real?.adj ?? adjective(name),
    color: ink(w, id),
    born: w.year,
    died: 0,
    descent: rnd(w) < 0.6 ? 0 : rnd(w) < 0.55 ? 1 : 2,
    pop: 0,
    cells: 0,
    peak: 0,
    ...o,
  };
  if (kind) c.kind = kind;
  if (real) c.root = rootOf(name, w.cultures[o.parents[0]]);
  w.cultures.push(c);
  w.langs[c.lang].name ||= real?.adj ?? name;
  return c;
}
const FOLK = ['Ways', 'Spirits', 'Rites', 'Ancestors', 'Fires', 'Totems'];
export function folkFaith(w: World, c: Culture): Religion {
  const id = w.religions.length;
  const rites = ritesOf(w, c);
  const god = rites?.god ?? (isReal(w) ? oldGod(c) : godName(w, w.langs, c.lang));
  const r: Religion = {
    id,
    name: rites?.rites ?? `${c.adj} ${pick(w, FOLK)}`,
    parents: [],
    born: w.year,
    died: 0,
    founder: '',
    holy: c.home,
    color: ink(w, id * 1.7, 0.3, 0.52),
    folk: true,
    god,
    kind: 'folk rites',
    zeal: 0.06,
    toler: 0.7,
    milit: 0.2,
    hier: 0.1,
    tenets: [],
    pop: 0,
    cells: 0,
    peak: 0,
    how: NAME.olderThanMemory,
    cul: c.id,
  };
  teach(w, r, c.home, [], 'folk');
  w.religions.push(r);
  return r;
}
/** Deals the first places out to the kinds. Each gets the best one left for it, then the rest go to whoever suits them. */
function firstHomes(w: World, T: Tables, seeds: number[]): Map<number, number> {
  const m = w.m;
  const suits = (k: number, s: number) =>
    (T.folk[k].fit.includes(m.biome[s]) ? 3 : 0.4) * (m.coast[s] ? T.coast[k] : T.coast[k] > 1.5 ? 0.35 : 1);
  const homes = new Map<number, number>();
  const here = T.races.map((_, k) => k).filter(k => !T.races[k].later);
  for (const k of [...here].sort((a, b) => T.folk[a].fit.length - T.folk[b].fit.length || a - b)) {
    const free = seeds.filter(s => !homes.has(s));
    const s = wpick(w, free, q => sq(suits(k, q)));
    if (s !== undefined) homes.set(s, k);
  }
  for (const s of seeds) {
    if (homes.has(s)) continue;
    const count = (k: number) => [...homes.values()].filter(q => q === k).length;
    homes.set(
      s,
      wpick(w, here, k => (suits(k, s) * Math.min(1, T.dens[k] * 1.6)) / (1 + 0.6 * count(k)))!,
    );
  }
  return homes;
}
export function createWorld(cfg: MapConfig, map = buildMap(cfg)): World {
  dress(cfg, map);
  const m = map;
  const nat = m.nat;
  const n = m.n;
  const f = () => new Float32Array(n);
  const u = () => new Uint16Array(n);
  const w: World = {
    cfg,
    rng: hash(cfg.seed, 777) | 0,
    year: 0,
    m,
    pop: f(),
    cap: f(),
    own: u(),
    occ: u(),
    core: u(),
    coreT: u(),
    cul: u(),
    cul2: u(),
    mix: f(),
    rel: u(),
    rel2: u(),
    rmix: f(),
    k0: new Uint32Array(n),
    k1: new Uint32Array(n),
    food: f(),
    asab: f().fill(0.25),
    unrest: f(),
    ctl: f(),
    dist: f(),
    dev: f(),
    dx: f(),
    dy: f(),
    boon: f().fill(1),
    plag: f(),
    immu: f(),
    city: u(),
    ruin: new Uint8Array(n),
    res: m.res.slice(),
    traffic: f(),
    langs: [],
    cultures: [null as unknown as Culture],
    religions: [null as unknown as Religion],
    pol: [null as never],
    dyn: [null as never],
    cities: [null as never],
    wars: [null as never],
    routes: [],
    alive: [],
    active: [],
    firsts: {},
    warm: 0,
    seaLv: 0,
    era: { name: NAME.firstAge, from: 1, kind: 'dawn' },
    stats: { pop: 0, techs: 0, wars: 0, dead: 0, big: 0, states: 0 },
    out: [],
    battles: [],
    clash: [],
    rules: cfg.rules && { ...cfg.rules },
    laws: cfg.make?.laws?.map(v => STRENGTH[v]) ?? [1, 1, 1, 1, 1, 1, 1],
    colonies: [],
    said: [],
    late: { council: null, quiet: 0, winter: 0, arks: 0, ark: 0, star: '' },
  };
  // First peoples settle well apart and claim whatever they can walk or paddle to first.
  const many = dial(cfg, 'peoples');
  const want = Math.max(many < 1 ? 1 : 8, Math.round((m.landCells.length / 430) * many));
  const seeds: number[] = [];
  let gap = Math.sqrt(m.landCells.length / want) * 1.15;
  for (let t = 0; m.landCells.length && seeds.length < want && t < 6000; t++) {
    const i = m.landCells[rint(w, m.landCells.length)];
    if (m.fert[i] < 0.12 && !chance(w, 0.04)) continue;
    if (m.massSize[m.mass[i]] < 12) continue;
    if (t % 700 === 699) gap *= 0.8;
    if (seeds.every(s => apart(m, s, i) > gap * gap)) seeds.push(i);
  }
  if (!seeds.length) {
    seeds.push(m.landCells.reduce((a, i) => (m.fert[i] > m.fert[a] ? i : a), m.landCells[0]) ?? 0);
  }
  const real = realNames(cfg) ? firstPeoples(m) : undefined;
  if (real) seeds.splice(0, seeds.length, ...real.keys());
  const pack = packOf(cfg);
  const cast = pack && packPeoples(m, pack);
  if (cast) seeds.splice(0, seeds.length, ...cast.keys());
  const spread = dial(cfg, 'spread');
  if (spread < 1) gather(m, seeds, spread);
  const nudge = [(dial(cfg, 'temper') - 1) * 0.35, 0, 0, 0, (dial(cfg, 'wits') - 1) * 0.35, 0];
  const best = f().fill(1e9);
  const buckets: number[][] = [];
  const put = (i: number, d: number) => {
    best[i] = d;
    (buckets[Math.floor(d)] ||= []).push(i);
  };
  const T = tables(m);
  const homes = T
    ? cast
      ? new Map(seeds.map(s => [s, cast.get(s)!.kind ?? 0]))
      : firstHomes(w, T, seeds)
    : null;
  for (const s of seeds) {
    w.langs.push(newLang(w, w.langs.length, 0));
    const c = addCulture(
      w,
      {
        lang: w.langs.length - 1,
        home: s,
        parents: [],
        how: 'One of the first peoples',
        tr: traitsFor(w, s),
      },
      real?.get(s) ?? (cast && told(cast.get(s)!)),
    );
    if (nat && homes) {
      c.kind = homes.get(s)!;
      c.how = amongFirst(nat.folk[c.kind].many);
    } else if (nat && nat.folk.length > 1) {
      c.kind =
        wpick(
          w,
          nat.folk.map((_, k) => k),
          k =>
            ((nat.folk[k].fit.includes(m.biome[s]) ? 2.4 : 0.35) * (k ? 1 : 1.3)) /
            (1 + 0.5 * w.cultures.filter(q => q && q !== c && (q.kind ?? 0) === k).length),
        ) ?? 0;
      c.how = amongFirst(nat.folk[c.kind].many);
    }
    if (nat) c.tr = c.tr.map((t, q) => clamp(t + nat.folk[c.kind ?? 0].tr[q] + nudge[q], 0.05, 0.95));
    w.cul[s] = c.id;
    w.rel[s] = folkFaith(w, c).id;
    put(s, 0);
  }
  for (let b = 0; b < buckets.length; b++) {
    for (let q = 0; buckets[b] && q < buckets[b].length; q++) {
      const i = buckets[b][q];
      if (Math.floor(best[i]) !== b) continue;
      const go = (j: number, c: number) => {
        if (best[i] + c < best[j] - 1e-6) {
          w.cul[j] = w.cul[i];
          w.rel[j] = w.rel[i];
          put(j, best[i] + c);
        }
      };
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j >= 0 && m.land[j]) go(j, 1 + m.rough[j] * 1.3);
      }
      for (let d = 0; d < 6; d++) {
        const j = m.link[i * 6 + d];
        if (j >= 0) go(j, 14 + m.linkd[i * 6 + d] * 3);
      }
    }
  }
  for (const i of m.landCells) {
    if (!w.cul[i]) {
      w.cul[i] = 1;
      w.rel[i] = 1;
    }
    setFood(w, i);
    w.pop[i] = w.food[i] * (0.4 + rnd(w) * 0.5);
    // Far from the cradle nobody has arrived yet.
    if (spread < 1) w.pop[i] *= clamp(1.2 - best[i] / (8 + 160 * spread), 0.004, 1);
    w.dx[i] = gauss(w) * 0.1;
    w.dy[i] = gauss(w) * 0.1;
  }
  beginnings(w, cfg);
  settle(w);
  before(w);
  ashes(w);
  return w;
}
/** Draws the first peoples together: at 0 they share one valley, at 1 they stay where they were. */
function gather(m: StaticMap, seeds: number[], spread: number) {
  const home = seeds.reduce((a, i) => (m.fert[i] > m.fert[a] ? i : a), seeds[0]);
  const near = [...m.landCells]
    .filter(i => m.mass[i] === m.mass[home] && m.fert[i] > 0.1)
    .sort((a, b) => dist2(m, a, home) - dist2(m, b, home));
  const used = new Set<number>();
  for (let k = 0; k < seeds.length; k++) {
    const far = dist2(m, seeds[k], home) * spread * spread;
    const at =
      seeds[k] === home
        ? home
        : near.find(i => !used.has(i) && i !== home && dist2(m, i, home) >= Math.max(far, 9 * k));
    if (at !== undefined) seeds[k] = at;
    used.add(seeds[k]);
  }
}
const dist2 = (m: StaticMap, a: number, b: number) => apart(m, a, b);
/** What the first smiths would have to know already, by the setting for how far along the world begins. */
const HEADSTART = [
  [],
  [],
  ['farming', 'pottery', 'herding', 'boats', 'irrigation', 'bronze', 'wheel', 'masonry'],
  [
    'farming',
    'pottery',
    'herding',
    'boats',
    'irrigation',
    'bronze',
    'wheel',
    'masonry',
    'writing',
    'iron',
    'sailing',
    'plough',
  ],
];
/** On the real Earth farming starts where it truly did, and four of those valleys already work bronze. */
function fromCradles(w: World) {
  const m = w.m;
  const crafts = HEADSTART[2].map(k => TK[k]);
  const reach = 700;
  for (const { cell, early } of cradles(m)) {
    for (const j of m.landCells) {
      const km = kmApart(placeAt(m, j), placeAt(m, cell));
      if (km > reach) continue;
      learn(w, j, TK.farming);
      if (km < reach / 2) learn(w, j, TK.pottery);
      if (early) for (const t of crafts) learn(w, j, t);
    }
  }
  for (const i of m.landCells) if (m.graze[i] > OPEN && chance(w, 0.02)) learn(w, i, TK.herding);
}
/** Who knows what in year one. Farming begins on its own in a few river valleys, never in just one. */
function beginnings(w: World, cfg: MapConfig) {
  const m = w.m;
  const start = Math.round(dial(cfg, 'start'));
  if (!start) return;
  const lore = HEADSTART[start].map(k => TK[k]);
  if (realNames(cfg)) {
    fromCradles(w);
    w.firsts.farming = w.firsts.pottery = w.firsts.herding = 1;
    return;
  }
  if (start > 1) {
    for (const i of m.landCells) {
      learn(w, i, TK.farming);
      if (m.graze[i] > OPEN && m.fert[i] < 0.4) learn(w, i, TK.herding);
    }
    for (const k of HEADSTART[start]) w.firsts[k] = 1;
  }
  const hearth = [...m.landCells]
    .filter(i => m.fert[i] > 0.75)
    .sort((a, b) => m.fert[b] + Math.min(1, m.flux[b] / 60) - m.fert[a] - Math.min(1, m.flux[a] / 60));
  const hs: number[] = [];
  for (const i of hearth) {
    if (hs.length >= 6) break;
    if (hs.every(s => apart(m, s, i) > 600)) {
      hs.push(i);
      learn(w, i, TK.farming);
      learn(w, i, TK.pottery);
      if (start > 1) {
        for (const j of m.landCells) if (dist2(m, i, j) < 240) for (const t of lore) learn(w, j, t);
      }
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j >= 0 && m.land[j]) learn(w, j, TK.farming);
      }
    }
  }
  for (const i of m.landCells) {
    if (m.graze[i] > OPEN && m.fert[i] < 0.4 && chance(w, 0.02)) learn(w, i, TK.herding);
  }
  w.firsts.farming = w.firsts.pottery = w.firsts.herding = 1;
  headstart(w);
}
