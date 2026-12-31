// Laws of power: how a crowd becomes a state, how far its orders carry, who inherits it,
// and what happens in the places that no longer listen.
import { houseOf } from './words/phrases';
import { RULE_NAMES } from './words/names';
import { END, TAKEN } from './words/endings';
import { marksOf, thingsAt } from './placewords';
import { danger, endOf, fallen } from './ends';
import { spared } from './goingback';
import { hooks } from './hooks';
import { hiredSwords } from './companies';
import { cityName, isReal, lean, realAdjective, newStem, renamedCity } from './real';
import { calledFor } from './vices';
import { works } from './teachings';
import { OPEN } from './ground';
import { apart } from './around';
import { settleOver, under } from './ruins';
import { L } from './laws';
import { isOn, num } from './rules';
import { townsfolk } from './food/hauling';
import { fretOf, handy, levyOf, taxOf, townOf } from './economy';
import { raise } from './wonders';
import { clamp, dexp, dpow } from './dmath';
import { rnd, rint, gauss, chance, pick, wpick } from './rng';
import { B, NL, RES_VALUE, RESOURCES } from './terrain';
import { TECHS, TK, eraOf, has } from './tech';
import { C, F, P, V, the, cellsOf, landNow, ev, fresh, holder, ink, kin, know, woven } from './core';
import { isBack, risen } from './small-told';
import { buried, converted, founded, newHouse, splitCrown, twoCrowns } from './state-told';
import { because, decay, grudges } from './reasons';
import { grievance } from './grievances';
import { holds, putDown } from './risings';
import { breaksAway, newSeat } from './tellings';
import { dial } from './make';
import { wanted } from './seams';
import { headway } from './airs';
import { local } from './nature';
import { gainOf } from './magic';
import { inherit } from './tactics';
import { curb } from './town/supply';
import { ownName } from './naming';
import { mourn } from './divine/cult';
import { RACES, kindOf, paceOf, raceOf, regard, tables } from './race';
import { borrow, personName, placeName, adjective, langDist } from './language';
import { packAdjective, packForm, packStem, packTown } from './fiction/settle';
import { undying } from './fiction/shadow';
import { disk, nearCity, region } from './land';
import { effects, remade, steady, termOf } from './rule';
import { styled, titled } from './forms';
import { STATUTES } from './statutes';
import { arrives } from './rivers';
import { RIVER, canalSteps, crossing, floats, guarded, slips, wading } from './rivers/water';
import { frozen, shutFor } from './rivers/seasons';
import type { City, Gov, Polity, Rel, Ruler, World } from './types';

export const GOV: Record<Gov, { reach: number; levy: number; tax: number; label: string }> = {
  tribe: { reach: 0.7, levy: 1.35, tax: 0.5, label: RULE_NAMES.tribe },
  'city-state': { reach: 0.8, levy: 1.1, tax: 1.2, label: RULE_NAMES['city-state'] },
  chiefdom: { reach: 0.85, levy: 1.2, tax: 0.7, label: RULE_NAMES.chiefdom },
  kingdom: { reach: 1, levy: 1, tax: 1, label: RULE_NAMES.kingdom },
  empire: { reach: 1.4, levy: 1, tax: 1.1, label: RULE_NAMES.empire },
  republic: { reach: 0.95, levy: 0.95, tax: 1.3, label: RULE_NAMES.republic },
  theocracy: { reach: 1, levy: 0.95, tax: 1, label: RULE_NAMES.theocracy },
  horde: { reach: 1.35, levy: 2.1, tax: 0.55, label: RULE_NAMES.horde },
  nation: { reach: 1.1, levy: 1.35, tax: 1.35, label: RULE_NAMES.nation },
  union: { reach: 1.15, levy: 1.2, tax: 1.25, label: RULE_NAMES.union },
};
export const monarchic = (g: Gov) => g !== 'republic' && g !== 'nation' && g !== 'union' && g !== 'theocracy';
export function fullName(g: Gov, stem: string, adj: string, v: number): string {
  switch (g) {
    case 'tribe':
      return [`${adj} Tribes`, `Clans of ${stem}`][v % 2];
    case 'city-state':
      return `City of ${stem}`;
    case 'chiefdom':
      return [`Chiefdom of ${stem}`, `${adj} Principality`][v % 2];
    case 'kingdom':
      return [`Kingdom of ${stem}`, `${stem}`, `${adj} Kingdom`][v % 3];
    case 'empire':
      return `${adj} Empire`;
    case 'republic':
      return [`Republic of ${stem}`, `${adj} League`][v % 2];
    case 'theocracy':
      return `Holy State of ${stem}`;
    case 'horde':
      return `${adj} Horde`;
    case 'nation':
      return [`Republic of ${stem}`, `${stem}`, `${adj} Commonwealth`][v % 3];
    case 'union':
      return `United States of ${stem}`;
  }
}
export const title = (g: Gov, fem: boolean) =>
  ({
    tribe: 'high chief',
    'city-state': 'archon',
    chiefdom: fem ? 'princess' : 'prince',
    kingdom: fem ? 'queen' : 'king',
    empire: fem ? 'empress' : 'emperor',
    republic: 'consul',
    theocracy: 'high priest',
    horde: 'khan',
    nation: 'president',
    union: 'president',
  })[g];

/** What the one at the top is called here, by form of rule if that says more than the class of state. */
export const styleOf = (p: Polity) => titled(p) || title(p.gov, p.ruler.fem);

export function newRuler(w: World, cul: number, dyn: number, age = 22 + rint(w, 22), like?: Ruler): Ruler {
  const c = w.cultures[cul];
  const fem = c.descent === 0 ? chance(w, 0.07) : c.descent === 1 ? chance(w, 0.93) : chance(w, 0.5);
  const luck = dial(w.cfg, 'luck'); // how far one ruler can differ from the next
  const tr = (b: number, l?: number) =>
    clamp((l === undefined ? b : b * 0.6 + l * 0.4) * 0.45 + 0.27 + gauss(w) * 0.17 * luck, 0.02, 1);
  return {
    name: personName(w, w.langs, c.lang, fem),
    fem,
    born: w.year - Math.round(age * paceOf(w, cul)),
    from: w.year,
    dyn,
    cul,
    mart: tr(c.tr[0], like?.mart),
    stew: tr(c.tr[3], like?.stew),
    dipl: tr(c.tr[2], like?.dipl),
    piety: tr(c.tr[1], like?.piety),
    amb: tr(0.5, like?.amb),
    kids: 0,
    won: 0,
    lost: 0,
    mad: false,
    blessed: false,
    great: false,
    at: 0,
    deeds: [],
  };
}
/** Once in a few generations someone is born who cannot stop. */
function greatness(w: World, p: Polity) {
  const r = p.ruler;
  r.at = p.cells;
  if (
    p.cells > 9 &&
    !p.over &&
    chance(w, 0.014 + (p.gov === 'horde' ? 0.03 : 0)) &&
    w.year - r.born < 34 * paceOf(w, r.cul)
  ) {
    r.great = true;
    r.mart = 1;
    r.amb = 1;
    r.stew = Math.max(r.stew, 0.7);
    p.legit = clamp(p.legit + 0.25);
    p.rot *= 0.6;
    for (const i of cellsOf(p.id)) w.asab[i] = clamp(w.asab[i] + 0.2, 0, 0.9);
    const age = w.year - r.born;
    ev(
      w,
      'ruler',
      p.cells > 40 ? 2 : 1,
      // A small child swears nothing that anybody writes down.
      `${r.name}, ${age} ${age === 1 ? 'year' : 'years'} old, takes the throne of ${P(p)} and ${age < 12 ? 'already wants' : 'swears'} to see the edge of the world`,
      p.cap,
    );
  }
}
export function newDyn(w: World, cul: number, pol: number, name: string): number {
  const id = w.dyn.length;
  w.dyn.push({ id, name: houseOf(name), cul, from: w.year, to: 0, pol });
  return id;
}

