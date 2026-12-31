// The late age. When there is nothing left to invent, the question becomes whether anyone can stop.
import { SIGN } from './words/signs';
import { END } from './words/endings';
import { clamp } from './dmath';
import { chance, hash, pick, rint, rnd, wpick } from './rng';
import { P, V, scar, cellsOf, ev, fresh, index, learn, setFood } from './core';
import { disk, invent } from './land';
import { NT, TECHS, TK, has } from './tech';
import { foul } from './after/poison';
import { takeCover } from './after/shelters';
import { peace } from './war';
import { wordFor } from './language';
import type { World } from './types';

export interface Late {
  council: { name: string; from: number; seat: number; broken: number } | null;
  quiet: number;
  winter: number;
  arks: number;
  ark: number;
  star: string;
  /** The last war whose loss was made good from beyond. */ saved?: number;
  homes?: Home[];
  /** Who holds most of the sky, and until when wreckage closes it. */ high?: number;
  wreck?: number;
}
/** A world settled by people who left. `state` counts what has been heard from it. */
export interface Home {
  name: string;
  from: string;
  left: number;
  land: number;
  state: number;
  /** Garden, ocean, dust or ice. */ kind: number;
  /** Thousands of people. */ n: number;
  cul?: number;
  /** Years when it stopped taking orders, when its door opened, and when it shut that door on us. 0 or absent: not so. */ free?: number;
  open?: number;
  shut?: number;
}

