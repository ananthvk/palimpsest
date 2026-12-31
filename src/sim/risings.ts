// Most risings never become a country. Whether one does is a matter of how many rise, how well they hold together, how far the
// ruler's soldiers have to walk and what else those soldiers are busy with. The others are put down, and remembered.
import { P, ev, scar, the, upper, woven } from './core';
import { clamp } from './dmath';
import { grievance } from './grievances';
import { nearCity } from './land';
import { chance } from './rng';
import { num } from './rules';
import type { Polity, World } from './types';

/** Rebels this strong against the crown have an even chance. Measured with scripts/sweep.ts, see scores/. */
const EVEN = 1.8;
/** How far, in provinces from the capital, soldiers are half as many as at home. */
const WALK = 14;

/** The strength of a rising against what the crown can send, where 1 is as strong as all the rest of the realm. */
function weight(w: World, p: Polity, cells: number[], from: number): number {
  let people = 0;
  let bond = 0;
  for (const i of cells) {
    people += w.pop[i];
    bond += w.pop[i] * w.asab[i];
  }
  const rebels = people * 0.5 + bond;
  const crown =
    Math.max(1, p.pop - people) *
    (0.5 + p.asab) *
    (1 - 0.6 * clamp(p.exhaust)) *
    (0.4 + 0.6 * p.legit) *
    (p.wars ? 0.5 : 1) *
    (p.gold < 0 ? 0.6 : 1);
  return (rebels * (1 + w.dist[from] / WALK)) / crown;
}
/** Whether a rising lasts long enough to need a name for its country. */
export function holds(w: World, p: Polity, cells: number[], from: number): boolean {
  const x = weight(w, p, cells, from) * num(w, 'rule.risings');
  return chance(w, x / (x + EVEN));
}
/** Soldiers come, and it is over. The quiet afterwards is not peace. */
export function putDown(w: World, p: Polity, cells: number[], from: number, who: string) {
  const hard = clamp(0.3 + 0.5 * p.ruler.mart - 0.4 * p.ruler.dipl + (p.ruler.mad ? 0.3 : 0), 0.05, 1);
  for (const i of cells) {
    w.pop[i] *= 1 - 0.05 * hard;
    w.unrest[i] *= 0.35 + 0.25 * hard;
  }
  p.exhaust = clamp(p.exhaust + 0.02);
  p.legit = clamp(p.legit + 0.01 - 0.03 * hard, 0.02, 1);
  const town = w.cities[w.city[from]];
  if (town && !town.dead) scar(w, town, 0.12 * hard, `when ${the(p.name)} put down the rising`);
  const place = nearCity(w, from);
  const [realm, ruler] = [P(p), p.ruler.name];
  const after = hard > 0.5
    ? [
        `. ${ruler} has the leaders hanged along the road, and the road is long`,
        `. By winter the soldiers of ${realm} are in every third house`,
        `. ${ruler} counts the villages before, and again after`,
      ]
    : [
        `. ${ruler} hears them out, lowers one tax and keeps the soldiers there`,
        `. Most are sent home with a warning. The leaders are asked to stay`,
        `. ${ruler} pardons those who ask for it, and writes down who did`,
      ];
  if (cells.length < 10) after.push('. They had been too few');
  if (w.dist[from] < 6) after.push('. The capital was too near');
  if (!p.wars) after.push(`. The army of ${realm} had nothing else to do that year`);
  ev(
    w,
    'war',
    cells.length > 24 ? 1 : 0,
    upper(
      woven(
        w,
        [
          `${who} round ${place} rise against ${realm}, and are beaten`,
          `There is a rising round ${place}, and ${realm} puts it down`,
          `${who} of ${place} drive out the tax men of ${realm}. Soldiers bring them back`,
          `For one summer nobody round ${place} obeys ${realm}. Then the army comes`,
        ],
        [grievance(w, p, null, from)],
        after,
      ),
    ),
    from,
  );
}
