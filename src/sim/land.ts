// Laws of the land: climate, food, people, disease, knowledge, custom and belief. All of it works
// cell by cell from what the neighbours are doing. Nothing here knows what an empire is.
import { preachedBy } from './words/phrases';
import { gatheringName, splitName, type Newborn } from './faithwords';
import { faithKind } from './faithkinds';
import { hook } from './hooks';
import { spared } from './food/hauling';
import { isOn } from './rules';
import { drifted } from './state-told';
import { sermon } from './sermon';
import { skill } from './learning';
import { isReal } from './real';
import { realBelief } from './real/belief';
import { quarrel, reread, teach, works } from './teachings';
import { view } from './thought/questions';
import { apart, column, shorter } from './around';
import { studied } from './machines';
import { curious } from './divine/engines';
import { gainOf } from './magic';
import { spoiled } from './after/poison';
import { drink } from './town/supply';
import { abandon, yields } from './soil';
import { L } from './laws';
import { sq, clamp, dsin, dlog } from './dmath';
import { rnd, rint, gauss, chance, pick, hash01, wpick } from './rng';
import { OFF, R, NL } from './terrain';
import { breaksOut, buried, catchingAt, deadlyAt, overNow, reached } from './ills/outbreak';
import { dial } from './make';
import { planetOf } from './planet';
import { heed, spark, wide, weary } from './still';
import { RACES, kindOf, mingle, tables, type Tables } from './race';
import { TECHS, NT, TK, canLearn, has, bitcount } from './tech';
import { P, C, F, V, LAW, addCul, addRel, ev, forget, holder, kin, know, learn, setFood } from './core';
import { joined, lastPrayer, quakes } from './small-told';
import { addCulture, traitsFor } from './create';
import { creole, daughter, faithName, godName, langDist, personName, landName } from './language';
import type { City, Culture, Religion, World } from './types';
import type { StaticMap } from './terrain';
import { fresh, ink, the, woven } from './core';
import { burials } from './tellings';
import { because, breeding, dawn } from './reasons';
import { dimmed } from './energy/power';
import { table } from './energy/web';
import { comes, guard } from './ills';
import { tonic } from './herbs';
import { remember } from './tales';

export function climate(w: World) {
  // Long slow swings of warmth, with quicker weather on top.
  const y = w.year;
  const s = w.cfg.seed % 1000;
  w.warm = 0.045 * dsin(y / 143 + s) + 0.03 * dsin(y / 61 + s * 2) + 0.012 * dsin(y / 11 + s * 3);
  const planet = w.cfg.make ? planetOf(w.cfg) : null;
  if (planet) {
    w.warm *= planet.swing;
    const suns = dial(w.cfg, 'suns'); // two suns are not always at the same distance
    if (suns > 1) w.warm += 0.03 * (suns - 1) * dsin(y / 37 + s);
  }
  const harm = dial(w.cfg, 'disasters');
  const fire = dial(w.cfg, 'volcanoes');
  if (chance(w, 0.055 * w.laws[L.calamity] * harm * (planet ? 0.5 + 0.5 * planet.seasons : 1))) {
    const c = w.m.landCells[rint(w, w.m.landCells.length)];
    const r = 5 + rint(w, 10);
    if (w.pop[c] > 1) {
      const good = chance(w, 0.35);
      disk(w, c, r, (i, f) => {
        w.boon[i] *= good ? 1 + 0.35 * f : 1 - 0.6 * f * (know(w, i, TK.irrigation) ? 0.6 : 1);
      });
      if (!good && w.pop[c] > 15) remember(w, 'drought', c);
      if (!good && w.pop[c] > 15) {ev(w, 'nature', 0, fresh(w, [
        `Drought grips the lands around ${nearCity(w, c)}`,
        `No rain near ${nearCity(w, c)} since spring. The river shows its stones`,
        `Near ${nearCity(w, c)} the wells give mud, and then a sound`,
        `Around ${nearCity(w, c)} the clouds come, look, and go on`,
        `The earth near ${nearCity(w, c)} has cracks that a foot fits into`,
        `Near ${nearCity(w, c)} they carry the holy things round the dry fields. It does not help the fields`,
        `Cattle from around ${nearCity(w, c)} are sold for the price of the hide`,
      ]), c);}
    }
  }
  const shakes = 0.65 * harm + 0.35 * fire;
  if (chance(w, 0.007 * w.laws[L.calamity] * shakes)) {
    const c = w.m.landCells[rint(w, w.m.landCells.length)];
    if (w.m.fault[c] > 0.3) quake(w, c, chance(w, (0.35 * fire) / shakes));
  }
}
export function quake(w: World, c: number, volcano: boolean) {
  disk(w, c, volcano ? 6 : 4, (i, f) => {
    w.pop[i] *= 1 - (volcano ? 0.55 : 0.3) * f;
    w.dev[i] *= 1 - 0.7 * f;
    w.unrest[i] = clamp(w.unrest[i] + 0.2 * f);
    if (volcano) w.boon[i] *= 1 - 0.5 * f;
  });
  if (volcano) {
    w.warm -= 0.05;
    for (const i of w.m.landCells) w.boon[i] *= 0.93;
  }
  if (volcano) {
    for (let k = 1; k < w.cities.length; k++) {
      const t = w.cities[k];
      const i = t.cell;
      if (
        !t.dead &&
        w.year - t.founded > 10 &&
        (i === c || w.m.nb.subarray(c * 8, c * 8 + 8).includes(i)) &&
        !(w.own[i] && w.pol[w.own[i]].cap === i)
      ) {
        abandon(w, t, `${V(t)} is under the ash, with bread still in the ovens`, 2);
        w.pop[i] *= 0.1;
      }
    }
  }
  if (w.pop[c] > 4) {
    remember(w, volcano ? 'volcano' : 'quake', c);
    ev(
      w,
      'nature',
      w.pop[c] > 20 ? 2 : 1,
      volcano
        ? `A mountain near ${nearCity(w, c)} opens and buries the land in ash`
        : woven(w, ...quakes(nearCity(w, c))),
      c,
    );
  }
}
export function nearTown(w: World, c: number): City | undefined {
  let b = 0;
  let bd = 150;
  for (let k = 1; k < w.cities.length; k++) {
    const t = w.cities[k];
    if (t.dead) continue;
    const d = apart(w.m, t.cell, c);
    if (d < bd) {
      bd = d;
      b = k;
    }
  }
  return b ? w.cities[b] : undefined;
}
export function nearCity(w: World, c: number): string {
  const town = nearTown(w, c);
  return town ? V(town) : `the ${w.cultures[w.cul[c]]?.adj ?? 'empty'} country`;
}
interface Ring {
  cells: Int32Array;
  fall: Float64Array;
}
/** The provinces around each province, by map and reach. A map never changes: digging makes a new one. */
const rings = new WeakMap<StaticMap, Map<number, Ring[]>>();
/** Larger circles, and those of an odd size, are asked for too seldom to be worth the room. */
const WIDEST = 6;
function ringAt(m: StaticMap, c: number, r: number): Ring {
  const x = m.sx[c];
  const y = m.sy[c];
  const x0 = Math.floor(x - r);
  const x1 = Math.floor(Math.min(x + r, x0 + m.w - 1));
  const y0 = Math.max(0, Math.floor(y - r));
  const y1 = Math.min(m.h - 1, Math.floor(y + r));
  const cells: number[] = [];
  const fall: number[] = [];
  for (let b = y0; b <= y1; b++) {
    for (let a = x0; a <= x1; a++) {
      const col = column(m, a);
      const i = b * m.w + col;
      if (col < 0 || !m.land[i]) continue;
      const d = sq(shorter(m, m.sx[i] - x)) + sq(m.sy[i] - y);
      if (d > r * r) continue;
      cells.push(i);
      fall.push(1 - d / (r * r));
    }
  }
  return { cells: Int32Array.from(cells), fall: Float64Array.from(fall) };
}
/** Visits every province within `r` of one, with how near it is, from 1 here to 0 at the edge. */
export function disk(w: World, c: number, r: number, f: (i: number, fall: number) => void) {
  let ring: Ring;
  if (r <= WIDEST && r % 0.5 === 0) {
    let byReach = rings.get(w.m);
    if (!byReach) rings.set(w.m, (byReach = new Map()));
    let all = byReach.get(r);
    if (!all) byReach.set(r, (all = []));
    ring = all[c] ??= ringAt(w.m, c, r);
  } else {
    ring = ringAt(w.m, c, r);
  }
  for (let k = 0; k < ring.cells.length; k++) f(ring.cells[k], ring.fall[k]);
}
/** What those who live on their neighbours find around a cell, against 1. They take a little from everyone they find. */
function feed(w: World, T: Tables, i: number, k: number): number {
  let herd = 0;
  for (let d = 0; d < 8; d++) {
    const j = w.m.nb[i * 8 + d];
    if (j < 0 || !w.m.land[j] || T.races[kindOf(w, w.cul[j])].drinks) continue;
    herd += w.pop[j];
    if (w.pop[i] > 0.2) w.pop[j] *= 1 - RACES.bite;
  }
  if (w.cul2[i] && kindOf(w, w.cul2[i]) !== k) herd += w.pop[i] * w.mix[i];
  return RACES.thirst + (RACES.feast * herd) / (herd + RACES.herd);
}