export function late(w: World) {
  if (!w.firsts.atom && !w.late.winter) return;
  council(w);
  lastWar(w);
  orbit(w);
  arks(w);
}
/** After enough burning cities, the powers build a room to argue in. It works until the strong stop turning up. */
function council(w: World) {
  const l = w.late;
  const c = l.council;
  if (!c) {
    if (
      w.year < l.quiet ||
      !w.firsts.atom ||
      w.alive.length < 8 ||
      !chance(w, w.active.length > 5 ? 0.03 : 0.008)
    ) {
      return;
    }
    const t = wpick(
      w,
      w.cities.filter(x => x && !x.dead && x.pop > 20 && w.own[x.cell]),
      x => x.pop,
    );
    if (!t) return;
    // It is called after the town that pays for the chairs, or after how many came.
    const came = w.alive.length;
    const name = pick(w, [
      `Council of ${t.name}`,
      `${t.name} Assembly`,
      came < 100 ? `Table of the ${came}` : 'Hall of a Hundred Flags',
      `Peace of ${t.name}`,
    ]);
    l.council = { name, from: w.year, seat: t.id, broken: 0 };
    for (const x of [...w.active]) if (chance(w, 0.6)) peace(w, w.wars[x], '', 'Settled at the table');
    ev(
      w,
      'state',
      3,
      `Tired of counting the dead, ${w.alive.length} realms found the ${name} in ${V(t)}. The first session is spent on the shape of the table`,
      t.cell,
    );
    return;
  }
  c.broken = Math.max(0, c.broken - 0.004) + w.active.length * 0.0022;
  const big = w.pol[w.stats.big];
  const hub = w.cities[c.seat];
  const strong = big && big.pop > w.stats.pop * 0.33;
  if (hub.dead || (w.year - c.from > 25 && chance(w, 0.003 + c.broken * 0.05 + (strong ? 0.02 : 0)))) {
    l.council = null;
    l.quiet = w.year + 60 + rint(w, 120);
    ev(
      w,
      'state',
      3,
      `The ${c.name} falls after ${w.year - c.from} years. ${hub.dead ? `${V(hub)} is gone, and no one agrees where to meet` : strong ? `${P(big)} leaves the table, and no one can make it come back` : pick(w, ['No one votes to end it. They simply stop coming', 'Its last resolution condemns everyone'])}`,
      hub.cell,
    );
  }
}
/** Two powers that can each end the world, already at war, and no table left to sit at. */
function lastWar(w: World) {
  const l = w.late;
  if (!w.firsts.atom || w.year - w.firsts.atom < 70 || (l.winter && w.year - l.winter < 700)) return;
  const tot = w.stats.pop;
  for (const x of w.active) {
    const W = w.wars[x];
    const a = w.pol[W.a[0]];
    const d = w.pol[W.d[0]];
    if (
      a.died ||
      d.died ||
      !has(a.k0, a.k1, TK.atom) ||
      !has(d.k0, d.k1, TK.atom) ||
      Math.min(a.pop, d.pop) < tot * 0.055
    ) {
      continue;
    }
    const dread =
      (l.council ? 0.15 : 1) *
      (has(a.k0, a.k1, TK.shield) || has(d.k0, d.k1, TK.shield)
        ? 0.12
        : has(a.k0, a.k1, TK.orbit)
          ? 0.5
          : 1) *
      (a.ruler.mad || d.ruler.mad ? 3 : 1) *
      (0.4 + Math.max(W.exA, W.exD));
    if (chance(w, 0.011 * dread)) {
      ruin(w, a.id, d.id);
      return;
    }
  }
}
function ruin(w: World, a: number, d: number) {
  const l = w.late;
  const m = w.m;
  const sides = new Set([a, d]);
  for (const x of w.active) {
    const W = w.wars[x];
    const all = [...W.a, ...W.d];
    if (all.includes(a) || all.includes(d)) for (const q of all) sides.add(q);
  }
  for (const q of w.alive) if (sides.has(w.pol[q].over)) sides.add(q);
  const hit = w.cities
    .filter(c => c && !c.dead && sides.has(w.own[c.cell]))
    .sort((x, y) => y.pop - x.pop)
    .slice(0, 60);
  const A = P(w.pol[a]);
  const D = P(w.pol[d]);
  const before = w.stats.pop;
  takeCover(w);
  for (const c of hit) {
    scar(w, c, 0.9, END.lastWar);
    c.pop *= 0.12;
    w.ruin[c.cell] = 1;
    foul(w, c.cell, 3, 0.9);
    disk(w, c.cell, 3.5, (j, f) => {
      w.pop[j] *= 1 - 0.8 * f;
      w.dev[j] *= 1 - f;
      w.boon[j] = Math.min(w.boon[j], 0.3);
    });
  }
  for (const c of hit.slice(0, 14)) {
    ev(
      w,
      'city',
      2,
      `${V(c)}, home to ${c.pop / 0.12 > 1000 ? `${(c.pop / 120).toFixed(1)} million` : `${Math.max(1, Math.round(c.pop / 0.12))},000`}, is gone`,
      c.cell,
    );
  }
  l.winter = w.year;
  for (const id of w.alive) w.pol[id].sky = 0;
  if (l.council) {
    l.council = null;
    l.quiet = w.year + 200;
  }
  for (const x of [...w.active]) peace(w, w.wars[x], '', 'No one was left to sign it');
  // The sky closes over everyone. What each land still knows afterwards depends on who lived, so it differs from valley to valley.
  for (const i of m.landCells) {
    w.pop[i] *= 0.62;
    w.boon[i] *= 0.3;
    w.dev[i] *= 0.4;
    w.unrest[i] = clamp(w.unrest[i] + 0.3);
    w.traffic[i] *= 0.2;
    const keep = [2, 3, 3, 4, 4, 4][
      hash(w.cfg.seed + w.year, Math.floor(m.sx[i] / 14), Math.floor(m.sy[i] / 12)) % 6
    ];
    for (let t = NT - 1; t > 3; t--) {
      if (TECHS[t].era > keep) {
        if (t < 32) w.k0[i] = (w.k0[i] & ~(1 << t)) >>> 0;
        else w.k1[i] = (w.k1[i] & ~(1 << (t - 32))) >>> 0;
      }
    }
    setFood(w, i);
  }
  for (const id of w.alive) {
    const p = w.pol[id];
    p.k0 = w.k0[p.cap];
    p.k1 = w.k1[p.cap];
    p.gold = 0;
    p.legit = Math.min(p.legit, sides.has(id) ? 0.05 : 0.25);
    p.golden = 0;
    for (const i of [...cellsOf(id)]) {
      if (
        i !== p.cap &&
        w.dist[i] > p.reach * 0.3 &&
        !w.occ[i] &&
        hash(id, Math.floor(m.sx[i] / 9), Math.floor(m.sy[i] / 9)) % 5 < 3
      ) {
        w.own[i] = 0;
      }
    }
  }
  for (const t of TECHS) {
    if (t.era > 2 && !m.landCells.some(i => has(w.k0[i], w.k1[i], t.id))) delete w.firsts[t.key];
  }
  let now = 0;
  for (const i of m.landCells) now += w.pop[i];
  w.stats.dead += before - now;
  index(w);
  ev(
    w,
    'war',
    3,
    `${A} and ${D} ${SIGN.silos} in one afternoon. ${hit.length} cities are gone before dark. Then the sky closes`,
    hit[0]?.cell ?? w.pol[a].cap,
  );
}
/** Whoever is above looks down on everyone else. It lasts until someone breaks something up there, and then the pieces belong to all. */
function orbit(w: World) {
  const l = w.late;
  if (!w.firsts.orbit) {
    if (l.high) {
      for (const id of w.alive) w.pol[id].sky = 0;
      l.high = 0;
    }
    return;
  }
  if (l.wreck) {
    if (w.year < l.wreck) return;
    l.wreck = 0;
    ev(
      w,
      'tech',
      2,
      'The last large pieces burn up on a clear night, and people come out to watch. The way up is open again',
      w.pol[w.stats.big]?.cap ?? -1,
    );
  }
  const up = w.alive.map(i => w.pol[i]).filter(p => has(p.k0, p.k1, TK.orbit) && w.city[p.cap]);
  if (!up.length) return;
  for (const p of up) {
    const n = p.sky ?? 0;
    const room = 1 + Math.floor((24 * p.pop) / (w.stats.pop + 1));
    if (n < room && p.gold > 0 && p.legit > 0.35 && chance(w, 0.05)) {
      p.sky = n + 1;
      w.pop[p.cap] = Math.max(1, w.pop[p.cap] - 3);
    }
  }
  const top = up.reduce((a, p) => ((p.sky ?? 0) > (a.sky ?? 0) ? p : a), up[0]);
  const n = top.sky ?? 0;
  if (n < 3) return;
  if (l.high !== top.id && n > ((l.high && !w.pol[l.high].died && w.pol[l.high].sky) || 0)) {
    l.high = top.id;
    ev(
      w,
      'tech',
      2,
      fresh(w, [
        `${P(top)} now has ${n} cities in orbit, more than anyone else. Its neighbours draw the curtains`,
        `Most of the new stars belong to ${P(top)}. It has ${n} of them, and they all have windows`,
        `Look up on any night and ${P(top)} is looking back. It keeps ${n} cities in orbit, the most of anyone`,
      ]),
      top.cap,
    );
  }
  for (const p of up) {
    if (p !== top && (p.sky ?? 0) > 0) {
      const r = p.relto.get(top.id);
      if (r) r.op = clamp(r.op - 0.012, -1, 1);
    }
  }
  for (const x of w.active) {
    const W = w.wars[x];
    const a = w.pol[W.a[0]];
    const d = w.pol[W.d[0]];
    if (
      a.died ||
      d.died ||
      !(a.sky! > 0) ||
      !(d.sky! > 0) ||
      !chance(
        w,
        0.02 *
          (a.ruler.mad || d.ruler.mad ? 3 : 1) *
          (has(a.k0, a.k1, TK.shield) && has(d.k0, d.k1, TK.shield) ? 0.5 : 1),
      )
    ) {
      continue;
    }
    const both = a.sky! + d.sky!;
    const all = w.alive.reduce((s, i) => s + (w.pol[i].sky ?? 0), 0);
    const years = 40 + both * 6 + rint(w, 60);
    for (const i of w.alive) {
      const q = w.pol[i];
      if (q.sky) {
        q.sky = 0;
        q.legit = clamp(q.legit - 0.15, 0.02, 1);
        q.exhaust = clamp(q.exhaust + 0.2);
      }
    }
    w.stats.dead += all * 3;
    l.wreck = w.year + years;
    l.high = 0;
    ev(
      w,
      'war',
      3,
      `${P(a)} and ${P(d)} take their war into orbit. ${all === both ? `All ${both} of their cities up there` : `Their ${both} cities up there, and then ${all - both} that belonged to others,`} ${fresh(w, [`are broken by noon, with ${3 * all},000 people inside. The pieces will circle for generations, and nothing can fly through them`, `are gone in a day, and ${3 * all},000 people with them. It is the brightest night anyone remembers. The wreckage closes the sky`, `fall apart over three nights. ${3 * all},000 people lived there. What is left goes round and round, too fast to pass`])}`,
      a.cap,
    );
    return;
  }
}
const VOICES = [
  'They ask if we are still fighting',
  'They have a king now. They ask if that is normal',
  'They have forgotten our word for rain',
  'They say the soil is good and the sunsets last a week',
  'They want to know who won',
];
/** Some people look at all this and leave. */
function arks(w: World) {
  const l = w.late;
  beyond(w);
  if (!w.firsts.space) return;
  if (l.star && w.year - l.ark > 60 && chance(w, 0.01)) {
    ev(
      w,
      'culture',
      2,
      `A faint voice reaches us from ${l.star}. ${pick(w, VOICES)}`,
      w.pol[w.stats.big]?.cap ?? -1,
    );
    l.star = '';
  }
  if (l.wreck || w.year - l.ark < 70 || !chance(w, 0.02)) return;
  const p = wpick(
    w,
    w.alive
      .map(q => w.pol[q])
      .filter(q => has(q.k0, q.k1, TK.space) && q.legit > 0.45 && q.gold > 0 && !q.over && w.city[q.cap]),
    q => q.pop,
  );
  if (!p) return;
  const n = 2 + rint(w, 9);
  const c = w.cities[w.city[p.cap]];
  const star = w.religions[p.rel].god || w.cultures[p.cul].name;
  l.arks++;
  l.ark = w.year;
  l.star = `${star}'s star`;
  w.pop[p.cap] = Math.max(1, w.pop[p.cap] - n);
  const fast = has(p.k0, p.k1, TK.drives);
  let name = '';
  for (let k = 0; k < 12 && (!name || (l.homes ?? []).some(h => h.name === name)); k++) {
    name = wordFor(
      w.langs,
      w.cultures[p.cul].lang,
      pick(w, [
        'sun',
        'river',
        'mother',
        'new',
        'island',
        'valley',
        'forest',
        'star',
        'great',
        'white',
        'red',
        'wind',
      ] as const),
    ).replace(/^./, x => x.toUpperCase());
  }
  (l.homes ??= []).push({
    name,
    cul: p.cul,
    from: w.cultures[p.cul].name,
    left: w.year,
    kind: rint(w, 4),
    land: w.year + (fast ? 25 + rint(w, 30) : 140 + rint(w, 220)),
    state: 0,
    n,
  });
  ev(
    w,
    'tech',
    l.arks === 1 ? 3 : 2,
    `${l.arks === 1 ? 'The first ark' : `Ark number ${l.arks}`} rises from ${V(c)} with ${n},000 people aboard, bound for a light they have named after ${star}. ${pick(w, ['No one now living will see it arrive', 'The whole city stands on its roofs', 'They took seeds, songs and one very old tree'])}`,
    p.cap,
  );
}
/** How many thousands each kind of world can feed. */
const ROOM = [4e5, 1.6e5, 6e4, 3e4];
const many = (n: number) =>
  n > 999
    ? `${n > 9999 ? Math.round(n / 1000) : (n / 1000).toFixed(1)} million`
    : `${Math.max(1, Math.round(n))},000`;
