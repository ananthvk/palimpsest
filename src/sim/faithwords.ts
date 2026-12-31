// What a faith calls itself. Those who gather by a river call it one thing and those who kneel in rows call it another,
// so the word for the gathering comes from the place, the order and the temper of those who gather. What follows it is
// what they hold dearest: the god, the one who spoke first, or the town where it happened.
import type { Gathering } from './gatherings';
import { B } from './kinds';
import { wpick } from './rng';
import type { Religion, World } from './types';

/** What is known of a faith on the day it needs a name. */
export interface Newborn {
  cell: number;
  who: string;
  god: string;
  kind: Religion['kind'];
  /** How much it lives by ranks, by the sword and by patience, 0 to 1 each. */ hier: number;
  milit: number;
  toler: number;
}
type Word = [string, number];


/** The words for the gathering, each with how well it fits. */
function gatherings(w: World, f: Newborn): [Gathering, number][] {
  const m = w.m;
  const at = f.cell;
  const here = m.biome[at];
  const town = w.cities[w.city[at]];
  const alone = f.kind === 'philosophy';
  return [
    ['Church', 0.2 + 1.2 * f.hier],
    ['Throne', f.kind === 'one god' ? Math.max(0, f.hier - 0.4) * 1.6 : 0],
    ['Order', Math.max(0, f.hier - 0.3) * (0.5 + f.milit)],
    ['Law', f.hier * (1 - f.toler)],
    ['Shield', Math.max(0, f.milit - 0.35) * 1.6],
    ['Spear', Math.max(0, f.milit - 0.5) * 1.4],
    ['Fellowship', (1 - f.hier) * f.toler * 1.4],
    ['House', 0.3 + 0.5 * f.toler],
    ['Table', (1 - f.hier) * f.toler],
    ['Circle', (1 - f.hier) * (alone ? 1 : 0.5)],
    ['School', alone ? 1.6 : 0],
    ['Question', alone ? 0.7 * f.toler : 0],
    ['Balance', f.kind === 'two powers' ? 1.2 : 0],
    ['Family', f.kind === 'mother goddess' ? 1.5 : 0.1],
    ['Hearth', f.kind === 'mother goddess' ? 0.8 : m.temp[at] < 0.35 ? 0.6 : 0],
    ['Court', f.kind === 'many gods' ? 0.9 : 0],
    ['Breath', f.kind === 'world spirit' ? 1.2 : 0],
    ['Grove', m.trees[at] > 0.6 ? 0.9 : 0],
    ['Well', here === B.Desert || here === B.Steppe ? 1.2 : 0],
    ['Tent', here === B.Steppe || here === B.Savanna ? 0.7 : 0],
    ['Ford', m.flux[at] > 14 ? 0.7 : 0],
    ['Harbour', m.coast[at] && town ? 0.6 : 0],
    ['Stair', m.elev[at] > 0.45 ? 0.9 : 0],
    ['Lamp', m.temp[at] < 0.4 ? 0.6 : 0.15],
    ['Way', 0.5],
    ['Path', 0.4],
  ];
}
/** A name made of the gathering and what it holds dear. */
export function gatheringName(w: World, f: Newborn): string {
  const word = wpick(w, gatherings(w, f), q => q[1])![0];
  const town = w.cities[w.city[f.cell]];
  const dear: Word[] = [
    // A school of thought has a teacher, and mostly no god to be named after.
    [f.god, f.kind === 'philosophy' ? 0.15 : 1.2],
    [f.who, 0.4 + (f.kind === 'philosophy' ? 1.2 : 0.4 * f.milit)],
    [town && !town.dead ? town.name : f.god, 0.45],
  ];
  return `${word} of ${wpick(w, dear, q => q[1])![0]}`;
}
/** What those who leave a faith call theirs: the same, but pure, old, small, or theirs. */
export function splitName(w: World, f: Newborn, from: Religion, adj: string, land: string): string {
  const parent = from.name;
  const town = w.cities[w.city[f.cell]];
  const age = w.year - from.born;
  const all: Word[] = [
    [`Reformed ${parent}`, 0.5 + 0.6 * (1 - f.hier)],
    [`${adj} ${parent}`, 1],
    [`Old ${parent}`, age > 200 ? 0.9 : 0],
    [`True ${parent}`, 0.9 * (1 - f.toler)],
    [`Free ${parent}`, 0.9 * f.toler * (1 - f.hier)],
    [`Armed ${parent}`, Math.max(0, f.milit - 0.5) * 1.5],
    [`${parent} of ${land}`, 0.6],
    [`${parent} of ${town?.name}`, town && !town.dead ? 0.7 : 0],
  ];
  // Two names in front of a faith, or two places behind it, is one too many.
  const plain = parent.includes(' of ') ? all.filter(([s]) => !s.startsWith(`${parent} of`)) : all;
  const marked = /^(Reformed|Old|True|Free|Armed) /.test(parent);
  return marked ? gatheringName(w, f) : wpick(w, plain, q => q[1])![0];
}
