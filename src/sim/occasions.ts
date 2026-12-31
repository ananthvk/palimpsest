// Small occasions, read off the world: what made a school change its mind, why somebody raises the dead, what people say of a
// new painting. Each list below was once a handful of fixed lines. Now most of a list is there only because something is so.
import { apart } from './around';
import { P } from './core';
import { nearTown } from './land';
import { marksOf, thingsAt } from './placewords';
import { rnd } from './rng';
import { TK, eraOf, has } from './tech';
import { RESOURCES } from './terrain';
import { somebody } from './trades';
import type { City, Polity, World } from './types';

/** What is so at one place, for those who tell a story about it. */
function at(w: World, i: number) {
  const town = nearTown(w, i);
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const war = p?.wars ? w.active.map(k => w.wars[k]).find(x => x.a.includes(p.id) || x.d.includes(p.id)) : null;
  const faith = w.religions[w.rel[i]];
  return {
    town,
    p,
    war,
    faith: faith.folk ? null : faith,
    ill: w.plag[i] > 0,
    can: (key: string) => has(w.k0[i], w.k1[i], TK[key]),
    who: () => (town ? somebody(w, town) : 'a shepherd'),
    /** Something that stands around there, such as "river". */ thing: thingsAt(w, i)[0] as string | undefined,
  };
}
type Question = 'what' | 'limit' | 'price' | 'fail';

