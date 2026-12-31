// What people do all day in a town, by what grows, swims and lies in the ground around it and by what its people know.
// Anybody who needs somebody ordinary asks here: a painter, a court, a storyteller. A new trade is one more line.
import { know } from './core';
import { R } from './kinds';
import { pick } from './rng';
import { TK } from './tech';
import type { City, World } from './types';

/** Kinds of country by number, as in BIOMES. */
export const enum B {
  Ice = 2,
  Tundra,
  Taiga,
  Woods,
  Grass,
  Steppe,
  Desert,
  Savanna,
  Rain,
  Hills,
  Marsh,
  Dry,
}
/** What is true of a town, as far as a painter would see it. */
export interface Sight {
  sea: boolean;
  river: boolean;
  cold: boolean;
  hot: boolean;
  dry: boolean;
  wet: boolean;
  large: boolean;
  hungry: boolean;
  near: Set<number>;
  biome: number;
  can: (t: number) => boolean;
}
export function look(w: World, c: City): Sight {
  const { m } = w;
  const i = c.cell;
  const near = new Set<number>([w.res[i]]);
  for (let d = 0; d < 8; d++) if (m.nb[i * 8 + d] >= 0) near.add(w.res[m.nb[i * 8 + d]]);
  return {
    sea: !!m.coast[i],
    river: m.flux[i] > 14,
    cold: m.temp[i] < 0.36,
    hot: m.temp[i] > 0.66,
    dry: m.moist[i] < 0.28,
    wet: m.moist[i] > 0.58,
    large: c.pop > 60,
    hungry: w.pop[i] > w.cap[i] * 1.05,
    near,
    biome: m.biome[i],
    can: t => know(w, i, t),
  };
}
export type Rule<X> = [what: X, when?: (s: Sight) => boolean];
/** All that fits what is there. */
export const open = <X>(all: Rule<X>[], s: Sight): X[] => all.filter(([, when]) => !when || when(s)).map(([x]) => x);

/** Somebody at work: one, several, what they do, and what is in their hands. */
export type Worker = [one: string, many: string, does: string, thing: string];
export const WORKERS: Rule<Worker>[] = [
  [['baker', 'bakers', 'kneading', 'dough']],
  [['midwife', 'midwives', 'washing', 'linen']],
  [['potter', 'potters', 'turning', 'a bowl'], s => s.can(TK.pottery)],
  [['weaver', 'weavers', 'counting', 'threads']],
  [['fisherman', 'fishermen', 'mending', 'a net'], s => s.sea || s.near.has(R.Fish)],
  [['ferryman', 'ferrymen', 'waiting for', 'passengers'], s => s.river],
  [['washerwoman', 'washerwomen', 'beating', 'shirts'], s => s.river],
  [['salt boiler', 'salt boilers', 'raking', 'the pans'], s => s.near.has(R.Salt)],
  [['miner', 'miners', 'sharing', 'a lamp'], s => s.near.has(R.Iron) || s.near.has(R.Coal) || s.near.has(R.Copper)],
  [['goldsmith', 'goldsmiths', 'weighing', 'dust'], s => s.near.has(R.Gold) || s.near.has(R.Silver)],
  [['stonecutter', 'stonecutters', 'studying', 'a block'], s => s.near.has(R.Marble) || s.biome === B.Hills],
  [['dyer', 'dyers', 'wringing', 'red cloth'], s => s.near.has(R.Dyes)],
  [['trapper', 'trappers', 'stretching', 'a skin'], s => s.near.has(R.Furs) || s.biome === B.Taiga],
  [['vintner', 'vintners', 'tasting', 'too much'], s => s.near.has(R.Wine)],
  [['groom', 'grooms', 'leading', 'a nervous horse'], s => s.near.has(R.Horses)],
  [['smith', 'smiths', 'watching', 'the coals'], s => s.can(TK.bronze)],
  [['shepherd', 'shepherds', 'looking for', 'one sheep'], s => s.can(TK.herding) && !s.wet],
  [['woodcutter', 'woodcutters', 'carrying', 'half a tree'], s => s.biome === B.Woods || s.biome === B.Taiga || s.biome === B.Rain],
  [['well digger', 'well diggers', 'listening for', 'water'], s => s.dry],
  [['eel catcher', 'eel catchers', 'emptying', 'baskets'], s => s.biome === B.Marsh],
  [['clerk', 'clerks', 'copying', 'a list'], s => s.can(TK.writing)],
  [['tax collector', 'tax collectors', 'counting', 'coins'], s => s.can(TK.coinage)],
  [['mason', 'masons', 'arguing over', 'a plan'], s => s.can(TK.masonry) && s.large],
  [['printer', 'printers', 'looking for', 'a letter'], s => s.can(TK.printing)],
  [['stoker', 'stokers', 'feeding', 'the boiler'], s => s.can(TK.steam)],
  [['clock maker', 'clock makers', 'opening', 'a case'], s => s.can(TK.compass) && s.large],
  [['telephonist', 'telephonists', 'joining', 'two strangers'], s => s.can(TK.electric)],
];
/** Somebody ordinary of this town, such as "a salt boiler". */
export function somebody(w: World, c: City): string {
  const all = open(WORKERS, look(w, c));
  return a(pick(w, all)[0]);
}
export const a = (x: string) => `${/^[aeiou]/.test(x) ? 'an' : 'a'} ${x}`;
