import { PAGE } from './words/pages';
import { bendOf } from './sim/bends';
import { USE, wanted } from './sim/seams';
import { R } from './sim/kinds';
import { buried, reads } from './sim/ruins';
import { poisonAt } from './sim/after/poison';
import { DUST } from './sim/soil';
import { gainOf } from './sim/magic';
import { inOrder } from './gate';
import { buildMap, BIOMES, RESOURCES, type StaticMap } from './sim/terrain';
import { createWorld } from './sim/create';
import { sitesOf } from './game/sites';
import { openHeaven } from './sim/divine';
import { step } from './sim/step';
import { local } from './sim/nature';
import { POWERS, PW, type Act, type PowerKey } from './sim/powers';
import { freeze, freezeLight, thaw, type Frozen } from './sim/snapshot';
import { F, P, cellsOf, index, know, upper } from './sim/core';
import { outcome } from './game/outcome';
import { advise, PAN_FIRST, choosePeople, openPantheon, perform } from './sim/pantheon';
import { nearCity } from './sim/land';
import { formOf } from './sim/forms';
import { monarchic, styleOf } from './sim/realm';
import { CONCEPTS, godName, langDist, personName, word, wordFor } from './sim/language';
import { ERAS, TECHS, TK, bitcount, eraOf, has, standing } from './sim/tech';
import { TRAITS, type Ev, type World } from './sim/types';
import { SIM, markOf, shelf, type Asleep, type Mark } from './shelf';
import {
  FIRST,
  advance,
  candidates,
  deal,
  handSize,
  newGame,
  nextChapter,
  offer,
  payFor,
  priceOf,
  speak,
  type Game,
} from './game/prophecy';
import { AFTER, WHAT, glimpse, verdict, type Ripple } from './game/ripple';
import { cityView, planIn } from './game/view';
import { creed } from './game/creed';
import { highOf } from './sim/heights';
import { faithOf, isReal } from './sim/real';
import { ANSWERS, INVENTED } from './game/answers';
import { canFly, isLifted, inSpace } from './game/movers';
import { lore } from './game/lore';
import { OF_PEOPLES, livingPeoples } from './game/living';
import { unbound } from './protocol';
import type {
  HouseD,
  StarsD,
  CellD,
  CityD,
  CityV,
  CulV,
  CultureD,
  Frame,
  FromOracle,
  FromWorker,
  Live,
  PolV,
  PolityD,
  Rec,
  RelV,
  ReligionD,
  Save,
  ToWorker,
} from './protocol';

let w: World;
let m: StaticMap;
let save: Save;
let speed = 0;
let port: MessagePort | null = null;
let game: Game | null = null;
let epoch = 0;
/** The world at the turn of each century, for turning back. Old ones that are safely on the shelf are not held here. */
let keys: { y: number; f?: Frozen; g?: Game | null }[] = [];
let recs: Rec[] = [];
let evs: Ev[] = [];
let credit = 0;
let last = 0;
let lastSent = 0;
/** Years have passed that the page has not been shown yet. At slow speeds the next year is too far off to wait for. */
let owed = false;
/** The number of the last request to run or stop. */
let ran = 0;
let warming = false;
let culSent = 0;
const REC = 5;
const KEY = 100;
const send = (x: FromWorker, tr: Transferable[] = []) => (self as unknown as Worker).postMessage(x, tr);
const u8 = (f: Float32Array, k: number) => {
  const o = new Uint8Array(f.length);
  for (let i = 0; i < f.length; i++) o[i] = Math.min(255, Math.max(0, f[i] * k));
  return o;
};
const popByte = () => {
  const o = new Uint8Array(w.m.n);
  for (const i of w.m.landCells) o[i] = Math.min(255, Math.round(Math.log2(1 + w.pop[i] * 4) * 20));
  return o;
};
const techByte = () => {
  const o = new Uint8Array(w.m.n);
  for (const i of w.m.landCells) o[i] = standing(w.k0[i], w.k1[i]);
  return o;
};

const polV = (id: number): PolV => {
  const p = w.pol[id];
  return {
    id,
    name: p.name,
    adj: p.adj,
    stem: p.stem,
    color: p.color,
    cul: p.cul,
    rel: p.rel,
    cap: p.cap,
    born: p.born,
    died: p.died,
    gov: p.gov,
    form: p.rule ? formOf(w, p, p.rule).name : '',
    who: p.rule?.who ?? '',
    over: p.over,
    bond: p.bond,
    cells: p.cells,
    pop: p.pop,
    mil: p.mil,
    peak: p.peak,
    parent: p.parent,
    wars: p.wars,
    ruler: p.ruler.name,
    unrest: p.unrest,
    asab: p.asab,
    flag: !!p.flag,
    gold: p.gold,
    legit: p.legit,
    end: p.end,
    golden: p.golden ?? 0,
  };
};
const root = (l: number) => {
  while (w.langs[l].parent >= 0) l = w.langs[l].parent;
  return l;
};
const culV = (id: number): CulV => {
  const c = w.cultures[id];
  return {
    id,
    name: c.name,
    adj: c.adj,
    color: c.color,
    parents: c.parents,
    born: c.born,
    died: c.died,
    pop: c.pop,
    cells: c.cells,
    lang: c.lang,
    root: root(c.lang),
    how: c.how,
    home: c.home,
    still: c.still ?? 0,
    why: c.why ?? '',
    made: c.made ?? 0,
    lead: w.torch?.c === id && w.torch.n > 2 ? w.torch.y : 0,
    kind: c.kind,
    // The signs are drawn by the game, so they are not shown as the letters of a real people.
    scr: isReal(w) ? undefined : c.scr,
  };
};
const relV = (id: number): RelV => {
  const r = w.religions[id];
  return {
    id,
    name: r.name,
    color: r.color,
    parents: r.parents,
    born: r.born,
    died: r.died,
    pop: r.pop,
    cells: r.cells,
    folk: r.folk,
    founder: r.founder,
    holy: r.holy,
    how: r.how,
    god: r.god,
  };
};
/** Where magic does the pulling. Whoever can lift things needs no wheels, and whoever can make a servant needs no horse. */
const haulsOf = (i: number): CityV['hauls'] =>
  gainOf(w, w.cul[i], 'fly') > 0.45 ? 'air' : has(w.k0[i], w.k1[i], TK.golem) ? 'golem' : undefined;
const cityV = (id: number): CityV => {
  const c = w.cities[id];
  const h = highOf(c);
  return {
    id,
    name: c.name,
    cell: c.cell,
    pop: c.pop,
    founded: c.founded,
    dead: c.dead,
    sunk: c.sunk?.y,
    hauls: w.m.mana ? haulsOf(c.cell) : undefined,
    cap: !!w.own[c.cell] && w.pol[w.own[c.cell]].cap === c.cell,
    wonders: c.wonders,
    past: c.past,
    gloss: c.gloss,
    high: h ? { kind: h.kind, deep: h.deep, shut: !!h.shut } : undefined,
  };
};

