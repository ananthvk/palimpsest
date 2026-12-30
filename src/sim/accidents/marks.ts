// Places that magic has spoiled for good, or at least for longer than anybody who saw it lives. What kind of place it is
// follows from what the art can do: whoever moves rain can freeze a town, whoever wakes clay can lose one to it.
import { abandon } from '../soil';
import { V, ev, know } from '../core';
import { chance } from '../rng';
import { TK } from '../tech';
import type { Art } from '../magic';
import type { ActKey } from '../magic/parts';
import type { City, World } from '../types';

export interface Mark {
  id: number;
  /** What was being done there. */ act: ActKey;
  art: number;
  cell: number;
  y: number;
  town: string;
  /** The town, while it is still one. */ city: number;
  /** The year it wore off, once it has. */ over?: number;
}
interface Spoiled {
  name: string;
  /** The share of the people it takes, and what the fields still give. */ takes: number;
  gives: number;
  /** Chance a year that it wears off. */ fades: number;
  says: (town: string, art: string) => string;
  now: string;
  end: (town: string) => string;
}
export const SPOILED: Record<ActKey, Spoiled> = {
  weather: {
    name: 'ice',
    takes: 0.95,
    gives: 0.02,
    fades: 0.002,
    says: (t, a) =>
      `The masters of ${a} pull too much warmth out of the sky over ${t}, in the middle of harvest. By evening the whole town is ice, and so is everybody in it`,
    now: 'The whole town is ice. In summer the streets shine, and it does not melt',
    end: t =>
      `The ice over ${t} begins to drip. What comes out of it is buried properly, some centuries late`,
  },
  fire: {
    name: 'glass',
    takes: 0.7,
    gives: 0.05,
    fades: 0.003,
    says: (t, a) =>
      `A lesson in ${a} at ${t} goes one word too far. When the smoke is gone the streets, the wells and the hill behind them are green glass`,
    now: 'Streets and hill are one sheet of green glass. It rings when it rains',
    end: t => `Enough dust lies on the glass at ${t} for thistles. Then for goats`,
  },
  mind: {
    name: 'silence',
    takes: 0.5,
    gives: 0.4,
    fades: 0.012,
    says: (t, a) =>
      `Somebody tries ${a} on all of ${t} at once, to end a quarrel. It ends. Nobody there wants anything any more, including dinner`,
    now: 'Nobody there wants anything. Visitors are advised to leave before they stop wanting to',
    end: t =>
      `A child in ${t} shouts that it is hungry. People come out of their doors to look at it, and some of them cry`,
  },
  heal: {
    name: 'no endings',
    takes: 0.1,
    gives: 0.5,
    fades: 0.01,
    says: (t, a) =>
      `The healers of ${t} do ${a} with everybody holding hands, and it works. Nobody there falls ill, grows old or is born`,
    now: 'Nobody there has died since it happened, and nobody has been born. They would like it to stop',
    end: t =>
      `An old man dies in ${t}, the first in a very long time. The whole town comes to the funeral, and it is not a sad one`,
  },
  move: {
    name: 'adrift',
    takes: 0.3,
    gives: 0.3,
    fades: 0.008,
    says: (t, a) =>
      `${a} lifts a barn at ${t}, and does not stop at the barn. Half of the town hangs a tree’s height above its own cellars`,
    now: 'Half of the town hangs in the air over its own cellars. Ladders are the most valuable thing in it',
    end: t =>
      `The upper half of ${t} comes down in the night, quite gently, and one street too far to the left`,
  },
  grow: {
    name: 'overgrown',
    takes: 0.45,
    gives: 1.2,
    fades: 0.006,
    says: (t, a) =>
      `Every seed in ${t} answers ${a} at once, also those in the bread. In the morning there is a forest with roofs in it`,
    now: 'A forest stands where the town was, with roofs in its branches. It is very good soil',
    end: t => `Woodcutters reach the old market of ${t}. The wood has the rings of one single night`,
  },
  see: {
    name: 'seen through',
    takes: 0.4,
    gives: 0.7,
    fades: 0.014,
    says: (t, a) =>
      `Since the last working of ${a} everybody in ${t} can see everybody else, through walls, all the time. Most of them move away`,
    now: 'Everybody in it sees everybody else, through walls and at all hours. Those who stayed are very polite',
    end: t =>
      `The people of ${t} find that a wall is a wall again. The first thing they do is close the curtains`,
  },
  ward: {
    name: 'shut',
    takes: 0.85,
    gives: 0.1,
    fades: 0.005,
    says: (t, a) =>
      `The wall that ${a} puts around ${t} keeps out arrows, wolves, carts and bread. Nobody can take it down, on either side`,
    now: 'A wall that nobody can see stands around it. On still days people lay their hands on it, from both sides',
    end: t => `A bird flies into ${t}. Then a dog goes in. Then, for the first time in generations, a person`,
  },
  shape: {
    name: 'stone',
    takes: 0.92,
    gives: 0.05,
    fades: 0.0008,
    says: (t, a) =>
      `The masons of ${t} ask ${a} for one house made of a single rock. They get one town made of a single rock, and everybody in it`,
    now: 'Houses, trees and people are one piece of rock. The faces are very good',
    end: t =>
      `Rain has worn the stone people of ${t} smooth. Shepherds use them as a windbreak and mean no harm by it`,
  },
  light: {
    name: 'no night',
    takes: 0.25,
    gives: 0.6,
    fades: 0.01,
    says: (t, a) =>
      `The light that ${a} sets over ${t} cannot be put out. It is noon there now. It will be noon there tonight as well`,
    now: 'It is always noon there. The cocks have gone hoarse, and nobody has slept well since',
    end: t => `It gets dark in ${t}. Nobody alive there has seen it before, and they stay up for all of it`,
  },
  make: {
    name: 'walking clay',
    takes: 0.6,
    gives: 0.25,
    fades: 0.007,
    says: (t, a) =>
      `The clay servants of ${t}, woken by ${a}, are told to keep the streets clear. They keep them clear of carts, dogs and people`,
    now: 'Clay men sweep empty streets there, day and night, and let nobody in',
    end: t => `The last clay man of ${t} walks into the river after a leaf, and is mud`,
  },
  luck: {
    name: 'unlikely',
    takes: 0.2,
    gives: 0.8,
    fades: 0.012,
    says: (t, a) =>
      `${a} bends chance at ${t} until something gives. Since then every coin there lands on its edge, and the unlikely is what happens`,
    now: 'Only unlikely things happen there. Everybody has been struck by lightning, and most of them have won something',
    end: t => `Somebody throws a coin in ${t} and it comes down heads. The people cheer`,
  },
};
export const marksOf = (w: World) => w.marks ?? [];
/** An art that got loose beside a town, and stayed. */
export function spoil(w: World, a: Art, link: string, town: City) {
  const how = SPOILED[a.act];
  const marks = (w.marks ??= []);
  if (marks.some(q => !q.over && q.cell === town.cell)) return;
  marks.push({
    id: marks.length + 1,
    act: a.act,
    art: a.id,
    cell: town.cell,
    y: w.year,
    town: town.name,
    city: town.id,
  });
  const dead = (w.pop[town.cell] + town.pop) * how.takes;
  w.stats.dead += dead;
  w.pop[town.cell] *= 1 - how.takes;
  town.pop *= 1 - how.takes;
  ev(w, 'nature', 3, how.says(V(town), link), town.cell);
  if (how.takes > 0.8) abandon(w, town, `${V(town)} is on no list of towns after that year`, 0);
}
/** They hold what grows there down for as long as they last. */
export function wearOff(w: World) {
  for (const k of marksOf(w)) {
    if (k.over || !w.m.land[k.cell]) continue;
    const how = SPOILED[k.act];
    w.boon[k.cell] = Math.min(w.boon[k.cell], how.gives);
    // Those who know how wards are drawn can help it along.
    if (!chance(w, how.fades * (know(w, k.cell, TK.wards) ? 2 : 1))) continue;
    k.over = w.year;
    ev(w, 'nature', 2, how.end(`[[t${k.city}|${k.town}]]`), k.cell);
  }
}