/** Where doctors know what they do most children live, so an empty land fills this many times as fast. */
const CRADLE = 2.2;
export function people(w: World) {
  const m = w.m;
  const lc = m.landCells;
  const rich = Math.sqrt(w.laws[L.bounty]);
  const folk = m.nat?.folk;
  const T = tables(m);
  const wells = drink(m);
  const hauls = isOn(w, 'hauling');
  const home =
    T?.home ??
    folk?.map(f =>
      Array.from({ length: 14 }, (_, b) => (folk.length < 2 ? 1 : f.fit.includes(b) ? 1.12 : 0.9)),
    );
  // What holds for a whole people or a whole faith is worked out once, and not again in each of its provinces.
  const fedBy: number[] = [];
  const births: number[] = [];
  const builds: number[] = [];
  const ate: number[] = [];
  const well: number[] = [];
  const drawn: number[] = [];
  for (const i of lc) {
    const t = m.temp[i] + w.warm;
    let cold = t < 0.3 ? clamp(t / 0.3, 0.05, 1) : t > 0.95 ? 0.85 : 1;
    if (T) {
      // Each kind eats its own way: some at the water's edge, some off bare rock, some off the mana in the ground.
      const k = kindOf(w, w.cul[i]);
      cold += (1 - cold) * T.hardy[k];
      const bare = T.barren[k][m.biome[i]];
      if (bare > m.fert[i]) cold *= Math.min(7, bare / (m.fert[i] + 0.03));
      if (m.coast[i]) cold *= T.coast[k];
      else if (T.coast[k] > 1.5) cold *= 0.7;
      if (m.mana) cold *= 1 + 0.35 * T.magic[k] * m.mana[i];
      if (T.races[k].drinks) cold *= feed(w, T, i, k);
    }
    w.boon[i] += (1 - w.boon[i]) * 0.1;
    let cap = (w.cap[i] =
      rich *
      w.food[i] *
      cold *
      w.boon[i] *
      table(w, i) *
      (w.soil ? yields(w.soil[i]) : 1) *
      (w.taint ? spoiled(w.taint[i]) : 1) *
      (1 + 0.7 * w.dev[i] * (1 - 0.5 * dimmed(w, i))) *
      (1 - 0.35 * w.unrest[i]) *
      wells[i] *
      (m.ease ? m.ease[i] : 1) *
      (1 +
        (fedBy[w.rel[i]] ??= works(w.religions[w.rel[i]], 'food')) +
        (ate[w.cul[i]] ??= gainOf(w, w.cul[i], 'food')) +
        0.12 * (well[w.cul[i]] ??= gainOf(w, w.cul[i], 'health'))) *
      (1 - 0.3 * m.sick[i] * (know(w, i, TK.medicine) ? 0.15 : 1)) *
      (home ? home[w.cultures[w.cul[i]].kind ?? 0][m.biome[i]] : 1) *
      (hauls && w.own[i] && !w.city[i] ? 1 - spared(w, i) : 1));
    if (hauls && w.city[i]) cap = w.cap[i] += w.cities[w.city[i]].fed ?? 0;
    const p = w.pop[i];
    const r = p / (cap + 0.01);
    w.pop[i] = Math.max(
      0.02,
      p +
        p *
          (r < 1
            ? LAW.growth *
              (know(w, i, TK.medicine) ? CRADLE : 1) *
              (1 + (births[w.rel[i]] ??= works(w.religions[w.rel[i]], 'births'))) *
              (folk ? folk[w.cultures[w.cul[i]].kind ?? 0].breed : 1) *
              (1 - r)
            : -Math.min(0.12, 0.06 * (r - 1))),
    );
    if (r > 1.6 && w.kinds) w.kinds.lost[kindOf(w, w.cul[i])].hunger += p * Math.min(0.12, 0.06 * (r - 1));
    if (r > 1.25 && p > 3) w.unrest[i] = clamp(w.unrest[i] + 0.03);
    // Builders follow order and crowding.
    const goal = clamp(
      (dlog(1 + p) / 7) * (0.25 + 0.75 * w.ctl[i]) + Math.min(0.35, w.traffic[i] * 0.06) - w.unrest[i] * 0.4,
    );
    w.dev[i] +=
      (goal - w.dev[i]) *
      (goal > w.dev[i]
        ? (0.007 *
            (1 +
              0.6 * (drawn[w.cul[i]] ??= view(w, 'machines', w.cul[i])) +
              2 * (builds[w.rel[i]] ??= works(w.religions[w.rel[i]], 'works')))) /
          m.toil[i]
        : 0.02);
    w.traffic[i] *= 0.97;
    // Move toward room to live.
    const j = m.nb[i * 8 + rint(w, 8)];
    if (j < 0 || !m.land[j]) continue;
    const q = w.pop[j] / (w.cap[j] + 0.05);
    const d = r - q;
    if (d > 0.04 && w.cap[j] > 0.2) {
      const same = w.own[i] === w.own[j] ? 1 : 0.45;
      let mv = Math.min(w.cap[j] * 0.25, (w.pop[i] * LAW.migrate * Math.min(1.5, d) * same) / m.rough[j]);
      if (T && !kin(w, w.cul[i], w.cul[j])) mv *= mingle(w, T, kindOf(w, w.cul[i]), kindOf(w, w.cul[j]));
      settle(w, i, j, mv);
    }
  }
}
export function settle(w: World, i: number, j: number, mv: number) {
  w.pop[i] -= mv;
  const f = mv / (w.pop[j] + mv);
  w.pop[j] += mv;
  addCul(w, j, w.cul[i], f);
  addRel(w, j, w.rel[i], f);
  w.dx[j] += (w.dx[i] - w.dx[j]) * f;
  w.dy[j] += (w.dy[i] - w.dy[j]) * f;
}

