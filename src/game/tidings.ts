// What a town has heard of the wide world: how long news takes to get there, which way it came, and what it had become by then.
// News walks, rides, sails and later runs along a wire. Nothing here changes the world. It is read off roads, seas and crafts.
import { PHRASE } from '../sim/words/phrases';
import { C, know, V } from '../sim/core';
import { apart } from '../sim/around';
import { foes } from '../sim/realm';
import { hash, hash01 } from '../sim/rng';
import { B } from '../sim/terrain';
import { TK } from '../sim/tech';
import type { City, Ev, EvKind, World } from '../sim/types';
import { livingPeoples } from './living';

/** Days a messenger needs across one province, or one stretch of sea. A guess that holds for a province a few days wide. */
const DAYS = {
  walk: 5,
  /** Nobody lives there who could give directions. */ empty: 2.2,
  ride: 0.55,
  road: 0.6,
  /** Between two realms at war. */ front: 5,
  boat: 4,
  sail: 1.6,
  steam: 0.6,
  /** To load, wait for wind and be cheated. */ port: 6,
  rail: 0.4,
  fly: 0.12,
  wire: 0.02,
  air: 0.004,
};
/** Years a piece of news stays news, days after which nobody passes it on, and days within which it is no news at all. */
const FRESH = 8;
const LOST = 1100;
const NEAR = 12;
const MOST = 7;

export interface Tiding {
  /** What happened, as the chronicle has it. */ s: string;
  y: number;
  /** How long it took, in words. */ after: string;
  /** Through how many peoples it came. */ mouths: number;
  /** What was understood here, if that is something else. */ heard?: string;
}
export interface TidingsD {
  came: Tiding[];
  /** Known elsewhere, but not here yet. */ coming: { s: string; y: number; left: string }[];
  /** Things that happened where no news comes from. */ never: number;
  /** A town far away that news still comes from, and how long that takes. */ far?: { town: string; after: string };
  how: string;
}

