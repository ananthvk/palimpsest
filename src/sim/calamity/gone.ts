// The end of a kind of animal. Big ones that breed slowly go first, when people fill the country they live in.
import { clamp } from '../dmath';
import { chance } from '../rng';
import { TK } from '../tech';
import { ev, fresh, know } from '../core';
import { nearCity } from '../land';
import { logOf } from './log';
import type { World } from '../types';

export const GONE = { every: 10, rate: 0.06 };
export function dying(w: World) {
  const kinds = w.m.nat?.beasts;
  if (!kinds || w.year % GONE.every) return;
  const m = w.m;
  const lost = logOf(w).gone;
  // How full of people, and of guns, each sort of country is.
  const crowd = new Float64Array(14);
  const guns = new Float64Array(14);
  const area = new Float64Array(14);
  for (const i of m.landCells) {
    const b = m.biome[i];
    area[b]++;
    crowd[b] += clamp(w.pop[i] / 18);
    if (know(w, i, TK.gunpowder)) guns[b]++;
  }
  for (const x of kinds) {
    if (x.died || x.monster || x.sea || x.folk !== undefined || x.tame > 0.5 || x.size < 3) continue;
    if (lost.some(g => g.beast === x.id)) continue;
    let full = 0;
    let shot = 0;
    let all = 0;
    for (const b of x.biomes) {
      full += crowd[b];
      shot += guns[b];
      all += area[b];
    }
    if (!all) continue;
    const press = (full / all) * (0.4 + shot / all) * (x.size / 5) * (1.2 - 0.5 * x.wits);
    if (press < 0.1 || !chance(w, GONE.rate * press * GONE.every * 0.5)) continue;
    const why = shot / all > 0.4 ? 'hunted with guns' : 'eaten, and its country ploughed';
    lost.push({ beast: x.id, y: w.year, why });
    const home = m.landCells.find(i => x.biomes.includes(m.biome[i]) && w.pop[i] > 2);
    const at = home === undefined ? 'nowhere' : nearCity(w, home);
    ev(
      w,
      'nature',
      1,
      fresh(w, [
        `The last ${x.name} is seen near ${at}, and somebody is proud of the shot. There will not be another`,
        `Nobody has seen a ${x.name} for ten years. Its name stays in the songs, and children ask what it was`,
        `The last ${x.name} dies in a garden in ${at}, where people paid to look at it`,
      ]),
      home ?? -1,
    );
  }
}