export function disease(w: World) {
  const m = w.m;
  const lc = m.landCells;
  // Crowded trading towns breed plague.
  if (
    chance(
      w,
      (0.012 + Math.min(0.02, w.stats.pop / 8e6)) *
        w.laws[L.calamity] *
        dial(w.cfg, 'plague') *
        (w.waste ? 0.72 + 0.7 * w.waste.mean : 1),
    )
  ) {
    const t = wpick(
      w,
      w.cities.slice(1).filter(c => !c.dead),
      c =>
        c.pop *
        (1 + c.trade) *
        (0.6 + (c.waste?.dirt ?? 0.4)) *
        (1 - w.immu[c.cell]) *
        (know(w, c.cell, TK.medicine) ? 0.03 : 1),
    );
    if (t && t.pop > 10) because(plague(w, t.cell), breeding(w, t));
  }
  let any = false;
  for (const i of lc) {
    if (w.immu[i] > 0) w.immu[i] = Math.max(0, w.immu[i] - 0.018);
    if (w.plag[i] <= 0) continue;
    any = true;
    const med = know(w, i, TK.medicine) ? 0.15 : 1;
    const held = guard(w, i);
    const sev =
      0.09 *
      held *
      deadlyAt(w, i) *
      (1 - 0.6 * tonic(w, w.cul[i], 'health')) *
      (1 - 0.45 * view(w, 'sickness', w.cul[i])) *
      (1 - 2 * works(w.religions[w.rel[i]], 'health')) *
      med *
      w.plag[i] *
      (0.5 + Math.min(1, w.pop[i] / 40)) *
      (0.9 + 0.5 * m.sick[i]);
    w.stats.dead += w.pop[i] * sev;
    buried(w, i, w.pop[i] * sev);
    if (w.kinds) w.kinds.lost[kindOf(w, w.cul[i])].plague += w.pop[i] * sev;
    w.pop[i] *= 1 - sev;
    // The dying ask their god why. If a second faith already lives among them, some go and ask there instead.
    const f1 = w.rel[i];
    const f2 = w.rel2[i];
    if (f2 && w.rmix[i] > 0.03 && w.immu[i] < 0.9 && !w.religions[f2].folk) {
      addRel(w, i, f2, 0.25 * med * w.plag[i]);
      if (w.rel[i] !== f1) w.immu[i] = 1;
      /* one change of heart per sickness */ const t = w.city[i] ? w.cities[w.city[i]] : null;
      if (t && !t.dead && t.pop > 8 && w.rel[i] !== f1) {
        ev(
          w,
          'faith',
          1,
          woven(w, ...burials(V(t), w.religions[f1].god, w.religions[f2].god, F(w.religions[f2]))),
          i,
        );
      }
    }
    for (let d = 0; d < 6; d++) {
      const j = m.nb[i * 8 + rint(w, 8)];
      if (
        j >= 0 &&
        m.land[j] &&
        !w.plag[j] &&
        w.immu[j] < 0.25 &&
        w.pop[j] > 1.5 &&
        chance(w, catchingAt(w, i) * med * (0.4 + 0.6 * w.plag[i]) * Math.min(1.1, 0.25 + 0.75 * held))
      ) {
        // It starts afresh there, however long the neighbours have had it.
        w.plag[j] = 1;
        reached(w, i, j);
      }
    }
    if (chance(w, 0.6 * catchingAt(w, i) * med)) {
      const l = m.link[i * NL + rint(w, NL)];
      if (l >= 0 && w.traffic[l] > 0.1 && w.immu[l] < 0.2) {
        w.plag[l] = 1;
        reached(w, i, l);
      }
    }
    w.plag[i] -= 0.34;
    if (w.plag[i] <= 0) {
      w.plag[i] = 0;
      w.immu[i] = 1;
    }
  }
  if (any) {
    for (const r of w.routes) {
      const a = w.cities[r.a].cell;
      const b = w.cities[r.b].cell;
      if (w.plag[a] > 0.2 && !w.plag[b] && w.immu[b] < 0.2 && chance(w, 2.5 * catchingAt(w, a))) {
        w.plag[b] = 1;
        reached(w, a, b);
      }
    }
  }
  overNow(w);
}
export function plague(w: World, c: number) {
  w.plag[c] = 1;
  remember(w, 'plague', c);
  const sick = comes(w, c);
  breaksOut(w, c);
  const ill = sick.name;
  return ev(
    w,
    'nature',
    2,
    fresh(w, [
      `${ill} breaks out in ${nearCity(w, c)}`,
      `${ill} reaches ${nearCity(w, c)}, and the gates are shut a day too late`,
      `Nobody in ${nearCity(w, c)} shakes hands any more. ${ill} is in the town`,
      `${ill} empties the markets of ${nearCity(w, c)} first, and then the houses`,
      `A family in ${nearCity(w, c)} falls ill, then the stairs, then the street. They call it ${ill}`,
      `In ${nearCity(w, c)} chalk marks appear on doors. ${ill} has come, and the chalk runs out`,
      `A ship, or a cart, or a cousin has brought ${ill} to ${nearCity(w, c)}. Everybody is sure which`,
      `The physicians of ${nearCity(w, c)} disagree about everything except the name. It is ${ill}`,
      `${ill} is in ${nearCity(w, c)}. Whoever has a house in the country remembers it`,
      `The bells of ${nearCity(w, c)} are told to stop, because they frighten people. That is how the villages learn of ${ill}`,
    ]),
    c,
  );
}