function record() {
  const cs = new Uint8Array(w.cities.length);
  for (let i = 1; i < w.cities.length; i++) {
    if (!w.cities[i].dead) cs[i] = Math.min(255, 1 + Math.log2(1 + w.cities[i].pop) * 18);
  }
  const ps = new Float32Array(w.alive.length * 3);
  w.alive.forEach((id, k) => {
    ps[k * 3] = id;
    ps[k * 3 + 1] = w.pol[id].cells;
    ps[k * 3 + 2] = w.pol[id].pop;
  });
  recs.push({
    year: w.year,
    l: { own: w.own.slice(), cul: w.cul.slice(), rel: w.rel.slice(), pop: popByte(), tech: techByte() },
    cities: cs,
    pols: ps,
  });
}
let dead: number[] = [];
let ended = false;
/** The map that the screen has. When the ground of the world has moved since, by a hand or by rewinding, it gets the new one. */
let shown: StaticMap;
function frame() {
  if (w.m !== shown) {
    shown = w.m;
    send({ t: 'ground', m: shown });
  }
  const live: Live = {
    own: w.own.slice(),
    occ: w.occ.slice(),
    cul: w.cul.slice(),
    cul2: w.cul2.slice(),
    mix: u8(w.mix, 255),
    rel: w.rel.slice(),
    rel2: w.rel2.slice(),
    rmix: u8(w.rmix, 255),
    pop: popByte(),
    tech: techByte(),
    unrest: u8(w.unrest, 255),
    dev: u8(w.dev, 255),
    plag: u8(w.plag, 255),
    traffic: u8(w.traffic, 60),
    res: w.res.slice(),
    soil: Uint8Array.from({ length: w.m.n }, (_, i) => {
      const t = w.soil?.[i] ?? 0;
      return t >= DUST ? 255 : t * 200;
    }),
  };
  const f: Frame = {
    t: 'frame',
    year: w.year,
    live,
    pols: [...w.alive, ...dead].map(polV),
    culs: w.cultures.filter(c => c && (!c.died || c.died >= culSent - 1)).map(c => culV(c.id)),
    rels: w.religions.filter(c => c && (!c.died || c.died >= culSent - 1)).map(c => relV(c.id)),
    cities: w.cities
      .filter(c => c && (!c.dead || culSent <= 1 || c.dead >= culSent - 1))
      .map(c => cityV(c.id)),
    wars: w.active.map(x => {
      const W = w.wars[x];
      return { id: W.id, name: W.name, a: W.a, d: W.d, from: W.from };
    }),
    routes: w.routes.map(r => ({
      path: r.path,
      sea: r.sea,
      afloat: r.afloat ?? 0,
      v: r.v,
      a: r.a,
      b: r.b,
      fly: canFly(w, r.a, r.b),
      lifted: isLifted(w, r.a),
    })),
    space: inSpace(w),
    clash: w.clash.slice(0, 900),
    battles: w.battles.slice(0, 200),
    laws: w.laws.slice(),
    rules: w.rules && { ...w.rules },
    bend: bendOf(w)?.says,
    telling: w.telling && { laws: { ...w.telling.laws }, mood: w.telling.mood, since: w.telling.since },
    nameless: w.m.mana
      ? Object.entries(USE).flatMap(([r, t]) => (w.m.landCells.some(i => know(w, i, t)) ? [] : [+r]))
      : [],
    cheats: w.cheats,
    // Their long memories are asked for when somebody opens their page.
    lairs: w.lairs?.map(q => ({ ...q, life: [], foes: [] })),
    minds: w.machines?.map(q => q.name),
    foul:
      w.taint &&
      Array.from(w.m.landCells).flatMap(i => (w.taint![i] > 0.04 ? [i, Math.round(w.taint![i] * 100)] : [])),
    lines: w.lines?.slice(0, 120).flatMap(l => [l.from, l.at, Math.round(l.fed * 100), l.cut ? 1 : 0]),
    sites: sitesOf(w),
    homes: w.late.homes,
    roads: w.roads?.filter(q => w.year - q.used > 20),
    ev: evs,
    recs,
    stats: {
      // On the first day nobody has counted yet.
      pop: w.stats.pop || w.pop.reduce((sum, n) => sum + n, 0),
      techs: w.stats.techs,
      wars: w.active.length,
      dead: w.stats.dead,
      states: w.alive.length,
      warm: w.warm,
    },
    era: w.era.name,
    game,
    pan: w.pan ?? null,
    cards: cards(),
    running: speed,
    ran,
  };
  const tr: Transferable[] = Object.values(live).map(a => (a as Uint8Array).buffer as ArrayBuffer);
  for (const r of recs) {
    tr.push(
      ...Object.values(r.l).map(a => (a as Uint8Array).buffer as ArrayBuffer),
      r.cities.buffer as ArrayBuffer,
      r.pols.buffer as ArrayBuffer,
    );
  }
  send(f, tr);
  recs = [];
  evs = [];
  dead = [];
  culSent = w.year;
  owed = false;
  lastSent = performance.now();
}
const cards = () =>
  w.pan?.phase !== 'choose'
    ? []
    : w.pan.cands.map(id => {
        const c = w.cultures[id];
        const T = ['Warlike', 'Devout', 'Open to strangers', 'Orderly', 'Inventive', 'Seafaring'];
        const U = [
          'Peaceful',
          'Doubting',
          'Wary of strangers',
          'Unruly',
          'Set in their ways',
          'Afraid of the sea',
        ];
        const t = c.tr
          .map((v, i) => [Math.abs(v - 0.5), v > 0.5 ? T[i] : U[i]] as [number, string])
          .sort((a, b) => b[0] - a[0])
          .slice(0, 3)
          .map(x => x[1]);
        const g = { rng: id * 31 + save.cfg.seed };
        return {
          id,
          name: c.name,
          pop: c.pop,
          home: c.home,
          traits: t,
          realms: w.alive.filter(q => w.pol[q].cul === id).length,
          color: c.color,
          god: godName(g, w.langs, c.lang),
        };
      });
