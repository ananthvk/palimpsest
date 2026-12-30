// An army eats every day. What it cannot take from the fields it stands on has to be carried to it, and spoils on the way.
// Whoever burns the wagons does not have to win the battle.
import { P, V, ev, fresh } from '../core';
import { clamp } from '../dmath';
import { chance, hash01 } from '../rng';
import { isOn, num } from '../rules';
import { TK, has } from '../tech';
import type { Polity, War, World } from '../types';
import { daysPer, fresher } from './keeping';

/** The road an army is fed by: where it starts, where the army is, how full its bowls are, and whether it was cut. */
export interface Line {
  pol: number;
  against: number;
  from: number;
  at: number;
  fed: number;
  cut: boolean;
}
const far = (w: World, a: number, b: number) => {
  const dx = Math.abs(w.m.sx[a] - w.m.sx[b]);
  const dy = w.m.sy[a] - w.m.sy[b];
  const x = Math.min(dx, Math.abs(w.m.w - dx));
  return Math.sqrt(x * x + dy * dy);
};
/** The nearest town or fort of its own that an army can be fed from. */
function depot(w: World, p: Polity, at: number): [number, number] {
  let best = p.cap;
  let d = far(w, p.cap, at);
  for (const c of w.cities) {
    if (!c || c.dead || w.own[c.cell] !== p.id || w.occ[c.cell] || c.pop < 2) continue;
    const x = far(w, c.cell, at);
    if (x < d) {
      d = x;
      best = c.cell;
    }
  }
  return [best, d];
}
/** How well the soldiers of `a` eat while they push into the land of `d`: above 1 is well, below 0.5 is hunger. */
export function rations(w: World, a: Polity, d: Polity, W: War, at: number): number {
  if (!isOn(w, 'lines')) return 1;
  const [from, away] = depot(w, a, at);
  const days = away * daysPer(w, from);
  let line = fresher(w, from, days) * (a.gold < 0 ? 0.7 : 1);
  // Fast riders, and peoples who like a raid more than a battle, go for the wagons.
  const raiders =
    num(w, 'lines.raiders') *
    (has(d.k0, d.k1, TK.riding) ? 0.16 : 0.05) *
    (0.4 + w.cultures[d.cul].tr[0]) *
    Math.min(2, away / 5);
  const cut = hash01(w.cfg.seed + W.id, w.year, a.id) < raiders;
  if (cut) line *= 0.3;
  const field = clamp((w.pop[at] / (w.cap[at] + 1)) * w.boon[at]) * (0.3 + 0.7 * w.dev[at]);
  const winter = Math.max(0, 0.35 - w.m.temp[at]) * 1.6;
  const fed = clamp(line + num(w, 'lines.forage') * field - winter, 0, 1.2);
  (w.lines ??= []).push({ pol: a.id, against: d.id, from, at, fed, cut });
  if (fed < 0.45) starve(w, a, d, W, at, cut, winter > 0.15);
  return 0.45 + 0.6 * fed;
}
function starve(w: World, a: Polity, d: Polity, W: War, at: number, cut: boolean, winter: boolean) {
  const attacker = W.a.includes(a.id);
  if (attacker) W.exA += 0.02;
  else W.exD += 0.02;
  W.dead += a.pop * 0.0004;
  w.stats.dead += a.pop * 0.0004;
  if (a.cells < 14 || w.year - (W.hungry ?? -99) < 15 || !chance(w, 0.4)) return;
  W.hungry = w.year;
  const c = w.cities.find(q => q && !q.dead && q.cell === at);
  const place = c ? V(c) : `the border of ${P(d)}`;
  ev(
    w,
    'war',
    a.cells > 60 && chance(w, 0.2) ? 1 : 0,
    cut
      ? fresh(w, [
          `Riders of ${P(d)} burn the wagons that feed the army of ${P(a)}. By the end of the week the soldiers are eating their belts`,
          `${P(d)} does not meet the army of ${P(a)} in the field. It meets the bakers behind it, at night`,
          `Three hundred carts of flour never reach the army of ${P(a)}. ${P(d)} has fresh bread that month`,
        ])
      : winter
        ? `Snow closes the road behind the army of ${P(a)}, near ${place}. First they eat the mules, then they talk about home`
        : fresh(w, [
            `The army of ${P(a)} has marched further than its bread can. Near ${place} it begins to eat its horses`,
            `The flour that reaches the army of ${P(a)} near ${place} is green. More soldiers fall to it than to ${P(d)}`,
          ]),
    at,
  );
}
/** The list is made anew each year. */
export const clearLines = (w: World) => {
  if (w.lines) w.lines.length = 0;
};