export function knowledge(w: World) {
  const m = w.m;
  const lc = m.landCells;
  const keen = Math.sqrt(w.laws[L.learning]);
  const T = tables(m);
  for (const i of lc) {
    if (rnd(w) > 0.3) continue;
    let j = m.nb[i * 8 + rint(w, 8)];
    if (j < 0) continue;
    if (!m.land[j]) {
      j = m.link[i * NL + rint(w, NL)];
      if (j < 0 || (!know(w, j, TK.boats) && !T?.folk[kindOf(w, w.cul[i])].swims)) continue;
    }
    const a0 = w.k0[j] & ~w.k0[i];
    const a1 = w.k1[j] & ~w.k1[i];
    if (!a0 && !a1) continue;
    const open = w.cultures[w.cul[i]].tr[2];
    const own = holder(w, i) && holder(w, i) === holder(w, j) ? 3.2 : 1;
    let p =
      heed(w.cultures[w.cul[i]]) *
      keen *
      LAW.diffuse *
      own *
      (0.4 + open) *
      (w.cul[i] === w.cul[j] ? 1.4 : m.nat && !kin(w, w.cul[i], w.cul[j]) ? 0.6 : 1) *
      (know(w, j, TK.printing) ? 2.2 : 1) *
      (know(w, j, TK.telegraph) ? 3 : 1) *
      (0.5 + Math.min(1.5, w.traffic[i])) *
      Math.min(1, w.pop[i] / 2 + 0.3);
    if (T) p *= T.races[kindOf(w, w.cul[i])].learn;
    if (rnd(w) < p) {
      for (let t = 0; t < NT; t++) {
        if (has(a0, a1, t) && canLearn(w.k0[i], w.k1[i], t)) {
          if (TECHS[t].era > 3 && rnd(w) < 0.12 * (TECHS[t].era - 3)) break;
          if (TECHS[t].where === 'coast' && !m.coast[i] && rnd(w) < 0.7) continue;
          learn(w, i, t);
          break;
        }
      }
    }
  }
  // Ideas start where many minds meet.
  for (let k = 1; k < w.cities.length; k++) {
    const c = w.cities[k];
    if (c.dead) continue;
    const i = c.cell;
    invent(
      w,
      i,
      w.laws[L.learning] *
        LAW.invent *
        Math.sqrt(c.pop + 1) *
        (0.5 + c.trade * 0.14) *
        (1 + 2 * works(w.religions[w.rel[i]], 'learning')) *
        (0.75 + 0.45 * (c.civic?.has.learn ?? 0)) *
        (1 + gainOf(w, w.cul[i], 'learn') + (w.machines ? studied(w, w.own[i]) : 0)) *
        curious(w, w.own[i]),
    );
  }
  const s = lc[rint(w, lc.length)];
  if (w.pop[s] > 1.5) invent(w, s, 0.03 * w.laws[L.learning]);
}
/** Millions of people alive before an era's ideas become likely. More minds, faster progress. */
const NEED = [1, 18, 48, 110, 225, 370, 490, 590, 680, 700, 720];
export function invent(w: World, i: number, p: number): boolean {
  const m = w.m;
  const k0 = w.k0[i];
  const k1 = w.k1[i];
  const cu = w.cultures[w.cul[i]];
  const crowd = (e: number) => {
    const q = ((w.minds ?? w.stats.pop) * 7.3) / m.landCells.length / NEED[e];
    const r = q * q;
    return Math.min(1.2, r * r);
  };
  p *=
    (p < 1 ? wide(w, cu) * weary(w, cu) : 1) *
    (0.4 + 1.2 * cu.tr[4]) *
    (has(k0, k1, TK.writing) ? 1.4 : 1) *
    (has(k0, k1, TK.philosophy) ? 1.25 : 1) *
    (has(k0, k1, TK.universities) ? 1.5 : 1) *
    (has(k0, k1, TK.printing) ? 1.5 : 1) *
    (has(k0, k1, TK.science) ? 1.7 : 1) *
    (has(k0, k1, TK.minds) ? 1.8 : 1) *
    (1 + tonic(w, cu.id, 'learn')) *
    (1 + 0.35 * skill(w, cu.id, 'scholar')) *
    (1 - 0.6 * w.unrest[i]);
  const T = tables(m);
  if (T) p *= p < 1 ? T.races[kindOf(w, w.cul[i])].craft : 1;
  // Without luck, thought adds up. Every clever year counts, and the next idea comes when enough of them have passed.
  const sure = p < 1 && !!((w.cfg.off ?? 0) & OFF.luck);
  if (sure) {
    cu.idea = (cu.idea ?? 0) + p;
    if (cu.idea < 1) return false;
  } else if (rnd(w) >= p) return false;
  const opts: number[] = [];
  for (let t = 0; t < NT; t++) if (!has(k0, k1, t) && canLearn(k0, k1, t)) opts.push(t);
  const goods = w.own[i] ? w.pol[w.own[i]].goods : 0;
  const like = (t: number) => {
    const q = TECHS[t];
    let f = q.w * crowd(q.era);
    if (q.where === 'coast') f *= m.coast[i] ? 1 + cu.tr[5] : 0.02;
    if (q.where === 'river') f *= m.flux[i] > 12 ? 2.5 : 0.15;
    if (q.where === 'horse') f *= 0.25 + 2.6 * m.graze[i];
    if (q.needs) f *= (goods >> q.needs) & 1 || w.res[i] === q.needs ? 1.7 : 0.15;
    if (q.mil) f *= 0.6 + cu.tr[0];
    if (q.mana) f *= 0.35 + 2 * (m.mana?.[i] ?? 0);
    if (q.mana && T) f *= Math.max(0.1, 0.6 + T.magic[kindOf(w, w.cul[i])]);
    return f;
  };
  const t = sure
    ? opts.reduce<number | undefined>((a, x) => (a === undefined || like(x) > like(a) ? x : a), undefined)
    : wpick(w, opts, like);
  if (t === undefined) return false;
  if (sure) {
    const need = 1 / Math.max(0.02, crowd(TECHS[t].era));
    if (cu.idea! < need) return false;
    cu.idea! -= need;
  } else if (rnd(w) > crowd(TECHS[t].era)) return false;
  if (w.late.winter && TECHS[t].era > 2 && w.year - w.late.winter < 30 + TECHS[t].era * 18) return false; // no one reads by firelight while the books are what is burning
  learn(w, i, t);
  const q = TECHS[t];
  if (!w.firsts[q.key]) {
    w.firsts[q.key] = w.year;
    cu.spark = spark(w, cu) + 1;
    cu.sparkY = w.year;
    cu.made = (cu.made ?? 0) + 1;
    const o = w.torch;
    const x = `the ${C(cu)} of ${nearCity(w, i)}`;
    const X = `The ${x.slice(4)}`;
    const n = q.name.toLowerCase();
    let past = '';
    if (o?.c === cu.id) o.n++;
    else {
      if (o && o.n > 4 && !w.late.winter) {
        past = ` For ${w.year - o.y} years every new idea in the world had come from the ${C(w.cultures[o.c])}`;
      }
      w.torch = { c: cu.id, n: 1, y: w.year };
    }
    const told = ev(
      w,
      'tech',
      past || q.era > 5 || ['writing', 'iron', 'gunpowder', 'printing', 'ocean', 'philosophy'].includes(q.key)
        ? 3
        : 1,
      `${w.late.winter ? `${X} find ${n} again, in old books and older ruins` : fresh(w, [`${X} are the first to know ${n}`, `${X} work out ${n} before anyone else`, `Nobody in the world knows ${n} until ${x} do`, `${X} have something no one else has: ${n}`])}. ${q.note}${past}`,
      i,
    );
    because(told, dawn(w, i, t, skill(w, cu.id, 'scholar')));
  }
  return true;
}
/** Drops the newest skill no other skill here leans on. */
export function fade(w: World, i: number) {
  for (let t = NT - 1; t > 3; t--) {
    if (know(w, i, t) && !TECHS.some(q => q.pre.includes(TECHS[t].key) && know(w, i, q.id))) {
      forget(w, i, t);
      return;
    }
  }
}
export function decayKnowledge(w: World) {
  if ((w.cfg.off ?? 0) & OFF.loss) return;
  // Skills with few practitioners are forgotten when a land empties or burns.
  for (let k = 0; k < 60; k++) {
    const i = w.m.landCells[rint(w, w.m.landCells.length)];
    // Where somebody teaches it, a skill outlives those who had it.
    if (w.city[i] && (w.cities[w.city[i]].civic?.has.learn ?? 0) > 0.6) continue;
    if (know(w, i, TK.printing) || (w.pop[i] > w.cap[i] * 0.45 && w.unrest[i] < 0.75)) continue;
    let top = -1;
    for (let t = NT - 1; t > 3; t--) {
      if (know(w, i, t) && !TECHS.some(q => q.pre.includes(TECHS[t].key) && know(w, i, q.id))) {
        top = t;
        break;
      }
    }
    // Where nobody has pupils, a skill goes twice as fast.
    if (top >= 0 && chance(w, 0.25 * (1 - 0.9 * skill(w, w.cul[i], 'scholar')))) forget(w, i, top);
  }
}