function drain() {
  for (const e of w.out) evs.push(e);
  w.out.length = 0;
}
/** In the games the past is settled and the laws are what they are. In the two sandboxes nothing is. */
const bound = () => !unbound(save.mode);
function tick() {
  const before = w.alive;
  step(w);
  for (const id of before) if (w.pol[id].died) dead.push(id);
  drain();
  if (w.year % REC === 0) record();
  if (w.year % KEY === 0) keys.push({ y: w.year, f: freeze(w), g: game ? structuredClone(game) : null });
  if (game) {
    for (const n of advance(game, w)) {
      send({ t: 'fate', p: n.p, ok: n.ok });
    }
    if (game.phase !== 'live' && speed) {
      speed = 0;
      frame();
    } else if (game.phase === 'live' && w.year % 10 === 0 && !(deed && Math.abs(w.year - deed.y) < 20)) {
      live();
    }
  }
  if (ripples.length) tell();
  if (w.pan && !w.pan.free && w.pan.phase !== 'live' && !ended) {
    ended = true;
    speed = 0;
    frame();
  }
}
let ripples: Ripple[] = [];
let rid = 0;
let starYear = 0;
let starPols = 0;
/** Reports each old deed once its generation is up and the worlds without it have been run. */
function tell() {
  let n = 0;
  for (const r of ripples) if (!r.now && w.year >= r.y + AFTER) r.now = glimpse(w, r.c, r.pol);
  for (const r of ripples.filter(x => x.now && x.without)) {
    const v = verdict(w, r);
    evs.push({ y: w.year, k: 'god', i: v.big ? 3 : 1, s: v.s, c: r.c });
    n++;
  }
  if (n) ripples = ripples.filter(r => !(r.now && r.without));
  return n > 0;
}
function ripple(x: Act, f: Frozen | null) {
  if (!f || !port) return;
  const p = x.a || (x.c >= 0 ? w.own[x.c] : 0) || 0;
  const q = f.pol[p] ? w.pol[p] : null;
  const cell = x.c >= 0 ? x.c : (q?.cap ?? -1);
  if (cell < 0) return;
  const k = x.k as keyof typeof WHAT;
  const place = nearCity(w, cell);
  const r: Ripple = {
    id: ++rid,
    y: w.year,
    k: k as Ripple['k'],
    c: cell,
    pol: q ? p : 0,
    what: (WHAT[k] ?? 'you acted').replace('@', place).replace('%', q ? P(q) : place),
    place,
    pols: f.pol.length,
    rels: f.religions.length,
    x,
  };
  ripples.push(r);
  port.postMessage({ t: 'shade', f, r });
}
function doAct(x: Act): string {
  const before = w.alive;
  index(w);
  const e = perform(w, x);
  for (const id of before) if (w.pol[id].died) dead.push(id);
  drain();
  return e;
}
const redo = (y: number) => {
  for (const x of save.acts) if (x.y === y) doAct(x);
};

/** Run quietly to a year, letting the screen follow along. */
function fast(to: number, what: string, then: () => void) {
  const my = ++epoch;
  warming = true;
  const go = () => {
    if (my !== epoch) return;
    const t = performance.now();
    while (w.year < to && performance.now() - t < 120) {
      tick();
      redo(w.year);
    }
    send({ t: 'progress', year: w.year, to, what });
    if (w.year < to) {
      if (performance.now() - lastSent > 240) frame();
      setTimeout(go, 0);
    } else {
      warming = false;
      frame();
      then();
    }
  };
  go();
}
function loop() {
  const now = performance.now();
  const dt = Math.min(250, now - last);
  last = now;
  if (w && speed && !warming) {
    credit = Math.min(credit + (dt / 1000) * speed, Math.max(2, speed / 4));
    const t = performance.now();
    while (credit >= 1 && speed && performance.now() - t < 60) {
      credit--;
      tick();
      owed = true;
    }
    if (owed && now - lastSent > 70) frame();
  }
  setTimeout(loop, speed >= 60 ? 0 : 16);
}
last = performance.now();
loop();

function live() {
  if (!game || game.phase !== 'live' || !port) return;
  const ps = game.said.filter(p => p.state === 'open');
  if (!ps.length) return;
  port.postMessage({ t: 'cast', key: 'live', f: freezeLight(w), ps, runs: 8, salt: w.year });
  liveIds = ps.map(p => p.id);
}
let liveIds: number[] = [];
/**
 * The last deed, whose effect on the prophecies is being measured. The same futures are run from just before it and from
 * just after it, with the same dice, so that a difference is the work of the deed.
 */
let deed: { k: PowerKey; y: number; ids: number[]; before?: number[]; after?: number[] } | null = null;
const DEED_RUNS = 16;
/** Smaller differences than this are as likely to be luck. */
const SURE = 0.17;
function weigh(k: PowerKey, before: Frozen) {
  const ps = game!.said.filter(p => p.state === 'open');
  if (!ps.length || !port) return;
  const both = { t: 'cast', ps, runs: DEED_RUNS, salt: w.year } as const;
  deed = { k, y: w.year, ids: ps.map(p => p.id) };
  liveIds = deed.ids;
  port.postMessage({ ...both, key: 'before', f: before });
  port.postMessage({ ...both, key: 'live', f: freezeLight(w) });
}
function weighed(key: string, odds: number[]) {
  if (!deed || !game || odds.length !== deed.ids.length) return;
  if (key === 'before') deed.before = odds;
  else deed.after = odds;
  const { k, y, ids, before, after } = deed;
  if (!before || !after) return;
  for (const p of game.said) {
    const i = ids.indexOf(p.id);
    if (i < 0) continue;
    if (Math.abs(after[i] - before[i]) > SURE) p.moved = { k, y, from: before[i], to: after[i] };
    else if (p.moved && p.moved.y < y - 10) delete p.moved;
  }
  deed = null;
}
let pool: ReturnType<typeof candidates> = [];
function draw() {
  if (!game || !port) return;
  game.hand = [];
  pool = candidates(w, game, game.end, 34);
  port.postMessage({ t: 'cast', key: 'deal', f: freezeLight(w), ps: pool, runs: 14, salt: w.year * 3 });
  frame();
}
function onOracle(d: FromOracle) {
  if (d.t === 'shades' && d.id < 0) {
    const heirs = new Map<number, number>();
    for (const g of d.without) {
      if (!g.alive) {
        const o = g.owner && g.owner < starPols && !w.pol[g.owner]?.died ? g.owner : 0;
        heirs.set(o, (heirs.get(o) ?? 0) + 1);
      }
    }
    send({
      t: 'reply',
      id: -d.id,
      data: {
        year: starYear,
        runs: d.without.length,
        cells: d.without
          .filter(g => g.alive)
          .map(g => g.cells)
          .sort((a, b) => a - b),
        heirs: [...heirs]
          .sort((a, b) => b[1] - a[1])
          .map(([id, n]) => ({ id, name: id ? w.pol[id].name : '', n })),
      } satisfies StarsD,
    });
    return;
  }
  if (d.t === 'shades') {
    const r = ripples.find(x => x.id === d.id);
    if (r) {
      r.without = d.without;
      r.with = d.with;
      if (tell()) frame();
    }
    return;
  }
  if (!game) return;
  if (d.key === 'deal' && game.phase === 'choose' && d.odds.length === pool.length) {
    pool.forEach((p, i) => (p.odds = d.odds[i]));
    game.hand = deal(game, pool, handSize(game));
    frame();
  }
  if (d.key === 'before' || d.key === 'live') weighed(d.key, d.odds);
  if (d.key === 'live') {
    for (const p of game.said) {
      const i = liveIds.indexOf(p.id);
      if (i >= 0 && i < d.odds.length && p.state === 'open') p.live = d.odds[i];
    }
    frame();
  }
}