const taken = (w: World, name: string) => w.cities.some(c => c?.name === name);
/** A language with few sounds runs out of short names. Then the younger town says which one it is, as people do. */
function apartFrom(w: World, name: string): string {
  if (!taken(w, name)) return name;
  return (
    ['New', 'Upper', 'Lower', 'Far', 'Little', 'Old'].map(k => `${k} ${name}`).find(n => !taken(w, n)) ?? name
  );
}
export function addCity(w: World, i: number, by: number): City {
  const id = w.cities.length;
  const lang = w.cultures[w.cul[i]].lang;
  const real = isReal(w) ? cityName(w, i, lang) : w.cfg.fiction ? packTown(w, i) : undefined;
  let q = real ? { name: real, gloss: '' } : placeName(w, w.langs, lang, thingsAt(w, i), marksOf(w, i));
  for (let k = 0; k < 8 && taken(w, q.name); k++) {
    q = placeName(w, w.langs, lang, k > 3 ? [] : thingsAt(w, i), marksOf(w, i));
  }
  q.name = apartFrom(w, q.name);
  const c: City = {
    id,
    name: q.name,
    gloss: local(w.m, q.gloss),
    past: [],
    cell: i,
    founded: w.year,
    by,
    pop: 0.6,
    peak: 1,
    trade: 0,
    wonders: [],
    known: [],
    dead: 0,
    lang,
  };
  const old = under(w, i);
  w.cities.push(c);
  w.city[i] = id;
  if (old) settleOver(w, c, w.cities[old]);
  return c;
}
export function blank(
  w: World,
  cul: number,
  rel: number,
  cap: number,
  gov: Gov,
  stem: string,
  parent: number,
  how: string,
): Polity {
  const id = w.pol.length;
  const dynName = personName(w, w.langs, w.cultures[cul].lang, w.cultures[cul].descent === 1);
  const dyn = newDyn(w, cul, id, dynName);
  const p: Polity = {
    id,
    stem,
    name: '',
    adj: realAdjective(w, stem) ?? (w.cfg.fiction ? packAdjective(w, stem) : adjective(stem)),
    color: ink(w, id),
    cul,
    rel,
    cap,
    born: w.year,
    died: 0,
    gov,
    ruler: newRuler(w, cul, dyn),
    dyn,
    gold: 5,
    legit: 0.55,
    over: 0,
    bond: '',
    bondY: 0,
    k0: w.k0[cap],
    k1: w.k1[cap],
    goods: 0,
    cells: 1,
    pop: w.pop[cap],
    man: 0,
    mil: 0,
    asab: 0.5,
    reach: 5,
    income: 0,
    trade: 0,
    unrest: 0,
    exhaust: 0,
    peak: 1,
    peakY: w.year,
    relto: new Map(),
    reigns: [],
    rot: 0,
    parent,
    how,
    end: '',
    elect: 0,
    wars: 0,
    capY: w.year,
    ncul: 1,
    warsWon: 0,
    drift: rnd(w),
  };
  p.name = packForm(w, gov, stem, p.adj, id) ?? fullName(gov, stem, p.adj, id);
  if (w.alive.some(q => w.pol[q].name === p.name)) {
    const taken = (name: string) => w.alive.some(q => w.pol[q].name === name);
    const words = ['New', 'Free', 'Other', 'Second', 'Lesser', 'Outer'];
    p.name = words.map(x => `${x} ${p.name}`).find(name => !taken(name)) ?? `Last ${p.name}`;
  }
  w.pol.push(p);
  w.alive.push(id);
  return p;
}
export function take(w: World, p: Polity, i: number, from?: number) {
  w.own[i] = p.id;
  w.occ[i] = 0;
  if (from !== undefined) w.dist[i] = w.dist[from] + step(w, p, i);
  if (w.city[i]) adopt(w, p, w.cities[w.city[i]]);
}
function adopt(w: World, p: Polity, c: City) {
  const L = w.cultures[p.cul].lang;
  if (L === c.lang || c.dead) return;
  const real = isReal(w) ? renamedCity(w, c, L) : undefined;
  if ((isReal(w) && !real) || w.cfg.fiction) return;
  const d = langDist(w.langs, L, c.lang);
  // A name that the whole world knows stays, and nobody paints the same sign twice in a lifetime.
  const last = c.past[c.past.length - 1];
  if (last && w.year - last.y < 60) return;
  if (!chance(w, (0.25 + d * 0.35) * (c.pop > 60 ? 0.4 : 1))) return;
  let n = real
    ? real
    : chance(w, 0.55)
      ? borrow(w.langs, L, c.name)
      : placeName(w, w.langs, L, thingsAt(w, c.cell), marksOf(w, c.cell)).name;
  if (n === c.name || w.cities.some(q => q?.name === n)) {
    n = apartFrom(w, placeName(w, w.langs, L, []).name);
  }
  c.past.push({ name: c.name, y: w.year });
  const old = c.name;
  c.name = n;
  c.lang = L;
  c.gloss = '';
  if (c.pop > 70 || (w.pol[p.id].cells > 0 && c.pop > 25 && chance(w, 0.3))) {
    ev(
      w,
      'city',
      c.pop > 160 ? 2 : 1,
      fresh(w, [
        `${P(p)} renames ${old} as ${V(c)}`,
        `${old} is ${V(c)} from today, says ${P(p)}. The old people keep using the old name indoors`,
        `The signs at the gates of ${old} are repainted. They now say ${V(c)}`,
        `${P(p)} cannot pronounce ${old}, so it becomes ${V(c)}`,
        `Letters to ${old} come back. The post of ${P(p)} knows only ${V(c)}`,
        `A clerk of ${P(p)} writes ${V(c)} over ${old} in every book there is. It takes him two winters`,
        `Those who say ${old} in the market of ${V(c)} say it quietly now. ${P(p)} has ears there`,
      ]),
      c.cell,
    );
  }
}

export function stateBirth(w: World) {
  const m = w.m;
  const T = tables(m);
  const lc = m.landCells;
  for (let k = 0; k < 90; k++) {
    const from = lc[rint(w, lc.length)];
    if (w.own[from]) continue;
    // A people settles its first seat where the water is, unless a town stands here already.
    const i = w.city[from] ? from : landing(w, from);
    const farm = know(w, i, TK.farming);
    const herd = know(w, i, TK.riding) && m.graze[i] > OPEN;
    // A field that feeds ten goblins feeds one giant, and one giant is village enough.
    const few = T ? Math.min(1.5, T.dens[kindOf(w, w.cul[i])]) : 1;
    if (!(farm && w.pop[i] > 7 * few) && !(herd && w.pop[i] > 1.6 * few)) continue;
    let near = 0;
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && w.own[j]) near = 1;
    }
    if (!chance(w, (near ? 0.13 : 0.06) * Math.min(3, w.pop[i] / few / 9 + (herd ? 0.8 : 0)))) continue;
    // A town that lost its realm does not need to be founded again.
    const c = w.city[i] ? w.cities[w.city[i]] : addCity(w, i, w.pol.length);
    const cu = w.cultures[w.cul[i]];
    const real = isReal(w) ? newStem(w, i, cu.id, c.name) : w.cfg.fiction ? packStem(w, i, c.name) : '';
    const stem = real
      ? real
      : chance(w, 0.45)
        ? c.name
        : chance(w, 0.5)
          ? ownName(w, cu.lang, cu.name)
          : ownName(w, cu.lang, c.name);
    const p = blank(
      w,
      cu.id,
      w.rel[i],
      i,
      // Whoever has read about rights does not start again with a chief.
      know(w, i, TK.enlighten)
        ? chance(w, 0.6)
          ? 'nation'
          : 'republic'
        : herd && !farm
          ? 'horde'
          : herd && m.fert[i] < 0.4
            ? 'horde'
            : chance(w, cu.tr[2] * 0.4)
              ? 'city-state'
              : chance(w, 0.5)
                ? 'tribe'
                : 'chiefdom',
      w.alive.some(q => w.pol[q].stem === stem) ? c.name : stem,
      0,
      `Rose among the ${cu.name}`,
    );
    w.dist[i] = 0;
    take(w, p, i);
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && m.land[j] && !w.own[j] && w.cul[j] === cu.id) take(w, p, j, i);
    }
    const first = !w.firsts.state;
    if (first) w.firsts.state = w.year;
    ev(
      w,
      'state',
      first ? 3 : 1,
      first
        ? `At ${V(c)}, ${w.dyn[p.dyn].name.slice(9)} makes neighbours kneel. ${P(p)} is the first state in the world`
        : woven(
            w,
            ...founded(P(p), V(c), p.ruler.name, C(cu), {
              river: m.flux[i] > 14,
              coast: m.coast[i] > 0,
              dry: m.moist[i] < 0.27 && m.temp[i] > 0.4,
              high: m.rough[i] > 0.55,
              herds: p.gov === 'horde',
              modern: know(w, i, TK.enlighten),
            }),
          ),
      i,
    );
    return;
  }
}

function step(w: World, p: Polity, i: number): number {
  const m = w.m;
  let c = m.rough[i];
  if (m.flux[i] > 18) c *= 0.65;
  if (m.coast[i] && has(p.k0, p.k1, TK.sailing)) c *= 0.6;
  return c * (1 - 0.35 * w.dev[i]);
}
/** What a river without a bridge costs a messenger, against the same river with one. */
const WADE = 0.3;
export const sailRange = (k0: number, k1: number) => {
  let s = 0;
  for (const t of TECHS) if (t.sail && has(k0, k1, t.id)) s += t.sail;
  return s;
};
const heapD: number[] = [];
const heapI: number[] = [];
function hpush(d: number, v: number) {
  let i = heapD.length;
  heapD.push(d);
  heapI.push(v);
  while (i) {
    const p = (i - 1) >> 1;
    if (heapD[p] <= heapD[i]) break;
    const a = heapD[p];
    heapD[p] = heapD[i];
    heapD[i] = a;
    const b = heapI[p];
    heapI[p] = heapI[i];
    heapI[i] = b;
    i = p;
  }
}
let popD = 0;
function hpop(): number {
  const r = heapI[0];
  popD = heapD[0];
  const d = heapD.pop()!;
  const v = heapI.pop()!;
  const n = heapD.length;
  if (n) {
    let i = 0;
    for (;;) {
      let c = i * 2 + 1;
      if (c >= n) break;
      if (c + 1 < n && heapD[c + 1] < heapD[c]) c++;
      if (heapD[c] >= d) break;
      heapD[i] = heapD[c];
      heapI[i] = heapI[c];
      i = c;
    }
    heapD[i] = d;
    heapI[i] = v;
  }
  return r;
}
/** Travel time from the capital through the realm's own land and sea lanes. */
export function survey(w: World, p: Polity) {
  const m = w.m;
  for (const i of cellsOf(p.id)) w.dist[i] = 999;
  heapD.length = 0;
  heapI.length = 0;
  if (w.own[p.cap] !== p.id) return;
  w.dist[p.cap] = 0;
  hpush(0, p.cap);
  const sr = sailRange(p.k0, p.k1);
  while (heapD.length) {
    const i = hpop();
    const d = popD;
    if (d > w.dist[i] + 1e-6) continue;
    for (let q = 0; q < 8; q++) {
      const j = m.nb[i * 8 + q];
      if (j < 0 || w.own[j] !== p.id) continue;
      const e =
        d + step(w, p, j) + (m.flux[j] >= RIVER.ford && crossing(m, i, j) >= 0 ? WADE * wading(w, j) : 0);
      if (e < w.dist[j] - 1e-6) {
        w.dist[j] = e;
        hpush(e, j);
      }
    }
    if (m.coast[i] && sr) {
      for (let q = 0; q < NL; q++) {
        const j = m.link[i * NL + q];
        const L = m.linkd[i * NL + q];
        if (j < 0 || L > sr || w.own[j] !== p.id) continue;
        const e = d + 1 + (L * 5) / (sr + 4);
        if (e < w.dist[j] - 1e-6) {
          w.dist[j] = e;
          hpush(e, j);
        }
      }
    }
  }
}