interface Ways {
  days: Float32Array;
  mouths: Uint8Array;
}
/** Days across one step. Endless where nobody can go. */
function stepDays(w: World, i: number, j: number, paved: Set<number>): number {
  const m = w.m;
  const both = (t: number) => know(w, i, t) && know(w, j, t);
  if (m.land[i] && m.land[j]) {
    if (w.pop[i] > 0 && w.pop[j] > 0) {
      if (both(TK.radio)) return DAYS.air;
      if (both(TK.telegraph)) return DAYS.wire;
      if (both(TK.flight)) return DAYS.fly;
    }
    let d = DAYS.walk * (0.6 + 0.8 * m.rough[j]);
    if (w.pop[j] <= 0) d *= DAYS.empty;
    if (know(w, i, TK.railways)) d *= DAYS.rail;
    else if (know(w, i, TK.riding)) d *= DAYS.ride;
    if (paved.has(j)) d *= DAYS.road;
    if (w.own[i] !== w.own[j] && foes(w, w.own[i], w.own[j])) d *= DAYS.front;
    return d;
  }
  return m.land[i] || m.land[j] ? DAYS.port : 0;
}
/** How long news takes from everywhere to one town, over the quickest way there is. Ships are as good as those the town knows. */
export function newsWays(w: World, town: City): Ways {
  const m = w.m;
  const days = new Float32Array(m.n).fill(Infinity);
  const mouths = new Uint8Array(m.n);
  const paved = new Set((w.roads ?? []).flatMap(r => r.path));
  const at = town.cell;
  const sea = know(w, at, TK.steam) ? DAYS.steam : know(w, at, TK.sailing) ? DAYS.sail : know(w, at, TK.boats) ? DAYS.boat : Infinity;
  const ocean = know(w, at, TK.ocean) || know(w, at, TK.steam);
  // Buckets of half a day: quick, and as exact as a messenger.
  const line: number[][] = [[at]];
  days[at] = 0;
  for (let q = 0; q < line.length; q++) {
    for (let k = 0; k < (line[q]?.length ?? 0); k++) {
      const i = line[q][k];
      if (Math.floor(days[i] * 2) !== q) continue;
      for (let e = 0; e < 8; e++) {
        const j = m.nb[i * 8 + e];
        if (j < 0) continue;
        const wet = !m.land[j];
        if (wet && m.biome[j] === B.Ocean && !ocean) continue;
        const d = days[i] + (stepDays(w, j, i, paved) + (wet ? sea : 0)) * (e & 1 ? 1.35 : 1);
        if (!(d < days[j] - 1e-4) || d > LOST) continue;
        days[j] = d;
        // A voice out of the air is heard as it was spoken.
        const direct = know(w, i, TK.radio) && know(w, j, TK.radio);
        const handed = !direct && m.land[j] && w.pop[j] > 0 && m.land[i] && w.cul[i] !== w.cul[j];
        mouths[j] = Math.min(20, mouths[i] + (handed ? 1 : 0));
        (line[Math.floor(d * 2)] ??= []).push(j);
      }
    }
  }
  return { days, mouths };
}
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
/** A stretch of time in the words of somebody who has no clock. */
export function lasting(d: number): string {
  if (d < 1) return PHRASE.sameDay;
  if (d < 7) return 'a few days';
  if (d < 11) return 'a week';
  if (d < 45) return `${NUMBERS[Math.round(d / 7)]} weeks`;
  if (d < 345) return `${NUMBERS[Math.max(2, Math.round(d / 30.4))]} months`;
  return d < 450 ? 'a year' : d < 640 ? 'a year and a half' : d < 900 ? 'two years' : 'three years';
}
/** What is left of a story when it has passed through a few hands, and through many. {at} is where it happened. */
const HEARD: Record<EvKind, [few: string[], many: string[]]> = {
  war: [
    ['They are fighting near {at}, and the price of iron says that it is serious', 'There was a battle at {at}. Both sides have thanked their gods for it', 'Somebody has won at {at}. The man who told it had left before the end', 'The horse traders have all gone to {at}, and that is never a good sign'],
    ['Near {at} the soldiers are eight feet tall and are paid in salt', 'At {at} two kings fought with their hands, and the river carried their hats away', 'A city called {at} has declared war on the sea', 'They have been fighting at {at} for so long that both armies speak the same language now', 'The war at {at} was about a pig, and the pig has won'],
  ],
  faith: [
    ['The priests at {at} have quarrelled, or have stopped quarrelling', 'There is something new to believe at {at}. It has rules about food', 'A pilgrim from {at} came by. He was very sure, and he did not say of what'],
    ['At {at} the gods walk about in the evening, and one of them owes money', 'The people of {at} pray to a door', 'At {at} they have found the place where the sky is fastened', 'Somebody at {at} died, came back, and complained about it'],
  ],
  state: [
    ['It is no longer clear who rules at {at}, and those who come from there change the subject', 'They have a new arrangement at {at}. Travellers are asked for different papers', 'The coins from {at} have a different head on them'],
    ['The people of {at} have sent their king back', '{at} was sold, with everybody in it, for a white horse', 'At {at} nobody rules on market days', 'The kingdom at {at} is run by a bell'],
  ],
  ruler: [
    ['There is somebody new on the throne near {at}, or the old one has a new beard', 'Somebody has died at {at} who had a lot of candles', 'They rang the bells at {at} for three days. For joy or the other thing, one could not tell'],
    ['The one who rules at {at} is a hundred and ten years old, and has been twice before', 'At {at} they are ruled by a pair of twins who do not speak', 'At {at} the crown is worn by whoever finds it', 'The one who rules at {at} has never been seen from behind'],
  ],
  culture: [
    ['They have a new way of doing things at {at}. It involves hats', 'People from {at} are being very pleased about something', 'They talk differently at {at} now, says the peddler, and does the voice'],
    ['At {at} everybody writes backwards, out of politeness', 'The people of {at} have forgotten how to whistle', 'At {at} they sleep standing, to save the beds', 'They count backwards at {at}, and are nearly done'],
  ],
  tech: [
    ['A clever thing was made at {at}. The merchant had seen it, and drew it on the table, wrong', 'At {at} they have found out how to do something. Their neighbours want it', 'They do it faster at {at} now. What they do is not agreed upon'],
    ['At {at} a man has built a second man', 'They have a wheel at {at} that remembers', 'At {at} they have caught the wind and make it turn a spit', 'They have a box at {at} which knows your name'],
  ],
  city: [
    ['They have built something at {at} that one can see from the road', 'The masons have come back from {at}, and will not stop talking about it', 'There is more of {at} than there was, says a man who sells stone'],
    ['At {at} there is a house so tall that its roof is in next week', 'The walls of {at} are made of bread, which is why nobody besieges it', '{at} has a gate that only opens for the honest, and has a crowd in front of it', 'They have dug so deep at {at} that they had to apologise to somebody'],
  ],
  nature: [
    ['Something terrible has happened at {at}. The caravan turned back a day before it', 'There are people on the road who come from {at}, with everything they still have', 'Nobody has come from {at} for a while, and the ones who did would not sit down'],
    ['The ground at {at} got up and left', '{at} is gone, and in its place there is a very large bird', 'A mountain walked through {at}, slowly, and shut the gate behind it', 'It has been night at {at} since the harvest'],
  ],
  trade: [
    ['Somebody at {at} has become rich, and somebody else has not', 'Prices have moved because of {at}. Nobody here can say which way was meant', 'There is a queue at {at}, and people have joined it who do not know what for'],
    ['In {at} the goats are paid wages', 'They have so much gold at {at} that they are ashamed of it', 'At {at} one can buy a year of somebody else’s life, second hand', 'The merchants of {at} have bought the moon, on credit'],
  ],
  god: [
    ['There was a sign at {at}. What of is being discussed', 'Something was seen in the sky over {at}, by people who are usually sober', 'A cow at {at} has done something that cows do not do'],
    ['A hand came out of the clouds at {at} and moved a cow', 'At {at} it rained upwards, and they have kept some', 'The well at {at} answers questions, but only about fish', 'A god was seen at {at}, asking for the way'],
  ],
  era: [['They say that a new time has begun', 'Something has changed everywhere, says a man who has not been everywhere'], ['They say that the world ended at {at}, and that it was a Thursday', 'Time has stopped at {at}. The inn is still open']],
};
/** The nearest town that stands, as what a teller would name. */
function placeOf(w: World, cell: number): string {
  let best: City | undefined;
  let near = 90;
  for (const c of w.cities) {
    if (!c || c.dead) continue;
    const d = apart(w.m, c.cell, cell);
    if (d < near) [near, best] = [d, c];
  }
  if (best) return V(best);
  return w.pop[cell] > 0 && w.cultures[w.cul[cell]] ? `a place of the ${C(w.cultures[w.cul[cell]])}` : 'a place without a name';
}
/** `told` holds what was already heard, so that no two stories arrive in the same words. */
function heardAs(w: World, e: Ev, town: City, mouths: number, told: Set<string>): string | undefined {
  // One people hands a story on as it is, most of the time.
  const wear = mouths + 2 * hash01(e.c, e.y, town.id);
  if (wear < 1.6) return undefined;
  const all = HEARD[e.k][wear < 4 ? 0 : 1];
  const first = hash(e.c, e.y, town.id * 7);
  const say = all.map((_, k) => all[(first + k) % all.length]).find(t => !told.has(t));
  if (!say) return undefined;
  told.add(say);
  const s = say.replace('{at}', placeOf(w, e.c));
  return s.startsWith('[[') || !/^[a-z]/.test(s) ? s : s[0].toUpperCase() + s.slice(1);
}
function meansOf(w: World, at: number): string {
  if (know(w, at, TK.radio)) return 'It comes through the air, into every house';
  if (know(w, at, TK.telegraph)) return 'It comes along a wire as far as the wire goes, and on foot from there';
  const land = know(w, at, TK.railways) ? 'by rail' : know(w, at, TK.riding) ? 'on horseback' : 'on foot';
  const sea = know(w, at, TK.steam) ? 'by steamer' : know(w, at, TK.sailing) ? 'under sail' : know(w, at, TK.boats) ? 'in small boats along the coast' : '';
  return `It comes ${land}${sea ? ` and ${sea}` : ''}`;
}
/** What has reached one town, what is still on the road, and what will never be heard there. */
export function tidingsOf(w: World, id: number, evs: Ev[]): TidingsD | null {
  const town = w.cities[id];
  if (!town || town.dead || !w.pop[town.cell]) return null;
  const { days, mouths } = newsWays(w, town);
  const real = livingPeoples(w);
  const came: (Tiding & { on: number })[] = [];
  const coming: TidingsD['coming'] = [];
  const told = new Set<string>();
  let never = 0;
  for (let k = evs.length - 1; k >= 0 && evs[k].y > w.year - FRESH; k--) {
    const e = evs[k];
    if (e.i < 2 || e.c < 0 || e.y > w.year || days[e.c] < NEAR) continue;
    if (days[e.c] === Infinity) {
      never++;
      continue;
    }
    // It happened on some day of its year, and it is midsummer now.
    const on = e.y + hash01(e.c, e.y, 11) * 0.5 + days[e.c] / 365;
    const left = (on - w.year - 0.5) * 365;
    if (left > 0) coming.push({ s: e.s, y: e.y, left: lasting(Math.max(1, left)) });
    else came.push({ s: e.s, y: e.y, after: lasting(days[e.c]), mouths: mouths[e.c], heard: real ? undefined : heardAs(w, e, town, mouths[e.c], told), on });
  }
  let far: City | undefined;
  for (const c of w.cities) if (c && !c.dead && days[c.cell] < LOST && (!far || days[c.cell] > days[far.cell])) far = c;
  return {
    came: came
      .sort((a, b) => b.on - a.on)
      .slice(0, MOST)
      .map(({ s, y, after, mouths: through, heard }) => ({ s, y, after, mouths: through, heard })),
    coming: coming.slice(0, 4),
    never,
    far: far && far !== town && days[far.cell] > NEAR ? { town: V(far), after: lasting(days[far.cell]) } : undefined,
    how: meansOf(w, town.cell),
  };
}