// ---- keeping
/** The shelf this world is on, and the centuries of it that are written there. */
let home = '';
let written = new Set<number>();
/** How many of the newest centuries stay at hand once they are written. */
const AT_HAND = 3;
async function sleep(id: string) {
  if (home !== id) written = new Set();
  home = id;
  frame();
  save.year = w.year;
  const asleep: Asleep = {
    year: w.year,
    save: structuredClone(save),
    now: freeze(w),
    game: game ? structuredClone(game) : null,
    marks: keys.map(k => k.y),
  };
  const fresh = keys.filter(k => k.f && !written.has(k.y));
  const from = epoch;
  send({ t: 'sleeping', year: w.year, save });
  try {
    await shelf.putParts(id, [
      ...fresh.map(k => [markOf(k.y), { f: k.f, g: k.g ?? null }] as [string, unknown]),
      [SIM, asleep],
    ]);
    if (from === epoch && home === id) {
      for (const k of fresh) written.add(k.y);
      for (const k of keys.slice(1, -AT_HAND)) if (written.has(k.y)) k.f = undefined;
    }
    send({ t: 'slept', ok: true });
  } catch {
    send({ t: 'slept', ok: false });
  }
}
/** Picks a kept world up exactly where it was left. */
async function wake(id: string) {
  const mine = epoch;
  const s = await shelf.part<Asleep>(id, SIM);
  if (!s || mine !== epoch) return;
  home = id;
  written = new Set(s.marks);
  // Anything the game has learned to remember since the world was kept begins empty.
  w = { ...createWorld(save.cfg, m), ...thaw(s.now, m) };
  save.acts = s.save.acts;
  save.stars = s.save.stars;
  keys = s.marks.map(y => ({ y }));
  if (!keys.length) keys.push({ y: w.year, f: freeze(w), g: null });
  game = s.game;
  ended = !!w.pan && w.pan.phase !== 'live';
  index(w);
  send({ t: 'progress', year: w.year, to: w.year, what: 'Waking the world' });
  frame();
  if (game?.phase === 'choose') draw();
  else if (game) live();
}
/** The world of a century ago, kept while somebody reads in it. */
let old: { y: number; of: number; w: Promise<World | null> } | null = null;
async function raise(mark: (typeof keys)[number]): Promise<World | null> {
  const f = mark.f ?? (await shelf.part<Mark>(home, markOf(mark.y)).catch(() => undefined))?.f;
  return f ? thaw(f, m) : null;
}
/** Answers a question from the last century that was kept before a year. The world of today steps aside for a moment. */
async function answerThen(id: number, kind: string, ref: number, year: number, late?: Ev[]) {
  let k = keys.length - 1;
  while (k > 0 && keys[k].y > year) k--;
  const mark = keys[k];
  if (old?.y !== mark.y || old.of !== epoch) old = { y: mark.y, of: epoch, w: raise(mark) };
  const then = await old.w;
  const now = w;
  let data: unknown = null;
  if (then) {
    w = then;
    try {
      index(w);
      data = answer(kind, ref, late);
    } catch {
      // Something that did not exist yet has nothing to say.
      data = null;
    } finally {
      w = now;
      index(w);
    }
  }
  send({ t: 'reply', id, data });
}
/** Whether there is such a thing in the world yet. Only for the kinds that a page would otherwise fill in from today. */
function known(kind: string, ref: number): boolean {
  const list =
    kind === 'polity' ? w.pol : kind === 'culture' ? w.cultures : kind === 'religion' ? w.religions : null;
  if (kind === 'city') return !!w.cities[ref];
  return !list || !!list[ref];
}
/** Goes back to the last kept century before a year, fetching it from the shelf if it is not at hand. */
async function turnBack(year: number, then: () => void) {
  let k = keys.length - 1;
  while (k > 0 && keys[k].y > year) k--;
  const mine = ++epoch;
  warming = true;
  const mark = keys[k].f ?? (await shelf.part<Mark>(home, markOf(keys[k].y)).catch(() => undefined))?.f;
  if (mine !== epoch) return;
  warming = false;
  w = mark ? thaw(mark, m) : createWorld(save.cfg, m);
  keys.length = mark ? k + 1 : 0;
  if (!mark) keys.push({ y: w.year, f: freeze(w), g: null });
  written = new Set([...written].filter(y => y <= w.year));
  then();
}
const orders = inOrder<ToWorker>(d => (d.t === 'new' ? d.save.cfg : undefined), obey);
self.onmessage = (e: MessageEvent<ToWorker>) => orders(e.data);
function obey(d: ToWorker) {
  switch (d.t) {
    case 'new': {
      if (d.port) {
        port = d.port;
        port.onmessage = x => onOracle(x.data);
      }
      epoch++;
      // The world before this one may have been cut off in the middle of its past.
      warming = false;
      save = d.save;
      save.acts = [...save.acts];
      speed = 0;
      keys = [];
      recs = [];
      evs = [];
      dead = [];
      culSent = 0;
      game = null;
      ended = false;
      ripples = [];
      send({ t: 'progress', year: 0, to: 1, what: PAGE.raising });
      m = buildMap(save.cfg);
      shown = m;
      send({ t: 'map', m });
      w = createWorld(save.cfg, m);
      port?.postMessage({ t: 'cfg', cfg: save.cfg });
      home = '';
      if (d.wake) {
        void wake(d.wake);
        break;
      }
      record();
      keys.push({ y: w.year, f: freeze(w), g: null });
      if (save.mode === 'oracle' && save.game && save.year >= FIRST) {
        const g = save.game;
        fast(save.year, 'Finding your place', () => {
          game = structuredClone(g);
          if (game.phase === 'choose') draw();
          else {
            frame();
            live();
          }
        });
      } else if (save.mode === 'oracle') {
        fast(FIRST, 'Letting the first kingdoms rise', () => {
          game = newGame(save.cfg.seed, w.year);
          draw();
        });
      } else if (save.mode === 'pantheon') {
        fast(PAN_FIRST, 'Letting the first peoples settle', () => {
          openPantheon(w, save.hard ?? 1.1, save.wise);
          const p = save.pick;
          if (!p) {
            frame();
            return;
          }
          index(w);
          choosePeople(w, p[0], p[1]);
          drain();
          redo(w.year);
          if (save.year > w.year) fast(save.year, PAGE.replaying, () => {});
          else frame();
        });
      } else if (save.mode === 'gods') {
        openHeaven(w, save.hard ?? 1, !!save.wise, !!save.fair);
        redo(0);
        if (save.year > 0) {
          fast(save.year, save.acts.length ? PAGE.replaying : 'Letting history happen', () => {});
        } else frame();
      } else if (save.year > 0) fast(save.year, PAGE.replaying, () => {});
      else frame();
      break;
    }
    case 'run': {
      const was = speed;
      ran = d.n ?? 0;
      speed = (game && game.phase !== 'live') || w.pan?.phase === 'choose' ? 0 : d.speed;
      // Pressing Play shows a new year at once. Changing speed while time runs must not, or dragging the slider would.
      if (!was) credit = 1;
      if (!warming) frame();
      break;
    }
    case 'law':
      if (warming || bound()) break;
      {
        const x: Act = { y: w.year, k: 'law', c: d.c };
        const n = save.acts.findIndex(
          a => a.k === 'law' && a.y === w.year && Math.floor(a.c / 10) === Math.floor(d.c / 10),
        );
        if (!doAct(x)) {
          if (n >= 0) save.acts.splice(n, 1);
          save.acts.push(x);
        }
        frame();
        break;
      }
    case 'cheat':
    case 'rule': {
      if (warming || (d.t === 'rule' && bound() && !w.cheats)) break;
      const x: Act =
        d.t === 'rule' ? { y: w.year, k: 'rule', c: d.v, s: d.path } : { y: w.year, k: 'cheat', c: 0 };
      if (!doAct(x)) {
        // Dragging a slider leaves one deed behind, not twenty.
        const before = save.acts.findIndex(a => a.k === x.k && a.y === x.y && a.s === x.s);
        if (before >= 0) save.acts.splice(before, 1);
        save.acts.push(x);
      }
      frame();
      break;
    }
    case 'pact':
      if (!warming && w.pan?.phase === 'live') {
        const x: Act = { y: w.year, k: 'pact', c: d.c };
        const err = doAct(x);
        if (!err) save.acts.push(x);
        else send({ t: 'acted', err, k: 'calm' });
        frame();
      }
      break;
    case 'marks':
      save.stars = d.list;
      break;
    case 'dig':
      if (warming || (bound() && !w.cheats)) break;
      {
        const x: Act = { y: w.year, k: 'dig', c: d.c, a: d.wide, b: d.up ? 1 : 2 };
        const err = doAct(x);
        if (err) send({ t: 'acted', err, k: 'calm', free: true });
        else save.acts.push(x);
      }
      break;
    case 'lay': {
      if (warming || !w.dug || (bound() && !w.cheats)) break;
      const x: Act = { y: w.year, k: 'lay', c: 0 };
      doAct(x);
      save.acts.push(x);
      send({ t: 'acted', err: '', k: 'calm', free: true });
      frame();
      break;
    }
    case 'move': {
      if (warming) break;
      const x: Act = { y: w.year, k: 'move', c: d.id, s: d.key };
      const err = bound() && !w.cheats ? 'This is for the sandbox, or for worlds with cheats.' : doAct(x);
      if (!err) save.acts.push(x);
      send({ t: 'acted', err, k: 'calm', free: true });
      frame();
      break;
    }
    case 'follow':
    case 'gift': {
      if (warming) break;
      const free = !bound() || !!w.cheats;
      const x: Act =
        d.t === 'follow'
          ? { y: w.year, k: 'follow', c: 0, s: d.who }
          : { y: w.year, k: 'gift', c: d.id, s: d.key };
      const err =
        d.t === 'gift' && !free ? 'Gifts are for the sandbox, or for worlds with cheats.' : doAct(x);
      if (!err) save.acts.push(x);
      send({ t: 'acted', err, k: 'calm', free: true });
      frame();
      break;
    }
    case 'live':
    case 'turn': {
      if (warming) break;
      const x: Act =
        d.t === 'live'
          ? { y: w.year, k: 'live', c: d.c, s: d.s, b: d.grown ? 1 : undefined }
          : { y: w.year, k: 'turn', c: d.id, a: d.yes ? 1 : 0 };
      const err = doAct(x);
      if (!err) save.acts.push(x);
      send({ t: 'acted', err, k: 'calm', free: true });
      frame();
      break;
    }
    case 'heaven': {
      if (warming || !w.pan?.free) break;
      const x: Act = { y: w.year, k: 'heaven', c: d.c, a: d.a || undefined, b: d.b || undefined };
      if (d.s) x.s = d.s.slice(0, 18);
      const err = doAct(x);
      if (!err) save.acts.push(x);
      send({ t: 'acted', err, k: 'calm' });
      frame();
      break;
    }
    case 'act': {
      if (warming) break;
      const pw = PW[d.k];
      const cost = priceOf(game, pw);
      if (game && (game.phase !== 'live' || game.inf < cost)) {
        send({
          t: 'acted',
          err:
            game.phase !== 'live'
              ? 'Speak your prophecies first.'
              : `That costs ${cost} influence. You have ${game.inf}.`,
          k: d.k,
        });
        break;
      }
      const x: Act = { y: w.year, k: d.k, c: d.c, a: d.a, b: d.b };
      const was =
        !bound() && ripples.length < 6 && !ripples.some(r => r.k === d.k && w.year - r.y < 10)
          ? freezeLight(w)
          : null;
      const before = game ? (was ?? freezeLight(w)) : null;
      const err = doAct(x);
      if (!err) {
        save.acts.push(x);
        ripple(x, was);
        if (game) {
          game.inf -= cost;
          game.used = (game.used ?? 0) + 1;
          weigh(d.k, before!);
        }
      }
      send({ t: 'acted', err, k: d.k });
      frame();
      break;
    }
    case 'branch': {
      if (warming || bound()) break;
      void turnBack(d.year, () => {
        ripples = ripples.filter(r => r.y <= d.year && !r.now);
        recs = [];
        evs = [];
        dead = [];
        save.acts = save.acts.filter(a => a.y <= d.year);
        const from = w.year;
        send({ t: 'cut', year: from });
        culSent = 0;
        redo(from);
        fast(d.year, 'Turning back', () => {
          const x: Act | null = d.again
            ? { y: w.year, k: 'again', c: d.again.pol, a: d.again.ends, s: d.again.how }
            : d.luck
              ? { y: w.year, k: 'luck', c: d.luck }
              : null;
          if (!x) return;
          const err = doAct(x);
          if (!err) save.acts.push(x);
          send({ t: 'acted', err, k: 'calm', free: true });
          frame();
        });
      });
      break;
    }
    case 'speak':
      if (game && game.phase === 'choose') {
        speak(game, d.ids, w);
        speed = 2;
        frame();
        live();
      }
      break;
    case 'choose':
      if (w.pan?.phase === 'choose') {
        index(w);
        choosePeople(w, d.cul, d.name);
        save.pick = [d.cul, d.name];
        drain();
        speed = 2;
        frame();
      }
      break;
    case 'boon':
      if (game && game.phase === 'boon') {
        nextChapter(game, w, d.key);
        draw();
      }
      break;
    case 'endless':
      if (game && game.phase === 'won') {
        game.endless = true;
        offer(game);
        frame();
      }
      break;
    case 'redeal':
      if (game && game.phase === 'choose' && game.inf >= 3 && game.hand.length) {
        game.inf -= 3;
        draw();
      }
      break;
    case 'stars': {
      const p = w.pol[d.pol];
      if (!port || !p || p.died || bound() || warming) {
        send({ t: 'reply', id: d.id, data: null });
        break;
      }
      index(w);
      const f = freezeLight(w);
      starYear = w.year;
      starPols = w.pol.length;
      port.postMessage({
        t: 'shade',
        f,
        r: { id: -d.id, y: w.year, k: 'calm', c: p.cap, pol: d.pol, what: '', place: '', pols: 0, rels: 0 },
      });
      break;
    }
    case 'sleep':
      if (!warming) void sleep(d.id);
      else send({ t: 'slept', ok: false });
      break;
    case 'save':
      save.year = w.year;
      save.game = game ? structuredClone(game) : undefined;
      send({ t: 'save', save });
      break;
    case 'ask':
      if (d.at !== undefined && d.at < w.year) void answerThen(d.id, d.kind, d.ref, d.at, d.evs);
      else {
        old = null;
        index(w);
        send({ t: 'reply', id: d.id, data: answer(d.kind, d.ref, d.evs) });
      }
      break;
  }
}
/** The families that held the most thrones for the longest, and when. */
function houses(): HouseD[] {
  const by = new Map<number, HouseD>();
  const get = (id: number) => {
    let h = by.get(id);
    if (!h) {
      const d = w.dyn[id];
      by.set(
        id,
        (h = {
          id,
          name: d.name,
          people: w.cultures[d.cul]?.name ?? '',
          from: 1e9,
          to: 0,
          rulers: 0,
          years: 0,
          best: '',
          seats: [],
          lanes: 1,
        }),
      );
    }
    return h;
  };
  const long = new Map<number, number>();
  for (const p of w.pol) {
    if (!p) continue;
    const rs = p.reigns
      .filter(r => r.crown)
      .map(r => ({ dyn: r.dyn, from: r.from, to: r.to, name: `${r.name} ${r.ep}`.trim() }));
    if (!p.died && monarchic(p.gov)) {
      rs.push({ dyn: p.dyn, from: p.ruler.from, to: w.year, name: p.ruler.name });
    }
    for (const r of rs) {
      if (!r.dyn || !w.dyn[r.dyn]) continue;
      const h = get(r.dyn);
      const s = h.seats[h.seats.length - 1];
      h.rulers++;
      h.years += r.to - r.from;
      h.from = Math.min(h.from, r.from);
      h.to = Math.max(h.to, r.to);
      if (r.to - r.from > (long.get(h.id) ?? 0)) {
        long.set(h.id, r.to - r.from);
        h.best = `${r.name}, ${r.to - r.from} years`;
      }
      if (s && s.pol === p.id && r.from - s.to < 3) s.to = r.to;
      else h.seats.push({ pol: p.id, name: p.name, from: r.from, to: r.to, color: p.color, lane: 0 });
    }
  }
  const top = [...by.values()]
    .sort((a, b) => b.years - a.years)
    .slice(0, 30)
    .sort((a, b) => a.from - b.from);
  for (const h of top) {
    const end: number[] = [];
    h.seats.sort((a, b) => a.from - b.from);
    for (const s of h.seats) {
      let l = end.findIndex(e => e <= s.from);
      if (l < 0) {
        l = end.length;
        end.push(0);
      }
      end[l] = s.to;
      s.lane = l;
    }
    h.lanes = end.length;
  }
  return top;
}
function records(): { t: string; s: string }[] {
  const R: { t: string; s: string }[] = [];
  const top = <T>(a: T[], f: (x: T) => number): T | undefined => {
    let b: T | undefined;
    let v = 0;
    for (const x of a) {
      if (x) {
        const q = f(x);
        if (q > v) {
          v = q;
          b = x;
        }
      }
    }
    return b;
  };
  const y = w.year;
  const land = w.m.landCells.length;
  const p = P;
  const big = top(w.pol, x => x.peak);
  if (big) {
    R.push({
      t: 'Largest realm',
      s: `${p(big)} ruled ${big.peak} provinces in year ${big.peakY}, ${Math.round((100 * big.peak) / land)}% of all land`,
    });
  }
  const old = top(w.pol, x => (x.died || y) - x.born);
  if (old) {
    R.push({
      t: 'Longest lived realm',
      s: `${p(old)}, ${(old.died || y) - old.born} years${old.died ? '' : ' and counting'}`,
    });
  }
  let rg: { n: string; e: string; l: number; p: World['pol'][0] } | null = null;
  const dy = new Map<number, { l: number; p: World['pol'][0] }>();
  for (const x of w.pol) {
    if (x) {
      for (const r of x.reigns) {
        const l = r.to - r.from;
        if (!rg || l > rg.l) rg = { n: r.name, e: r.ep, l, p: x };
        const d = dy.get(r.dyn);
        if (d) d.l += l;
        else dy.set(r.dyn, { l, p: x });
      }
    }
  }
  if (rg) {
    R.push({ t: 'Longest reign', s: `${rg.n}${rg.e ? ` ${rg.e}` : ''} ruled ${p(rg.p)} for ${rg.l} years` });
  }
  const hd = [...dy].sort((a, b) => b[1].l - a[1].l)[0];
  if (hd) {
    R.push({
      t: 'Most enduring house',
      s: `The ${w.dyn[hd[0]]?.name} held thrones for ${hd[1].l} years, first in ${p(hd[1].p)}`,
    });
  }
  const wr = top(w.wars, x => x.dead);
  if (wr) {
    R.push({
      t: 'Deadliest war',
      s: `The ${wr.name}, year ${wr.from} to ${wr.to || 'today'}, killed ${wr.dead > 1000 ? `${(wr.dead / 1000).toFixed(1)} million` : `${Math.max(1, Math.round(wr.dead))},000`}. ${wr.result}`,
    });
  }
  const lw = top(w.wars, x => (x.to || y) - x.from);
  if (lw) {
    R.push({
      t: 'Longest war',
      s: `The ${lw.name} lasted ${(lw.to || y) - lw.from} years. ${outcome(w, lw)}`,
    });
  }
  const vw = top(w.pol, x => x.warsWon);
  if (vw) R.push({ t: 'Most victorious realm', s: `${p(vw)} won ${vw.warsWon} wars` });
  const ct = top(w.cities, x => x.peak);
  if (ct) {
    R.push({
      t: 'Greatest city',
      s: `[[t${ct.id}|${ct.name}]] once held ${ct.peak > 1000 ? `${(ct.peak / 1000).toFixed(1)} million` : `${Math.round(ct.peak)},000`} people`,
    });
  }
  const oc = top(w.cities, x => (x.dead ? 0 : y - x.founded));
  if (oc) R.push({ t: 'Oldest living city', s: `[[t${oc.id}|${oc.name}]], founded in year ${oc.founded}` });
  const rn = top(w.cities, x => x.past.length);
  if (rn) {
    R.push({
      t: 'Most renamed city',
      s: `[[t${rn.id}|${rn.name}]] was also ${rn.past.map(q => q.name).join(', ')}`,
    });
  }
  const f = top(w.religions, x => (x.folk ? 0 : x.peak));
  if (f) {
    R.push({
      t: 'Greatest faith',
      s: `${F(f)} had ${(f.peak / 1000).toFixed(1)} million faithful at its height`,
    });
  }
  const c = top(w.cultures, x => x.peak);
  if (c) {
    R.push({
      t: 'Most numerous people',
      s: `The [[c${c.id}|${c.name}]], ${(c.peak / 1000).toFixed(1)} million at their height`,
    });
  }
  const kids = top(w.cultures, x => w.cultures.filter(q => q?.parents.includes(x.id)).length);
  if (kids) {
    R.push({
      t: 'Mother of peoples',
      s: `The [[c${kids.id}|${kids.name}]] gave rise to ${w.cultures.filter(q => q?.parents.includes(kids.id)).length} other peoples`,
    });
  }
  {
    const all = w.cities.flatMap(c => (c ? c.wonders.map(q => ({ q, c })) : []));
    const up = all.filter(x => !x.q.gone).sort((a, b) => a.q.y - b.q.y);
    if (up.length) {
      R.push({
        t: 'Oldest standing wonder',
        s: `The ${up[0].q.name}, raised in year ${up[0].q.y} in [[t${up[0].c.id}|${up[0].c.name}]]`,
      });
    }
    const lost = all.filter(x => x.q.gone).sort((a, b) => b.q.gone - b.q.y - a.q.gone + a.q.y)[0];
    if (lost) {
      R.push({
        t: 'Greatest loss',
        s: `The ${lost.q.name}, ${lost.q.fate} in year ${lost.q.gone} after ${lost.q.gone - lost.q.y} years`,
      });
    }
  }
  R.push({
    t: 'In all',
    s: `${w.pol.length - 1} realms, ${w.wars.length - 1} wars, ${w.cultures.length - 1} peoples and ${w.religions.filter(q => q && !q.folk).length} organised faiths so far`,
  });
  return R.map(x => ({ t: x.t, s: upper(x.s) }));
}
const shares = (t: Map<number, number>, tot: number, nm: (i: number) => string) =>
  [...t]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([id, v]) => ({ id, name: nm(id), share: v / (tot || 1) }));