/** A realm without a single province is a story, and the story is over. */
export function landless(w: World, p: Polity) {
  const heir = w.pol[w.own[p.cap]];
  end(
    w,
    p,
    p.end || (heir && !heir.died ? `Its last land went to ${P(heir)}` : 'Its last land was left to no one'),
  );
}
export function realms(w: World) {
  const m = w.m;
  const T = tables(m);
  for (const id of [...w.alive]) {
    const p = w.pol[id];
    const cs = cellsOf(id);
    if (!cs.length) {
      landless(w, p);
      continue;
    }
    if (w.own[p.cap] !== id) moveCapital(w, p, cs);
    p.k0 = w.k0[p.cap];
    p.k1 = w.k1[p.cap];
    if ((w.year + id) % 6 === 0) survey(w, p);
    let reach = 6.2;
    let trade = 1;
    for (const t of TECHS) {
      if (has(p.k0, p.k1, t.id)) {
        reach += (t.reach ?? 0) * 1.2;
        trade += t.trade ?? 0;
      }
    }
    const fx = effects(w, p);
    p.reach =
      reach *
      GOV[p.gov].reach *
      fx.reach *
      (0.75 + 0.3 * w.cultures[p.cul].tr[3] + 0.25 * p.ruler.stew) *
      (0.8 + 0.3 * p.legit) *
      (0.6 + 0.95 * p.asab) *
      (1 - 0.45 * p.rot) *
      (p.ruler.great ? 1.6 : 1);
    if (isReal(w)) p.reach *= lean(w, p);
    const ruling = kindOf(w, p.cul);
    if (T) p.reach *= T.races[ruling].order;
    const nat = (has(p.k0, p.k1, TK.enlighten) ? 2.1 : 1) * (0.5 + 1.1 * p.rot);
    const C0 = w.cultures[p.cul];
    const R0 = w.religions[p.rel];
    let pop = 0;
    /** The same crowd, weighed by what each eats. Without races they are the same number. */ let full = 0;
    let man = 0;
    let inc = 0;
    let as = 0;
    let un = 0;
    let goods = 0;
    const share = new Map<number, number>();
    const hier = p.exhaust;
    const thin = spread(w, p, cs.length);
    const calm = fx.calm + 0.8 * works(R0, 'calm');
    const fret = fretOf(p);
    for (const i of cs) {
      const pp = w.pop[i];
      const ctl = clamp(1.12 - w.dist[i] / p.reach, 0.02, 1) * (w.occ[i] ? 0.1 : 1);
      w.ctl[i] += (ctl - w.ctl[i]) * 0.12;
      const k = w.ctl[i];
      const kd = T ? kindOf(w, w.cul[i]) : 0;
      const pw = T ? pp * T.weight[kd] : pp;
      pop += pp;
      full += pw;
      man += T ? pw * k * T.might[kd] : pp * k;
      as += w.asab[i] * pp;
      share.set(w.cul[i], (share.get(w.cul[i]) ?? 0) + pp);
      const rs = w.res[i] && wanted(w, i, w.res[i]) ? w.res[i] : 0;
      if (rs && !w.occ[i]) goods |= 1 << rs;
      inc += pw * k * (0.5 + w.dev[i]) * 0.01 + (rs ? RES_VALUE[rs] * k * 0.06 : 0);
      let fr = 0;
      for (let d = 0; d < 8; d++) {
        const j = m.nb[i * 8 + d];
        if (j >= 0 && m.land[j] && w.own[j] !== id && (w.cul[j] !== w.cul[i] || w.rel[j] !== w.rel[i])) {
          fr = w.own[j] ? 1 : 0.6;
          if (d & 1 || w.own[j]) break;
        }
      }
      const a = w.asab[i];
      w.asab[i] = clamp(fr ? a + 0.022 * fr * a * (1 - a) : a - 0.0075 * a * (0.4 + w.dev[i]), 0.06, 0.95);
      // Why would these people rather not be here?
      let t =
        0.42 * (1 - k) -
        0.18 * p.legit -
        0.12 * p.asab +
        0.24 * hier +
        (p.gold < 0 ? 0.12 : 0) +
        0.34 * p.rot +
        thin +
        fret;
      if (w.cul[i] !== p.cul) {
        const c = w.cultures[w.cul[i]];
        t +=
          (0.13 + 0.17 * langDist(w.langs, c.lang, C0.lang)) *
          nat *
          (w.core[i] && w.core[i] !== id ? 1.35 : 1) *
          (1.2 - 0.4 * C0.tr[2]);
        if (T) {
          if (kd !== ruling) t += 0.05 - RACES.resent * regard(w, T, kd, ruling);
        } else if (w.m.nat && !kin(w, w.cul[i], p.cul)) t += 0.05;
      }
      if (w.rel[i] !== p.rel && !(w.religions[w.rel[i]].folk && R0.folk)) t += 0.24 * (1.15 - R0.toler);
      if (w.core[i] === id) t -= 0.1;
      t -= calm;
      if (w.law && p.law && w.law[i] && w.law[i] !== p.law) t -= STATUTES.own;
      if (p.ruler.mad) t += 0.08;
      if (w.plag[i]) t += 0.1;
      w.unrest[i] = clamp(w.unrest[i] + (t - w.unrest[i]) * 0.055 + (rnd(w) - 0.5) * 0.02);
      un += w.unrest[i] * pp;
      if (w.core[i] !== id && k > 0.3) {
        if (++w.coreT[i] > 70) {
          w.core[i] = id;
          w.coreT[i] = 0;
        }
      } else w.coreT[i] = 0;
    }
    p.cells = cs.length;
    p.pop = pop;
    p.asab = as / (pop + 0.01);
    p.unrest = un / (pop + 0.01);
    p.goods = goods;
    p.ncul = [...share.values()].filter(x => x > pop * 0.08).length;
    if (p.cells > p.peak) {
      p.peak = p.cells;
      p.peakY = w.year;
    }
    p.income =
      inc * GOV[p.gov].tax * fx.tax * taxOf(p) * (0.7 + 0.6 * p.ruler.stew) +
      p.trade * 0.12 * trade * fx.trade * (1 + 2 * works(R0, 'trade'));
    const upkeep = 0.0035 * full * GOV[p.gov].levy * (p.wars ? 1.6 : 1) + cs.length * 0.012;
    p.gold = Math.min(p.income * 40 + 10, p.gold + (p.income - upkeep));
    // A treasury with more in it than twelve years of taxes has friends. They are thorough, and they are at court.
    const idle = p.gold - p.income * 12 - 10;
    if (idle > 0) {
      p.gold -= idle * 0.05;
      p.rot = clamp(p.rot + 0.004 * clamp(idle / (p.income * 20 + 1)));
    }
    if (p.gold < -p.income * 6) {
      p.gold = 0;
      p.legit -= 0.12;
    }
    let mt = 1;
    for (const t of TECHS) {
      if (t.mil && has(p.k0, p.k1, t.id)) mt += t.mil * (t.needs && !((p.goods >> t.needs) & 1) ? 0.45 : 1);
    }
    if (p.gov === 'horde') mt *= has(p.k0, p.k1, TK.gunpowder) ? 0.8 : 1.5;
    p.man = man;
    p.mil =
      dpow(man + 1, 0.96) *
      mt *
      (0.35 + 1.35 * p.asab) *
      (0.65 + 0.7 * p.ruler.mart) *
      (p.ruler.great ? 1.55 : 1) *
      GOV[p.gov].levy *
      fx.levy *
      (1 + works(R0, 'war')) *
      levyOf(p) *
      (p.gold < 0 ? 0.7 : (p.hired ?? 0) > w.year ? 1.45 : 1) *
      (1 - 0.45 * p.exhaust) *
      (1 + 0.05 * (p.sky ?? 0));
    p.mil *= 1 + gainOf(w, p.cul, 'war');
    p.mil *= 1 + hiredSwords(w, p);
    if (T && has(p.k0, p.k1, TK.battle)) p.mil *= 1 + 0.25 * Math.max(0, T.magic[ruling]);
    rot(w, p, fx.rot);
    p.exhaust = Math.max(0, p.exhaust - (p.ruler.great ? 0.05 : p.wars ? 0.004 : 0.03));
    p.legit = clamp(
      p.legit +
        0.0035 +
        (p.ruler.stew - 0.5) * 0.006 -
        p.unrest * 0.008 -
        HOLD.doubt * Math.min(6, overstretch(w, p, p.cells)) -
        (p.ruler.mad ? 0.015 : 0),
      0.02,
      1,
    );
    life(w, p);
    if (p.died) continue;
    faithOfRuler(w, p, share);
    government(w, p);
    expand(w, p, cs);
    revolt(w, p, cs);
    splendour(w, p);
  }
}