export function custom(w: World) {
  const tongue = w.laws[L.speech];
  const zealous = w.laws[L.faith];
  const m = w.m;
  const lc = m.landCells;
  const yr = w.year;
  const T = tables(m);
  /** How fast two kinds marry in. Without races it is the same for all. */
  const blend = (a: number, b: number, old: number) =>
    T
      ? old *
        1.6 *
        mingle(w, T, kindOf(w, a), kindOf(w, b)) *
        (T.races[kindOf(w, a)].mix[kindOf(w, b)] ? 1.5 : 0.8)
      : old;
  // Slow things need not be looked at every year: each province has its turn every other year, and moves twice as far.
  const turn = 2;
  for (let q = yr % turn; q < lc.length; q += turn) {
    const i = lc[q];
    const o = holder(w, i);
    const pl = o ? w.pol[o] : null;
    // Speech wanders. Realms pull it one way, valleys another, and talk evens it out.
    const ang = o
      ? hash01(o, 5) * 6.283 + yr * 0.004
      : m.mass[i] * 1.7 + ((i % m.w) >> 4) * 2.1 + (Math.floor(i / m.w) >> 4) * 3.3 + yr * 0.003;
    w.dx[i] += turn * tongue * (0.0016 * dsin(ang) + (rnd(w) - 0.5) * 0.012);
    w.dx[i] *= 0.998;
    w.dy[i] *= 0.998;
    w.dy[i] += turn * tongue * (0.0016 * dsin(ang + 1.57) + (rnd(w) - 0.5) * 0.012);
    const j = m.nb[i * 8 + rint(w, 8)];
    if (j < 0 || !m.land[j]) continue;
    const together = ((holder(w, j) === o ? 0.32 : 0.06) / m.rough[j]) * (w.cul[i] === w.cul[j] ? 1 : 0.12);
    w.dx[i] += (w.dx[j] - w.dx[i]) * together;
    w.dy[i] += (w.dy[j] - w.dy[i]) * together;
    // Neighbours trade words, spouses and gods.
    const cj = w.cul[j];
    let press = w.pop[j] / (w.pop[i] + w.pop[j] + 0.01);
    if (T) {
      const [a, b] = [w.pop[i] * T.weight[kindOf(w, w.cul[i])], w.pop[j] * T.weight[kindOf(w, cj)]];
      press = b / (a + b + 0.01);
    }
    if (cj !== w.cul[i] && w.pop[i] > 0.1) {
      addCul(
        w,
        i,
        cj,
        ((turn * 0.0055 * press * (0.4 + w.cultures[w.cul[i]].tr[2])) / m.rough[i]) *
          (m.nat && !kin(w, cj, w.cul[i]) ? blend(w.cul[i], cj, 0.45) : 1),
      );
    } else if (w.mix[i] > 0) {
      w.mix[i] *= 1 - turn * LAW.assimilate;
      if (w.mix[i] < 0.01) {
        w.mix[i] = 0;
        w.cul2[i] = 0;
      }
    }
    if (pl && w.cul[i] !== pl.cul) {
      addCul(
        w,
        i,
        pl.cul,
        turn *
          0.0095 *
          w.ctl[i] *
          (0.4 + pl.legit) *
          (know(w, i, TK.printing) ? 1.4 : 1) *
          (know(w, i, TK.enlighten) ? 0.35 : 1) *
          (m.nat && !kin(w, pl.cul, w.cul[i]) ? blend(w.cul[i], pl.cul, 0.2) : 1),
      );
    }
    // Belief passes between neighbours; a zealous faith passes faster.
    const rj = w.rel[j];
    const R1 = w.religions[rj];
    const ri = w.rel[i];
    const R0 = w.religions[ri];
    if (rj !== ri && !(R1.folk && !R0.folk)) {
      const z =
        R1.zeal *
        (R1.outreach ?? 1) *
        (R0.folk ? 1.7 : 0.45 * (1.3 - R0.zeal * 0.7)) *
        (0.35 + press) *
        (pl ? (pl.rel === rj ? 2.6 : pl.rel === ri ? 0.55 : 1) : 0.8) *
        (w.unrest[i] + 0.5);
      addRel(w, i, rj, Math.min(0.9, turn * 0.11 * z * zealous));
    } else if (w.rmix[i] > 0) {
      w.rmix[i] *= 1 - turn * 0.006;
      if (w.rmix[i] < 0.01) {
        w.rmix[i] = 0;
        w.rel2[i] = 0;
      }
    }
    if (pl && pl.rel && ri !== pl.rel) {
      const S = w.religions[pl.rel];
      if (!(S.folk && !R0.folk)) {
        addRel(w, i, pl.rel, turn * 0.02 * w.ctl[i] * S.zeal * (S.outreach ?? 1) * (1.25 - S.toler));
      }
    }
  }
}

