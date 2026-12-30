// Small fights between neighbours, short of war: cattle taken by night, a mill burned, a boundary stone moved by hand. They
// are cheap, they are answered, and every so often one of them is the reason for a real war.
import { P, cellsOf, ev, fresh } from './core';
import { clamp } from './dmath';
import { nearCity } from './land';
import { foes, relOf } from './realm';
import { chance, rint } from './rng';
import type { Polity, World } from './types';

export const RAIDS = { often: 0.11, loss: 0.012 };
const count = (k: number) =>
  k < 0.02
    ? 'A few people'
    : k < 1
      ? `${Math.max(2, Math.round(k * 100) * 10)} people`
      : `${Math.round(k * 10) / 10} thousand people`;

/** A province of `p` with a neighbour's land beside it. */
function edge(w: World, p: Polity): [from: number, to: number] | null {
  const cs = cellsOf(p.id);
  for (let k = 0; k < 6; k++) {
    const i = cs[rint(w, cs.length)];
    for (let d = 0; d < 8; d++) {
      const j = w.m.nb[i * 8 + d];
      if (j >= 0 && w.own[j] && w.own[j] !== p.id) return [i, j];
    }
  }
  return null;
}
export function raids(w: World) {
  for (const id of w.alive) {
    const p = w.pol[id];
    if (p.died || p.wars || p.cells < 3 || !chance(w, RAIDS.often)) continue;
    const e = edge(w, p);
    if (!e) continue;
    const [i, j] = e;
    const q = w.pol[w.own[j]];
    const r = relOf(p, q.id);
    if (r.ally || q.over === p.id || p.over === q.id || foes(w, p.id, q.id)) continue;
    const herd = w.m.graze[i];
    const wild = p.gov === 'horde' || p.gov === 'tribe' ? 0.35 : 0;
    const will =
      r.gr * 0.9 +
      wild +
      0.25 * herd +
      0.2 * w.cultures[p.cul].tr[0] -
      0.35 * w.dev[i] -
      (r.truce > w.year ? 0.25 : 0);
    if (!chance(w, clamp(will))) continue;
    const won = p.mil * 1.1 > q.mil * (0.4 + rint(w, 90) / 60);
    const at = won ? j : i;
    const dead = w.pop[at] * RAIDS.loss;
    w.pop[at] -= dead;
    w.stats.dead += dead;
    w.boon[at] *= 0.94;
    w.asab[j] = clamp(w.asab[j] + 0.02, 0, 0.95);
    w.battles.push(j);
    w.clash.push(p.id, q.id, j);
    const s = relOf(q, p.id);
    s.gr = clamp(s.gr + 0.05);
    r.gr = clamp(r.gr + (won ? -0.02 : 0.04));
    const past = (s.raids = (s.raids ?? 0) + 1);
    const place = nearCity(w, j);
    const n = count(dead);
    ev(
      w,
      'war',
      past % 12 === 0 ? 1 : 0,
      past % 12 === 0
        ? `Riders from ${P(p)} cross into ${P(q)} again. It is the ${past}th time that anyone has counted, and nobody remembers which side began`
        : won
          ? fresh(w, [
              herd > 0.45
                ? `Men from ${P(p)} drive off the herds of ${place} by night. ${n} of ${P(q)} die trying to follow`
                : `A mill near ${place} burns. ${P(p)} says it was lightning. ${n} died of it`,
              `The boundary stones near ${place} have moved again, and this time in daylight. ${n} die before ${P(p)} goes home`,
              `Raiders from ${P(p)} spend a week near ${place} taking whatever has a handle. ${n} die`,
            ])
          : fresh(w, [
              `Raiders from ${P(p)} find the people of ${place} awake and waiting. ${n} do not come home`,
              `A raid from ${P(p)} gets lost near ${place}. ${n} are found in spring`,
            ]),
      j,
    );
  }
}
