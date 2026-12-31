// Journeys. Every people knows its own valley and has heard about the next one. Behind that the map is empty. Now and then
// somebody goes to look, for a king, for a house of trade, for a god, or because the question will not leave them alone.
// They note what is really there. Some lie about it afterwards. Some do not come back, and then somebody goes to look for
// them. What they saw is known at home from then on.
import { PHRASE, whatBecameOf } from '../words/phrases';
import { apart, eastOf } from '../around';
import { F, P, V, ev, fresh, holder, know, learn, woven } from '../core';
import { clamp } from '../dmath';
import { B } from '../kinds';
import { disk, nearCity } from '../land';
import { note, person, type Person } from '../nobles';
import { foes, relOf, styleOf, thrive } from '../realm';
import { chance, hash, pick, rint, rnd, wpick } from '../rng';
import { num } from '../rules';
import { PRE, TECHS, TK } from '../tech';
import { houses } from '../traders';
import type { StaticMap } from '../terrain';
import type { City, World } from '../types';
import { feastsOf } from '../feasts';
import { BIGGER, COUNTRY, cameToNothing, comesHome, foundAlive, foundDead, goesSearching, learned, lostTo, setsOut, type Purse } from './told';

/** Something seen on the way. */
export interface Seen {
  y: number;
  cell: number;
  s: string;
  /** What the book says instead, when the truth seemed too small. */ lie?: string;
}
export interface Journey {
  id: number;
  who: Person;
  /** The town it began in, and the people there. */ home: number;
  cul: number;
  y: number;
  purse: Purse;
  payer: string;
  /** What the question was. */ aim: string;
  goal: number;
  at: number;
  back: boolean;
  /** Held in a town until this year. */ held?: number;
  notes: Seen[];
  /** Provinces passed, one for each year. */ way: number[];
  book?: string;
  /** Another journey that this one is looking for. */ after?: number;
  /** Which journey found out what became of this one. */ found?: number;
  end?: { y: number; how: 'home' | 'nobody' | 'lost' | 'stayed'; s: string };
}
export interface Journeys {
  next: number;
  all: Journey[];
  /** For each people, the squares of the map that somebody has come back from. */ seen: Record<number, number[]>;
}
const LAW = {
  /** Most at one time, and the chance in a year that one begins. */ most: 7,
  begins: 0.16,
  /** How far they walk, ride or sail in a year, in provinces. */ walk: 7,
  ride: 3,
  sail: 9,
  /** How far away a goal may be, and how many years they go on before they turn round. */ near: 11,
  far: 62,
  patience: 9,
  /** Chances in a year: not to come back, and to stay somewhere. */ dies: 0.03,
  stays: 0.022,
  /** Years after which somebody goes to look. */ missed: 5,
  forgotten: 40,
  /** Ended journeys that are remembered. */ kept: 160,
};
/** The map is known in squares of this many provinces. */
export const SQUARE = 6;
export const squareOf = (m: StaticMap, i: number) =>
  Math.floor(Math.floor(i / m.w) / SQUARE) * Math.ceil(m.w / SQUARE) + Math.floor((i % m.w) / SQUARE);
export const travelling = (w: World): Journey[] => (w.journeys?.all ?? []).filter(j => !j.end);
const nameOf = (j: Journey) => `[[j${j.id}|${j.who.name}]]`;
const homeOf = (w: World, j: Journey): City => w.cities[j.home];

