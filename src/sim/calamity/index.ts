// Calamities fall where the ground, the sea and the sky allow it. A town that has been hit may build something against the
// next time.
import { clamp } from '../dmath';
import { chance, range, rint, wpick } from '../rng';
import { P, V, ev, fresh, know, scar } from '../core';
import { disk, nearCity } from '../land';
import { dial } from '../make';
import { L } from '../laws';
import { remember } from '../tales';
import { CALAMITIES, type Calamity } from './kinds';
import { inventedFor } from './invented';
import { record } from './log';
import { storms } from './sea';
import { dying } from './gone';
import { afterFlood } from '../rivers/silt';
import { hasMana } from '../nature';
import type { World } from '../types';

/** All that can happen in this world. */
export const woesOf = (w: World): Record<string, Calamity> => {
  const own = w.cfg.nature;
  const all: Record<string, Calamity> = {};
  for (const [k, c] of Object.entries(CALAMITIES)) {
    if (!c.only || (c.only === 'magic' ? hasMana(own) : own)) all[k] = c;
  }
  return { ...all, ...inventedFor(w.cfg) };
};
/** Places looked at before one is chosen. */
const LOOKS = 24;
function strike(w: World, k: string, c: Calamity) {
  const m = w.m;
  const seen: number[] = [];
  for (let n = 0; n < LOOKS; n++) seen.push(m.landCells[rint(w, m.landCells.length)]);
  const i = wpick(w, seen, q => c.risk(m, q, w));
  if (i === undefined || !chance(w, 0.25 + c.risk(m, i, w))) return;
  blow(w, k, c, i, range(w, c.reach[0], c.reach[1] + 1));
}
/** One calamity, at one place. Also used by those who can make one happen. `fierce` is how much worse it is than usual. */
export function blow(w: World, k: string, c: Calamity, i: number, reach: number, fierce = 1) {
  const m = w.m;
  let dead = 0;
  disk(w, i, reach, (j, f) => {
    const town = w.city[j] ? w.cities[w.city[j]] : null;
    const kept = (c.skill !== undefined && know(w, j, c.skill) ? 0.5 : 1) * (town?.guards?.[k] ? 0.35 : 1);
    const hit = f * kept * clamp(0.4 + c.risk(m, j, w));
    const lost = w.pop[j] * Math.min(0.6, c.harm.people * fierce) * hit;
    dead += lost;
    w.pop[j] -= lost;
    w.dev[j] *= 1 - Math.min(0.7, c.harm.works * fierce) * hit;
    w.boon[j] *= 1 - c.harm.harvest * hit;
    w.unrest[j] = clamp(w.unrest[j] + c.harm.unrest * hit);
    if (town && !town.dead && c.harm.works * hit > 0.12) {
      scar(w, town, Math.min(0.8, c.harm.works * fierce * hit), `in a ${c.name.toLowerCase()}`);
    }
  });
  w.stats.dead += dead;
  if (w.pop[i] >= 0.8) tellOf(w, k, c, i, dead);
  // It is told first, and then what came of it.
  if (k === 'flood') afterFlood(w, i, reach, dead);
}
function tellOf(w: World, k: string, c: Calamity, i: number, dead: number) {
  const at = nearCity(w, i);
  record(w, { y: w.year, k, c: i, dead, at });
  if (c.tale && w.pop[i] > 6) remember(w, c.tale, i);
  ev(w, 'nature', dead > 60 ? 2 : dead > 6 ? 1 : 0, fresh(w, c.says(at)), i);
  learnFrom(w, k, c, i);
}
/** What a town does about it, when it has the means and somebody remembers. */
function learnFrom(w: World, k: string, c: Calamity, i: number) {
  if (!c.guard) return;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const t = w.city[i] ? w.cities[w.city[i]] : null;
  if (!p || !t || t.dead || t.guards?.[k] || p.gold < p.income || !chance(w, 0.25 + 0.6 * p.ruler.stew)) {
    return;
  }
  p.gold -= p.income * 0.7;
  (t.guards ??= {})[k] = w.year;
  ev(w, 'city', 0, `${V(t)} has had enough, and ${P(p)} pays for ${c.guard}`, i);
}
export function calamities(w: World) {
  const harm = w.laws[L.calamity] * dial(w.cfg, 'disasters');
  const size = clamp(w.m.landCells.length / 6000, 0.3, 2);
  for (const [k, c] of Object.entries(woesOf(w))) if (chance(w, c.often * harm * size)) strike(w, k, c);
  storms(w);
  dying(w);
}