/** A court can only attend to so many provinces. Past that, those far from its mind feel it, however fast its messengers are. */
const HOLD = {
  base: 72,
  perReach: 2.6,
  /** Reach at which one more road or wire brings the court only half as much. */ tired: 90,
  strain: 0.075,
  most: 0.45,
  rot: 0.3,
  /** Trust lost each year where the court is only a rumour. */ doubt: 0.0016,
};
/** How many times over a realm has more provinces than its court can mind. */
function overstretch(w: World, p: Polity, cells: number): number {
  const minds =
    num(w, 'regions.minds') *
    (HOLD.base + (HOLD.perReach * p.reach) / (1 + p.reach / HOLD.tired)) *
    (0.7 + 0.6 * p.ruler.stew) *
    (p.ruler.great ? 1.6 : 1);
  return Math.max(0, cells / minds - 1);
}
const spread = (w: World, p: Polity, cells: number) =>
  Math.min(HOLD.most, (HOLD.strain * overstretch(w, p, cells)) / w.laws[L.loyalty]);

/** Cures part of the rot in a realm. An order from the court reaches only as many offices as the court can mind. */
export function mend(w: World, p: Polity, part: number) {
  p.rot = clamp(p.rot * (1 - part / (1 + overstretch(w, p, p.cells))));
}

/** When a rotten empire goes, it goes all at once: every governor with a city becomes a king. */
export function collapse(w: World, p: Polity, why: string): number {
  const cs = [...landNow(w, p.id)];
  if (cs.length < 40) return 0;
  const m = w.m;
  const seats: number[] = [p.cap];
  const cit = cs
    .filter(i => w.city[i] && i !== p.cap)
    .sort(
      (a, b) => w.cities[w.city[b]].pop * (0.5 + w.unrest[b]) - w.cities[w.city[a]].pop * (0.5 + w.unrest[a]),
    );
  const gap = (0.5 * cs.length) / (3 + rnd(w) * 4);
  for (const i of cit) {
    if (seats.length < 9 && seats.every(s => apart(m, s, i) > gap)) {
      seats.push(i);
    }
  }
  if (seats.length < 3) return 0;
  const g: number[][] = seats.map(() => []);
  for (const i of cs) {
    let b = 0;
    let bd = 1e9;
    for (let k = 0; k < seats.length; k++) {
      const d = apart(m, seats[k], i) * (w.cul[i] === w.cul[seats[k]] ? 0.55 : 1) * (k ? 1 : 0.8);
      if (d < bd) {
        bd = d;
        b = k;
      }
    }
    g[b].push(i);
  }
  const old = p.name;
  const why0 = decay(p);
  const born: string[] = [];
  for (let k = 1; k < seats.length; k++) {
    if (g[k].length >= 5) {
      const n = secede(w, p, g[k], seats[k], `One of the realms that ${the(old)} broke into`);
      n.asab = 0.55;
      born.push(P(n));
    }
  }
  p.rot = 0.15;
  p.legit = 0.3;
  p.exhaust = 0.4;
  for (const x of p.relto.values()) x.truce = Math.max(x.truce, w.year + 4);
  const told = ev(
    w,
    'state',
    cs.length > 160 ? 3 : 2,
    `${P(p)} falls apart. ${why} ${born.length} new realms divide it: ${born.slice(0, 4).join(', ')}${born.length > 4 ? ' and others' : ''}`,
    p.cap,
  );
  because(told, why0);
  return born.length;
}
/** Success feeds its own ruin: courts swell, offices are sold, elites multiply faster than posts. */
function rot(w: World, p: Polity, ease: number) {
  p.rot = clamp(
    p.rot +
      ((0.0032 * ease) / w.laws[L.loyalty]) *
        (p.cells / (p.cells + 90)) *
        (1 + HOLD.rot * Math.min(6, overstretch(w, p, p.cells))) *
        (1.25 - p.asab) *
        (1.3 - 0.6 * p.ruler.stew) -
      (p.cells < 25 ? 0.004 : 0),
  );
  if (p.rot > 0.45 && p.ruler.stew > 0.7 && w.year - p.ruler.from > 6 && chance(w, 0.03)) {
    mend(w, p, 0.6);
    p.legit = clamp(p.legit + 0.1);
    p.ruler.deeds.push('reformed the state');
    if (p.cells > 40) {
      ev(
        w,
        'ruler',
        p.cells > 150 ? 2 : 1,
        `${p.ruler.name} sweeps the old families from office and remakes ${P(p)}`,
        p.cap,
      );
    }
  }
  if (
    p.cells > 70 &&
    p.rot > 0.6 &&
    chance(
      w,
      (0.02 / w.laws[L.loyalty]) *
        (p.rot - 0.5) *
        (0.4 + 3 * p.unrest) *
        (1.5 - p.legit) *
        (1 + p.exhaust * 2) *
        Math.min(2.2, p.cells / 200),
    )
  ) {
    collapse(
      w,
      p,
      fresh(
        w,
        has(p.k0, p.k1, TK.enlighten)
          ? [
              'The bank runs dry on a Tuesday, and by Friday there are borders.',
              'No parliament can agree on what the country is for.',
              'The army stays in its barracks and waits to see who wins.',
              'Every province holds its own vote, and every vote is to leave.',
              'Seven committees are formed to save it, and they do not recognise each other.',
              'People stop believing in it at about the same time, like a song going out of fashion.',
            ]
          : [
              'The treasury is empty and the governors stop answering letters.',
              'Unpaid legions choose their own emperors.',
              'The court fights over titles while the provinces stop sending grain.',
              'Too many princes, too few thrones.',
              'It had grown so wide that an order and its cancellation arrived together.',
              'The road crews are not paid, and after that everything is far away.',
              'The old provinces remember their old names, all in one summer.',
            ],
      ),
    );
  }
}
export function moveCapital(w: World, p: Polity, cs: Int32Array) {
  if (!cs.length) return;
  let b = cs[0];
  let bs = -1;
  for (const i of cs) {
    const c = w.city[i] ? w.cities[w.city[i]].pop * 3 + 5 : 0;
    const s = (c + w.pop[i]) * (w.cul[i] === p.cul ? 2 : 1);
    if (s > bs && !w.occ[i]) {
      bs = s;
      b = i;
    }
  }
  const old = w.cities[w.city[p.cap]];
  const thief = w.own[p.cap] !== p.id ? w.pol[w.own[p.cap]] : null;
  p.cap = b;
  p.capY = w.year;
  if (!w.city[b]) addCity(w, b, p.id);
  if (cs.length > 6) {
    ev(
      w,
      'state',
      1,
      fresh(
        w,
        newSeat(P(p), V(w.cities[w.city[b]]), old && !old.dead ? V(old) : null, thief ? P(thief) : null),
      ),
      b,
    );
  }
  w.dist[b] = 0;
}
export function end(w: World, p: Polity, why: string) {
  if (p.died) return;
  p.died = w.year;
  p.end = why;
  closeReign(w, p, END.lostThrone);
  houseFalls(w, p.dyn, p.id);
  w.alive = w.alive.filter(x => x !== p.id);
  for (const q of w.alive) {
    const o = w.pol[q];
    o.relto.delete(p.id);
    if (o.over === p.id) {
      o.over = 0;
      o.bond = '';
    }
  }
  for (const x of w.active) {
    const W = w.wars[x];
    if (W.a[0] !== p.id) W.a = W.a.filter(y => y !== p.id);
    if (W.d[0] !== p.id) W.d = W.d.filter(y => y !== p.id);
  }
  if (p.peak > 8 && !TAKEN.test(why)) {
    ev(
      w,
      'state',
      p.peak > 120 ? 3 : p.peak > 40 ? 2 : 1,
      `${P(p)} is no more, ${w.year - p.born} years after its founding. ${why}`,
      p.cap,
    );
  }
}
function epithet(w: World, p: Polity): string {
  const r = p.ruler;
  const y = (w.year - r.from) / paceOf(w, r.cul);
  const o: string[] = [];
  if (r.great && r.won) return 'the Great';
  if (r.mad) o.push('the Mad');
  if (r.won >= 3) o.push('the Conqueror', 'the Great');
  else if (r.won >= 1 && r.mart > 0.6) o.push('the Bold', 'the Victorious');
  if (r.lost >= 2) o.push('the Unlucky', 'the Lost');
  if (y > 38) o.push('the Old', 'the Enduring');
  if (y < 2) o.push('the Brief');
  if (r.piety > 0.75) o.push('the Pious', 'the Saint');
  if (r.stew > 0.78) o.push('the Wise', 'the Builder', 'the Just');
  if (r.stew < 0.22) o.push('the Spendthrift', 'the Idle');
  if (r.dipl > 0.78) o.push('the Peacemaker', 'the Gracious');
  if (r.amb > 0.8 && r.mart > 0.5) o.push('the Terrible', 'the Cruel');
  if (r.blessed) o.push('the God-touched');
  o.push(...calledFor(r));
  return o.length && chance(w, 0.75) ? pick(w, o) : '';
}
export function closeReign(w: World, p: Polity, how: string) {
  const r = p.ruler;
  mourn(w, p, r);
  p.reigns.push({
    name: r.name,
    ep: epithet(w, p),
    from: r.from,
    to: w.year,
    dyn: r.dyn,
    how,
    title: styleOf(p),
    gov: p.gov,
    fem: r.fem,
    born: r.born,
    tr: [r.mart, r.stew, r.dipl, r.piety, r.amb],
    won: r.won,
    lost: r.lost,
    mad: r.mad,
    blessed: r.blessed,
    vice: r.vice,
    virtue: r.virtue,
    deeds: r.deeds,
    era: eraOf(p.k0, p.k1),
    crown: monarchic(p.gov),
  });
}
const ordinal = (p: Polity, n: string) => {
  const k = p.reigns.filter(r => r.name.split(' ')[0] === n).length;
  return k
    ? `${n} ${['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII'][Math.min(16, k - 1)]}`
    : n;
};
/** A house loses the throne of one realm. Its time is over only if it sits on no other. */
export function houseFalls(w: World, dyn: number, realm: number) {
  if (dyn && !w.alive.some(q => q !== realm && w.pol[q].dyn === dyn)) w.dyn[dyn].to = w.year;
}
export function crown(w: World, p: Polity, r: Ruler) {
  // Whoever sits on a throne again has not ended.
  if (r.dyn) w.dyn[r.dyn].to = 0;
  r.name = ordinal(p, r.name);
  p.ruler = r;
  p.dyn = r.dyn;
  greatness(w, p);
}