function region(w: World, s: number, ok: (i: number) => boolean, max = 1e9): number[] {
  const seen = new Set([s]);
  const out = [s];
  for (let q = 0; q < out.length && out.length < max; q++) {
    for (let d = 0; d < 8; d++) {
      const j = w.m.nb[out[q] * 8 + d];
      if (j >= 0 && w.m.land[j] && !seen.has(j) && ok(j)) {
        seen.add(j);
        out.push(j);
      }
    }
  }
  return out;
}
/** A people can live on for centuries as someone else's minority, and come back. */
export function neverGone(w: World, c: Culture) {
  c.died = 0;
  ev(w, 'culture', 1, `The ${C(c)} were never quite gone. Whole valleys speak the old tongue again`, c.home);
}
export { region };

export function census(w: World) {
  for (const c of w.cultures) {
    if (c) {
      c.pop = 0;
      c.cells = 0;
    }
  }
  for (const r of w.religions) {
    if (r) {
      r.pop = 0;
      r.cells = 0;
    }
  }
  const T = tables(w.m);
  let minds = 0;
  let tot = 0;
  let tech = 0;
  for (const i of w.m.landCells) {
    const p = w.pop[i];
    tot += p;
    if (T) minds += p * T.weight[kindOf(w, w.cul[i])];
    const a = w.cultures[w.cul[i]];
    a.pop += p * (1 - w.mix[i]);
    a.cells++;
    if (w.cul2[i]) w.cultures[w.cul2[i]].pop += p * w.mix[i];
    const r = w.religions[w.rel[i]];
    r.pop += p * (1 - w.rmix[i]);
    r.cells++;
    if (w.rel2[i]) w.religions[w.rel2[i]].pop += p * w.rmix[i];
    if ((i & 31) === 0) tech = Math.max(tech, bitcount(w.k0[i]) + bitcount(w.k1[i]));
  }
  w.stats.pop = tot;
  if (T) w.minds = minds;
  w.stats.techs = tech;
  for (const c of w.cultures) if (c?.died && c.cells > 0) neverGone(w, c);
  for (const r of w.religions) if (r && r.died && r.cells > 0) r.died = 0;
  for (const c of w.cultures) {
    if (c && !c.died) {
      if (c.pop > c.peak) c.peak = c.pop;
      if (c.cells === 0 && c.pop < 1 && w.year > c.born + 5) {
        c.died = w.year;
        ev(w, 'culture', c.peak > 1500 ? 2 : 1, `The last speakers of ${C(c)} fall silent`, c.home);
      }
    }
  }
  // Fervour cools with age, and faiths reduced to a few valleys struggle to keep their children.
  for (const r of w.religions) {
    if (r && !r.died) {
      // A faith that has books and schools does not fade merely because it is small.
      if (r.real) r.zeal = Math.max(0.5, r.zeal * 0.9995);
      else if (!r.folk) {
        r.zeal = Math.max(0.12, r.zeal * (r.cells < 45 && w.year - r.born > 100 ? 0.982 : 0.9991));
      }
      if (r.pop > r.peak) r.peak = r.pop;
      if (r.cells === 0 && w.year > r.born + 5 && r.pop < Math.max(1, r.peak * 0.03)) {
        r.died = w.year;
        if (!r.folk) ev(w, 'faith', 1, woven(w, ...lastPrayer(F(r))), r.holy);
      }
    }
  }
}

