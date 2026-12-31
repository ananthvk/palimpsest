// The rare and the personal: people who change things, realms at their best, and whole peoples on the road.
import { hooks } from './hooks';
import { QUESTIONS, view, type QuestionKey } from './thought/questions';
import { apart } from './around';
import { L as Law } from './laws';
import { isReal, realAdjective, realmName } from './real';
import { sq, clamp } from './dmath';
import { chance, pick, rint, wpick } from './rng';
import { packAdjective } from './fiction/settle';
import { C, P, V, addCul, addRel, cellsOf, ev, fresh, index, know, setFood } from './core';
import { disk, invent, nearCity } from './land';
import { adjective, landName, personName, wordFor, placeName } from './language';
import { rename, sailRange, secede, take } from './realm';
import { TECHS, TK, has } from './tech';
import { publish, type Work } from './works';
import { NL } from './terrain';
import type { City, World } from './types';

export function marvels(w: World) {
  genius(w);
  explore(w);
  golden(w);
  if (w.year % 3 === 0) exodus(w);
  colonies(w);
}

/** Great minds come from great cities, more often in quiet and curious places. */
function genius(w: World) {
  if (!chance(w, 0.045)) return;
  const t = wpick(
    w,
    w.cities.filter(c => c && !c.dead && c.pop > 8 && know(w, c.cell, TK.writing)),
    c =>
      Math.sqrt(c.pop) *
      (0.3 + w.cultures[w.cul[c.cell]].tr[4]) *
      (1 - 0.7 * w.unrest[c.cell]) *
      (w.own[c.cell] && w.pol[w.own[c.cell]].golden ? 3 : 1),
  );
  if (!t) return;
  const i = t.cell;
  const cu = w.cultures[w.cul[i]];
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const who = personName(w, w.langs, cu.lang, chance(w, 0.4));
  const coast = w.m.coast[i] && sailRange(w.k0[i], w.k1[i]) > 3;
  const kind = pick(
    w,
    coast ? ['poet', 'sage', 'healer', 'sailor', 'sailor', 'sailor'] : ['poet', 'sage', 'healer', 'builder'],
  );
  const honour = (what: string) => {
    t.known.push({ name: who, what, y: w.year });
    if (t.known.length > 8) t.known.shift();
  };
  if (kind === 'poet') {
    for (const j of w.m.landCells) if (w.cul[j] === cu.id) w.asab[j] = clamp(w.asab[j] + 0.1, 0, 0.92);
    const work = publish(w, t, who);
    honour(`who wrote ${work.name}`);
    ev(w, 'culture', cu.pop > 4000 ? 2 : 1, praise(w, who, V(t), C(cu), work), i);
  } else if (kind === 'sage') {
    honour('sage');
    sage(w, t, who);
  } else if (kind === 'healer') {
    honour('healer');
    disk(w, i, 9, j => {
      w.immu[j] = Math.max(w.immu[j], 0.9);
      w.plag[j] = 0;
    });
    ev(w, 'city', 1, cured(w, t, who), i);
  } else if (kind === 'builder') {
    honour('builder');
    disk(w, i, 7, (j, f) => {
      w.dev[j] = clamp(w.dev[j] + 0.22 * f);
      w.traffic[j] = Math.min(6, w.traffic[j] + f);
    });
    if (p) p.legit = clamp(p.legit + 0.05);
    ev(w, 'city', 1, `${who} rebuilds ${V(t)} on a plan that other cities will copy`, i);
  } else voyage(w, i, who);
}
/** How a work is received. Its subject is a thing that happened, see works.ts. */
function praise(w: World, who: string, at: string, people: string, x: Work): string {
  const up = x.name.replace(/^the/, 'The');
  return fresh(w, [
    `${who} of ${at} writes ${x.name}. ${x.about}. Every one of the ${people} knows it by heart`,
    `${who} of ${at} has written ${x.name}. ${x.about}. Within a year the ${people} quote it to win arguments`,
    `In ${at} ${who} reads ${x.name} aloud, once, to nine people. ${x.about}. Among the ${people} everybody's grandmother was one of the nine`,
    `${up} is finished in ${at}. ${x.about}. ${who} is asked to explain the end, and does not`,
    `${who} of ${at} was asked for a birthday verse and has written ${x.name}. ${x.about}. The ${people} teach it to children before they can count`,
    `Copyists in ${at} fall ill from ${x.name}, which ${who} will not make shorter. ${x.about}`,
  ]);
}
/** Somebody who thinks in public. What is taught is what this people is in two minds about. */
function sage(w: World, t: City, who: string) {
  const i = t.cell;
  const cu = w.cultures[w.cul[i]];
  const [k0, k1] = [w.k0[i], w.k1[i]];
  for (let k = 0; k < 14 && !invent(w, i, 5); k++);
  disk(w, i, 5, (j, f) => {
    w.dev[j] = clamp(w.dev[j] + 0.1 * f);
  });
  const found = TECHS.find(q => !has(k0, k1, q.id) && has(w.k0[i], w.k1[i], q.id));
  // Nobody asks about a thing before anything they know has made them wonder.
  const open = (Object.keys(QUESTIONS) as QuestionKey[]).filter(
    k => k === 'shape' || ((QUESTIONS[k].in?.(w) ?? true) && QUESTIONS[k].proof.some(([t]) => know(w, i, t))),
  );
  // The question on which they are most divided is the one that fills a hall.
  const k = wpick(w, open, q => 0.15 + view(w, q, cu.id) * (1 - view(w, q, cu.id)) * 4)!;
  const q = QUESTIONS[k];
  const said = (chance(w, 0.08 + view(w, k, cu.id)) ? q.now(w) : q.old(w, cu)).split('. ')[0];
  const lesson = said[0].toLowerCase() + said.slice(1);
  const after = found ? `. One of them goes home with ${found.name.toLowerCase()}` : '';
  ev(
    w,
    'tech',
    1,
    fresh(w, [
      `${who} opens a school in ${V(t)}. Students walk for months to hear that ${lesson}${after}`,
      `${who} asks the market of ${V(t)} a question: ${q.ask} By evening there is a school${after}`,
      `In ${V(t)} ${who} teaches that ${lesson}. The benches are full, mostly of people who came to disagree${after}`,
    ]),
    i,
  );
}
/** What a great healer does depends on what is known about sickness, and on how things are in the town. */
function cured(w: World, t: City, who: string): string {
  const i = t.cell;
  const knows = (k: number) => know(w, i, k);
  const at = V(t);
  return fresh(w, [
    ...(knows(TK.science)
      ? [`${who} counts the dead of ${at} street by street, and finds the pump that killed them. The handle is taken off, and the dying stops`]
      : [`${who} of ${at} teaches the city to boil its water, and cannot say why it works. The young stop dying`]),
    ...(knows(TK.medicine) ? [`${who} writes down what every patient in ${at} had, and what helped. The second list is short, and worth more than the temple`] : [`${who} of ${at} washes both hands before touching anybody, for religious reasons. People come from three valleys away`,
        `${who} sits with the sick of ${at} and does nothing at all, very carefully. Those who are not bled, burned or dosed get better, and word goes round`,
        `${who} of ${at} has a garden and a notebook. After thirty years the notebook is copied by hand, and the garden is stolen root by root`]),
    ...(w.m.sick[i] > 0.4 ? [`${who} has the ditches around ${at} filled in. The fever goes away with the frogs`] : []),
    ...(t.pop > 80 ? [`${who} makes ${at} dig its privies away from its wells. It takes a year and four riots, and nobody has had to be buried in a hurry since`] : []),
  ]);
}
/** Seafaring realms send ships out on purpose once their hulls can stand open water. */
function explore(w: World) {
  if (!chance(w, 0.018)) return;
  const t = wpick(
    w,
    w.cities.filter(
      c => c && !c.dead && w.m.coast[c.cell] && w.own[c.cell] && sailRange(w.k0[c.cell], w.k1[c.cell]) > 8,
    ),
    c => Math.sqrt(c.pop) * (0.2 + sq(w.cultures[w.cul[c.cell]].tr[5])),
  );
  if (t) voyage(w, t.cell, personName(w, w.langs, w.cultures[w.cul[t.cell]].lang, chance(w, 0.25)));
}
/** A captain follows the coast further than anyone has, and sometimes stays. */
function voyage(w: World, i: number, who: string) {
  const m = w.m;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const sr = sailRange(w.k0[i], w.k1[i]);
  let at = i;
  let best = -1;
  let far = 0;
  let farB = 0;
  const seen = new Set([i]);
  const q = [i];
  // Those who fear an edge do not go far from the coast.
  const reach = (500 + sr * 60) * (0.6 + 0.8 * view(w, 'shape', w.cul[i]));
  for (let h = 0; h < q.length && q.length < reach; h++) {
    const c = q[h];
    const d = apart(m, c, i);
    if (d > far) {
      far = d;
      at = c;
    }
    if (!w.own[c] && w.cap[c] > 0.8 && d > farB) {
      farB = d;
      best = c;
    }
    for (let k = 0; k < NL; k++) {
      const j = m.link[c * NL + k];
      if (j >= 0 && !seen.has(j) && m.linkd[c * NL + k] <= sr * 1.5) {
        seen.add(j);
        q.push(j);
      }
    }
    for (let k = 0; k < 8; k++) {
      const j = m.nb[c * 8 + k];
      if (j >= 0 && m.land[j] && m.coast[j] && !seen.has(j)) {
        seen.add(j);
        q.push(j);
      }
    }
  }
  if (farB < 100) best = -1;
  const d = Math.sqrt(apart(m, at, i));
  if (d < 10) return;
  if (best >= 0 && p && !p.died) {
    const d = Math.sqrt(farB);
    const L = w.cultures[w.cul[i]].lang;
    take(w, p, best);
    w.dist[best] = 6;
    disk(w, best, 1.8, j => {
      if (!w.own[j]) {
        take(w, p, j);
        w.dist[j] = 6.5;
      }
      addCul(w, j, w.cul[i], 0.55);
      addRel(w, j, w.rel[i], 0.55);
      w.pop[j] = Math.max(w.pop[j], 1.5);
      w.k0[j] |= w.k0[i];
      w.k1[j] |= w.k1[i];
      setFood(w, j);
    });
    let name = '';
    for (let t = 0; t < 5 && (!name || w.colonies.some(c => c.name === name)); t++) {
      name = landName(
        w.langs,
        L,
        wordFor(
          w.langs,
          L,
          pick(w, ['new', 'sun', 'white', 'wind', 'eagle', 'star', 'forest', 'island', 'gold', 'red', 'oak']),
        ),
      );
    }
    // A tongue whose words are not made up has no word for eagle that anybody could tell from ours.
    if (w.langs[L].told) name = placeName(w, w.langs, L, []).name;
    if (isReal(w)) {
      name =
        realmName(w, best, w.cul[i], 900) ?? `New ${w.cities[w.city[p.cap]].name.replace(/^(New )+/, '')}`;
    }
    w.colonies.push({ name, cell: best, by: w.cul[i], pol: p.id, y: w.year, founder: who, done: 0 });
    ev(
      w,
      'trade',
      2,
      fresh(w, [
        `${who} sails from ${nearCity(w, i)} and after ${Math.max(3, Math.round(d / 9))} weeks at sea plants the flag of ${P(p)} on a far shore. The settlers call it ${name}`,
        `${Math.max(3, Math.round(d / 9))} weeks out of ${nearCity(w, i)} the water is green and smells of land. ${who} claims all of it for ${P(p)}, and calls it ${name} before going ashore`,
        `The goats go ashore first. Then ${who} of ${nearCity(w, i)}, with the flag of ${P(p)}. The place is called ${name}`,
        `${who} had promised the crew from ${nearCity(w, i)} to turn round after ten more days. On the ninth there are birds. ${P(p)} has a colony, ${name}`,
        `${P(p)} owns a beach at the other end of the sea. ${who} of ${nearCity(w, i)} builds a fence on it, and names it ${name}`,
        `${who} left ${nearCity(w, i)} with seeds, nails and a priest. On a far shore the nails are used first. ${name} belongs to ${P(p)}`,
      ]),
      best,
    );
  } else {
    w.k0[at] |= w.k0[i] & w.k0[at];
    ev(
      w,
      'trade',
      1,
      `${who} of ${nearCity(w, i)} returns from ${nearCity(w, at)} with spices, maps and stories no one believes`,
      at,
    );
  }
}
/** Settlers carry the old country with them. Their grandchildren wonder why they pay for it. */
function colonies(w: World) {
  const m = w.m;
  for (const c of w.colonies) {
    if (c.done || (w.year - c.y) % 5) continue;
    const p = w.pol[c.pol];
    const age = w.year - c.y;
    if (w.own[c.cell] !== c.pol || p.died) {
      if (age > 10 || p.died) c.done = w.year;
      continue;
    }
    if (age < 45) continue;
    const g = [c.cell];
    const seen = new Set(g);
    let home = false;
    for (let h = 0; h < g.length && g.length < 400; h++) {
      for (let d = 0; d < 8; d++) {
        const j = m.nb[g[h] * 8 + d];
        if (j < 0 || seen.has(j) || !m.land[j] || w.own[j] !== c.pol) continue;
        seen.add(j);
        g.push(j);
        if (j === p.cap) home = true;
      }
    }
    if (home) {
      c.done = w.year;
      continue;
    }
    if (g.length < 6 || g.length > p.cells * 0.7) continue;
    const anger = g.reduce((s, i) => s + w.unrest[i], 0) / g.length;
    if (
      !chance(w, ((0.03 + 0.25 * anger + Math.min(0.08, age / 3000)) * (1.3 - p.legit)) / w.laws[Law.loyalty])
    ) {
      continue;
    }
    c.done = w.year;
    const n = secede(w, p, g, c.cell, `Settled by ${c.founder} in year ${c.y} as a colony of ${p.name}`);
    if (!w.alive.some(q => w.pol[q].stem === c.name)) {
      n.stem = c.name;
      n.adj = realAdjective(w, c.name) ?? (w.cfg.fiction ? packAdjective(w, c.name) : adjective(c.name));
      rename(w, n);
    }
    ev(
      w,
      'state',
      g.length > 25 ? 3 : 2,
      `${c.name}, ${age} years after ${c.founder} landed there, stops sending taxes across the sea. ${P(n)} answers to no one`,
      c.cell,
    );
    if (chance(w, 0.55)) hooks.war(w, n, p, 'independence');
    index(w);
  }
}
/** Peace, honest offices and a full treasury, held long enough, add up to an age people will miss. */
function golden(w: World) {
  for (const id of w.alive) {
    const p = w.pol[id];
    if ((w.year + id) % 5) continue;
    if (p.golden) {
      for (const i of cellsOf(id)) {
        if (w.own[i] === id) {
          w.dev[i] = clamp(w.dev[i] + 0.012);
          w.unrest[i] *= 0.93;
        }
      }
      p.trade *= 1.1;
      const y = w.year - p.golden;
      if (
        p.unrest > 0.42 ||
        p.legit < 0.4 ||
        p.gold < 0 ||
        p.rot > 0.6 ||
        (y > 25 && chance(w, 0.05 + y / 1500))
      ) {
        p.golden = 0;
        if (y > 20) {
          ev(
            w,
            'state',
            p.cells > 120 ? 2 : 1,
            `The golden age of ${P(p)} is over. It lasted ${y} years`,
            p.cap,
          );
        }
      }
    } else if (
      p.cells > 45 &&
      !p.over &&
      p.legit > 0.85 &&
      p.unrest < 0.17 &&
      p.rot < 0.38 &&
      p.gold > p.income * 12 &&
      !p.wars &&
      chance(w, 0.09)
    ) {
      p.golden = w.year;
      ev(
        w,
        'state',
        p.cells > 160 ? 3 : 2,
        `A golden age begins in ${P(p)}. ${fresh(w, ['Its roads are safe, its granaries are full, and its painters are insufferable', 'Children there have never seen a soldier run', 'Everyone old enough to remember worse is told to stop bringing it up', 'Even the tax collectors are invited to weddings', 'Poets complain that there is nothing left to complain about', 'Foreigners arrive to look at the markets and forget to go home', 'The locks rust, because no one uses them'])}`,
        p.cap,
      );
    }
  }
}
/** When a minority has had enough, it does not always rebel. Sometimes it leaves. */
function exodus(w: World) {
  const m = w.m;
  const lc = m.landCells;
  for (let k = 0; k < 12; k++) {
    const i = lc[rint(w, lc.length)];
    const o = w.own[i];
    if (!o || w.unrest[i] < 0.5 || w.pop[i] < 3) continue;
    const p = w.pol[o];
    const alien = w.rel[i] !== p.rel && !w.religions[w.rel[i]].folk;
    const other = w.cul[i] !== p.cul;
    if (!alien && !other) continue;
    if (!chance(w, 0.12)) continue;
    const from: number[] = [];
    disk(w, i, 5, j => {
      if (w.cul[j] === w.cul[i] && w.rel[j] === w.rel[i] && w.own[j] === o) from.push(j);
    });
    if (from.length < 9) continue;
    let to = -1;
    let bs = 0;
    for (let q = 0; q < 60; q++) {
      const j = lc[rint(w, lc.length)];
      const d = Math.sqrt(apart(m, j, i));
      if (d < 12 || d > 48 || m.mass[j] !== m.mass[i] || w.own[j] === o) continue;
      const s =
        (Math.max(0, w.cap[j] - w.pop[j]) * (w.own[j] ? 0.5 : 1.2) * (w.cul[j] === w.cul[i] ? 0.4 : 1)) /
        (1 + d / 24);
      if (s > bs) {
        bs = s;
        to = j;
      }
    }
    if (to < 0 || bs < 1.2) continue;
    let n = 0;
    for (const j of from) {
      const q = w.pop[j] * 0.55;
      w.pop[j] -= q;
      n += q;
      w.unrest[j] *= 0.5;
    }
    const land: number[] = [];
    disk(w, to, 3.6, j => {
      land.push(j);
    });
    if (!land.length) continue;
    const each = (n * 0.75) / land.length;
    w.stats.dead += n * 0.25;
    for (const j of land) {
      const f = clamp(each / (w.pop[j] + each + 0.01));
      w.pop[j] += Math.min(each, w.cap[j] * 1.3 + 1);
      addCul(w, j, w.cul[i], Math.max(0.35, f));
      addRel(w, j, w.rel[i], Math.max(0.35, f));
      w.asab[j] = clamp(w.asab[j] + 0.25, 0, 0.92);
      w.k0[j] |= w.k0[i];
      w.k1[j] |= w.k1[i];
      setFood(w, j);
    }
    const cu = w.cultures[w.cul[i]];
    ev(
      w,
      'culture',
      n > 120 ? 2 : 1,
      fresh(w, [
        `${alien ? 'Persecuted for their faith' : `Tired of being ruled by strangers`}, ${n > 1000 ? `${(n / 1000).toFixed(1)} million` : `${Math.round(n)},000`} of the ${C(cu)} leave ${nearCity(w, i)} on foot. Those who live reach ${nearCity(w, to)}`,
        `${n > 1000 ? `${(n / 1000).toFixed(1)} million` : `${Math.round(n)},000`} of the ${C(cu)} walk out of ${nearCity(w, i)}, where ${alien ? 'their prayers were a crime' : 'the orders came in another language'}. ${nearCity(w, to)} takes in those who arrive`,
        `The road from ${nearCity(w, i)} to ${nearCity(w, to)} is full of the ${C(cu)}, ${n > 1000 ? `${(n / 1000).toFixed(1)} million` : `${Math.round(n)},000`} of them. ${alien ? 'They carry their altars' : 'They carry their doors'}`,
        `${alien ? 'Forbidden to pray' : 'Ruled by people who never learned their names'}, ${n > 1000 ? `${(n / 1000).toFixed(1)} million` : `${Math.round(n)},000`} of the ${C(cu)} give up on ${nearCity(w, i)} and start again near ${nearCity(w, to)}`,
      ]),
      to,
    );
    break;
  }
}
