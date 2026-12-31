// Ready-made worlds for the builder, and what a set of settings will mean to anyone who has to live there.
import { NAME } from '../../sim/words/names';
import { SAY } from '../../words/screen';
import type { NatureKind } from '../../sim/nature';
import { DIALS, DIAL_KEYS, dial, type Make } from '../../sim/make';
import { planetOf } from '../../sim/planet';
import type { Age } from '../../sim/ages';
import type { MapConfig, Shape } from '../../sim/terrain';

export interface Recipe {
  name: string;
  note: string;
  make: Make;
  shape?: Shape;
  land?: number;
  nature?: '' | NatureKind;
  age?: Age;
  rules?: MapConfig['rules'];
}
export const RECIPES: Recipe[] = [
  {
    name: 'Steam and brass',
    note: 'Airships, counting engines, and coal smoke over all of it. Nobody ever tames lightning.',
    make: { coal: 3.5, oil: 0.1, iron: 2, copper: 2, wits: 1.3, start: 3 },
    age: { road: 'steam' },
    rules: { 'energy.fields': 3, 'energy.warming': 1.4 },
  },
  {
    name: NAME.sunAndGardens,
    note: 'Roofs of sun glass, towns full of trees, and very little to burn. People still manage to disagree.',
    make: { coal: 0.1, oil: 0, soil: 1.4, plants: 2, temper: 0.6, wits: 1.3, start: 3 },
    age: { road: 'green' },
    rules: { 'energy.sun': 2.5, 'energy.need': 0.7 },
  },
  {
    name: 'Castles for ever',
    note: 'It never stops being the time of knights. Dynasties, faiths and grudges have all the room they want.',
    make: { start: 3 },
    age: { until: 4, from: 3 },
  },
  {
    name: 'Heavy world',
    note: 'Everything weighs more. Nobody climbs.',
    make: { mass: 4, air: 2.5, day: 18, mountains: 0.6 },
  },
  {
    name: 'Long night',
    note: 'A day lasts a fortnight. So does the night.',
    make: { day: 330, tilt: 4, star: 1, moons: 3 },
  },
  {
    name: 'Red sun',
    note: 'Dim light, black leaves and a star with a temper.',
    make: { star: 0, shield: 0.5, year: 90, warmth: 6, moons: 0 },
    nature: 'wild',
  },
  { name: 'Tipped over', note: 'The poles are the warm part.', make: { tilt: 82, year: 700, rain: 1.4 } },
  {
    name: 'Drowned',
    note: 'The sea took the plains. Learn to sail.',
    make: { islands: 3, coast: 2.6, moons: 2 },
    shape: 'archipelago',
    land: 0.2,
  },
  {
    name: 'Dust',
    note: 'One long coast, salt, and not much else.',
    make: { rain: 0.35, desert: 2.6, salt: 4, rivers: 0.4, warmth: 7, soil: 0.5 },
    shape: 'pangaea',
    land: 0.6,
  },
  {
    name: 'No metal',
    note: 'Stone, wood and cleverness.',
    make: { copper: 0, iron: 0, gold: 0, silver: 0, stone: 3, wits: 1.6 },
  },
  {
    name: 'Drunk on mana',
    note: 'Cities leave the ground and the bill comes later.',
    make: { mana: 3, monsters: 2, heights: 4, gems: 4 },
    nature: 'magic',
  },
  {
    name: 'One valley',
    note: 'Everybody is a cousin. For now.',
    make: { spread: 0, peoples: 0.4, births: 1.5, temper: 1.6 },
  },
  {
    name: SAY.afterTheEnd,
    note: 'It already happened, before the first year. Mind the doors.',
    make: { ashes: 1.4, births: 1.2 },
  },
  {
    name: 'The end is always near',
    note: 'Quakes, plagues and fire, in turns.',
    make: { disasters: 3.5, plague: 3, volcanoes: 5, births: 1.8 },
  },
];
/** Settings nobody chose. Only a few move, or every world would be the same soup. */
export function surprise(): Make {
  const m: Make = {};
  const pool = [...DIAL_KEYS];
  for (let n = 6 + Math.floor(Math.random() * 7); n > 0; n--) {
    const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const [lo, hi, usual] = DIALS[k];
    const far = Math.random() < 0.5 ? lo : hi;
    const v = usual + (far - usual) * (0.25 + 0.6 * Math.random());
    m[k] =
      Number.isInteger(usual) &&
      hi - lo <= 11 &&
      hi <= 12 &&
      lo >= 0 &&
      ['moons', 'suns', 'star', 'thinkers', 'continents'].includes(k)
        ? Math.round(v)
        : +v.toPrecision(2);
  }
  return m;
}
/** What the numbers mean on the ground. Read off the same causes the simulation uses. */
export function meanings(c: MapConfig): string[] {
  if (!c.make) return [];
  const p = planetOf(c);
  const out: string[] = [];
  const mass = dial(c, 'mass');
  const breath = (dial(c, 'air') * dial(c, 'oxygen')) / 21;
  if (mass !== 1) {
    out.push(
      mass > 1
        ? 'Walls are low, roads are short and nobody carries much'
        : 'Mountains stand higher, and so do towers',
    );
  }
  if (breath < 0.45) out.push('There is hardly enough air for people. Most of the land will stay empty');
  else if (breath < 0.75) out.push('People breathe hard, and high valleys stay empty');
  else if (breath > 2.6) out.push('The air is almost too rich to breathe');
  if (p.slope < 0) out.push('The poles are warmer than the equator');
  else if (p.slope < 0.6) out.push('Warmth is spread evenly from pole to pole');
  if (p.warm > 0.2) out.push('The middle of the world is too hot for wheat');
  if (p.warm < -0.2) out.push('Ice covers much of the land');
  if (p.seasons > 1.6) out.push('Winters are long and summers are short of patience');
  if (p.seasons < 0.4) out.push('There are no seasons to speak of');
  if (p.years > 1.5) out.push(`One year there is ${p.years.toFixed(1)} of ours, so few people live to forty`);
  if (p.years < 0.7) out.push('Years pass quickly, and old people have seen a lot of them');
  if (p.fires > 0) out.push('Lightning can burn a whole country');
  if (p.storms > 0.4) out.push('Some years the sun reaches down and burns what it can');
  if (p.forge < 0.5) out.push('Fires burn too cool to melt iron');
  if (dial(c, 'copper') < 0.15 && dial(c, 'iron') < 0.15) {
    out.push('There is hardly any metal. Armies will fight with stone');
  }
  if (dial(c, 'coal') < 0.15) out.push('Without coal, engines will be a long time coming');
  if (dial(c, 'mounts') === 0) out.push('Nothing can be ridden, so everyone goes to war on foot');
  if (p.swing > 1) out.push('With no moon to steady it, the climate swings from age to age');
  return out;
}