/** `forced` kills the ruler now. Words instead of true are entered as the cause of death. */
export function life(w: World, p: Polity, forced: boolean | string = false) {
  if (undying(w, p)) return;
  const r = p.ruler;
  /** The kind's own measure of years: at the same point in life an elf has seen six times as many as a human. */
  const pace = r.beast !== undefined ? w.m.nat!.beasts[r.beast].life / 75 : paceOf(w, r.cul);
  const age = (w.year - r.born - (r.youth ?? 0)) / pace;
  if (r.beast === undefined && age > 18 && age < 48 && r.kids < 5 && chance(w, 0.12 / pace)) r.kids++;
  if (!monarchic(p.gov) && p.gov !== 'theocracy') {
    if (w.year >= p.elect || age > 82 || forced) {
      closeReign(w, p, forced ? (typeof forced === 'string' ? forced : 'struck down') : END.leftOffice);
      p.elect = w.year + termOf(p);
      const n = hooks.heir(w, p) ?? newRuler(w, p.cul, p.dyn, 42 + rint(w, 20));
      n.dyn = p.dyn;
      crown(w, p, n);
      if (p.unrest > 0.42 && chance(w, 0.1)) {
        p.gov = 'kingdom';
        const d = newDyn(w, p.cul, p.id, n.name.split(' ')[0]);
        n.dyn = d;
        p.dyn = d;
        rename(w, p);
        p.legit = 0.35;
        ev(
          w,
          'ruler',
          2,
          `${n.name} ends the assemblies and takes a crown. ${P(p)} is a republic no longer`,
          p.cap,
        );
      }
    }
    return;
  }
  const race = raceOf(w, r.cul);
  const span = w.m.nat && !race ? w.m.nat.folk[w.cultures[r.cul].kind ?? 0].life : 1;
  const old1 = age / span;
  const haz =
    (old1 < 40 ? 0.007 : old1 < 60 ? 0.022 : old1 < 72 ? 0.07 : old1 < 80 ? 0.2 : old1 < 90 ? 0.4 : 0.6) /
    pace;
  const plagued = w.plag[p.cap] > 0 ? 0.05 : 0;
  if (!forced && (spared(w, p) || !chance(w, haz + plagued + danger(w, p) / pace))) return;
  const old = r;
  const how = forced
    ? typeof forced === 'string'
      ? forced
      : END.heaven
    : plagued && chance(w, 0.5)
      ? 'plague'
      : p.wars && chance(w, r.mart * 0.35)
        ? fallen(w, p)
        : race?.words.deaths
          ? pick(w, race.words.deaths)
          : endOf(w, p, r, age / span);
  if (old.great && p.cells > 60 && p.cells > old.at * 1.7) {
    closeReign(w, p, how);
    const n = newRuler(w, p.cul, p.dyn, 20, old);
    crown(w, p, n);
    ev(
      w,
      'ruler',
      3,
      `${old.name} the Great is dead (${how}). In ${w.year - old.from} years ${P(p)} grew from ${old.at} provinces to ${p.cells}`,
      p.cap,
    );
    if (chance(w, 0.7)) collapse(w, p, `The generals of ${old.name} cannot agree on an heir.`);
    return;
  }
  closeReign(w, p, how);
  const last = p.reigns[p.reigns.length - 1];
  if (last.ep && p.cells > 60) {
    const life = { years: w.year - old.from, won: old.won, lost: old.lost, from: old.at, to: p.cells };
    ev(w, 'ruler', 1, woven(w, ...buried(`${old.name} ${last.ep}`, P(p), how, life)), p.cap);
  }
  if (p.gov === 'theocracy') {
    const n = newRuler(w, p.cul, p.dyn, 50 + rint(w, 18));
    n.piety = Math.max(0.6, n.piety);
    crown(w, p, n);
    return;
  }
  if (hooks.next(w, p, old)) return;
  if (old.kids > 0 || chance(w, 0.35)) {
    const n = newRuler(w, p.cul, p.dyn, Math.max(3, Math.min(55, age - 20 - rint(w, 14))), old);
    crown(w, p, n);
    const weak =
      ((w.year - n.born) / paceOf(w, n.cul) < 16 ? 0.3 : 0) +
      (old.kids > 2 ? 0.1 : 0) +
      (p.gov === 'horde' ? 0.35 : 0);
    p.legit = clamp(p.legit - 0.04 - weak * 0.35);
    if (p.cells > 24 && chance(w, (weak * 0.4 + (0.5 - p.legit) * 0.3) * (race?.feud ?? 1))) {
      civilWar(w, p, old.name);
    }
    return;
  }
  // No heir. A related house may inherit, and one ruler comes to hold two crowns.
  const kin = [...p.relto]
    .filter(
      ([q, x]) =>
        x.tie && !w.pol[q].over && monarchic(w.pol[q].gov) && w.pol[q].cells > 5 && w.pol[q].id !== p.over,
    )
    .map(([q]) => w.pol[q]);
  if (kin.length && !p.over && chance(w, 0.65)) {
    const k = pick(w, kin);
    p.over = k.id;
    p.bond = 'union';
    p.bondY = w.year;
    p.dyn = k.dyn;
    const n = { ...k.ruler, from: w.year, deeds: [] };
    p.ruler = n;
    p.legit = 0.45;
    ev(
      w,
      'ruler',
      p.cells + k.cells > 150 ? 2 : 1,
      woven(w, ...twoCrowns(old.name, `${k.ruler.name} of ${P(k)}`, P(p))),
      p.cap,
    );
    return;
  }
  const n = hooks.heir(w, p) ?? newRuler(w, p.cul, 0);
  n.dyn ||= newDyn(w, p.cul, p.id, n.name);
  houseFalls(w, p.dyn, p.id);
  const od = w.dyn[p.dyn].name;
  crown(w, p, n);
  // A head of an old house brings the name along. A newcomer has only a name.
  const who = w.dyn[n.dyn].from < w.year ? `${n.name} of the ${w.dyn[n.dyn].name}` : n.name;
  p.legit = clamp(p.legit - 0.22, 0.08, 1);
  if (p.cells > 14) {
    ev(w, 'ruler', p.cells > 90 ? 2 : 1, woven(w, ...newHouse(old.name, od, who, P(p))), p.cap);
  }
  if (p.cells > 20 && chance(w, (0.42 + (p.gov === 'horde' ? 0.3 : 0)) * (race?.feud ?? 1))) {
    civilWar(w, p, old.name);
  }
}
/** A realm breaks in two over a crown. `lead` is who takes the other half. With `fair` nobody fights about it. */
export function civilWar(w: World, p: Polity, dead: string, lead?: Ruler, fair = false): Polity | null {
  const cs = [...landNow(w, p.id)];
  if (cs.length < 14) return null;
  const cit = cs.filter(i => w.city[i] && i !== p.cap && w.dist[i] > 3);
  const s = cit.length
    ? wpick(w, cit, i => w.dist[i] * (1.2 - w.ctl[i]) + 0.1)!
    : cs.reduce((a, b) => (w.dist[b] > w.dist[a] ? b : a));
  const g = region(w, s, j => w.own[j] === p.id && apart(w.m, j, s) < apart(w.m, j, p.cap));
  if (g.length < 6 || g.length > cs.length * 0.8) return null;
  const n = secede(
    w,
    p,
    g,
    s,
    fair ? `A share of ${p.name}, left by ${dead}` : `Split from ${p.name} in the war over ${dead}'s crown`,
  );
  n.gov = p.gov === 'empire' ? 'kingdom' : p.gov;
  n.asab = 0.6;
  if (lead) {
    houseFalls(w, n.dyn, n.id);
    n.ruler = { ...lead, from: w.year };
    n.dyn = lead.dyn;
  }
  rename(w, n);
  if (fair) return n;
  ev(
    w,
    'war',
    cs.length > 50 ? 2 : 1,
    woven(w, ...splitCrown(n.ruler.name, nearCity(w, s), P(n), P(p), dead)),
    s,
  );
  hooks.war(w, n, p, 'succession');
  return n;
}