/** Every square a people knows: where it lives, what is next to that, and where its travellers have been. */
export function knownTo(w: World, cul: number): Set<number> {
  const m = w.m;
  const wide = Math.ceil(m.w / SQUARE);
  const tall = Math.ceil(m.h / SQUARE);
  const own = new Set<number>();
  for (const i of m.landCells) if (w.cul[i] === cul && w.pop[i] > 0) own.add(squareOf(m, i));
  const out = new Set(own);
  for (const q of own) {
    const [x, y] = [q % wide, Math.floor(q / wide)];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = m.round ? (x + dx + wide) % wide : x + dx;
        if (nx >= 0 && nx < wide && y + dy >= 0 && y + dy < tall) out.add((y + dy) * wide + nx);
      }
    }
  }
  for (const q of w.journeys?.seen[cul] ?? []) out.add(q);
  return out;
}
const boats = (w: World, i: number) => know(w, i, TK.sailing) || know(w, i, TK.compass);
/** Where the question points. */
function aimOf(w: World, from: number, to: number): string {
  const dx = eastOf(w.m, to, from);
  const dy = w.m.sy[to] - w.m.sy[from];
  const over = w.m.mass[to] !== w.m.mass[from];
  const side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? PHRASE.sunrise : PHRASE.sunset) : dy > 0 ? PHRASE.south : PHRASE.north;
  return over ? 'what lies on the other side of the water' : `what lies ${side}`;
}
function begin(w: World) {
  const s = w.journeys!;
  if (travelling(w).length >= LAW.most || !chance(w, LAW.begins * num(w, 'journeys.begin'))) return;
  // Once people fly, there is nothing left behind the horizon that nobody has seen.
  const towns = w.cities.filter(c => c && !c.dead && c.pop > 3 && !know(w, c.cell, TK.flight));
  const c = wpick(w, towns, t => (2 + Math.min(40, t.trade)) * (0.2 + w.cultures[w.cul[t.cell]].tr[2]));
  if (!c) return;
  const cul = w.cul[c.cell];
  // The others remember.
  const missing = s.all.find(
    j => j.end && (j.end.how === 'lost' || j.end.how === 'stayed') && j.found === undefined && j.cul === cul && w.year - j.end.y > LAW.missed && w.year - j.end.y < LAW.forgotten && !s.all.some(q => q.after === j.id),
  );
  const who = person(w, cul, 22 + rint(w, 18));
  const base = { id: s.next, who, home: c.id, cul, y: w.year, at: c.cell, back: false, notes: [], way: [c.cell] };
  if (missing && chance(w, 0.7)) {
    s.next++;
    const j: Journey = { ...base, purse: 'search', payer: '', aim: whatBecameOf(missing.who.name), goal: missing.at, after: missing.id };
    s.all.push(j);
    ev(w, 'culture', 1, woven(w, ...goesSearching(nameOf(j), V(c), nameOf(missing), w.year - missing.y)), c.cell);
    return;
  }
  const known = knownTo(w, cul);
  const sails = boats(w, c.cell);
  const goals: number[] = [];
  for (let k = 0; k < 30; k++) {
    const i = w.m.landCells[rint(w, w.m.landCells.length)];
    const d = apart(w.m, i, c.cell);
    if (d < LAW.near * LAW.near || d > LAW.far * LAW.far || known.has(squareOf(w.m, i))) continue;
    if (sails || w.m.mass[i] === w.m.mass[c.cell]) goals.push(i);
  }
  const goal = wpick(w, goals, i => 1 / (10 + Math.sqrt(apart(w.m, i, c.cell))));
  if (goal === undefined) return;
  const p = w.pol[holder(w, c.cell)];
  const house = houses(w).find(h => h.offices.includes(c.id));
  const faith = w.religions[w.rel[c.cell]];
  const purses: [Purse, number, string][] = [
    ['king', p ? p.ruler.amb * 0.9 : 0, p ? `${p.ruler.name} of ${P(p)}` : ''],
    ['house', house ? 0.8 : 0, house?.name ?? ''],
    ['faith', faith && !faith.folk ? faith.zeal * 0.5 : 0, faith ? F(faith) : ''],
    ['self', 0.6, ''],
  ];
  const [purse, , payer] = wpick(w, purses, q => q[1])!;
  s.next++;
  const j: Journey = { ...base, purse, payer, aim: aimOf(w, c.cell, goal), goal };
  s.all.push(j);
  ev(w, 'culture', 1, woven(w, ...setsOut(nameOf(j), V(c), j.aim, purse, payer)), c.cell);
}
/** The next stop: as near to the goal as a year allows, over good ground if there is any. */
function onward(w: World, j: Journey, goal: number): number {
  const m = w.m;
  const h = homeOf(w, j).cell;
  const sails = boats(w, h);
  const reach = LAW.walk + (m.nat?.beasts.length || w.res[h] ? LAW.ride * 0.5 : 0) + (sails ? LAW.sail * 0.6 : 0);
  const now = apart(m, j.at, goal);
  if (now <= reach * reach) return goal;
  let best = -1;
  let worth = 1e9;
  disk(w, j.at, reach, i => {
    if (!sails && m.mass[i] !== m.mass[j.at]) return;
    const d = apart(m, i, goal);
    if (d >= now) return;
    const town = w.city[i] && !w.cities[w.city[i]].dead ? 3 : 0;
    const v = Math.sqrt(d) + m.rough[i] * 1.5 - town + (hash(j.id, i, w.year) % 100) / 60;
    if (v < worth) {
      worth = v;
      best = i;
    }
  });
  return best;
}
/** What is worth writing down round here. Everything in it is so. */
function look(w: World, j: Journey): Seen | null {
  const m = w.m;
  const all: [number, string][] = [];
  // Nobody writes the same sentence twice into one book.
  const add = (weight: number, ...ways: string[]) => {
    const left = ways.filter(s => !j.notes.some(q => q.s === s));
    if (left.length) all.push([weight, pick(w, left)]);
  };
  let town: City | null = null;
  let ruin: City | null = null;
  for (const c of w.cities) {
    if (!c || apart(m, c.cell, j.at) > 9) continue;
    if (!c.dead) town = !town || c.pop > town.pop ? c : town;
    else if (!w.city[c.cell]) ruin = !ruin || c.peak > ruin.peak ? c : ruin;
  }
  const lair = (w.lairs ?? []).find(q => !q.gone && apart(m, q.cell, j.at) < 16);
  if (lair) {
    add(3, `They say that ${lair.name} lives here. I have seen the marks on the rock, and I believe them`, `I have seen ${lair.name}. It was far away, and I was glad of that`);
  }
  if (town) {
    const n = town.pop > 1.5 ? `About ${Math.round(town.pop)} thousand` : 'A few hundred';
    const p = w.pol[holder(w, town.cell)];
    add(2, `${V(town)}. ${n} people, and all of them asked where I was from`, `${V(town)}. ${n} people and one good inn`, `${V(town)}. ${n} people live here, and the bells do not agree what time it is`, `We came to ${V(town)} at night. ${n} people, all asleep, and one dog`);
    if (p) add(1.5, `In ${V(town)} they are ruled by ${p.ruler.name}, the ${styleOf(p)} of ${P(p)}. I was looked at, and let go`, `The soldiers here belong to ${P(p)}, and carry my bags to see what is in them`);
    const work = town.wonders.filter(q => !q.gone).pop();
    if (work) add(3, `In ${V(town)} stands the ${work.name}. I had been told about it and had not believed it`, `The ${work.name} in ${V(town)}. I walked round it twice, and paid twice`);
    const f = w.religions[w.rel[town.cell]];
    if (f && f.id !== w.rel[homeOf(w, j).cell]) add(1.5, `They follow ${F(f)} in ${V(town)}, and were sorry for me`, `In ${V(town)} they pray to somebody else, at the same hours`);
    const feast = feastsOf(w, w.cul[town.cell]).filter(q => q.cul !== j.cul);
    if (feast.length) add(1.6, `They keep a day here that is called ${pick(w, feast).name}. I was given a hat`, `In ${V(town)} they told me about ${pick(w, feast).name}. I am sorry that I missed it, or that I will not`);
    const folk = w.cultures[w.cul[town.cell]];
    if (folk && folk.id !== j.cul) add(1.2, `The people here are ${folk.name}. We drew things in the sand until we understood each other`, `I have learnt to count to ten in the language of the ${folk.name}. They clapped`, `The ${folk.name} say that strangers bring rain. It rained. I have never been so well treated`);
    if (w.plag[town.cell] > 0.05) add(4, `There is sickness in ${V(town)}. We did not go in`, `In ${V(town)} the doors are marked. We bought bread through a window`);
    if (w.unrest[town.cell] > 0.5) add(2, `In ${V(town)} people stop talking when a stranger comes in, and then talk about the taxes`);
  }
  if (ruin) add(2.5, `Walls, and nobody. Shepherds say that it was called ${V(ruin)}`, `We slept in what is left of ${V(ruin)}. Somebody had once cared a great deal about the tiles`);
  const wild = COUNTRY[m.biome[j.at] as B];
  if (wild) add(town ? 0.7 : 2, ...wild);
  if (m.coast[j.at]) add(0.8, 'The sea again. It is the same one, or says that it is', 'A coast. The fishermen here point at the horizon and shrug, exactly as ours do');
  if ((m.mana?.[j.at] ?? 0) > 0.6) add(2, 'The ground hums here. The mules will not lie down on it');
  const s = wpick(w, all, q => q[0])?.[1];
  if (!s) return null;
  const seen: Seen = { y: w.year, cell: j.at, s };
  const tall = BIGGER.filter(l => !j.notes.some(q => q.lie === l));
  if (tall.length && chance(w, clamp(j.who.wile * 0.4 - j.who.loyal * 0.25))) seen.lie = pick(w, tall);
  return seen;
}
const finish = (w: World, j: Journey, how: NonNullable<Journey['end']>['how'], s: string) => {
  j.end = { y: w.year, how, s };
};
/** Whether this year is the last one, and why. */
function peril(w: World, j: Journey): string | null {
  const m = w.m;
  const b = m.biome[j.at];
  const near = nearCity(w, j.at);
  const all: [string, number][] = [
    [`Went to sleep near ${near} and did not wake up`, 0.3],
    [`Fell ill near ${near}, of something that nobody there had a name for`, 0.4 + m.sick[j.at] * 2],
    [`Was robbed on the road near ${near}, and did not give up the notes`, 0.4 + w.unrest[j.at]],
  ];
  if (b === B.Desert) all.push([`Did not reach the next well, near ${near}`, 1.6]);
  if (b === B.Tundra || b === B.Ice || b === B.Taiga) all.push([`Was surprised by the winter near ${near}`, 1.4]);
  if (b === B.Mountain) all.push([`Was lost in the snow on a pass near ${near}`, 1.2]);
  if (m.coast[j.at] && boats(w, homeOf(w, j).cell)) all.push([`Went down with a ship off ${near}`, 0.8]);
  const lair = (w.lairs ?? []).find(q => !q.gone && apart(m, q.cell, j.at) < 9);
  if (lair) all.push([`Went to have a closer look at ${lair.name}`, 1.5]);
  const sum = all.reduce((n, q) => n + q[1], 0);
  return chance(w, LAW.dies * sum * 0.5 * num(w, 'journeys.danger')) ? wpick(w, all, q => q[1])![0] : null;
}
const BOOKS = ['The Long Way Round', 'What Lies Behind the Hills', 'Eleven Rivers', 'On Foot', 'A Description of Everything', 'Where the Map Ends', 'The Other Side', 'Notes of a Guest', 'Bad Roads', 'Further', 'A Blanket and a Knife', 'Strangers Are Usually Kind'];
function home(w: World, j: Journey) {
  const c = homeOf(w, j);
  const who = nameOf(j);
  if (c.dead) {
    finish(w, j, 'nobody', `Came back to ${V(c)}, and there was nobody left`);
    ev(w, 'culture', 1, fresh(w, cameToNothing(who, V(c))), c.cell);
    return;
  }
  const s = w.journeys!;
  const years = w.year - j.y;
  if (know(w, c.cell, TK.writing) && j.notes.length > 1) {
    const farthest = j.way.reduce((a, i) => (apart(w.m, i, c.cell) > apart(w.m, a, c.cell) ? i : a), c.cell);
    const folk = w.cultures[w.cul[farthest]];
    const far = nearCity(w, farthest).replace(/\[\[\w+\|([^\]]+)\]\]/g, '$1');
    const titles = [
      ...BOOKS,
      ...(far === c.name ? [] : [`From ${c.name} to ${far} and Back`]),
      `${years} Years on Foot`,
      `Letters to ${c.name}`,
      `The Travels of ${j.who.name}`,
      ...(folk && folk.id !== j.cul ? [`Among the ${folk.name}`, `What the ${folk.name} Eat`] : []),
    ].filter(b => !s.all.some(q => q.book === b));
    j.book = pick(w, titles);
  }
  const saw = new Set(s.seen[j.cul] ?? []);
  for (const i of j.way) saw.add(squareOf(w.m, i));
  s.seen[j.cul] = [...saw].sort((a, b) => a - b);
  thrive(c, 1 + 0.06 * num(w, 'journeys.worth'));
  const p = w.pol[holder(w, c.cell)];
  if (p && j.purse === 'king') p.legit = clamp(p.legit + 0.05);
  const met = new Set(j.way.map(i => holder(w, i)));
  for (const id of met) {
    const o = w.pol[id];
    if (!p || !o || o.died || o === p || foes(w, p.id, id)) continue;
    relOf(p, id).op = clamp(relOf(p, id).op + 0.08, -1, 1);
    relOf(o, p.id).op = clamp(relOf(o, p.id).op + 0.08, -1, 1);
  }
  // One thing that was ordinary somewhere else.
  const news = TECHS.filter(
    t => !know(w, c.cell, t.id) && PRE[t.id].every(k => know(w, c.cell, k)) && j.way.some(i => know(w, i, t.id)),
  );
  const gift = news.length && chance(w, 0.55 * num(w, 'journeys.learn')) ? pick(w, news) : null;
  if (gift) learn(w, c.cell, gift.id);
  finish(w, j, 'home', `Came home to ${V(c)} after ${years} years${j.book ? `, and wrote “${j.book}”` : ''}${gift ? `. ${V(c)} has known ${gift.name.toLowerCase()} since` : ''}`);
  const line = woven(w, ...comesHome(who, V(c), years, j.book ? `“${j.book}”` : null));
  ev(w, 'culture', gift ? 2 : 1, gift ? line + fresh(w, learned(V(c), gift.name.toLowerCase())) : line, c.cell);
}
/** The one who was looked for, if this is the place. */
function find(w: World, j: Journey) {
  const old = w.journeys!.all.find(q => q.id === j.after);
  if (!old) return;
  old.found = j.id;
  const near = nearCity(w, old.at);
  const alive = old.end?.how === 'stayed' && w.year - old.who.born < 75;
  j.notes.push({ y: w.year, cell: j.at, s: alive ? `Found ${old.who.name}. We did not know what to say, and then we could not stop` : `Found where ${old.who.name} lies. I put the stones straight` });
  ev(w, 'culture', 1, woven(w, ...(alive ? foundAlive : foundDead)(nameOf(j), nameOf(old), near)), j.at);
}
function year(w: World, j: Journey) {
  if (j.held && w.year < j.held) return;
  delete j.held;
  if (w.year - j.who.born > 74) return void finish(w, j, 'lost', `Grew too old for the road near ${nearCity(w, j.at)}`);
  const c = homeOf(w, j);
  if (!j.back && w.year - j.y > LAW.patience) j.back = true;
  const next = onward(w, j, j.back ? c.cell : j.goal);
  if (next < 0) {
    // No way on. Those who are already on the way home are stuck where they are.
    if (j.back) return void finish(w, j, 'stayed', `Found no way home, and stayed near ${nearCity(w, j.at)}`);
    j.back = true;
    return;
  }
  j.at = next;
  note(j.way, next, 40);
  if (j.back && next === c.cell) return home(w, j);
  const seen = look(w, j);
  if (seen) note(j.notes, seen, 24);
  if (!j.back && next === j.goal) {
    j.back = true;
    if (j.after !== undefined) find(w, j);
  }
  const fate = peril(w, j);
  if (fate) {
    finish(w, j, 'lost', fate);
    if (!c.dead) ev(w, 'culture', 0, fresh(w, lostTo(nameOf(j), V(c))), c.cell);
    return;
  }
  const town = w.city[next] ? w.cities[w.city[next]] : null;
  const p = w.pol[holder(w, next)];
  const own = w.pol[holder(w, c.cell)];
  if (p && own && p !== own && foes(w, p.id, own.id) && chance(w, 0.3)) {
    j.held = w.year + 2 + rint(w, 4);
    const before = j.notes.filter(q => q.s.startsWith('Arrested')).length;
    const says = [
      `Arrested by ${P(p)} as a spy. I have shown them the drawings of birds. They are looking for the code`,
      `Arrested as a spy again, by ${P(p)} this time. I asked for the cell with the window`,
      `Arrested by ${P(p)}. I have begun to give the prisons marks`,
    ];
    if (before < says.length) j.notes.push({ y: w.year, cell: next, s: says[before] });
  } else if (town && !town.dead && !j.after && rnd(w) < LAW.stays * (1.3 - j.who.amb)) {
    finish(w, j, 'stayed', `Stayed in ${V(town)}. There was somebody at the well`);
  }
}
export function journeys(w: World) {
  const s = (w.journeys ??= { next: 1, all: [], seen: {} });
  for (const j of travelling(w)) year(w, j);
  begin(w);
  if (s.all.length > LAW.kept) {
    const k = s.all.findIndex(j => j.end);
    if (k >= 0) s.all.splice(k, 1);
  }
}
