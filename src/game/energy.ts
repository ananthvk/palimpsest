// What the pages about energy, food and hunger show, read off the world.
import { PAGE } from '../words/pages';
import { P } from '../sim/core';
import { SOURCES, matter } from '../sim/energy/choices';
import { TECHS, TK } from '../sim/tech';
import { growth } from '../sim/energy/web';
import { KEEPING, rotting } from '../sim/food/keeping';
import { R } from '../sim/kinds';
import { goodName } from '../sim/seams';
import type { World } from '../sim/types';

export interface EnergyD {
  names: string[];
  /** Year, need, then the sources. */ log: number[][];
  now: number[];
  need: number;
  /** Fields that are still being dug, and those that are empty. */ fields: {
    name: string;
    open: number;
    spent: number;
    left: number;
  }[];
  wood: number;
  heat: number;
  dark: string[];
}
export function energyPage(w: World): EnergyD | null {
  const e = w.energy;
  if (!e) return null;
  const { mana } = w.m;
  let wood = 0;
  let trees = 0.001;
  for (const i of w.m.landCells) {
    wood += e.wood[i] * w.m.trees[i];
    trees += w.m.trees[i];
  }
  return {
    names: [
      'Wood and brush',
      'Streams and mills',
      nice(w, R.Coal),
      nice(w, R.Oil),
      'Sun and wind',
      matter(w) ? 'Atoms' : TECHS[TK.fusion].name,
      mana ? 'Mana' : '',
      e.by[7] ? 'Rubbish and its gas' : '',
    ],
    log: e.log,
    now: SOURCES.map((_, k) => (e.need ? e.by[k] / e.need : 0)),
    need: e.need,
    fields: [R.Coal, R.Oil].map(r => {
      const open = w.m.landCells.filter(i => w.res[i] === r);
      return {
        name: nice(w, r),
        open: open.length,
        spent: w.seams?.spent.filter(q => q.r === r).length ?? 0,
        left: open.length ? open.reduce((s, i) => s + e.left[i], 0) / open.length : 0,
      };
    }),
    wood: wood / trees,
    heat: e.heat,
    dark: w.alive
      .map(q => w.pol[q])
      .filter(p => (p.dim ?? 0) > 0.2)
      .map(P),
  };
}
const nice = (w: World, r: R) => {
  const s = goodName(w, r);
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export interface WebD {
  sun: number;
  water: number;
  /** Plants, grazers and hunters against what untouched land would have. */ bars: [string, number][];
  says: string;
  wood: number;
  field: string;
}
export function webAt(w: World, i: number): WebD | null {
  const q = w.web;
  if (!q || !w.m.land[i]) return null;
  const e = w.energy;
  const r = w.res[i];
  return {
    sun: w.m.temp[i],
    water: w.m.moist[i],
    bars: [
      ['What the sun grows', growth(w, i)],
      ['Wild plants left', q.green[i]],
      ['Grazers', q.herds[i]],
      ['Hunters', q.hunters[i]],
      ...(e ? [[PAGE.woodsLeft, e.wood[i]] as [string, number]] : []),
    ],
    says:
      q.herds[i] < 0.15
        ? 'Hardly anything with legs is left here. People ate it, or ploughed what it ate'
        : q.hunters[i] < 0.2
          ? 'There is game, and nothing left that hunts it but people'
          : 'There is enough to eat for everybody, including those who eat each other',
    wood: e?.wood[i] ?? 1,
    field:
      e && (r === R.Coal || r === R.Oil)
        ? `About ${Math.max(1, Math.round(e.left[i] * 100))}% of the ${goodName(w, r)} here is still in the ground`
        : '',
  };
}
export interface LarderD {
  /** Days until half of a load is gone. */ half: number;
  ways: { name: string; says: string; y: number }[];
  people: string;
}
/** How a town keeps its food. */
export function larderOf(w: World, id: number): LarderD | null {
  const c = w.cities[id];
  if (!c || c.dead) return null;
  const cu = w.cultures[w.cul[c.cell]];
  return {
    half: 0.693 / Math.max(0.0001, rotting(w, c.cell)),
    ways: Object.entries(cu.keeps ?? {})
      .map(([k, y]) => ({ name: KEEPING[k].name, says: KEEPING[k].says, y }))
      .sort((a, b) => a.y - b.y),
    people: cu.name,
  };
}
export interface HearthD {
  short: number;
  from: string;
  bought: number;
  craves: string;
  hungry: string[];
}
/** What a realm burns, what it lacks, and how its armies eat. */
export function hearthOf(w: World, id: number): HearthD | null {
  const p = w.pol[id];
  if (!p || p.died) return null;
  const h = p.hearth;
  return {
    short: h?.short ?? 0,
    from: h?.from && h.bought > 0.05 && w.pol[h.from] ? P(w.pol[h.from]) : '',
    bought: h?.bought ?? 0,
    craves:
      p.craves && w.pol[p.craves.from]
        ? `What it lacks most is ${goodName(w, p.craves.good)}, and ${P(w.pol[p.craves.from])} has it`
        : '',
    hungry: (w.lines ?? [])
      .filter(l => l.pol === id)
      .map(
        l =>
          `Against ${P(w.pol[l.against])}: ${l.cut ? 'the wagons were burned this year' : l.fed > 0.85 ? 'the soldiers eat well' : l.fed > 0.5 ? 'there is bread, most days' : 'the soldiers are hungry'}`,
      ),
  };
}
