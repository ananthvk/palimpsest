// Blood. Every people carries inborn traits, each in some share of its families. The land picks among them, neighbours mix
// them, luck decides in small peoples, and bad ground adds new ones. People are treated by what shows, and those whom
// nobody will marry sometimes leave and found a country where everybody is like that.
import { apart } from '../around';
import { C, P, cellsOf, ev, fresh, index, know } from '../core';
import { addCulture, traitsFor } from '../create';
import { clamp } from '../dmath';
import { nearCity, region } from '../land';
import { daughter } from '../language';
import type { Gain } from '../magic/parts';
import { hasMana } from '../nature';
import { secede } from '../realm';
import { chance, gauss, pick, rint, rnd } from '../rng';
import { stanceOf } from '../statutes';
import { TK } from '../tech';
import type { Culture, Polity, World } from '../types';
import { GENES, GENE_KEYS, type Gene } from './genes';

export interface Blood {
  /** By culture: the share of families that carry each trait. */ of: Record<number, Record<string, number>>;
  gain: Record<number, Partial<Record<Gain, number>>>;
  /** Peoples that others look down on for what they were born as, and why. */ low: Record<
    number,
    'changed' | 'mixed'
  >;
  /** What was remarked on already: culture and trait. */ told: string[];
}
export const BLOOD = {
  every: 10,
  /** How quickly the land picks, and how quickly neighbours mix. */ picks: 0.2,
  mixes: 0.12,
  /** Poison that changes what is born, and the chance in ten years that the changed are counted as a people. */ bad: 0.16,
  changed: 0.12,
  most: 6,
};
const some = (w: World) => (w.blood ??= { of: {}, gain: {}, low: {}, told: [] });
export const bloodOf = (w: World, cul: number) => w.blood?.of[cul] ?? {};
const free = (g: Gene, w: World) => !g.from || (g.from === 'mana' && hasMana(w.cfg.nature));

