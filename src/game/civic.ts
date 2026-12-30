// What a town's page says about daily life in it, and what a realm's page says about how it fights.
import { P, V } from '../sim/core';
import { FORT_NAME } from '../sim/forts';
import { WHY, refuses } from '../sim/banners';
import { WAYS } from '../sim/tactics';
import { BUILDINGS, type BuildingKey } from '../sim/town/buildings';
import { whyBuilt } from '../sim/town/whys';
import type { World } from '../sim/types';

export interface CivicD {
  bars: [string, number][];
  /** What holds it back, in words. */ lack: string;
  /** Grain put by. */ grain: string;
  crime: string;
  built: { name: string; why: string; y: number }[];
  mega: string;
}
const LACK = {
  '': 'It has enough of everything, for a town of its size',
  food: 'It would be larger if there were more bread within a cart’s journey',
  water: 'It would be larger if there were more water. The wells are guarded in August',
  fuel: 'It would be larger if there were more to burn. The nearest woods are a day away and thin',
};
export function civicOf(w: World, id: number): CivicD | null {
  const c = w.cities[id];
  const s = c?.civic;
  if (!s) return null;
  const mega = w.megas?.find(m => m.cities.includes(id));
  return {
    bars: [
      ['Bread', s.food / 2],
      ['Water', s.water / 2],
      ['Fuel', s.fuel / 2],
      ['Crime', s.crime],
    ],
    lack: LACK[s.lack],
    grain:
      s.grain > 0.2
        ? `There is grain put by for ${Math.max(1, Math.round(s.grain * 12))} months`
        : s.built.granary
          ? 'The granary is nearly empty'
          : 'Nothing is put by for a bad year',
    crime:
      s.crime > 0.7
        ? 'Nobody goes out alone after dark'
        : s.crime > 0.45
          ? 'Count your change, and lock the door'
          : s.crime > 0.2
            ? 'It is about as honest as anywhere'
            : 'People leave their doors open, and mention it to visitors',
    built: Object.entries(s.built)
      .map(([k, y]) => ({ name: BUILDINGS[k].name, why: whyBuilt(c, k as BuildingKey), y }))
      .sort((a, b) => a.y - b.y),
    mega: mega
      ? `It has grown together with ${mega.cities
          .filter(x => x !== id)
          .slice(0, 4)
          .map(x => V(w.cities[x]))
          .join(', ')}. People call the whole of it ${mega.name}`
      : '',
  };
}
export interface ArmyD {
  ways: { name: string; what: string; how: string }[];
  forts: { name: string; kind: string; y: number; cell: number }[];
  flag: string;
  decree: string;
}
export function armyOf(w: World, id: number): ArmyD | null {
  const p = w.pol[id];
  if (!p) return null;
  return {
    ways: (p.ways ?? []).map(x => ({
      name: x.name.charAt(0).toUpperCase() + x.name.slice(1),
      what: WAYS[x.k].what,
      how: `${x.from && w.pol[x.from] ? `Learned from ${P(w.pol[x.from])} in year ${x.y}` : `First tried by ${x.by} in year ${x.y}`}${x.used > 9 ? `, and used in ${x.used} battles since` : ''}`,
    })),
    forts: (w.forts ?? [])
      .filter(f => !f.gone && f.own === id)
      .map(f => ({ name: f.name, kind: FORT_NAME[f.kind].toLowerCase(), y: f.y, cell: f.cell })),
    flag: p.flag
      ? `It has had a banner since year ${p.flag.y}, because ${WHY[p.flag.why]}`
      : refuses(w, p)
        ? 'It has no banner and does not want one. Its people think that painting a thing on a cloth is no way to belong together'
        : 'It has no banner. Nobody has needed one yet',
    decree:
      p.one && !p.died
        ? (p.one.kind === 'faith'
            ? `Only one faith is allowed, by order of ${p.one.by}, since year ${p.one.y}`
            : `Everyone is to be one people, by order of ${p.one.by}, since year ${p.one.y}`) +
          (p.one.left > 1 ? `. About ${Math.round(p.one.left)} thousand people have left because of it` : '')
        : '',
  };
}
