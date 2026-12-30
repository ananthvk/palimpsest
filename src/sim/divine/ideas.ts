// People also pray to things that have no mind: the sun, thunder, luck. Nothing hears them. If enough of them go on for
// long enough, something is born out of the belief alone. It has a hand in what they prayed about, and no power over the
// thing itself, which had never heard of it. To give the world another idea to pray to, add an entry.
import { C } from '../core';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { godName } from '../language';
import { chance, rint, wpick } from '../rng';
import type { World } from '../types';
import type { AuthKey } from './authority';
import { cultOf, openCults, type Cult } from './cult';

export interface Idea {
  /** What people call it before it has a name. */ name: string;
  auth: AuthKey[];
  /** How much a place makes people think of it. */ pull: (w: World, i: number) => number;
  first: string;
  /** What it will never be able to touch. */ but: string;
}
const at = (n: number | undefined) => clamp(n ?? 0);
export const IDEAS: Record<string, Idea> = {
  sun: {
    name: 'the sun',
    auth: ['sun', 'harvest'],
    pull: (w, i) => 0.7 * at(w.m.temp[i]) * (1 - at(w.m.moist[i])),
    first: 'The PEOPLE turn to the sun before breakfast and say thank you, in case it matters',
    but: 'It rules what light does down here. The sun comes up when it likes',
  },
  thunder: {
    name: 'thunder',
    auth: ['storm', 'sky'],
    pull: (w, i) => 0.45 * at(w.m.moist[i]) * at(w.m.temp[i]),
    first: 'When it thunders near TOWN, people apologise. Nobody knows for what, so they are thorough',
    but: 'It can send a storm. It cannot stop one that nobody sent',
  },
  moon: {
    name: 'the moon',
    auth: ['moon', 'love'],
    pull: (w, i) => 0.16 + (w.m.coast[i] ? 0.2 : 0),
    first: 'People near TOWN bow to the new moon, and turn a coin over in the pocket while they do it',
    but: 'It has a word with the tide, and with those who cannot sleep. The moon has never noticed',
  },
  rain: {
    name: 'rain',
    auth: ['storm', 'harvest'],
    pull: (w, i) => 0.9 * at(0.9 - w.boon[i]) + 0.12 * at(w.m.moist[i]),
    first:
      'The PEOPLE walk round the dry fields near TOWN with a drum, and stop at the first drop, out of tact',
    but: 'It can move a cloud from one valley to the next. Somebody is always in the other valley',
  },
  wind: {
    name: 'the wind',
    auth: ['wind', 'trade'],
    pull: (w, i) => 0.3 * (1 - at(w.m.trees[i])) + (w.m.coast[i] ? 0.12 : 0),
    first: 'Sailors and shepherds near TOWN whistle for the wind, and never when there is one',
    but: 'It decides what the wind carries. The wind comes from where it has always come from',
  },
  hearth: {
    name: 'the fire in the kitchen',
    auth: ['hearth', 'love'],
    pull: (w, i) => 0.35 * at(0.75 - w.m.temp[i]) * at(1.2 - w.unrest[i]),
    first:
      'The first spoon of every meal near TOWN goes into the fire. The PEOPLE say that the fire has manners too',
    but: 'It keeps a house together. It has never been any use against rain through the roof',
  },
  justice: {
    name: 'justice',
    auth: ['law', 'freedom'],
    pull: (w, i) => 0.5 * at(w.unrest[i]) * (w.city[i] ? 1 : 0.2),
    first:
      'Somebody in TOWN has painted a pair of scales on the wall of the court, on the outside. In the morning there are candles',
    but: 'It knows who did it. It has never yet been called as a witness',
  },
  sleep: {
    name: 'sleep',
    auth: ['dream', 'night'],
    pull: (w, i) => 0.14 + 0.25 * at(w.unrest[i]),
    first:
      'The PEOPLE put a pebble under the pillow for sleep, who comes by with a sack and must have a reason to stop',
    but: 'It can send a dream. What people do about it in the morning is not its department',
  },
  winter: {
    name: 'winter',
    auth: ['frost', 'death'],
    pull: (w, i) => 1.1 * at(0.55 - w.m.temp[i]),
    first:
      'The PEOPLE leave the door open on the longest night, for one minute, so that winter can say what it wants',
    but: 'It decides who is cold. The year turns without it',
  },
  death: {
    name: 'death',
    auth: ['death', 'memory'],
    pull: (w, i) => 0.25 + 0.6 * at(w.unrest[i]) + (w.occ[i] ? 0.5 : 0),
    first: 'So many are buried near TOWN that people begin to speak to whoever it is that keeps coming',
    but: 'It meets the dead at the door. It does not choose who comes, and has been blamed for it ever since',
  },
  night: {
    name: 'the night',
    auth: ['night', 'dream'],
    pull: (w, i) => 0.3 * (1 - at(w.dev[i])),
    first: 'The PEOPLE do not say the name of the night after dark. They say “you” and hurry',
    but: 'It owns what is done in the dark. The dark itself is only the other side of the ground',
  },
  luck: {
    name: 'luck',
    auth: ['luck', 'hoard'],
    pull: (w, i) => (w.city[i] ? 0.3 + 0.004 * w.cities[w.city[i]].trade : 0),
    first: 'Gamblers in TOWN leave the first coin on the table and will not say who it is for',
    but: 'It can tip a coin that is already in the air. It has never once made anybody throw it',
  },
  hunger: {
    name: 'hunger',
    auth: ['harvest', 'sickness'],
    pull: (w, i) => 1.2 * at(1 - w.boon[i]),
    first: 'There is an empty plate on every table near TOWN. It is for hunger, who is asked to eat and go',
    but: 'It says who goes without. Rain has never taken orders from it',
  },
  war: {
    name: 'war',
    auth: ['war', 'freedom'],
    pull: (w, i) => (w.occ[i] ? 0.8 : 0) + 0.3 * (w.cultures[w.cul[i]]?.tr[0] ?? 0),
    first: 'Soldiers of the PEOPLE speak to war as to an old sergeant, and lie to it about how they feel',
    but: 'It can choose a side. It has never been able to end one',
  },
  time: {
    name: 'time',
    auth: ['memory', 'law'],
    pull: (w, i) => (w.city[i] ? 0.3 * at((w.year - w.cities[w.city[i]].founded) / 900) : 0),
    first: 'The old people of TOWN thank time for every morning, politely, as one does with a landlord',
    but: 'It knows what was. Nothing it does has ever made an afternoon shorter',
  },
};
/** The name of an idea is kept in the cult's `ref`, as its place in the table. */
const KEYS = Object.keys(IDEAS);
export const ideaOf = (c: Pick<Cult, 'was' | 'ref'>) => (c.was === 'idea' ? IDEAS[KEYS[c.ref]] : undefined);
export const pullOf = (w: World, c: Cult) => ideaOf(c)?.pull(w, c.cell) ?? 0;

export function fromIdeas(w: World) {
  if (!chance(w, 0.2) || openCults(w).filter(c => c.was === 'idea').length > 3) return;
  const i = w.m.landCells[rint(w, w.m.landCells.length)];
  if (w.pop[i] < 1) return;
  const taken = new Set([
    ...openCults(w)
      .filter(c => c.was === 'idea')
      .map(c => c.ref),
    ...(w.divine?.born ?? []),
  ]);
  const k = wpick(
    w,
    KEYS.map((_, n) => n).filter(n => !taken.has(n)),
    n => IDEAS[KEYS[n]].pull(w, i),
  );
  if (k === undefined || !chance(w, clamp(IDEAS[KEYS[k]].pull(w, i)))) return;
  const x = IDEAS[KEYS[k]];
  const cul = w.cultures[w.cul[i]];
  if (!cul) return;
  cultOf(
    w,
    { was: 'idea', ref: k, name: godName(w, w.langs, cul.lang), cell: i, auth: [...x.auth] },
    x.first.replace('PEOPLE', C(cul)).replace('TOWN', nearCity(w, i)),
    9,
  );
}