/** The last villages of an old faith give in to their neighbours one by one. */
export function fading(w: World) {
  if (w.year % 10) return;
  const m = w.m;
  for (const i of m.landCells) {
    const r = w.religions[w.rel[i]];
    if (r.folk || r.cells > 16 || w.year - r.born < 140) continue;
    const j = m.nb[i * 8 + rint(w, 8)];
    if (j < 0 || !m.land[j] || w.rel[j] === r.id || !chance(w, 0.3)) continue;
    w.rel2[i] = r.id;
    w.rel[i] = w.rel[j];
    w.rmix[i] = 0.3;
  }
}
/** Isolation makes daughters; long mixing makes hybrids. */
export function ethnogenesis(w: World) {
  const m = w.m;
  const live = w.cultures.filter(c => c && !c.died && c.cells > 26);
  const c = live.length ? live[w.year % live.length] : null;
  if (c) {
    let sx = 0;
    let sy = 0;
    let sp = 0;
    const cs: number[] = [];
    for (const i of m.landCells) {
      if (w.cul[i] === c.id) {
        const p = w.pop[i] + 0.1;
        sx += w.dx[i] * p;
        sy += w.dy[i] * p;
        sp += p;
        cs.push(i);
      }
    }
    sx /= sp;
    sy /= sp;
    const thr = 0.27 + 30 / (cs.length + 60) + 0.0003 * live.length * live.length;
    const far = (i: number) => w.cul[i] === c.id && sq(w.dx[i] - sx) + sq(w.dy[i] - sy) > thr * thr;
    const seeds = cs.filter(far);
    if (seeds.length > 14) {
      const g = region(w, pick(w, seeds), far);
      if (g.length > 14 && g.length < cs.length * 0.7) {
        const home = g.reduce((a, b) => (w.pop[b] > w.pop[a] ? b : a));
        w.langs.push(daughter(w, w.langs[c.lang], w.langs.length, w.year));
        const n = addCulture(w, {
          lang: w.langs.length - 1,
          home,
          parents: [c.id],
          how: `Grew apart from the ${c.name}`,
          tr: traitsFor(
            w,
            home,
            c.tr.map(t => clamp(t + gauss(w) * 0.12, 0.05, 0.95)),
          ),
          descent: chance(w, 0.12) ? (rint(w, 3) as 0 | 1 | 2) : c.descent,
        });
        for (const i of g) w.cul[i] = n.id;
        ev(
          w,
          'culture',
          1,
          woven(w, ...drifted(nearCity(w, home), C(c), C(n))),
          home,
        );
      }
    }
  }
  for (let k = 0; k < 14; k++) {
    const i = m.landCells[rint(w, m.landCells.length)];
    if (w.mix[i] < 0.3 || w.pop[i] < 2) continue;
    if (m.nat && !kin(w, w.cul[i], w.cul2[i])) continue;
    const a = w.cul[i];
    const b = w.cul2[i];
    const g = region(
      w,
      i,
      j => w.mix[j] > 0.22 && ((w.cul[j] === a && w.cul2[j] === b) || (w.cul[j] === b && w.cul2[j] === a)),
    );
    if (g.length < 6 || !chance(w, 0.2 / (1 + live.length * 0.03))) continue;
    const A = w.cultures[a];
    const Bc = w.cultures[b];
    if (A.parents.includes(b) && w.year - A.born < 300) continue;
    if (Bc.parents.includes(a) && w.year - Bc.born < 300) continue;
    const home = g.reduce((x, y) => (w.pop[y] > w.pop[x] ? y : x));
    w.langs.push(creole(w, w.langs[A.lang], w.langs[Bc.lang], w.langs.length, w.year));
    const n = addCulture(w, {
      lang: w.langs.length - 1,
      home,
      parents: [a, b],
      how: `Born where the ${A.name} and the ${Bc.name} met`,
      tr: traitsFor(
        w,
        home,
        A.tr.map((t, q) => (t + Bc.tr[q]) / 2),
      ),
      descent: chance(w, 0.5) ? A.descent : Bc.descent,
      color: blend(A.color, Bc.color),
    });
    for (const j of g) {
      w.cul[j] = n.id;
      w.cul2[j] = 0;
      w.mix[j] = 0;
    }
    ev(
      w,
      'culture',
      2,
      fresh(w, [
        `Generations of mixing between ${C(A)} and ${C(Bc)} have made a new people, the ${C(n)}`,
        `Where ${C(A)} and ${C(Bc)} share wells and weddings, children call themselves something else now: the ${C(n)}`,
        `The market talk of ${C(A)} and ${C(Bc)} has become a language of its own, and its speakers a people, the ${C(n)}`,
        `Neither ${C(A)} nor ${C(Bc)} will claim them, so they claim themselves: the ${C(n)}`,
      `In the country between ${C(A)} and ${C(Bc)} every joke needed two languages. Now it needs a third, and those who laugh are the ${C(n)}`,
      `A song is sung at a wedding that neither ${C(A)} nor ${C(Bc)} know. The guests do. They are the ${C(n)}`,
      `Asked whether they are ${C(A)} or ${C(Bc)}, more and more people say no. They mean that they are ${C(n)}`,
      `Grandparents among the ${C(A)}, grandparents among the ${C(Bc)}, and grandchildren who are tired of the question: the ${C(n)}`,
      `A tax list has a column for ${C(A)} and a column for ${C(Bc)}. The clerk draws a third, and writes ${C(n)} over it`,
      ]),
      home,
    );
    break;
  }
  // Life changes a people.
  if (c) {
    const t = rint(w, 6);
    c.tr[t] = clamp(c.tr[t] + gauss(w) * 0.03, 0.05, 0.95);
  }
}
const blend = (a: number, b: number) => {
  const q = (s: number) => Math.min(255, Math.round(((((a >> s) & 255) + ((b >> s) & 255)) / 2) * 1.04));
  return (q(16) << 16) | (q(8) << 8) | q(0);
};