export function secede(w: World, p: Polity, g: number[], s: number, how: string): Polity {
  // Whose people are they, and do they remember a realm of their own?
  const t = new Map<number, number>();
  const co = new Map<number, number>();
  let best = s;
  let bp = -1;
  for (const i of g) {
    t.set(w.cul[i], (t.get(w.cul[i]) ?? 0) + w.pop[i]);
    if (w.core[i] && w.core[i] !== p.id) co.set(w.core[i], (co.get(w.core[i]) ?? 0) + 1);
    const q = w.pop[i] + (w.city[i] ? w.cities[w.city[i]].pop * 4 : 0);
    if (q > bp) {
      bp = q;
      best = i;
    }
  }
  const cul = [...t].sort((a, b) => b[1] - a[1])[0][0];
  const cu = w.cultures[cul];
  const old = [...co].sort((a, b) => b[1] - a[1])[0];
  const dead = old && old[1] > g.length * 0.4 && w.pol[old[0]].died ? w.pol[old[0]] : null;
  if (!w.city[best]) addCity(w, best, p.id);
  const ct = w.cities[w.city[best]];
  let stem = dead ? dead.stem : cul !== p.cul && chance(w, 0.6) ? ownName(w, cu.lang, cu.name) : ct.name;
  if (isReal(w) && !dead) stem = newStem(w, best, cul, ct.name);
  else if (w.cfg.fiction && !dead) stem = packStem(w, best, ct.name);
  if (w.alive.some(q => w.pol[q].stem === stem)) stem = ct.name;
  const mod = has(w.k0[best], w.k1[best], TK.enlighten);
  const gov: Gov = mod
    ? 'nation'
    : cu.tr[2] > 0.6 && know(w, best, TK.law) && chance(w, 0.4)
      ? 'republic'
      : g.length < 7
        ? 'city-state'
        : know(w, best, TK.writing)
          ? 'kingdom'
          : 'chiefdom';
  const n = blank(
    w,
    cul,
    w.rel[best],
    best,
    gov,
    stem,
    dead ? dead.id : p.id,
    dead ? `Restored after ${w.year - dead.died} years` : how,
  );
  inherit(n, p);
  if (dead) n.color = dead.color;
  n.legit = dead ? 0.7 : 0.55;
  for (const i of g) {
    take(w, n, i, best);
    w.asab[i] = clamp(w.asab[i] + 0.25, 0, 0.9);
    w.unrest[i] *= 0.3;
    w.ctl[i] = 0.6;
  }
  w.dist[best] = 0;
  n.cells = g.length;
  n.pop = g.reduce((q, i) => q + w.pop[i], 0);
  n.gold = 6;
  p.legit = clamp(p.legit - 0.06, 0.02, 1);
  hooks.lead(w, p, n, g);
  return n;
}
export function revolt(w: World, p: Polity, cs: Int32Array, force = -1) {
  let s = force;
  if (s < 0) {
    for (let k = 0; k < 2 + cs.length / 40; k++) {
      const i = cs[rint(w, cs.length)];
      if (w.unrest[i] > 0.5 && i !== p.cap && w.own[i] === p.id && w.pop[i] > 0.8 && !w.occ[i]) {
        s = i;
        break;
      }
    }
    if (
      s < 0 ||
      !chance(
        w,
        ((0.045 + (w.unrest[s] - 0.5) * 0.5) / w.laws[L.loyalty]) *
          Math.min(1.5, 0.06 + p.rot * p.rot * 1.8 + p.exhaust * 0.6 + (p.legit < 0.3 ? 0.4 : 0)),
      )
    ) {
      return;
    }
  }
  const cu = w.cul[s];
  const g = region(
    w,
    s,
    j =>
      w.own[j] === p.id &&
      j !== p.cap &&
      w.unrest[j] > (force >= 0 ? 0.2 : 0.38) &&
      (w.cul[j] === cu || w.core[j] === w.core[s]),
    Math.max(8, cs.length * 0.5),
  );
  if (g.length < Math.max(6, cs.length * 0.05)) {
    w.unrest[s] *= 0.6;
    return;
  }
  const who = `The ${C(w.cultures[cu])}`;
  if (!holds(w, p, g, s)) return putDown(w, p, g, s, who);
  const why = grudges(w, p, g);
  const n = secede(w, p, g, s, `Rose against ${the(p.name)}`);
  const back = n.how.startsWith('Restored');
  const told = ev(
    w,
    'war',
    p.cells > 260 || (back && g.length > 20) ? 2 : 1,
    back
      ? woven(w, ...isBack(P(n), P(p)))
      : `${fresh(w, breaksAway(`The ${C(w.cultures[n.cul])}`, nearCity(w, s), P(p), P(n)))}${grievance(w, p, n, s)}`,
    s,
  );
  because(told, why);
  hooks.war(w, n, p, 'independence');
}
function faithOfRuler(w: World, p: Polity, _s: Map<number, number>) {
  if ((w.year + p.id * 3) % 9) return;
  const t = new Map<number, number>();
  let tot = 0;
  for (const i of cellsOf(p.id)) {
    t.set(w.rel[i], (t.get(w.rel[i]) ?? 0) + w.pop[i]);
    tot += w.pop[i];
  }
  const top = [...t].sort((a, b) => b[1] - a[1])[0];
  if (!top || top[0] === p.rel) return;
  const r = w.religions[top[0]];
  const cur = w.religions[p.rel];
  const cs = (t.get(p.rel) ?? 0) / tot;
  if (
    top[1] / tot > 0.42 &&
    chance(w, 0.14 + (cur.folk ? 0.2 : 0) + (cs < 0.1 ? 0.3 : 0) - (cur.folk ? 0 : p.ruler.piety * 0.1))
  ) {
    p.rel = r.id;
    if (!r.folk) {
      p.legit = clamp(p.legit + 0.08);
      ev(w, 'faith', p.cells > 60 ? 2 : 1, woven(w, ...converted(p.ruler.name, P(p), F(r))), p.cap);
    }
  }
}
export function rename(w: World, p: Polity) {
  p.name = styled(w, p) || (packForm(w, p.gov, p.stem, p.adj, p.id) ?? fullName(p.gov, p.stem, p.adj, p.id));
  if (w.alive.some(q => q !== p.id && w.pol[q].name === p.name)) {
    const ways = ['Upper', 'Greater', 'Old', 'High'];
    const usual = `${ways[p.id % 4]} ${p.name}`;
    const taken = (name: string) => w.alive.some(q => q !== p.id && w.pol[q].name === name);
    // Worlds of fiction use the names of their lands again and again, so there the first free one is taken.
    const free = ways.map(way => `${way} ${p.name}`).find(name => !taken(name));
    p.name =
      w.cfg.fiction && taken(usual) ? (free ?? `${p.name} of ${w.cities[w.city[p.cap]]?.name}`) : usual;
  }
}
function government(w: World, p: Polity) {
  if ((w.year + p.id) % 5 || undying(w, p)) return;
  const land = w.m.landCells.length;
  const k = (t: string) => has(p.k0, p.k1, TK[t]);
  const was = p.gov;
  let to: Gov = was;
  if ((was === 'tribe' || was === 'chiefdom') && k('writing') && p.cells > 12) to = 'kingdom';
  else if (was === 'tribe' && p.cells > 16) to = 'chiefdom';
  else if (was === 'city-state' && p.cells > 14) {
    to = chance(w, 0.6) ? 'kingdom' : k('law') ? 'republic' : 'kingdom';
  } else if (was === 'horde' && w.dev[p.cap] > 0.5 && w.year - p.born > 80) to = 'kingdom';
  else if (
    was === 'kingdom' &&
    ((p.cells > land * 0.035 && p.ncul >= 3) || p.cells > land * 0.07) &&
    p.legit > 0.5 &&
    // Realms that a pack put there keep the title they came with for a while.
    !(w.cfg.fiction && w.year < 100)
  ) {
    to = 'empire';
  } else if (was === 'empire' && p.cells < land * 0.014) to = 'kingdom';
  else if (monarchic(was) && k('enlighten') && chance(w, (0.02 + p.unrest * 0.16) * steady(p))) {
    to = p.ncul > 3 ? 'union' : 'nation';
  } else if (was === 'republic' && k('enlighten') && chance(w, 0.05)) to = 'nation';
  else if (monarchic(was) && k('law') && p.legit < 0.3 && chance(w, 0.1)) {
    if (w.religions[p.rel].hier > 0.55 && !w.religions[p.rel].folk && chance(w, 0.5)) to = 'theocracy';
    else if (w.cultures[p.cul].tr[2] > 0.55) to = 'republic';
  }
  if (to === was) return;
  const old = p.name;
  p.gov = to;
  const read = remade(w, p, was);
  rename(w, p);
  if (to === 'empire') {
    p.legit = clamp(p.legit + 0.1);
    ev(
      w,
      'state',
      !w.firsts.empire || w.stats.big === p.id ? 3 : 2,
      `${p.ruler.name} claims the title of ${title(to, p.ruler.fem)}: ${the(old)} becomes ${P(p)}. ${fresh(w, ['The neighbours send gifts and count their walls', 'A bigger crown has to be made', 'Kings are for other people now', 'The title is copied onto every coin by winter', 'No one at the feast asks who decided this'])}`,
      p.cap,
    );
    w.firsts.empire ||= w.year;
  } else if (['republic', 'nation', 'union', 'theocracy'].includes(to)) {
    p.legit = 0.6;
    p.unrest *= 0.6;
    closeReign(w, p, 'overthrown');
    const nr = newRuler(w, p.cul, p.dyn, 45);
    crown(w, p, nr);
    p.elect = w.year + 6;
    if (p.bond === 'union') {
      p.over = 0;
      p.bond = '';
    }
    const n = monarchic(was) ? contagion(w, p) : 0;
    ev(w, 'state', 2, `${woven(w, ...risen(the(old), P(p), n))}${read}`, p.cap);
  } else if (p.cells > 20 && to === 'kingdom') {
    ev(w, 'state', 1, `${the(old)} becomes ${P(p)} under ${p.ruler.name}`, p.cap);
  }
}
/** A throne has just fallen to its own people. Every other crown nearby hears about it. */
function contagion(w: World, p: Polity) {
  let n = 0;
  for (const [q, r] of p.relto) {
    const o = w.pol[q];
    if (o.died || r.border < 0.5 || !monarchic(o.gov)) continue;
    n++;
    o.legit = clamp(o.legit - 0.08);
    for (const i of cellsOf(q)) {
      if (w.own[i] === q) w.unrest[i] = clamp(w.unrest[i] + 0.1 * (w.cul[i] === p.cul ? 1.8 : 1));
    }
  }
  return n;
}
function expand(w: World, p: Polity, cs: Int32Array) {
  const m = w.m;
  const sr = sailRange(p.k0, p.k1);
  const n = 1 + Math.floor(Math.sqrt(cs.length) * 1.15);
  for (let k = 0; k < n; k++) {
    const i = cs[rint(w, cs.length)];
    if (w.occ[i] || w.own[i] !== p.id) continue;
    let j = m.nb[i * 8 + rint(w, 8)];
    let sea = 0;
    if (j < 0) continue;
    if (!m.land[j]) {
      const q = i * NL + rint(w, NL);
      j = m.link[q];
      if (j < 0 || m.linkd[q] > sr) continue;
      sea = m.linkd[q];
    }
    if (w.own[j]) continue;
    const near = 1.25 - w.dist[i] / p.reach;
    if (near < 0.2) continue;
    const want = clamp(w.cap[j] / 5, 0.03, 1) + (w.res[j] ? 0.25 : 0) + (sea && sr > 20 ? 0.3 : 0);
    if (
      !chance(
        w,
        want *
          near *
          (0.35 + 0.5 * p.ruler.amb) *
          (sea ? 0.25 + w.cultures[p.cul].tr[5] * 0.5 : 1.15 / (guarded(w, i, j) * (0.4 + 0.6 * m.rough[j]))),
      )
    ) {
      continue;
    }
    take(w, p, j, i);
    if (sea) {
      w.dist[j] = w.dist[i] + 1 + (sea * 5) / (sr + 4);
      const mv = w.pop[i] * 0.05;
      w.pop[i] -= mv;
      w.pop[j] += mv;
      if (
        sea > 9 &&
        m.mass[j] !== m.mass[p.cap] &&
        !w.firsts[`mass${m.mass[j]}-${p.id}`] &&
        m.massSize[m.mass[j]] > 80
      ) {
        w.firsts[`mass${m.mass[j]}-${p.id}`] = w.year;
        ev(w, 'trade', 2, `Ships from ${P(p)} make landfall on a far shore and plant a colony`, j);
      }
    }
  }
}
function splendour(w: World, p: Polity) {
  if (p.gold < 60 || p.wars || !chance(w, 0.007 * (0.5 + p.ruler.amb) * (p.golden ? 3 : 1))) return;
  const cs = w.cities.filter(c => c && !c.dead && w.own[c.cell] === p.id && c.pop > 8);
  if (!cs.length) return;
  const c = wpick(w, cs, x => x.pop)!;
  const nm = raise(w, c, undefined, w.religions[p.rel].folk ? 0 : p.rel);
  if (!nm) return;
  p.gold *= 0.45;
  p.legit = clamp(p.legit + 0.1);
  p.ruler.deeds.push(`built the ${nm}`);
  ev(
    w,
    'city',
    2,
    fresh(w, [
      `${p.ruler.name} of ${P(p)} completes the ${nm.replace(` of ${c.name}`, '')} in ${V(c)}`,
      `After a generation of scaffolding, the ${nm.replace(` of ${c.name}`, '')} stands finished in ${V(c)}. ${p.ruler.name} of ${P(p)} cries at the opening`,
      `The ${nm.replace(` of ${c.name}`, '')} opens in ${V(c)}. It cost ${P(p)} three times what ${p.ruler.name} was told`,
      `${V(c)} has a new skyline: ${p.ruler.name} of ${P(p)} has finished the ${nm.replace(` of ${c.name}`, '')}`,
      `The scaffolding comes down in ${V(c)}, and there is the ${nm.replace(` of ${c.name}`, '')}. ${p.ruler.name} of ${P(p)} makes a speech that nobody can hear over the pigeons`,
      `${p.ruler.name} of ${P(p)} opens the ${nm.replace(` of ${c.name}`, '')} in ${V(c)}. The builder is asked never to build another like it, and thinks that this is praise`,
      `The ${nm.replace(` of ${c.name}`, '')} in ${V(c)} is done. Some of the masons were born on it. ${P(p)} is proud, and poor`,
      `${V(c)} has the ${nm.replace(` of ${c.name}`, '')} now, and nowhere to put the carts of those who come to see it. ${P(p)} had not thought of that`,
    ]),
    c.cell,
  );
}

