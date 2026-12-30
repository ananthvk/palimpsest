// Doors in the ground. Realms that can end the world, and have a neighbour who can too, dig themselves a place to be
// wrong in. When the sky closes, some people get inside. What they know stays with them, and the years go by down there
// at the same speed. Then a door opens, or it does not.
import { apart } from '../around';
import { C, P, ev, fresh, know, learn } from '../core';
import { clamp } from '../dmath';
import { addCulture, traitsFor } from '../create';
import { disk, nearCity } from '../land';
import { daughter, placeName } from '../language';
import { chance, gauss, rint } from '../rng';
import { NT, TECHS, TK, has } from '../tech';
import type { World } from '../types';
import { poisonAt } from './poison';

export interface Shelter {
  id: number;
  name: string;
  cell: number;
  /** Who dug it, 0 when it is older than memory, and the people inside. */ by: number;
  cul: number;
  y: number;
  /** Thousands of people inside, once it is shut. */ n: number;
  /** What they knew when the door closed. */ k0: number;
  k1: number;
  shut?: number;
  open?: number;
  /** The year the last of them died, which nobody outside knows until `found`. */ lost?: number;
  found?: number;
  why?: string;
}
export const SHELTERS = {
  dig: 0.012,
  most: 14,
  each: 3,
  /** Years after which the children of the shelter are a people of their own. */ apart: 60,
  fails: 0.006,
};
const ENDS = [
  'The pump stopped, and the man who understood the pump had been dead for years',
  'They had two leaders and one door',
  'The mushrooms got into the grain, and then into everything',
  'They opened it once to look, and could not close it',
];
/** Digs one. Also used by worlds that begin after somebody else's end. */
export function dig(w: World, i: number, by: number): Shelter {
  const all = (w.shelters ??= []);
  const s: Shelter = {
    id: all.length + 1,
    name: placeName(w, w.langs, w.cultures[w.cul[i]].lang, []).name,
    cell: i,
    by,
    cul: w.cul[i],
    y: w.year,
    n: 0,
    k0: 0,
    k1: 0,
  };
  all.push(s);
  return s;
}
function plan(w: World) {
  const all = w.shelters ?? [];
  if (!w.firsts.atom || all.filter(s => !s.open && !s.lost).length >= SHELTERS.most) return;
  for (const id of w.alive) {
    const p = w.pol[id];
    if (p.pop < 300 || p.gold <= 0 || !has(p.k0, p.k1, TK.atom)) continue;
    const mine = all.filter(s => s.by === id && !s.open);
    if (mine.length >= SHELTERS.each) continue;
    // Nobody digs without somebody to be afraid of.
    let fear = w.firsts.nuke ? 0.5 : 0;
    for (const [q, r] of p.relto) {
      const o = w.pol[q];
      if (o && !o.died && r.op < -0.2 && has(o.k0, o.k1, TK.atom)) fear += 0.6 - r.op;
    }
    if (!chance(w, SHELTERS.dig * Math.min(3, fear))) continue;
    let at = -1;
    for (let k = 0; k < 40; k++) {
      const i = w.m.landCells[rint(w, w.m.landCells.length)];
      if (w.own[i] !== id || all.some(s => apart(w.m, s.cell, i) < 16)) continue;
      if (at < 0 || w.m.rough[i] + w.pop[i] * 0.01 > w.m.rough[at] + w.pop[at] * 0.01) at = i;
    }
    if (at < 0) continue;
    const s = dig(w, at, id);
    ev(
      w,
      'state',
      1,
      fresh(w, [
        `${P(p)} digs a very deep cellar near ${nearCity(w, at)} and calls it ${s.name}. Officially it is for cheese`,
        `Near ${nearCity(w, at)} ${P(p)} builds ${s.name}, a town with a door at the top. There is a list of who may go in, and a fight about the list`,
        `${P(p)} buys nine years of tinned soup, and digs ${s.name} near ${nearCity(w, at)} to keep it in`,
        `Everyone near ${nearCity(w, at)} knows about ${s.name}, which is secret. The door faces away from the neighbours`,
        `${P(p)} finishes ${s.name}, near ${nearCity(w, at)}. It can hold a few thousand people, and the planners have already met them`,
      ]),
      at,
    );
  }
}
/** The sky closes. Whoever is near enough, and on the list, goes down. */
export function takeCover(w: World) {
  let n = 0;
  for (const s of w.shelters ?? []) {
    if (s.shut || s.lost) continue;
    const i = s.cell;
    s.shut = w.year;
    s.k0 = w.k0[i];
    s.k1 = w.k1[i];
    s.cul = w.cul[i];
    s.n = clamp(w.pop[i] * 0.25, 0.5, 12);
    w.pop[i] = Math.max(0.05, w.pop[i] - s.n);
    n++;
  }
  if (n) {
    ev(
      w,
      'state',
      2,
      `${n === 1 ? 'One door closes' : `${n} doors close`} before the sky does. The people on the wrong side of ${n === 1 ? 'it' : 'them'} knock for a day`,
      w.shelters![0].cell,
    );
  }
}
function emerge(w: World, s: Shelter) {
  const i = s.cell;
  const years = w.year - s.shut!;
  s.open = w.year;
  let cul = s.cul;
  if (years >= SHELTERS.apart) {
    const old = w.cultures[s.cul];
    w.langs.push(daughter(w, w.langs[old.lang], w.langs.length, w.year));
    cul = addCulture(w, {
      lang: w.langs.length - 1,
      home: i,
      parents: [old.id],
      how: `Came up out of ${s.name} after ${years} years`,
      tr: traitsFor(
        w,
        i,
        old.tr.map((t, k) => clamp(t + gauss(w) * 0.12 + (k === 3 ? 0.2 : k === 2 ? -0.2 : 0), 0.05, 0.95)),
      ),
      descent: old.descent,
    }).id;
  }
  let taught = 0;
  disk(w, i, 2.2, (j, f) => {
    if (f > 0.35) {
      w.pop[j] += s.n * 0.2;
      if (cul !== s.cul || w.pop[j] < s.n) {
        w.cul[j] = cul;
        w.cul2[j] = 0;
        w.mix[j] = 0;
      }
    }
    for (let t = 0; t < NT; t++) {
      if (!TECHS[t].off && has(s.k0 >>> 0, s.k1 >>> 0, t) && !know(w, j, t)) {
        learn(w, j, t);
        taught++;
      }
    }
  });
  const now = w.cultures[cul];
  ev(
    w,
    'culture',
    cul === s.cul ? 2 : 3,
    cul === s.cul
      ? `The door of ${s.name} opens after ${years} years. They ask who won`
      : `A door opens in a hillside near ${nearCity(w, i)}. ${C(now)} come out, who have lived in ${s.name} for ${years} years and have never seen weather. ${fresh(w, taught > 40 ? ['They know how to make things that have no names up here any more', 'They ask where the lights are, and then show people how to make one', 'Their tools are older than anything up here, and better'] : ['They had expected it to be bigger', 'They are pale, polite and frightened of birds', 'Half of them go back in for hats'])}`,
    i,
  );
}
function below(w: World, s: Shelter) {
  const years = w.year - s.shut!;
  const room = 14;
  s.n = Math.max(0.3, s.n + s.n * 0.008 * (1 - s.n / room));
  if (years > 4 && chance(w, SHELTERS.fails * (years > 200 ? 2 : 1))) {
    s.lost = w.year;
    s.why = ENDS[rint(w, ENDS.length)];
    w.stats.dead += s.n;
    s.n = 0;
    return;
  }
  // They look at the dial by the door, and then at each other.
  const safe = poisonAt(w, s.cell) < 0.3;
  if (years > 6 && chance(w, safe ? 0.004 + 0.00002 * years : 0.001)) emerge(w, s);
}
export function shelters(w: World) {
  if (w.year % 3 === 0) plan(w);
  for (const s of w.shelters ?? []) {
    if (s.shut && !s.open && !s.lost) below(w, s);
    else if (s.lost && !s.found && w.year - s.lost > 30 && w.pop[s.cell] > 2 && chance(w, 0.006)) {
      s.found = w.year;
      const t = [];
      for (let k = 0; k < NT; k++) {
        if (!TECHS[k].off && TECHS[k].era < 7 && has(s.k0 >>> 0, s.k1 >>> 0, k) && !know(w, s.cell, k)) {
          t.push(k);
        }
      }
      const got = t.slice(0, 3);
      disk(w, s.cell, 2.5, j => got.forEach(k => learn(w, j, k)));
      ev(
        w,
        'culture',
        2,
        `Shepherds near ${nearCity(w, s.cell)} get an old door open. Nobody has been alive in ${s.name} for ${w.year - s.lost} years. ${s.why}${
          got.length
            ? `. There are books down there about ${got
                .map(k => TECHS[k].name.toLowerCase())
                .join(', ')
                .replace(/, ([^,]*)$/, ' and $1')}`
            : ''
        }`,
        s.cell,
      );
    }
  }
}
