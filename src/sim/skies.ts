// Two kinds of trouble that our own planet is spared. Where the air holds more oxygen than ours, any lightning can burn a
// country. Where no shield turns the star's wind away, some years the sky glows and everything with a wire in it dies.
import { clamp } from './dmath';
import { B } from './kinds';
import { P, ev, fresh, know, scar } from './core';
import { disk, nearCity } from './land';
import { L } from './laws';
import { planetOf } from './planet';
import { chance, rint } from './rng';
import { TK } from './tech';
import type { World } from './types';

/** Chances per year, at full strength of the cause. */
export const SKIES = { fire: 0.12, storm: 0.014 };
/** How well each kind of country burns, from ice to dry woodland. */
const TINDER = [0, 0, 0, 0.1, 0.7, 0.8, 0.8, 0.7, 0, 0.9, 0.3, 0.1, 0.1, 1];

export function skies(w: World) {
  if (!w.cfg.make) return;
  const p = planetOf(w.cfg);
  if (p.fires && chance(w, SKIES.fire * p.fires * w.laws[L.calamity])) wildfire(w, p.fires);
  if (p.storms && chance(w, SKIES.storm * p.storms * w.laws[L.calamity])) sunstorm(w, p.storms);
}
function wildfire(w: World, strength: number) {
  const m = w.m;
  const c = m.landCells[rint(w, m.landCells.length)];
  const dry = TINDER[m.biome[c]] * clamp(1.3 - m.moist[c]);
  if (!chance(w, dry)) return;
  let hurt = 0;
  disk(w, c, 3 + Math.round(3 * strength) + rint(w, 3), (i, f) => {
    const burn = f * TINDER[m.biome[i]] * Math.min(1, 0.5 + 0.5 * strength);
    const lost = w.pop[i] * 0.09 * burn;
    w.pop[i] -= lost;
    hurt += lost;
    w.boon[i] *= 1 - 0.55 * burn;
    w.dev[i] *= 1 - 0.35 * burn;
    const t = w.cities[w.city[i]];
    if (t && !t.dead && burn > 0.4) scar(w, t, 0.4 * burn, 'in the great fire');
  });
  if (hurt < 0.5) return;
  const at = nearCity(w, c);
  const tree = m.biome[c] === B.Forest || m.biome[c] === B.Taiga || m.biome[c] === B.Mediterranean;
  ev(
    w,
    'nature',
    hurt > 6 ? 1 : 0,
    fresh(w, [
      `Lightning sets the ${tree ? 'woods' : 'grass'} near ${at} alight, and the air feeds the fire for weeks`,
      `Fire crosses the country around ${at} faster than a rider`,
      `The ${tree ? 'forest' : 'plain'} near ${at} burns to the roots. Even the wet wood catches here`,
    ]),
    c,
  );
}
function sunstorm(w: World, strength: number) {
  const m = w.m;
  const lit = (i: number) => know(w, i, TK.telegraph) || know(w, i, TK.electric);
  let wired = 0;
  for (const i of m.landCells) {
    w.boon[i] *= 1 - 0.1 * Math.min(1.5, strength);
    if (!lit(i)) continue;
    wired += w.pop[i];
    w.dev[i] *= 0.9;
    w.traffic[i] *= 0.3;
  }
  const worst = w.alive.reduce(
    (a, id) => (lit(w.pol[id].cap) && w.pol[id].pop > (w.pol[a]?.pop ?? 0) ? id : a),
    0,
  );
  if (worst) w.pol[worst].gold *= 0.7;
  ev(
    w,
    'nature',
    wired > 500 ? 2 : 1,
    worst
      ? fresh(w, [
          `A storm on the sun reaches the ground. Every wire in ${P(w.pol[worst])} burns at once, and the nights are green`,
          `The sky glows for three nights. In ${P(w.pol[worst])} the lamps go out and the machines do not start again`,
        ])
      : fresh(w, [
          'The night sky burns green from edge to edge, and the seed that year comes up thin',
          'For three nights the sky is as bright as a fire. Many are blind by the third, and the harvest is poor',
          'A wind from the sun passes over the world. Skin blisters at noon and the leaves turn early',
        ]),
    worst ? w.pol[worst].cap : -1,
  );
}