/** The worlds the arks reached. They grow, change their minds about us, and remember what we forget. News is slow until there is a door. */
function beyond(w: World) {
  const l = w.late;
  if (!l.homes?.length) return;
  const at = w.pol[w.stats.big]?.cap ?? -1;
  const gate = !!w.firsts.gate;
  const wars = w.active.length;
  for (const h of l.homes) {
    if (w.year < h.land || h.state < 0) continue;
    const age = w.year - h.land;
    if (h.state === 0) {
      if (chance(w, 0.12)) {
        h.state = -1;
        ev(
          w,
          'tech',
          2,
          `The ark of the ${h.from} should have arrived by now. Every dish on the planet listens, and hears the ordinary noise of stars`,
          at,
        );
      } else {
        h.state = 1;
        ev(
          w,
          'tech',
          3,
          `The ark of the ${h.from} has landed. After ${w.year - h.left} years, ${h.n},000 people have a new sky. They call the place ${h.name}. ${['There is grass on it, or something that has agreed to be grass', 'It is nearly all sea', 'It is dry from pole to pole', 'It is white, and it stays white'][h.kind]}`,
          at,
        );
      }
      continue;
    }
    h.n += h.n * 0.022 * (1 - h.n / ROOM[h.kind]);
    if (h.open && !gate) {
      h.open = 0;
      ev(
        w,
        'tech',
        2,
        `The door to ${h.name} goes dark. ${many(h.n)} people on the other side can only wonder what happened here`,
        at,
      );
    }
    if (!h.open && gate && !h.shut && chance(w, 0.2)) {
      h.open = w.year;
      ev(
        w,
        'trade',
        3,
        `The door to ${h.name} opens. ${many(h.n)} people live on the other side. ${fresh(w, ['The first thing through is a man asking the price of cheese', 'Both sides had prepared a speech, and neither can follow the other', 'They have kept our old songs, and the tunes are all wrong', 'A child walks through first, because no one thought to stop her', 'The customs office opens the same afternoon'])}`,
        at,
      );
    }
    if (h.state === 1 && age > 60 && !h.open && chance(w, 0.01)) {
      h.state = 2;
      ev(w, 'culture', 2, `Children born on ${h.name} send a drawing of home. It is not here`, at);
    }
    if (!h.free && age > 140 && chance(w, 0.008)) {
      h.free = w.year;
      ev(
        w,
        'state',
        3,
        `${h.name} ${fresh(w, ['stops answering orders, and then writes to say it was never taking them', 'elects its own government, and sends us the bill for the hall', `takes our flag down after ${age} years. It is posted back, washed and folded`])}`,
        at,
      );
    }
    // Those who left keep the books. When everyone here has lost them, someone may come back.
    if (
      l.winter &&
      l.saved !== l.winter &&
      w.year - l.winter > 40 &&
      w.year - l.winter < 400 &&
      h.n > 800 &&
      !gate &&
      chance(w, 0.012)
    ) {
      const own = w.cities.filter(c => c && !c.dead && w.cul[c.cell] === h.cul);
      const to = (own.length ? own : w.cities.filter(c => c && !c.dead)).reduce(
        (x, c) => (!x || c.pop > x.pop ? c : x),
        null as (typeof w.cities)[0] | null,
      );
      if (to) {
        l.saved = l.winter;
        disk(w, to.cell, 5, j => {
          for (let t = 0; t < NT; t++) if (TECHS[t].era < 7) learn(w, j, t);
        });
        for (const t of TECHS) if (t.era < 7) w.firsts[t.key] ||= w.year;
        if (w.own[to.cell]) w.pol[w.own[to.cell]].legit = 0.9;
        ev(
          w,
          'tech',
          3,
          `A ship from ${h.name} comes down at ${V(to)}, ${w.year - l.winter} years after the last war. The descendants of the ${h.from} have brought back the books`,
          to.cell,
        );
      }
    }
    if (!h.open) {
      if (h.shut && w.year - h.shut > 20 && wars < 5 && chance(w, 0.05)) {
        ev(
          w,
          'trade',
          2,
          `${h.name} opens its door again after ${w.year - h.shut} years. The first note through asks whether we are quite finished`,
          at,
        );
        h.shut = 0;
        if (gate) h.open = w.year;
      }
      continue;
    }
    if (h.free && wars > 9 && chance(w, 0.012)) {
      h.shut = w.year;
      h.open = 0;
      ev(w, 'trade', 3, `${h.name} closes its door. ${wars} wars on this side, says the note, is enough`, at);
      continue;
    }
    if (chance(w, 0.007)) {
      const c = wpick(
        w,
        w.cities.filter(c => c && !c.dead && c.pop > 60),
        c => c.pop,
      );
      if (c) {
        const n = Math.min(400, w.pop[c.cell] * (0.1 + rnd(w) * 0.15));
        if (n >= 1) {
          w.pop[c.cell] -= n;
          w.unrest[c.cell] *= 0.6;
          h.n += n;
          ev(
            w,
            'culture',
            1,
            fresh(w, [
              `${many(n)} people of ${V(c)} pack up and walk to ${h.name}. It takes them an afternoon`,
              `The queue for ${h.name} goes twice round ${V(c)}. ${many(n)} go through`,
              `${many(n)} leave ${V(c)} for ${h.name}, where there is said to be room`,
            ]),
            c.cell,
          );
        }
      }
    }
    if (h.n > 9000 && chance(w, 0.005)) {
      const c = wpick(
        w,
        w.cities.filter(c => c && !c.dead && c.pop > 40),
        c => c.pop,
      );
      if (c && invent(w, c.cell, 2)) {
        ev(w, 'tech', 2, `The plans came to ${V(c)} through the door from ${h.name}`, c.cell);
      }
    }
  }
  if (l.homes.length > 24) l.homes.splice(0, 1);
}