/** What makes a people think again about its magic. `fixed` are the reasons that fit anywhere. */
export function secondThoughts(w: World, i: number, q: Question, fixed: string[]): string[] {
  const x = at(w, i);
  const here = x.town?.name;
  const out = [...fixed];
  const say = (is: unknown, line: string) => void (is && out.push(line));
  if (q === 'what') {
    say(here, `In ${here} ${x.who()} did it by accident, and could not say a single one of the words`);
    say(x.can('printing'), 'Two printed books explained it in two ways, and both worked');
    say(x.faith, `Somebody did it while cursing ${x.faith?.god}, and it went no worse than usual`);
  } else if (q === 'limit') {
    say(x.thing && here, `It would not work past the ${x.thing} near ${here}, and nobody had ever asked why`);
    say(x.war, `In the ${x.war?.name} it was tried where nobody had tried it before, and half of the time nothing happened`);
    say(x.can('railways'), 'It was carried a long way by train, and got weaker at every station');
  } else if (q === 'price') {
    say(x.ill, 'In the year of the sickness the ones who did it most were the first to die');
    say(here, `${x.town && x.who()} in ${here} had kept count of the funerals, and brought the list along`.replace(/^./, c => c.toUpperCase()));
    say(x.can('banking'), 'A house that insured the masters of the art stopped insuring them, and gave its numbers');
  } else {
    say(x.war, `The ${x.war?.name} gave more accidents in a year than a school sees in a lifetime`);
    say(here, `It went wrong in ${here} in front of the whole market, so for once there were enough witnesses`);
    say(x.can('science'), 'Somebody did it a hundred times with one thing changed each time');
  }
  return out;
}
/** Why somebody goes and wakes the dead, at the place where they lie. */
export function whyWake(w: World, i: number, fixed: string[]): string[] {
  const x = at(w, i);
  return [
    ...fixed,
    ...(x.ill ? ['because the sickness had left nobody to say goodbye to'] : []),
    ...(x.war ? [`because the ${x.war.name} was eating the living, and somebody had to stand in the line`] : []),
    ...(x.town ? [`to ask the last owner of a house in ${x.town.name} where the deed was`] : []),
    ...(x.town && x.town.pop > 20 ? [`because the rents in ${x.town.name} had left no other way to have a servant`] : []),
    ...(x.faith ? [`to hear from somebody who had been there whether ${x.faith.god} was as they say`] : []),
    ...(x.can('universities') ? ['for a degree'] : []),
  ];
}
/** What is said of a work of art on its first day. */
export function firstDay(w: World, c: City, topic: string, fixed: string[]): string[] {
  const x = at(w, c.cell);
  const seat = x.p?.cap === c.cell;
  return [
    ...fixed,
    `${x.who()} stands in front of it from morning to evening, and is late for work the day after`,
    ...(topic === 'ruler' && x.p ? [`${x.p.ruler.name} would like the nose done again`] : []),
    ...(topic === 'god' && x.faith ? [`the priests of ${x.faith.name} ask who sat for it, and are told`] : []),
    ...(seat && x.p && topic !== 'ruler' ? [`${x.p.ruler.name} asks what it is meant to be, and the court is very careful with the answer`] : []),
    ...(x.war ? [`for an afternoon nobody in ${c.name} talks about the war`] : []),
    ...(c.pop > 200 ? ['the queue goes round the corner and past a man who sells copies of it'] : []),
    ...(c.pop < 8 ? ['everybody in the town has seen it by noon, and some of them twice'] : []),
    ...(x.can('printing') ? ['by the end of the month there are bad prints of it in every inn'] : []),
  ];
}
/** What two halves of a family still quarrel about. */
export function sorePoints(w: World, p: Polity, seat: number, fixed: string[]): string[] {
  const x = at(w, seat);
  const good = (w.m.nat?.goods ?? RESOURCES)[w.res[seat]];
  return [
    ...fixed,
    ...(w.res[seat] && good ? [`each side says that the ${String(good).toLowerCase()} was promised to it`] : []),
    ...(x.town ? [`both still keep a key to the same house in ${x.town.name}`] : []),
    ...(p.ruler.lost > p.ruler.won ? [`one half never forgave the other for the wars of ${p.ruler.name}`] : []),
    ...(p.ruler.fem ? [`each believes that ${p.ruler.name} likes it better, because she once said so to both`] : []),
    ...(p.gold > p.income * 8 ? ['there is a loan to the crown between them that only one half has been paid back'] : []),
  ];
}
/** What the voice from an ark wants to know. */
export function farQuestions(w: World, left: number, fixed: string[]): string[] {
  const war = w.wars[w.active[0]];
  const gone = w.pol.filter(p => p && p.died > left && p.peak > 60).at(-1);
  const big = w.pol[w.stats.big];
  return [
    ...fixed,
    ...(gone ? [`They send greetings to ${P(gone)}, and nobody likes to tell them`] : []),
    ...(war ? [`They have heard of the ${war.name}, and ask whether we have run out of other things to do`] : []),
    ...(big && big.born > left ? [`They ask what ${P(big)} is supposed to be`] : []),
    `They left ${w.year - left} years ago and would like to know if anybody watered the plants`,
  ];
}
const COLOUR: Record<string, string> = { white: 'White', red: 'Red', black: 'Black', gold: 'Golden', winter: 'Grey', old: 'Grey', new: 'Green', great: 'Blue' };
/** What a party wears: the colour of the country round its seat, on something that people there have. */
export function badgeOf(w: World, seat: number): [string[], string[]] {
  const x = at(w, seat);
  const m = w.m;
  const colours = [...new Set(marksOf(w, seat).flatMap(k => COLOUR[k] ?? []))];
  if (m.trees[seat] > 0.4) colours.push('Green');
  if (m.coast[seat]) colours.push('Blue');
  if (m.moist[seat] < 0.25) colours.push('Yellow');
  const things = ['Caps', 'Hoods', 'Doors', 'Sashes'];
  if (m.temp[seat] < 0.4) things.push('Gloves', 'Cloaks', 'Boots');
  else things.push('Sandals', 'Ribbons', 'Fans');
  if (m.coast[seat]) things.push('Oars', 'Nets');
  if (m.graze[seat] > 0.4) things.push('Spurs', 'Bells');
  if (x.can('masonry')) things.push('Keys');
  if (x.can('printing')) things.push('Pamphlets');
  things.push(eraOf(w.k0[seat], w.k1[seat]) >= 6 ? 'Umbrellas' : 'Candles');
  return [colours.length ? [...new Set(colours)] : ['Red', 'Grey'], things];
}
/** Years between two meetings of those who play the same game: the further they have to come, the rarer. */
export function meetEvery(w: World, at: number, from: number[]): number {
  const far = from.reduce((sum, i) => sum + Math.sqrt(apart(w.m, at, i)), 0) / Math.max(1, from.length);
  return Math.max(2, Math.min(12, Math.round(2 + (far / w.m.w) * 12 + rnd(w) * 2)));
}
/** How a conqueror is done with a great building. */
export function brought(w: World, by: Polity): string[] {
  const can = (key: string) => has(by.k0, by.k1, TK[key]);
  return [
    'burned',
    'looted and burned',
    ...(can('gunpowder') ? ['blown up'] : ['thrown down']),
    ...(can('masonry') ? ['taken apart for the stone'] : []),
    ...(can('flight') ? ['bombed from the air'] : []),
    ...(w.religions[by.rel].folk ? [] : [`pulled down in the name of ${w.religions[by.rel].god}`]),
  ];
}
