// Before there are realms there are bands: a few families who walk after food. Where the food stays put they stay too. A
// band becomes a camp that is there every summer, then a clan with a hill of its own, then a village, and one day somebody
// in the village says that the next village belongs to it.
import { C, ev, fresh, know, V } from './core';
import { clamp } from './dmath';
import { apart } from './around';
import { personName } from './language';
import { ownName } from './naming';
import { chance, rint, wpick } from './rng';
import { TK } from './tech';
import type { World } from './types';

export type Stage = 0 | 1 | 2 | 3;
export const STAGES = ['A band', 'A camp', 'A clan', 'A village'];
export interface Band {
  id: number;
  name: string;
  lead: string;
  cul: number;
  cell: number;
  from: number;
  /** When it last moved, and how often it has. */ since: number;
  walks: number;
  stage: Stage;
  /** Thousands of people. */ n: number;
  y: number;
  /** Set when it is a town, a realm's subjects, or gone. */ gone?: number;
  became?: string;
}
const BANDS = { most: 46, least: 0.35 };

function begin(w: World, i: number) {
  const c = w.cultures[w.cul[i]];
  const all = w.bands!;
  const lead = personName(w, w.langs, c.lang, chance(w, 0.5));
  all.push({
    id: ++w.bandId!,
    name: ownName(w, c.lang, lead),
    lead,
    cul: c.id,
    cell: i,
    from: i,
    since: w.year,
    walks: 0,
    stage: 0,
    n: Math.min(0.15, w.pop[i] * 0.3),
    y: w.year,
  });
}
/** Where the hunting is better, one step away. */
function better(w: World, b: Band): number {
  const m = w.m;
  let best = -1;
  let v = w.cap[b.cell] - w.pop[b.cell] * 0.8;
  for (let d = 0; d < 8; d++) {
    const j = m.nb[b.cell * 8 + d];
    if (j < 0 || !m.land[j] || w.own[j]) continue;
    const q = (w.cap[j] - w.pop[j] * 0.8) * (0.7 + (rint(w, 60) + 1) / 100) + (m.flux[j] > 14 ? 0.3 : 0);
    if (q > v && !w.bands!.some(x => !x.gone && x.cell === j)) {
      v = q;
      best = j;
    }
  }
  return best;
}
function grow(w: World, b: Band) {
  const i = b.cell;
  const farm = know(w, i, TK.farming);
  const still = w.year - b.since;
  const next: Stage =
    farm && w.pop[i] > 4 && still > 40 ? 3 : w.pop[i] > 2.2 && still > 25 ? 2 : still > 12 ? 1 : 0;
  if (next <= b.stage) return;
  b.stage = (b.stage + 1) as Stage;
  if (b.stage === 3) {
    // A world can begin with towns in it, and then no village is the first.
    const first = !w.firsts.village && w.cities.length < 2;
    if (first) w.firsts.village = w.year;
    ev(
      w,
      'culture',
      first ? 2 : 0,
      first
        ? `${b.name}, a clan of the ${C(w.cultures[b.cul])}, stays for the winter, and then for the next one. ${b.walks ? `After ${b.walks === 1 ? 'one move' : `${b.walks} moves`}` : 'Without having moved once'} there is a village, the first in the world. ${b.lead} complains about the neighbours`
        : fresh(w, [
            `${b.name} has stopped walking. There are fields, a well and a dog that belongs to everyone`,
            `The clan of ${b.name} has not moved in ${still} years. It is a village now, whatever it calls itself`,
          ]),
      i,
    );
  }
}
export function bands(w: World) {
  if (!w.bands) {
    w.bands = [];
    w.bandId = 0;
  }
  const m = w.m;
  const all = w.bands;
  if (all.length < BANDS.most && w.alive.length < 14) {
    for (let k = 0; k < (w.year < 3 ? 40 : 2); k++) {
      const i = wpick(
        w,
        Array.from({ length: 6 }, () => m.landCells[rint(w, m.landCells.length)]),
        j => (w.own[j] || w.city[j] ? 0 : w.pop[j]),
      );
      if (i === undefined || w.pop[i] < BANDS.least || all.length >= BANDS.most) continue;
      // Whoever has printed books has post, a tax office and a street to live in.
      if (know(w, i, TK.printing)) continue;
      if (all.some(b => !b.gone && apart(m, b.cell, i) < 14)) continue;
      begin(w, i);
    }
  }
  if (!all.length) return;
  for (const b of all) {
    if (b.gone) continue;
    const i = b.cell;
    b.n = clamp(w.pop[i] * (0.3 + 0.2 * b.stage), 0.02, 30);
    if (w.city[i]) {
      b.gone = w.year;
      b.became = `It is ${V(w.cities[w.city[i]])} now`;
      continue;
    }
    if (w.own[i]) {
      b.gone = w.year;
      b.became = `It belongs to ${w.pol[w.own[i]].name} now`;
      continue;
    }
    if (w.pop[i] < 0.08) {
      b.gone = w.year;
      b.became = 'Nobody came back to the fire';
      continue;
    }
    // Whoever has fields does not walk away from them.
    const roam = b.stage === 3 ? 0 : know(w, i, TK.farming) ? 0.03 : 0.22 - 0.06 * b.stage;
    if (chance(w, roam)) {
      const j = better(w, b);
      if (j >= 0) {
        b.cell = j;
        b.since = w.year;
        b.walks++;
        if (b.stage === 1) b.stage = 0;
      }
    }
    if ((w.year + b.id) % 4 === 0) grow(w, b);
  }
  // Those that are over are kept a while for whoever is reading about them.
  w.bands = all.filter(b => !b.gone || w.year - b.gone < 40);
}
