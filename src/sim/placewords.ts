// What the founders of a town see around them, as words their language has. A name is made of two such words: the thing
// that is there, and what is remarkable about it. Everything here is read off the land, the realm and the neighbours.
import { B, R } from './kinds';
import type { Concept } from './language';
import type { World } from './types';

/** A word and how loudly the place says it. */
type Said = [Concept, number];
const heard = (said: Said[]): Concept[] => {
  const out: Concept[] = [];
  // A louder word goes in more often, so that a plain pick is a weighted one.
  for (const [word, loud] of said) for (let k = 0; k < Math.round(loud * 4); k++) out.push(word);
  return out;
};
const goods: Partial<Record<R, Concept>> = {
  [R.Salt]: 'salt',
  [R.Gold]: 'gold',
  [R.Iron]: 'iron',
  [R.Horses]: 'horse',
  [R.Marble]: 'stone',
};

/** The things that are there: a river, a forest, a ford, or only a fold in the ground. */
export function thingsAt(w: World, i: number): Concept[] {
  const m = w.m;
  const here = m.biome[i];
  const stuff = goods[w.res[i] as R];
  const said: Said[] = [
    ['river', m.flux[i] > 14 ? 1 : m.flux[i] > 4 ? 0.3 : 0],
    ['bridge', m.flux[i] > 14 ? 0.5 : 0],
    ['water', m.flux[i] > 14 || here === B.Marsh ? 0.5 : here === B.Desert ? 1 : 0],
    ['sea', m.coast[i] ? 1 : 0],
    ['island', m.coast[i] && m.massSize[m.mass[i]] < 40 ? 1.5 : 0],
    ['forest', Math.max(0, m.trees[i] - 0.3) * 1.3],
    ['oak', here === B.Forest ? 0.6 : 0],
    ['hill', m.elev[i] > 0.35 ? 1 : 0],
    ['stone', m.rough[i] > 3 ? 1 : m.elev[i] > 0.35 ? 0.5 : 0],
    ['valley', m.elev[i] < 0.35 && m.flux[i] > 2 ? 0.7 : 0.1],
    ['marsh', here === B.Marsh ? 1.5 : 0],
    ['reed', here === B.Marsh ? 1 : m.flux[i] > 14 && m.elev[i] < 0.25 ? 0.4 : 0],
    ['ford', m.flux[i] > 5 && m.flux[i] <= 14 ? 0.8 : 0],
    ['cliff', m.coast[i] && m.rough[i] > 2.7 ? 0.8 : m.rough[i] > 3.8 ? 0.6 : 0],
    ['clay', m.fert[i] > 0.6 && m.trees[i] < 0.2 ? 0.4 : 0],
    ['palm', m.temp[i] > 0.75 && (here === B.Desert || m.coast[i]) ? 0.6 : 0],
    ['thorn', here === B.Savanna || here === B.Mediterranean ? 0.5 : 0],
    ['grain', m.fert[i] > 0.6 ? 0.7 : 0],
    ['market', w.dev[i] > 0.4 ? 0.6 : 0],
    ['fort', w.pol[w.own[i]]?.wars ? 1.5 : 0.15],
  ];
  if (stuff) said.push([stuff, 1.5]);
  const all = heard(said);
  return all.length ? all : ['valley', 'fort'];
}

/** What is remarkable about them: their colour, their age, whose they are, and who howls there at night. */
export function marksOf(w: World, i: number): Concept[] {
  const m = w.m;
  const here = m.biome[i];
  const cold = Math.max(0, 0.4 - m.temp[i]);
  const dry = m.moist[i] < 0.25;
  const p = w.pol[w.own[i]];
  const faith = w.religions[w.rel[i]];
  const old = w.cities.some(c => c?.dead && Math.abs(m.sx[c.cell] - m.sx[i]) < 4 && Math.abs(m.sy[c.cell] - m.sy[i]) < 4);
  return heard([
    // The first town of a people has nothing to be newer than.
    ['new', w.cities.some(c => c && !c.dead && c.cul === w.cul[i]) ? 0.7 : 0],
    ['old', old ? 2 : 0],
    ['great', m.flux[i] > 25 || m.elev[i] > 0.6 ? 0.8 : 0.1],
    ['white', cold * 2 + (w.res[i] === R.Salt || w.res[i] === R.Marble ? 1 : 0) + (m.elev[i] > 0.6 ? 0.6 : 0)],
    ['winter', cold * 2],
    ['red', here === B.Savanna || here === B.Desert ? 0.8 : w.res[i] === R.Iron || w.res[i] === R.Copper ? 1 : 0],
    ['black', m.fert[i] > 0.85 || m.trees[i] > 0.85 || w.res[i] === R.Coal ? 0.7 : 0],
    ['gold', here === B.Steppe || w.res[i] === R.Gold ? 0.6 : 0],
    ['sun', m.temp[i] > 0.7 && dry ? 0.9 : 0],
    ['star', dry && m.trees[i] < 0.1 ? 0.5 : 0],
    ['moon', m.coast[i] || here === B.Marsh ? 0.4 : 0],
    ['wind', m.coast[i] || here === B.Steppe || here === B.Tundra ? 0.6 : 0],
    ['wolf', here === B.Taiga || here === B.Forest || here === B.Steppe || here === B.Tundra ? 0.5 : 0],
    ['eagle', m.elev[i] > 0.45 || m.rough[i] > 3.6 ? 0.8 : 0],
    ['horse', m.graze[i] > 0.7 ? 0.4 : 0],
    ['bear', here === B.Taiga || (here === B.Forest && m.elev[i] > 0.3) ? 0.5 : 0],
    ['deer', here === B.Forest || here === B.Taiga ? 0.4 : 0],
    ['fox', here === B.Grass || here === B.Tundra || here === B.Mediterranean ? 0.3 : 0],
    ['crane', here === B.Marsh || m.flux[i] > 14 ? 0.5 : 0],
    ['ox', here === B.Grass || here === B.Savanna ? 0.4 : 0],
    ['cloud', m.elev[i] > 0.5 || m.moist[i] > 0.85 ? 0.5 : 0],
    ['thunder', m.temp[i] > 0.7 && m.moist[i] > 0.6 ? 0.5 : 0],
    ['fire', m.fault[i] > 0.75 ? 0.8 : 0],
    ['war', p?.wars ? 1 : 0],
    ['king', p && !p.died ? (p.cells > 60 ? 0.6 : 0.2) : 0],
    ['god', faith && faith.zeal > 0.6 ? 0.8 : 0.1],
    ['mother', faith?.folk ? 0.4 : 0.05],
  ]);
}