/** How much more trade a town makes of a good market, a guild or a famous craft. Each trader finds fewer people left to sell to. */
export function thrive(c: City, by: number) {
  c.trade *= 1 + by / (1 + c.trade / 40);
}

export function towns(w: World) {
  const m = w.m;
  const T = tables(m);
  for (let k = 1; k < w.cities.length; k++) {
    const c = w.cities[k];
    if (c.dead) continue;
    const i = c.cell;
    const o = w.own[i];
    const p = o ? w.pol[o] : null;
    const goal = isOn(w, 'hauling')
      ? w.pop[i] * townsfolk(w, c)
      : curb(c.civic) *
        (1 - 0.14 * Math.min(1.4, c.waste?.dirt ?? 0)) *
        townOf(p) *
        (w.pop[i] * (0.12 + 0.35 * w.dev[i]) * (T ? T.races[kindOf(w, w.cul[i])].town : 1) +
          c.trade * 2.2 * (0.4 + w.dev[i]) +
          (p && p.cap === i ? dpow(p.pop + 1, 0.62) * 0.55 : 0));
    c.pop += (goal - c.pop) * 0.035;
    if (w.plag[i]) c.pop *= 0.94;
    // When a province empties at a stroke, its town does not stand full in the middle of it.
    c.pop = Math.min(c.pop, w.pop[i] * 1.4 + 4);
    if (c.pop > c.peak) c.peak = c.pop;
    c.trade *= 0.985;
    if (w.pop[i] < 0.5 && c.pop < 0.7 && w.year - c.founded > 60) {
      c.dead = w.year;
      w.city[i] = 0;
      w.ruin[i] = 1;
      if (c.peak > 8) ev(w, 'city', 1, `Sand and weeds take ${V(c)}. No one lives there now`, i);
    }
  }
  let live = 0;
  for (const c of w.cities) if (c && !c.dead) live++;
  const crowd = 9 * (1 + (live * live) / 7000);
  for (let k = 0; k < 30; k++) {
    const i = m.landCells[rint(w, m.landCells.length)];
    if (
      w.city[i] ||
      !w.own[i] ||
      w.pop[i] < crowd * (T ? Math.min(1.4, T.dens[kindOf(w, w.cul[i])]) : 1) ||
      !chance(
        w,
        0.12 *
          Math.min(2.5, w.pop[i] / 14) *
          (m.flux[i] > 14 ? 3 : m.coast[i] ? 2 : 0.6) *
          (w.ruin[i] ? 6 : 1),
      )
    ) {
      continue;
    }
    const at = landing(w, i);
    let ok = true;
    disk(w, at, 4.3, j => {
      if (w.city[j]) ok = false;
    });
    if (ok && w.cities.length < 60000) addCity(w, at, w.own[at]);
  }
}
/** Where people of a province really build: here, or a day’s walk away where a boat can land and there is water to drink. */
function landing(w: World, i: number): number {
  const m = w.m;
  const draw = (j: number) =>
    (m.flux[j] > 14 ? 2 : m.flux[j] > 10 ? 1.5 : 1) *
    (m.coast[j] ? 1.5 : 1) *
    (0.5 + Math.min(1, w.pop[j] / Math.max(1, w.pop[i])));
  let best = i;
  let most = draw(i);
  for (let d = 0; d < 8; d++) {
    const j = m.nb[i * 8 + d];
    if (j < 0 || !m.land[j] || w.own[j] !== w.own[i] || w.city[j] || w.pop[j] < 1) continue;
    const v = draw(j);
    if (v > most) {
      most = v;
      best = j;
    }
  }
  return best;
}
export function commerce(w: World) {
  const m = w.m;
  const live = w.cities.filter(c => c && !c.dead && c.pop > 1.5);
  for (let i = w.routes.length - 1; i >= 0; i--) {
    const r = w.routes[i];
    const a = w.cities[r.a];
    const b = w.cities[r.b];
    const ha = holder(w, a.cell);
    const hb = holder(w, b.cell);
    if (a.dead || b.dead || w.year - r.born > 45 || foes(w, ha, hb)) {
      w.routes.splice(i, 1);
      continue;
    }
    const v = r.v * (1 - w.unrest[a.cell] * 0.4) * handy(w, a.cell, b.cell) * arrives(w, r);
    a.trade += v * 0.015;
    b.trade += v * 0.015;
    if (ha) w.pol[ha].trade += v * 0.5;
    if (hb) w.pol[hb].trade += v * 0.5;
    if ((w.year + i) % 4 === 0) {
      for (const c of r.path) if (m.land[c]) w.traffic[c] = Math.min(6, w.traffic[c] + v * 0.035);
    }
  }
  if (w.year % 4 === 0 && w.roads) {
    const on = new Set(w.routes.map(r => (r.a < r.b ? `${r.a} ${r.b}` : `${r.b} ${r.a}`)));
    w.roads = w.roads.filter(q => {
      if (on.has(`${q.a} ${q.b}`)) q.used = w.year;
      return w.year - q.used < 600;
    });
    if (w.roads.length > 170) {
      w.roads = [...w.roads].sort((a, b) => b.used - a.used || a.a - b.a || a.b - b.b).slice(0, 170);
    }
  }
  if (live.length < 2) return;
  const tries = Math.min(3, 1 + Math.floor(live.length / 60));
  const dug = canalSteps(w);
  for (let t = 0; t < tries && w.routes.length < 150; t++) {
    const a = wpick(w, live, c => c.pop)!;
    const ka = w.k0[a.cell];
    const kb = w.k1[a.cell];
    let rg = 11;
    for (const q of TECHS) if (q.trade && has(ka, kb, q.id)) rg += q.trade * 14;
    const sr = sailRange(ka, kb);
    rg += sr;
    const goodsA = w.own[a.cell] ? w.pol[w.own[a.cell]].goods : 0;
    const cand = live.filter(
      b =>
        b !== a &&
        apart(m, b.cell, a.cell) < rg * rg &&
        !foes(w, holder(w, a.cell), holder(w, b.cell)) &&
        !w.routes.some(r => (r.a === a.id && r.b === b.id) || (r.a === b.id && r.b === a.id)),
    );
    const paved = new Map(
      (w.roads ?? []).filter(q => q.a === a.id || q.b === a.id).map(q => [q.a === a.id ? q.b : q.a, q]),
    );
    const b = wpick(w, cand, b => {
      const g = (w.own[b.cell] ? w.pol[w.own[b.cell]].goods : 0) & ~goodsA;
      let n = 1;
      for (let x = 1; x < RESOURCES.length; x++) if ((g >> x) & 1) n += RES_VALUE[x];
      return (b.pop * n * (paved.has(b.id) ? 3 : 1)) / (6 + apart(m, b.cell, a.cell));
    });
    if (!b) continue;
    const old = paved.get(b.id);
    const path = old ? old.path : findPath(w, a.cell, b.cell, sr, rg * 2.4, dug);
    if (!path) continue;
    const sea = path.some(i => !m.land[i]);
    const byBoat =
      path.filter((i, k) => k && floats(m, dug, path[k - 1], i)).length / Math.max(1, path.length - 1);
    const v = Math.sqrt(a.pop * b.pop) * 0.12 * (sea ? 1.4 : 1);
    w.routes.push({ a: a.id, b: b.id, path, born: w.year, sea, v: Math.min(12, v) });
    if (old) {
      const gap = w.year - old.used;
      old.used = w.year;
      if (gap > 160) {
        ev(
          w,
          'trade',
          gap > 320 ? 2 : 1,
          fresh(w, [
            `The old road from ${V(a)} to ${V(b)} is cleared, ${gap} years after the last cart. Under the grass it is still paved`,
            `Carts run between ${V(a)} and ${V(b)} again. Somebody had kept the map for ${gap} years`,
            `${V(a)} sends out men to build a road to ${V(b)}, and they find one. Nobody had used it for ${gap} years`,
          ]),
          a.cell,
        );
      }
    } else if (!sea && byBoat < 0.4 && path.length > 3 && know(w, a.cell, TK.roads)) {
      (w.roads ??= []).push({
        a: Math.min(a.id, b.id),
        b: Math.max(a.id, b.id),
        path: a.id < b.id ? path : [...path].reverse(),
        born: w.year,
        used: w.year,
      });
    }
  }
}
const gs = { c: new Float32Array(0), f: new Int32Array(0), s: new Int32Array(0), n: 0 };
/** What it costs to carry a load over one province by water, against 1 for a good road. */
const AFLOAT = {
  /** There and back: down with the stream, and up again behind an ox or a sail. */ oars: 0.62,
  steam: 0.46,
  /** Loading, and unloading again. */ quay: 0.5,
  /** Snow, mud and ice, when they last all year. */ shut: 0.8,
  ice: 1.4,
  /** Rails took the loads away from the rivers. */ rails: 0.6,
};
function findPath(
  w: World,
  a: number,
  b: number,
  sr: number,
  max: number,
  dug: Set<number>,
): number[] | null {
  const m = w.m;
  if (gs.c.length !== m.n) {
    gs.c = new Float32Array(m.n);
    gs.f = new Int32Array(m.n);
    gs.s = new Int32Array(m.n);
    gs.n = 0;
  }
  const st = ++gs.n;
  // Oars and engines go where they are pointed. Sails go where the wind lets them.
  const sails = !know(w, a, TK.steam);
  const [ka, kb] = [w.k0[a], w.k1[a]];
  const boats = isOn(w, 'waterways') && has(ka, kb, TK.boats);
  const stream = (sails ? AFLOAT.oars : AFLOAT.steam) / num(w, 'waterways.pace');
  const rails = has(ka, kb, TK.railways) ? AFLOAT.rails : 1;
  const wet = isOn(w, 'bridges');
  heapD.length = 0;
  heapI.length = 0;
  gs.c[a] = 0;
  gs.s[a] = st;
  gs.f[a] = -1;
  const h = (i: number) => 0.45 * Math.sqrt(apart(m, i, b));
  hpush(h(a), a);
  let it = 0;
  while (heapD.length && it++ < 4500) {
    const i = hpop();
    if (i === b) {
      const p = [b];
      let c = b;
      while (gs.f[c] >= 0) {
        c = gs.f[c];
        p.push(c);
      }
      return p.reverse();
    }
    const d = gs.c[i];
    for (let q = 0; q < 8; q++) {
      const j = m.nb[i * 8 + q];
      if (j < 0) continue;
      let c: number;
      if (m.land[j]) {
        if (boats && floats(m, dug, i, j)) c = stream * (1 + (AFLOAT.ice * frozen(w, j)) / 12);
        else {
          c = m.rough[j] * (1 - 0.4 * w.dev[j]) * rails * (1 + (AFLOAT.shut * shutFor(w, j, ka, kb)) / 12);
          c += m.land[i] ? 0 : 0.8;
          // From the boat onto a cart. A road that only crosses the river pays for that instead.
          if (boats && gs.f[i] >= 0 && floats(m, dug, gs.f[i], i)) c += AFLOAT.quay;
          if (wet && m.flux[j] >= RIVER.ford && crossing(m, i, j) >= 0) c += wading(w, j);
          if (slips(m, i, q)) c += 2;
        }
      } else {
        if (!sr || (sr < 9 && m.biome[j] === B.Ocean)) continue;
        c = (0.5 + 2 / (sr + 1)) * (sails ? headway(m, i, j) : 1) + (m.land[i] ? 0.8 : 0);
      }
      if (q & 1) c *= 1.35;
      const e = d + c;
      if (e > max) continue;
      if (gs.s[j] !== st || e < gs.c[j] - 1e-6) {
        gs.s[j] = st;
        gs.c[j] = e;
        gs.f[j] = i;
        hpush(e + h(j), j);
      }
    }
  }
  return null;
}
export function foes(w: World, a: number, b: number): boolean {
  if (!a || !b || a === b) return false;
  for (const x of w.active) {
    const W = w.wars[x];
    if ((W.a.includes(a) && W.d.includes(b)) || (W.a.includes(b) && W.d.includes(a))) return true;
  }
  return false;
}
export function relOf(p: Polity, q: number): Rel {
  let r = p.relto.get(q);
  if (!r) {
    r = { op: 0, gr: 0, truce: 0, ally: false, tie: false, border: 0 };
    p.relto.set(q, r);
  }
  return r;
}
void dexp;

hooks.life = life;
