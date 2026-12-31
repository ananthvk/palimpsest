// What the pages say about rich and poor: how far apart they live in a town and why, who has banded together, and the times
// a whole realm stood still.
import { P, V, upper } from '../sim/core';
import { gapOf, type Band } from '../sim/classes';
import { job } from '../sim/classes/jobs';
import { wayOf } from '../sim/economy';
import { manner } from '../sim/nobles';
import type { City, World } from '../sim/types';

export interface BandD {
  name: string;
  they: string;
  town: string;
  y: number;
  head: string;
  strong: number;
  won: number;
  lost: number;
  dead: number;
  out?: string;
  log: [number, string][];
  end?: string;
}
export interface TownClassesD {
  gap: number;
  says: string;
  why: string[];
  band?: BandD;
  gone: BandD[];
}
export interface ClassesD {
  /** The towns where they live furthest apart, and closest together. */ far: { town: string; gap: number }[];
  near: { town: string; gap: number }[];
  bands: BandD[];
  still: string[];
}
const SAYS = [
  'Everybody here owns about as much as the neighbours, and knows what the neighbours own',
  'Some have two rooms and some have ten. They still greet each other',
  'There is a good street and there are the others',
  'The rich have walls round their gardens, and the poor know the walls well',
  'A few own nearly everything here, down to the beds that the others sleep in',
];
const gapSays = (g: number) => SAYS[Math.min(4, Math.floor(g * 6))];
const LAND = {
  kin: 'The land belongs to families, and nobody can sell it',
  chiefs: 'The chiefs have the best land',
  crown: 'The land is the crown’s',
  farmers: 'Those who work the land own it, and pay a share',
  lords: 'The land is the lords’, and so are most of the people on it',
  owners: 'Land is bought and sold, and most of it has been bought',
  companies: 'What there is to own is owned by companies',
  state: 'The state owns it, and those who know somebody in the state',
  machines: 'Machines do the work, and everybody draws a share',
};
function bandD(c: City, b: Band, end?: string): BandD {
  return {
    name: upper(b.name),
    they: job(b.job).they,
    town: V(c),
    y: b.y,
    head: `${b.head.name}, ${manner(b.head)}`,
    strong: b.strong,
    won: b.won,
    lost: b.lost,
    dead: b.dead,
    out: b.out?.ask,
    log: b.log,
    end,
  };
}
export function townClasses(w: World, id: number): TownClassesD | null {
  const c = w.cities[id];
  if (!c || c.dead || !w.classes) return null;
  const p = w.own[c.cell] ? w.pol[w.own[c.cell]] : null;
  const why = p?.econ ? [LAND[wayOf(p).land]] : [];
  if (c.trade > 14) why.push('The market is large, and some are better at it than others');
  if (w.plag[c.cell] > 0.1) why.push('So many have died that those who are left can name their price');
  if (c.band && c.band.strong > 0.4) why.push(`${upper(c.band.name)} see to it that it does not get worse`);
  return {
    gap: gapOf(c),
    says: gapSays(gapOf(c)),
    why,
    band: c.band && bandD(c, c.band),
    gone: w.classes.gone.filter(g => g.city === id).slice(-3).reverse().map(g => bandD(c, g.band, `${g.how}, in ${g.y}`)),
  };
}
const stood = (w: World, q: NonNullable<World['classes']>['still'][number]) =>
  `${q.y}: ${P(w.pol[q.pol])} stood still, with ${q.towns.slice(0, 4).map(k => V(w.cities[k])).join(', ')}${q.towns.length > 4 ? ` and ${q.towns.length - 4} more` : ''}. They wanted ${q.ask}. ${q.won ? 'They got it' : 'They did not get it'}`;
export function realmClasses(w: World, id: number): { bands: BandD[]; still: string[] } | null {
  if (!w.classes) return null;
  const bands = w.cities.filter(c => c && !c.dead && c.band && w.own[c.cell] === id).sort((a, b) => b.band!.strong - a.band!.strong || a.id - b.id);
  const still = w.classes.still.filter(q => q.pol === id).reverse().map(q => stood(w, q));
  return bands.length || still.length ? { bands: bands.slice(0, 6).map(c => bandD(c, c.band!)), still } : null;
}
export function classesPage(w: World): ClassesD {
  const towns = w.cities.filter(c => c && !c.dead && c.pop > 4).sort((a, b) => gapOf(b) - gapOf(a) || a.id - b.id);
  const line = (c: City) => ({ town: V(c), gap: gapOf(c) });
  return {
    far: towns.slice(0, 6).map(line),
    near: towns.slice(-6).reverse().map(line),
    bands: towns
      .filter(c => c.band)
      .sort((a, b) => +!!b.band!.out - +!!a.band!.out || b.band!.strong - a.band!.strong || a.id - b.id)
      .slice(0, 14)
      .map(c => bandD(c, c.band!)),
    still: (w.classes?.still ?? []).slice(-12).reverse().map(q => stood(w, q)),
  };
}