export function foundFaith(
  w: World,
  cell: number,
  parents: Religion[],
  how: 'prophet' | 'schism' | 'syncretic',
  force = false,
): Religion {
  const cu = w.cultures[w.cul[cell] || 1];
  const id = w.religions.length;
  const p = parents[0];
  const fem = chance(w, 0.4);
  const who = personName(w, w.langs, cu.lang, fem);
  const z =
    p && !p.folk
      ? clamp(p.zeal + gauss(w) * 0.15, 0.25, 1)
      : clamp(0.62 + gauss(w) * 0.18 + (force ? 0.15 : 0), 0.3, 1);
  const mil = clamp(0.2 + cu.tr[0] * 0.5 + gauss(w) * 0.2);
  const hier = clamp(0.2 + cu.tr[3] * 0.6 + gauss(w) * 0.2);
  const toler = clamp(0.25 + cu.tr[2] * 0.5 + gauss(w) * 0.2 - z * 0.15);
  const kind =
    p && !p.folk && how === 'schism'
      ? p.kind
      : faithKind(w, cell);
  const god =
    how === 'schism' && p
      ? p.god
      : how === 'syncretic' && parents[1]
        ? `${parents[0].god}-${parents[1].god}`
        : godName(w, w.langs, cu.lang);
  const born: Newborn = { cell, who, god, kind, hier, milit: mil, toler };
  let name =
    how === 'schism' && p && !p.folk
      ? splitName(w, born, p, cu.adj, landName(w.langs, cu.lang, cu.name))
      : how === 'syncretic' && chance(w, 0.4)
        ? faithName(
            w,
            w.langs,
            cu.lang,
            god
              .split('-')
              .map((x, i) => (i ? x.slice(-3) : x.slice(0, 4)))
              .join(''),
          )
        : chance(w, 0.35)
          ? faithName(w, w.langs, cu.lang, chance(w, 0.5) ? who : god)
          : gatheringName(w, how === 'syncretic' ? { ...born, god: god.split('-')[rint(w, 2)] } : born);
  if (name === who) name = `Way of ${who}`;
  if (name.length > 26 || w.religions.some(r => r?.name === name)) {
    name = faithName(w, w.langs, cu.lang, personName(w, w.langs, cu.lang, fem));
  }
  const r: Religion = {
    id,
    name,
    parents: parents.map(x => x.id),
    born: w.year,
    died: 0,
    founder: who,
    holy: cell,
    color: ink(w, id * 1.7, 0.5, 0.48),
    folk: false,
    god,
    kind,
    zeal: z,
    toler,
    milit: mil,
    hier,
    tenets: [],
    pop: 0,
    cells: 0,
    peak: 0,
    how: '',
    cul: cu.id,
  };
  teach(w, r, cell, parents, how);
  w.religions.push(r);
  if (w.pan) hook.claim(w, id, r.parents, how);
  return r;
}
/** Filled in by the Pantheon, which decides whose faith this is. */
export { hook };
export function belief(w: World) {
  if (isReal(w)) {
    realBelief(w);
    return;
  }
  const m = w.m;
  // A prophet needs crowds, letters and trouble.
  const n = w.religions.filter(r => r && !r.died && !r.folk && r.pop > 100).length;
  for (let k = 1; k < w.cities.length; k++) {
    const c = w.cities[k];
    if (c.dead || c.pop < 6) continue;
    const i = c.cell;
    if (!know(w, i, TK.writing)) continue;
    if (
      chance(
        w,
        (w.laws[L.faith] *
          0.0009 *
          (0.25 + w.unrest[i] * 2.5) *
          (0.4 + w.cultures[w.cul[i]].tr[1]) *
          (w.religions[w.rel[i]].folk ? 2.4 : 0.5) *
          (know(w, i, TK.science) ? 0.15 : 1)) /
          (1 + n * n * 0.05),
      )
    ) {
      prophet(w, i, false);
    }
  }
  const r = w.religions[1 + (w.year % (w.religions.length - 1))];
  const read = r && !r.died && !r.folk && r.cells > 12 ? reread(w, r) : null;
  if (read) {
    ev(
      w,
      'faith',
      1,
      fresh(w, [
        `The elders of ${F(r)} look again at “${read[0]}” and find that it always meant “${read[1]}”`,
        `After a long council, ${F(r)} no longer holds that “${read[0]}”. The new page reads: “${read[1]}”`,
      ]),
      r.holy,
    );
  }
  if (r && !r.died && !r.folk && r.cells > 60 && w.year - r.born > 90) {
    // A faith spread over rival realms splits along their borders.
    const by = new Map<number, number>();
    for (const p of w.alive) {
      const q = w.pol[p];
      if (q.rel === r.id && q.cells > 12) by.set(p, q.pop);
    }
    const holyIn = holder(w, r.holy);
    const cand = [...by.keys()].filter(p => p !== holyIn && w.pol[p].cul !== r.cul);
    if (
      cand.length &&
      chance(
        w,
        (w.laws[L.faith] * (0.05 + 0.012 * by.size + (know(w, r.holy, TK.printing) ? 0.12 : 0))) /
          (1 + n * n * 0.02),
      )
    ) {
      const p = w.pol[pick(w, cand)];
      const x = foundFaith(w, p.cap, [r], 'schism');
      let c = 0;
      for (const i of m.landCells) {
        if (
          w.rel[i] === r.id &&
          (holder(w, i) === p.id ? chance(w, 0.8) : w.cul[i] === p.cul && chance(w, 0.35))
        ) {
          w.rel[i] = x.id;
          w.rel2[i] = r.id;
          w.rmix[i] = 0.25;
          c++;
        }
      }
      p.rel = x.id;
      x.how = `Broke from ${the(r.name)} under ${x.founder}`;
      void c;
      const over = quarrel(r, x);
      ev(
        w,
        'faith',
        2,
        `${x.founder} of ${P(p)} breaks with ${F(r)} and founds ${F(x)}${over ? `. The old books say: “${over[0]}”. The new one says: “${over[1]}”` : ''}`,
        p.cap,
      );
    }
  }
  // In a world of fiction the faiths have names of their own, and do not run together.
  const joins = w.cfg.fiction ? 0 : 22;
  for (let k = 0; k < joins; k++) {
    const i = m.landCells[rint(w, m.landCells.length)];
    if (w.rmix[i] < 0.3 || w.pop[i] < 4 || !w.rel2[i]) continue;
    const a = w.religions[w.rel[i]];
    const b = w.religions[w.rel2[i]];
    if ((a.folk && b.folk) || a.parents.includes(b.id) || b.parents.includes(a.id)) continue;
    // Two faiths join once. While that child lives, their shrines have somewhere to go.
    if (w.religions.some(r => r && !r.died && r.parents.includes(a.id) && r.parents.includes(b.id))) continue;
    if (!chance(w, (0.5 * (a.toler + b.toler)) / (1 + n * n * 0.03))) continue;
    const g = region(
      w,
      i,
      j =>
        w.rmix[j] > 0.12 &&
        (w.rel[j] === a.id || w.rel[j] === b.id) &&
        (w.rel2[j] === a.id || w.rel2[j] === b.id),
      60,
    );
    if (g.length < 6) continue;
    const x = foundFaith(w, i, [a, b], 'syncretic');
    x.how = `Grew where ${the(a.name)} and ${the(b.name)} shared shrines`;
    for (const j of g) {
      w.rel[j] = x.id;
      w.rel2[j] = 0;
      w.rmix[j] = 0;
    }
    ev(w, 'faith', 2, woven(w, ...joined(F(a), F(b), F(x))), i);
    break;
  }
}
export function prophet(w: World, i: number, force: boolean): Religion {
  const x = foundFaith(w, i, [w.religions[w.rel[i]]], 'prophet', force);
  x.how = preachedBy(x.founder, w.year);
  disk(w, i, force ? 5 : 3, (j, f) => {
    if (w.pop[j] > 0.3) addRel(w, j, x.id, (force ? 0.95 : 0.8) * (0.4 + f * 0.6));
  });
  w.rel2[i] = w.rel[i];
  w.rel[i] = x.id;
  w.rmix[i] = 0.2;
  ev(
    w,
    'faith',
    3,
    sermon(w, x, i),
    i,
  );
  return x;
}
export { langDist, R };
export const refood = (w: World) => {
  for (const i of w.m.landCells) setFood(w, i);
};
export type { Culture };