/** Who taught a people its letters, and which living peoples can still make them out. */
function readers(c: number): CultureD['script'] {
  const s = w.cultures[c].scr;
  if (!s) return null;
  const near = w.cultures.filter(
    k => k && !k.died && k.id !== c && k.scr && !k.scr.lost && k.scr.seed === s.seed,
  );
  const heir = near.filter(k => s.chain.every((x, i) => k.scr!.chain[i] === x));
  return {
    by: s.from,
    byName: s.from ? w.cultures[s.from].name : '',
    readers: near.slice(0, 8).map(k => ({ id: k.id, name: k.name })),
    kept: heir.length > 0,
  };
}
function answer(kind: string, ref: number, late: Ev[] = []): unknown {
  if (isReal(w) && INVENTED.has(kind)) return null;
  if (OF_PEOPLES.has(kind) && livingPeoples(w)) return null;
  if (kind.startsWith('known ')) return known(kind.slice(6), ref);
  if (ANSWERS[kind]) return ANSWERS[kind](w, ref, late);
  if (kind === 'polity') {
    const p = w.pol[ref];
    if (!p) return null;
    const r = p.ruler;
    const c = new Map<number, number>();
    const f = new Map<number, number>();
    let tot = 0;
    for (const i of p.died ? [] : cellsOf(ref)) {
      const q = w.pop[i];
      tot += q;
      c.set(w.cul[i], (c.get(w.cul[i]) ?? 0) + q * (1 - w.mix[i]));
      if (w.cul2[i]) c.set(w.cul2[i], (c.get(w.cul2[i]) ?? 0) + q * w.mix[i]);
      f.set(w.rel[i], (f.get(w.rel[i]) ?? 0) + q * (1 - w.rmix[i]));
      if (w.rel2[i]) f.set(w.rel2[i], (f.get(w.rel2[i]) ?? 0) + q * w.rmix[i]);
    }
    const dyns: Record<number, string> = {};
    for (const x of p.reigns) dyns[x.dyn] = w.dyn[x.dyn]?.name ?? '';
    const kn = TECHS.filter(t => has(p.k0, p.k1, t.id));
    const seat = w.city[p.cap] && !p.died ? w.cities[w.city[p.cap]] : null;
    return {
      v: polV(ref),
      era: eraOf(p.k0, p.k1),
      seat: seat && !seat.dead ? { id: seat.id, name: seat.name, view: cityView(w, seat) } : null,
      how: p.how,
      reigns: p.reigns,
      dyns,
      ruler: {
        name: r.name,
        fem: r.fem,
        title: styleOf(p),
        age: w.year - r.born,
        from: r.from,
        traits: [
          ['War', r.mart],
          ['Rule', r.stew],
          ['Charm', r.dipl],
          ['Faith', r.piety],
          ['Ambition', r.amb],
        ],
        mad: r.mad,
        blessed: r.blessed,
        vice: r.vice,
        virtue: r.virtue,
        dyn: w.dyn[p.dyn]?.name ?? '',
        deeds: r.deeds,
      },
      rels: [...p.relto]
        .filter(([q]) => !w.pol[q].died)
        .sort((a, b) => Math.abs(b[1].op) - Math.abs(a[1].op))
        .slice(0, 10)
        .map(([q, x]) => ({
          id: q,
          name: w.pol[q].name,
          op: x.op,
          ally: x.ally,
          tie: x.tie,
          gr: x.gr,
          color: w.pol[q].color,
        })),
      vassals: w.alive.filter(q => w.pol[q].over === ref).map(q => ({ id: q, name: w.pol[q].name })),
      wars: w.active
        .filter(x => w.wars[x].a.includes(ref) || w.wars[x].d.includes(ref))
        .map(x => w.wars[x].name),
      goods: (w.m.nat?.goods ?? RESOURCES).filter((_, i) => i && (p.goods >> i) & 1),
      techs: kn
        .slice(-8)
        .map(t => t.name)
        .reverse(),
      lacks: kn
        .filter(t => t.needs && t.mil && !((p.goods >> t.needs) & 1))
        .map(t => `${(w.m.nat?.goods ?? RESOURCES)[t.needs!].toLowerCase()} for ${t.name.toLowerCase()}`),
      rot: p.rot,
      sky: p.sky ?? 0,
      ncul: shares(c, tot, i => w.cultures[i].name),
      nrel: shares(f, tot, i => w.religions[i].name),
      income: p.income,
      asab: p.asab,
      exhaust: p.exhaust,
    } satisfies PolityD;
  }
  if (kind === 'culture') {
    const c = w.cultures[ref];
    if (!c) return null;
    const W = CONCEPTS.slice(0, 14);
    const kin = w.cultures
      .filter(k => k && k.id !== ref && langDist(w.langs, k.lang, c.lang) < 1)
      .sort((a, b) => langDist(w.langs, a.lang, c.lang) - langDist(w.langs, b.lang, c.lang))
      .slice(0, 4);
    const g = { rng: ref * 77 };
    // What is made up about invented peoples is not said of real ones.
    const real = livingPeoples(w);
    return {
      v: culV(ref),
      traits: real ? [] : TRAITS.map((t, i) => [t, c.tr[i]]),
      descent: ['Sons inherit', 'Daughters inherit', 'The eldest inherits'][c.descent],
      // A tongue with real names has no made up words to show.
      words: real || w.langs[c.lang].real ? [] : W.map(q => [local(w.m, q), wordFor(w.langs, c.lang, q)]),
      kin: kin
        .filter(k => !w.langs[k.lang].real)
        .map(k => ({
          id: k.id,
          name: k.name,
          color: k.color,
          words: W.map(q => wordFor(w.langs, k.lang, q)),
        })),
      realms: w.alive
        .filter(q => w.pol[q].cul === ref)
        .sort((a, b) => w.pol[b].cells - w.pol[a].cells)
        .slice(0, 12)
        .map(q => ({ id: q, name: w.pol[q].name })),
      kids: w.cultures.filter(k => k?.parents.includes(ref)).map(k => ({ id: k.id, name: k.name })),
      lore: real ? { sayings: [], song: null } : lore(w, ref),
      script: readers(ref),
      names: [0, 1, 0, 1, 0, 1].map(x => personName(g, w.langs, c.lang, !!x)),
    } satisfies CultureD;
  }
  if (kind === 'religion') {
    const r = w.religions[ref];
    if (!r) return null;
    return {
      v: relV(ref),
      kind: r.kind,
      tenets: r.tenets,
      about: faithOf(r)?.about ?? '',
      bars: isReal(w)
        ? []
        : [
            ['Zeal', r.zeal],
            ['Tolerance', r.toler],
            ['Militancy', r.milit],
            ['Hierarchy', r.hier],
          ],
      realms: w.alive
        .filter(q => w.pol[q].rel === ref)
        .sort((a, b) => w.pol[b].cells - w.pol[a].cells)
        .slice(0, 12)
        .map(q => ({ id: q, name: w.pol[q].name })),
      kids: w.religions.filter(k => k?.parents.includes(ref)).map(k => ({ id: k.id, name: k.name })),
      city: w.city[r.holy] ? w.cities[w.city[r.holy]].name : '',
      creed: isReal(w) ? null : creed(w, r),
    } satisfies ReligionD;
  }
  if (kind === 'city') {
    const c = w.cities[ref];
    if (!c) return null;
    const o = w.own[c.cell];
    return {
      v: cityV(ref),
      cul: c.dead ? (c.cul ?? w.cul[c.cell]) : w.cul[c.cell],
      over: c.over ? { id: c.over, name: w.cities[c.over].name, dead: w.cities[c.over].dead } : null,
      above: c.dead && w.city[c.cell] ? { id: w.city[c.cell], name: w.cities[w.city[c.cell]].name } : null,
      buried: c.dead ? buried(w, c).map(t => TECHS[t].name.toLowerCase()) : [],
      builders: c.dead && c.cul ? { id: c.cul, name: w.cultures[c.cul].name } : null,
      readable: c.dead ? w.cul[c.cell] === c.cul || reads(w, w.cul[c.cell], c.cul ?? 0) : true,
      soil: w.soil?.[c.cell] ?? 0,
      view: cityView(w, c),
      plan: planIn(w, c),
      owner: o,
      ownerName: o ? w.pol[o].name : 'No one',
      known: c.known,
      wonders: c.wonders.map(q => ({ ...q, relName: q.rel ? w.religions[q.rel].name : '' })),
      trade: c.trade,
      partners: w.routes
        .filter(r => r.a === ref || r.b === ref)
        .map(r => w.cities[r.a === ref ? r.b : r.a].name),
    } satisfies CityD;
  }
  if (kind === 'advice') return advise(w);
  if (kind === 'records') return records();
  if (kind === 'houses') return houses();
  if (kind === 'words') {
    return w.cultures.filter(c => c && !c.died).map(c => word(w.langs, c.lang, ref));
  }
  const i = ref;
  if (i < 0 || !w.m.land[i]) return null;
  const o = w.own[i];
  const p = o ? w.pol[o] : null;
  const why: string[] = [];
  if (p) {
    if (w.ctl[i] < 0.45) why.push('far from the capital');
    if (w.cul[i] !== p.cul) why.push('ruled by foreigners');
    if (w.rel[i] !== p.rel && !(w.religions[w.rel[i]].folk && w.religions[p.rel].folk)) {
      why.push(`the realm keeps another faith`);
    }
    if (p.rot > 0.4) why.push('a corrupt court');
    if (p.exhaust > 0.4) why.push('tired of war');
    if (p.legit < 0.35) why.push('a ruler few respect');
    if (w.core[i] && w.core[i] !== o) why.push(`memories of ${w.pol[w.core[i]].name}`);
  }
  if (w.pop[i] > w.cap[i] * 1.15) why.push('too many mouths');
  const cn = (x: number) => w.cultures[x].name;
  const rn = (x: number) => w.religions[x].name;
  return {
    i,
    biome: BIOMES[w.m.biome[i]],
    res:
      w.res[i] && (wanted(w, i, w.res[i]) || w.res[i] === R.Coal)
        ? (w.m.nat?.goods ?? RESOURCES)[w.res[i]]
        : '',
    pop: w.pop[i],
    cap: w.cap[i],
    own: o,
    ownName: p ? P(p).replace(/\[\[[^|]*\|([^\]]*)\]\]/, '$1') : '',
    cul: [
      { id: w.cul[i], name: cn(w.cul[i]), share: 1 - w.mix[i] },
      ...(w.cul2[i] ? [{ id: w.cul2[i], name: cn(w.cul2[i]), share: w.mix[i] }] : []),
    ],
    rel: [
      { id: w.rel[i], name: rn(w.rel[i]), share: 1 - w.rmix[i] },
      ...(w.rel2[i] ? [{ id: w.rel2[i], name: rn(w.rel2[i]), share: w.rmix[i] }] : []),
    ],
    city: w.city[i],
    cityName: w.city[i] ? w.cities[w.city[i]].name : '',
    near: nearCity(w, i).replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1'),
    unrest: w.unrest[i],
    why,
    techs: bitcount(w.k0[i]) + bitcount(w.k1[i]),
    era: ERAS[eraOf(w.k0[i], w.k1[i])],
    cohesion: w.asab[i],
    ctl: w.ctl[i],
    core: w.core[i] ? w.pol[w.core[i]].name : '',
    river: w.m.flux[i] > 14,
    plague: w.plag[i] > 0,
    of: TECHS.filter(t => !t.off).length,
    worn: w.soil?.[i] ?? 0,
    foul: poisonAt(w, i),
    road: (q =>
      q
        ? {
            a: { id: q.a, name: w.cities[q.a].name },
            b: { id: q.b, name: w.cities[q.b].name },
            born: q.born,
            idle: w.year - q.used,
          }
        : null)(
      w.roads?.filter(q => w.year - q.used > 20 && q.path.includes(i)).sort((a, b) => b.used - a.used)[0],
    ),
    ruins: w.ruin[i]
      ? w.cities
          .filter(c => c?.dead && c.cell === i && c.peak > 3)
          .map(c => ({ id: c.id, name: c.name, dead: c.dead }))
      : [],
  } satisfies CellD;
}
void know;
void payFor;
void POWERS;