/** How likely the children of two peoples are to be thought of as neither. More so when the parents are different kinds. */
const strangers = (w: World, c: Culture) => {
  const [a, z] = c.parents.map(p => w.cultures[p]);
  return (a.kind ?? 0) !== (z.kind ?? 0) ? 0.8 : 0.2;
};
/** What the first families of a people carry: a little of most things, or what their parents had. */
function begin(w: World, c: Culture) {
  const b = some(w);
  const from = c.parents.map(p => b.of[p]).filter(Boolean);
  const out: Record<string, number> = {};
  for (const k of GENE_KEYS) {
    if (from.length) {
      const v = from.reduce((a, q) => a + (q[k] ?? 0), 0) / from.length;
      if (v > 0.004) out[k] = clamp(v + gauss(w) * 0.06 * Math.sqrt(v * (1 - v)));
    } else if (free(GENES[k], w) && chance(w, 0.75)) out[k] = 0.01 + 0.14 * rnd(w) * rnd(w);
  }
  b.of[c.id] = out;
  if (c.parents.length === 2 && b.low[c.id] === undefined && chance(w, strangers(w, c))) {
    b.low[c.id] = 'mixed';
  }
}
function sampleOf(w: World) {
  const at: Record<number, number[]> = {};
  const lc = w.m.landCells;
  const off = rint(w, 5);
  for (let k = off; k < lc.length; k += 5) {
    const i = lc[k];
    if (w.pop[i] > 0.3) (at[w.cul[i]] ??= []).push(i);
  }
  return at;
}
function pass(w: World, c: Culture, cells: number[]) {
  const b = some(w);
  const own = b.of[c.id];
  const poison = cells.reduce((a, i) => a + (w.taint?.[i] ?? 0), 0) / cells.length;
  const few = clamp(3 / Math.sqrt(20 + c.pop * 4), 0.002, 0.3);
  const other = cells.filter(i => w.mix[i] > 0.05 && w.cul2[i] && b.of[w.cul2[i]]);
  for (const k of GENE_KEYS) {
    const g = GENES[k];
    let v = own[k] ?? 0;
    if (v > 0) {
      const pays = cells.reduce((a, i) => a + g.pays(w, i), 0) / cells.length;
      v += BLOOD.picks * pays * v * (1 - v) + gauss(w) * few * Math.sqrt(v * (1 - v));
    }
    for (const i of other) v += ((b.of[w.cul2[i]][k] ?? 0) - v) * w.mix[i] * (BLOOD.mixes / other.length);
    if (v < 0.02 && chance(w, g.from === 'poison' ? 0.5 * poison : free(g, w) ? 0.02 : 0)) v = 0.03;
    if (v < 0.003) delete own[k];
    else own[k] = clamp(v, 0, 0.99);
    // Said once in the world for what is ordinary, and once for each people for what is not.
    const word = g.from ? `${c.id}${k}` : k;
    if (v > 0.6 && !b.told.includes(word)) {
      b.told.push(word);
      if (w.year > 60 && own[k] && !(g.from && b.low[c.id] === 'changed' && w.year - c.born < 100)) {
        ev(
          w,
          'culture',
          g.from ? 1 : 0,
          fresh(w, [
            `Most of the ${C(c)} are born that way by now: they ${g.say}`,
            `Nobody among the ${C(c)} remembers when it began, but they ${g.say}`,
            `Strangers notice it about the ${C(c)} first. They ${g.say}`,
          ]),
          c.home,
        );
      }
    }
  }
  const gain: Partial<Record<Gain, number>> = {};
  for (const [k, v] of Object.entries(own)) {
    for (const [q, x] of Object.entries(GENES[k].gives)) gain[q as Gain] = (gain[q as Gain] ?? 0) + x * v;
  }
  b.gain[c.id] = gain;
}
/** Where the ground has been bad for generations, the children of those who stayed are counted as somebody else. */
function change(w: World) {
  if (!w.taint || !chance(w, BLOOD.changed)) return;
  const b = some(w);
  if (
    Object.entries(b.low).filter(([c, q]) => q === 'changed' && !w.cultures[+c].died).length >= BLOOD.most
  ) {
    return;
  }
  const lc = w.m.landCells;
  const bad = (i: number) => w.taint![i] > BLOOD.bad && w.pop[i] > 0.2;
  for (let k = 0; k < 120; k++) {
    const i = lc[rint(w, lc.length)];
    if (!bad(i) || b.low[w.cul[i]] === 'changed') continue;
    const old = w.cultures[w.cul[i]];
    const g = region(w, i, j => bad(j) && w.cul[j] === old.id, 24);
    if (g.length < 3) continue;
    w.langs.push(daughter(w, w.langs[old.lang], w.langs.length, w.year));
    const n = addCulture(w, {
      lang: w.langs.length - 1,
      home: i,
      parents: [old.id],
      how: `Born on the bad ground near ${nearCity(w, i).replace(/\[\[[^|]*\||\]\]/g, '')}`,
      tr: traitsFor(
        w,
        i,
        old.tr.map(t => clamp(t + 0.1 * gauss(w), 0.05, 0.95)),
      ),
      descent: old.descent,
    });
    b.low[n.id] = 'changed';
    begin(w, n);
    const own = b.of[n.id];
    own.tough = 0.85;
    const odd = GENE_KEYS.filter(q => GENES[q].from === 'poison' && q !== 'tough');
    const seen = GENE_KEYS.filter(q => GENES[q].from === 'poison' && GENES[q].shows);
    own[pick(w, seen)] = 0.9;
    own[pick(w, odd)] = 0.75;
    const shows = Object.keys(own).filter(q => own[q] > 0.7 && q !== 'tough');
    for (const j of g) {
      w.cul[j] = n.id;
      w.cul2[j] = 0;
      w.mix[j] = 0;
    }
    ev(
      w,
      'culture',
      2,
      `The children born near ${nearCity(w, i)} ${shows.map(q => GENES[q].say).join(', and ')}. The ${C(old)} send doctors, and then a fence. Those behind it call themselves ${C(n)}`,
      i,
    );
    return;
  }
}
/** What the law of a realm says to people like these. */
export const welcome = (w: World, p: Polity): 'same' | 'less' | 'out' => {
  const law = stanceOf(w, p, 'born');
  if (law) return law as 'same' | 'less' | 'out';
  const c = w.cultures[p.cul];
  return c.tr[2] > 0.55 ? 'same' : c.tr[2] > 0.3 ? 'less' : 'out';
};
/** Those whom nobody will marry. */
function shunned(w: World) {
  const b = some(w);
  for (const [k, why] of Object.entries(b.low)) {
    const c = w.cultures[+k];
    if (c.died) {
      delete b.low[+k];
      continue;
    }
    const by = new Map<number, number[]>();
    for (const i of w.m.landCells) {
      const o = w.own[i];
      if (w.cul[i] !== c.id || !o || w.pol[o].cul === c.id || b.low[w.pol[o].cul]) continue;
      let l = by.get(o);
      if (!l) by.set(o, (l = []));
      l.push(i);
    }
    let kind = 0;
    for (const [o, land] of by) {
      const p = w.pol[o];
      const law = welcome(w, p);
      if (law === 'same') {
        kind++;
        for (const i of land) w.unrest[i] = clamp(w.unrest[i] - 0.03);
        continue;
      }
      const hard = law === 'out' ? 1 : 0.5;
      for (const i of land) {
        w.unrest[i] = clamp(w.unrest[i] + 0.09 * hard);
        w.asab[i] = clamp(w.asab[i] + 0.04 * hard, 0, 0.9);
        w.pop[i] *= 1 - 0.015 * hard;
      }
      if (chance(w, 0.05 * hard)) {
        const at = pick(w, land);
        ev(
          w,
          'culture',
          0,
          fresh(w, [
            `In ${P(p)} no landlord has a room for one of the ${C(c)}. The rooms are empty, and they can be seen from the street`,
            `A ${c.adj} woman of ${nearCity(w, at)} is asked for her papers three times on the way to buy bread. ${P(p)} explains that it is only a rule`,
            `The school at ${nearCity(w, at)} has two doors, and the ${C(c)} may use the other one`,
            `A boy of the ${C(c)} wins the race at ${nearCity(w, at)}, and the race is run again`,
          ]),
          at,
        );
      }
      // Country enough, anger enough, and somebody says it aloud.
      const near = land.filter(i => apart(w.m, i, land[0]) < 160 && i !== p.cap);
      if (near.length < 5 || near.length > p.cells * 0.6) continue;
      const anger = near.reduce((a, i) => a + w.unrest[i], 0) / near.length;
      if (anger < 0.4 || homelands(w, c.id).length || !chance(w, 0.16 * hard * anger)) continue;
      const seat = near.reduce((a, i) => (w.pop[i] > w.pop[a] ? i : a));
      const n = secede(w, p, near, seat, `Founded by the ${c.name}, whom ${p.name} had no room for`);
      index(w);
      ev(
        w,
        'state',
        2,
        why === 'changed'
          ? `The ${C(c)} have had enough of the fence. They move it, so that ${P(p)} is on the inside, and found ${P(n)}`
          : `Too much of one and not enough of the other, for as long as anyone remembers. The ${C(c)} leave ${P(p)} and found ${P(n)}, where nobody asks`,
        seat,
      );
      break;
    }
    // In time it is only something their grandparents were touchy about.
    if (kind && kind >= by.size && w.year - c.born > 150 && chance(w, 0.05)) delete b.low[+k];
  }
}
/** Once life can be written, parents would like a say. */
function written(w: World) {
  if (!w.firsts.genes || !chance(w, 0.06)) return;
  const p = w.pol[pick(w, w.alive)];
  if (!p || !know(w, p.cap, TK.genes)) return;
  const own = bloodOf(w, p.cul);
  const useful = GENE_KEYS.filter(k => (own[k] ?? 0) < 0.4 && GENES[k].pays(w, p.cap) > 0);
  if (!useful.length) return;
  const k = pick(w, useful);
  own[k] = 0.65;
  some(w).told.push(k, `${p.cul}${k}`);
  ev(
    w,
    'tech',
    1,
    `Parents in ${P(p)} may choose now, and most choose the same. In thirty years the ${C(w.cultures[p.cul])} ${GENES[k].say}`,
    p.cap,
  );
}
export function blood(w: World) {
  if (w.year % BLOOD.every) return;
  const b = some(w);
  const at = sampleOf(w);
  for (const c of w.cultures) {
    if (!c) continue;
    if (c.died) {
      delete b.of[c.id];
      delete b.gain[c.id];
      continue;
    }
    if (!b.of[c.id]) begin(w, c);
    if (at[c.id]?.length) pass(w, c, at[c.id]);
  }
  change(w);
  index(w);
  shunned(w);
  written(w);
}
/** Realms where most people are of this kind of birth, for those who read about them. */
export const homelands = (w: World, cul: number) =>
  w.alive.filter(id => w.pol[id].cul === cul && cellsOf(id).length);
