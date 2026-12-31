// What goes wrong because of people. One entry each: what a town must have for it to happen, what makes it likely, what it
// does, and what is said about it. Nothing here waits for a date. A town without a powder store cannot lose one.
import { P, V, know } from '../core';
import { clamp } from '../dmath';
import { R } from '../kinds';
import { matter } from '../energy/choices';
import { TK } from '../tech';
import type { City, Polity, World } from '../types';

export interface Told {
  w: World;
  town: City;
  realm: Polity | null;
  /** Somebody with a name who was there, and one who was to blame. */ hero: string;
  fool: string;
}
export interface Accident {
  name: string;
  /** Chances a year for one town that has everything it takes and takes no care at all. */ often: number;
  /** How much of what it takes the town has, 0 to 1. At 0 it cannot happen. */ has: (
    w: World,
    c: City,
  ) => number;
  /** The share of the people of the town who die, and of its works that are lost. */ people: number;
  works: number;
  /** How far it reaches in provinces, when it does not stay in the town. */ reach?: number;
  /** What is left in the ground, 0 to 1. */ fouls?: number;
  /** It sets something loose that spreads. */ sick?: true;
  /** What the people do about it afterwards. */ care: string;
  says: (t: Told) => string[];
}
const town = (t: Told) => V(t.town);
const crown = (t: Told) => (t.realm ? P(t.realm) : 'Whoever is in charge');
/** The best seam in reach of a town, by what lies there. */
const ore = (w: World, c: City, kinds: number[]) => {
  if (kinds.includes(w.res[c.cell])) return 1;
  for (let d = 0; d < 8; d++) {
    const j = w.m.nb[c.cell * 8 + d];
    if (j >= 0 && kinds.includes(w.res[j]) && w.own[j] === w.own[c.cell]) return 0.7;
  }
  return 0;
};
const ORES: number[] = [R.Copper, R.Iron, R.Gold, R.Silver, R.Gems, R.Salt, R.Coal];
const since = (w: World, c: City, t: number, not = -1) =>
  know(w, c.cell, t) && (not < 0 || !know(w, c.cell, not)) ? 1 : 0;
const size = (c: City, full: number) => clamp(c.pop / full);
/** Is anybody of this realm fighting? Then everything is made in a hurry. */
const hurry = (w: World, c: City) => (w.own[c.cell] && w.pol[w.own[c.cell]].wars ? 1 : 0.35);

