// What a game is made of: where it is played, what is played with, what one has to do, how many play, and the one rule that
// strangers never believe. A people puts these together from the land it lives on and the way it is. Add a line to a table
// and the world can come upon it.
import { B } from '../kinds';
import type { Concept } from '../language';
import { TK, has } from '../tech';
import type { Culture, World } from '../types';

export type GroundKey = 'field' | 'hill' | 'ice' | 'sand' | 'water' | 'streets' | 'forest' | 'saddle' | 'court' | 'screen' | 'sky';
export type ThingKey = 'ball' | 'stone' | 'hoop' | 'spear' | 'sack' | 'torch' | 'head' | 'boat' | 'none' | 'light';
export type AimKey = 'carry' | 'topple' | 'first' | 'stand' | 'aloft' | 'far' | 'hold' | 'find';

interface Ground {
  /** Comes after "is played". */ name: string;
  word: Concept;
  /** How near at hand it is for this people, 0 and up. */ fit: (w: World, c: Culture) => number;
  things: ThingKey[];
}
const at = (w: World, c: Culture, k: number) => has(w.k0[c.home], w.k1[c.home], k);
const biome = (w: World, c: Culture) => w.m.biome[c.home];
export const GROUNDS: Record<GroundKey, Ground> = {
  field: {
    name: 'on an open field',
    word: 'grain',
    fit: (w, c) => 0.2 + 0.6 * w.m.fert[c.home],
    things: ['ball', 'stone', 'hoop', 'spear', 'head', 'none', 'sack'],
  },
  hill: {
    name: 'on a hillside',
    word: 'hill',
    fit: (w, c) => (w.m.elev[c.home] > 0.5 ? 1.4 : 0.1),
    things: ['stone', 'sack', 'none', 'hoop', 'torch'],
  },
  ice: {
    name: 'on ice',
    word: 'winter',
    fit: (w, c) => (w.m.temp[c.home] < 0.33 ? 2 : 0),
    things: ['stone', 'ball', 'none', 'sack'],
  },
  sand: {
    name: 'on sand, at noon',
    word: 'sun',
    fit: (w, c) => (biome(w, c) === B.Desert || biome(w, c) === B.Steppe ? 1.5 : 0),
    things: ['stone', 'spear', 'none', 'hoop'],
  },
  water: {
    name: 'in water up to the chest',
    word: 'water',
    fit: (w, c) => (w.m.coast[c.home] || w.m.flux[c.home] > 40 ? 0.8 + c.tr[5] : 0),
    things: ['ball', 'boat', 'boat', 'torch', 'none'],
  },
  streets: {
    name: 'through the streets of a town',
    word: 'market',
    fit: (w, c) => (at(w, c, TK.masonry) ? 0.9 : 0),
    things: ['ball', 'torch', 'sack', 'none', 'head'],
  },
  forest: {
    name: 'in the woods',
    word: 'forest',
    fit: (w, c) => (w.m.trees[c.home] > 0.5 ? 1.1 : 0),
    things: ['torch', 'spear', 'none', 'head'],
  },
  saddle: {
    name: 'in the saddle',
    word: 'horse',
    fit: (w, c) => (at(w, c, TK.riding) ? 1.1 : 0),
    things: ['ball', 'sack', 'spear', 'hoop', 'none'],
  },
  court: {
    name: 'in a walled yard',
    word: 'stone',
    fit: (w, c) => (at(w, c, TK.masonry) ? 0.6 + 0.6 * c.tr[3] : 0),
    things: ['ball', 'hoop', 'none'],
  },
  screen: {
    name: 'on a machine, in the dark, sitting down',
    word: 'star',
    fit: (w, c) => (at(w, c, TK.computers) ? 1.6 : 0),
    things: ['light'],
  },
  sky: {
    name: 'where nothing has any weight',
    word: 'moon',
    fit: (w, c) => (at(w, c, TK.orbit) ? 1.3 : 0),
    things: ['ball', 'hoop'],
  },
};
interface Thing {
  name: string;
  word: Concept;
  aims: AimKey[];
}
export const THINGS: Record<ThingKey, Thing> = {
  ball: { name: 'a ball of hide', word: 'moon', aims: ['carry', 'aloft', 'topple', 'far'] },
  stone: { name: 'a smooth stone', word: 'stone', aims: ['far', 'topple', 'carry'] },
  hoop: { name: 'a rolling hoop', word: 'sun', aims: ['first', 'topple', 'aloft'] },
  spear: { name: 'a blunt spear', word: 'oak', aims: ['far', 'topple', 'stand'] },
  sack: { name: 'a sack of grain', word: 'grain', aims: ['carry', 'hold', 'stand'] },
  torch: { name: 'a burning torch', word: 'fire', aims: ['first', 'carry', 'find'] },
  head: { name: 'a carved wooden head', word: 'king', aims: ['carry', 'find', 'hold'] },
  boat: { name: 'a narrow boat', word: 'river', aims: ['first', 'stand', 'topple'] },
  none: { name: 'nothing but themselves', word: 'eagle', aims: ['first', 'stand', 'hold', 'find'] },
  light: { name: 'small coloured lights', word: 'star', aims: ['stand', 'hold', 'first'] },
};
interface Aim {
  /** Comes after "who", as in "wins who ...", with THING for what is played with. */ wins: string;
  word: Concept;
  /** Two sides, or each alone. */ sides: boolean;
}
export const AIMS: Record<AimKey, Aim> = {
  carry: { wins: 'gets THING over the other side’s line', word: 'war', sides: true },
  topple: { wins: 'knocks down the other side’s post with THING', word: 'fort', sides: true },
  first: { wins: 'is home first, with THING,', word: 'wind', sides: false },
  stand: { wins: 'is the last one up, with THING,', word: 'oak', sides: false },
  aloft: { wins: 'does not let THING touch the ground', word: 'eagle', sides: true },
  far: { wins: 'sends THING furthest', word: 'star', sides: false },
  hold: { wins: 'holds the middle at sundown, with THING,', word: 'temple', sides: true },
  find: { wins: 'brings back what was hidden, with THING,', word: 'moon', sides: false },
};
interface Odd {
  s: string;
  fit: (w: World, c: Culture) => number;
}
/** The rule that strangers never believe. Each comes from the way a people is. */
export const ODD: Odd[] = [
  { s: 'Hands may not be used', fit: (_, c) => c.tr[3] },
  { s: 'Nobody may speak from the first throw to the last', fit: (_, c) => c.tr[1] },
  { s: 'The losers cook for the winners, and the winners have to say something nice about it', fit: (_, c) => c.tr[2] },
  { s: 'There is no rule about hitting', fit: (_, c) => 1.3 * c.tr[0] },
  { s: 'Both sides change places at noon, and so do the crowds', fit: (_, c) => c.tr[3] },
  { s: 'Whoever falls is out until one of the other side pulls them up', fit: (_, c) => 1 - c.tr[0] },
  { s: 'The oldest player of each side cannot be touched, and makes use of it', fit: (_, c) => 0.5 + 0.5 * c.tr[3] },
  { s: 'What a stranger does counts double', fit: (_, c) => 1.2 * c.tr[2] },
  { s: 'Every winner is asked to give the prize away, and is watched while deciding', fit: (_, c) => c.tr[1] },
  { s: 'The rules are changed a little every year, and the committee does not say how', fit: (_, c) => 1.2 * c.tr[4] },
  { s: 'It begins again from nothing if it rains', fit: () => 0.5 },
  { s: 'The judge is chosen by the side that lost last time', fit: () => 0.6 },
  { s: 'Nobody keeps count aloud. Everybody keeps count', fit: () => 0.5 },
  { s: 'A quarrel older than a year may be settled on the field, and is then over', fit: (_, c) => 0.4 + c.tr[0] * 0.6 },
  { s: 'Anybody with the gift has to play with one hand tied', fit: (w, c) => (w.magic && w.m.mana ? 0.8 + c.tr[3] * 0.5 : 0) },
  { s: 'The first point belongs to the dead and is not counted', fit: (w, c) => (w.cfg.nature ? 0.4 + c.tr[1] * 0.6 : 0.2) },
];