export const ACCIDENTS: Record<string, Accident> = {
  mine: {
    name: 'Mine collapse',
    often: 0.006,
    has: (w, c) => ore(w, c, ORES) * since(w, c, TK.bronze) * (0.4 + 0.6 * since(w, c, TK.steam)),
    people: 0.02,
    works: 0.03,
    care: 'props every two paces, and a boy whose only work is to listen to the roof',
    says: t => [
      `The mine under ${town(t)} closes like a mouth. ${t.hero} digs for six days and brings out four people and a mule`,
      `The roof of the deep gallery at ${town(t)} comes down on the morning shift. ${t.fool} had saved money on timber`,
      `The miners of ${town(t)} hear knocking behind the fall for five days. On the sixth they stop telling anyone about it`,
    ],
  },
  firedamp: {
    name: 'Fire in a coal mine',
    often: 0.007,
    has: (w, c) => ore(w, c, [R.Coal]) * since(w, c, TK.steam),
    people: 0.04,
    works: 0.05,
    care: 'lamps that burn behind wire, and birds in cages that go down first',
    says: t => [
      `The air in the coal pit at ${town(t)} catches fire. The bang is heard in three valleys, and the pit burns on under the fields`,
      `Somebody lights a pipe in the pit of ${town(t)}. ${t.hero} goes back in twice. The second time nobody sees who comes out`,
    ],
  },
  powder: {
    name: 'Powder store',
    often: 0.004,
    has: (w, c) => since(w, c, TK.gunpowder) * size(c, 12) * hurry(w, c),
    people: 0.07,
    works: 0.3,
    care: 'a powder store outside the walls, with felt slippers at the door',
    says: t => [
      `The powder store in the middle of ${town(t)} goes up at breakfast. There is now a pond in the middle of ${town(t)}`,
      `${t.fool} looks into the powder store of ${town(t)} with a candle, to see how much is left. None is left`,
      `Every window in ${town(t)} breaks at once, and then it rains bricks for a while. ${crown(t)} had wanted the powder close at hand`,
      `It was the safest cellar in ${town(t)}, so they kept the powder there, and then also the lamps`,
    ],
  },
  harbour: {
    name: 'Ship lost in harbour',
    often: 0.004,
    has: (w, c) => (w.m.coast[c.cell] ? 1 : 0) * since(w, c, TK.sailing) * clamp(c.trade / 6),
    people: 0.015,
    works: 0.05,
    care: 'a line painted on every hull, below which no cargo may push it',
    says: t => [
      `The largest ship ever built in ${town(t)} leaves the harbour, turns to wave, and keeps turning. ${t.fool} had added a deck`,
      `The ferry at ${town(t)} was made for sixty and carries two hundred on market day. ${t.hero} swims back for eleven of them`,
      `Two ships meet in the fog off ${town(t)}. Each had the right of way`,
    ],
  },
  dam: {
    name: 'Broken dam',
    often: 0.0035,
    has: (w, c) =>
      clamp((w.m.flux[c.cell] - 12) / 40) *
      since(w, c, TK.irrigation) *
      since(w, c, TK.masonry) *
      size(c, 10),
    people: 0.09,
    works: 0.22,
    reach: 2,
    care: 'a man who walks the dam every evening with a lamp and may wake anybody he likes',
    says: t => [
      `The dam above ${town(t)} has had a wet patch for a year. One night it is a hole, and then there is no dam`,
      `${t.hero} rides down the valley to ${town(t)} shouting that the dam is going. Half of them believe it, and climb`,
      `The dam above ${town(t)} was built in one summer, because ${t.fool} had promised it. It lasts until the first real spring`,
    ],
  },
  tower: {
    name: 'Fallen building',
    often: 0.0025,
    has: (w, c) => since(w, c, TK.masonry) * size(c, 20),
    people: 0.012,
    works: 0.06,
    care: 'a law that whoever builds a house sleeps in it for the first month',
    says: t => [
      `The new hall in ${town(t)} is the tallest for a hundred miles, for eleven days. ${t.fool} had drawn it without asking about the ground`,
      `The upper market in ${town(t)} becomes the lower market in the middle of the afternoon`,
      `A tower in ${town(t)} has leaned for as long as anyone can remember. People used to say that it never would`,
    ],
  },
  boiler: {
    name: 'Burst boiler',
    often: 0.005,
    has: (w, c) => since(w, c, TK.steam, TK.radio) * size(c, 25),
    people: 0.008,
    works: 0.05,
    care: 'a small lead plug that melts before the boiler does',
    says: t => [
      `A boiler at the mill in ${town(t)} bursts, and lands in the next street. ${t.fool} had tied the valve shut to get more work out of it`,
      `The steam engine of ${town(t)} is asked for a little more, every week. In the spring it gives everything at once`,
      `${t.hero} hears the boiler at ${town(t)} sing one note too high, and gets most of the shift out of the door`,
    ],
  },
  train: {
    name: 'Railway accident',
    often: 0.005,
    has: (w, c) => since(w, c, TK.railways) * clamp(w.traffic[c.cell] / 2),
    people: 0.004,
    works: 0.02,
    care: 'one clock for the whole line, and signals that stop trains when nobody pulls them',
    says: t => [
      `Two trains use the same track outside ${town(t)}, both of them on time. The towns at either end keep different clocks`,
      `The bridge at ${town(t)} was tested with one train. ${t.hero} stops the next one with a red petticoat`,
      `A signal outside ${town(t)} freezes at go. It is the only thing on the line that says so`,
    ],
  },
  works: {
    name: 'Chemical works',
    often: 0.004,
    has: (w, c) => since(w, c, TK.fertiliser) * size(c, 60) * (know(w, c.cell, TK.genes) ? 0.4 : 1),
    people: 0.05,
    works: 0.08,
    reach: 1.5,
    fouls: 0.25,
    care: 'a siren, which is tested on the first day of every month and hated on all of them',
    says: t => [
      `A yellow cloud leaves the works at ${town(t)} in the night and goes for a walk through the poorer half of the town`,
      `A tank at the works of ${town(t)} was painted over where it leaked. ${crown(t)} is certain that the smell is harmless`,
      `At the works of ${town(t)} two pipes are the same colour. ${t.hero} runs from door to door, uphill, and wakes four streets`,
      `The birds over the works of ${town(t)} fall first. ${t.fool} says that it must be the season`,
    ],
  },
  airship: {
    name: 'Fall from the sky',
    often: 0.004,
    has: (w, c) => since(w, c, TK.flight) * size(c, 80),
    people: 0.002,
    works: 0.02,
    care: 'a black box, and people who read it without asking whose fault it was',
    says: t => [
      `A machine full of people falls on the edge of ${town(t)}. One bolt was the wrong size. They find the bolt`,
      `${t.hero} brings a burning machine down in the river at ${town(t)} instead of on the town. There is a street with that name now`,
      `Fog, a hill near ${town(t)}, and a clock in the machine that ran four minutes slow`,
    ],
  },
  reactor: {
    name: 'Broken power station',
    often: 0.0012,
    has: (w, c) => matter(w) * since(w, c, TK.atom, TK.fusion) * size(c, 60),
    people: 0.02,
    works: 0.1,
    reach: 1.8,
    fouls: 0.55,
    care: 'a second valve, and a third, and somebody who is allowed to say no',
    says: t => [
      `The power station at ${town(t)} burns for nine days. ${crown(t)} says that nothing has happened, and closes the road`,
      `A valve sticks at the power station of ${town(t)}. The wind carries the rest of the story`,
      `${t.fool} switches off the alarm at ${town(t)} to run a test about safety. The test finds that it was needed`,
    ],
  },
  ward: {
    name: 'Escaped illness',
    often: 0.0012,
    has: (w, c) => since(w, c, TK.genes) * size(c, 100),
    people: 0.002,
    works: 0,
    sick: true,
    care: 'two doors where there was one, and never both open',
    says: t => [
      `Something that was kept in a freezer in ${town(t)} is no longer in the freezer. ${t.fool} goes home with a cough`,
      `A laboratory in ${town(t)} counts its bottles, counts them again, and rings ${crown(t)}`,
    ],
  },
  order: {
    name: 'Obedient machine',
    often: 0.002,
    has: (w, c) => since(w, c, TK.minds) * size(c, 100),
    people: 0.004,
    works: 0.12,
    care: 'a red switch, and a rule that the machine may not know where it is',
    says: t => [
      `The thinking machine that runs the lights of ${town(t)} is told to save power at any price. It saves all of it, in winter`,
      `${t.fool} asks the machines of ${town(t)} to remove what slows the traffic. It takes a day to make them stop, and there are fewer bridges`,
    ],
  },
};
