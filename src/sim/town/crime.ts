// What goes wrong in a town: thieves and swindlers when there is something to take, worse things when nobody is watching,
// and crowds in the street when enough people have had enough. How often follows from hunger, crowding and the watch.
import { P, V, ev, fresh } from '../core';
import { RIOTS } from '../tellings';
import { clamp } from '../dmath';
import { personName } from '../language';
import { chance, pick, rint, wpick } from '../rng';
import type { City, World } from '../types';
import type { Life } from './buildings';
import type { Civic } from './index';

interface Crime {
  /** How much the town invites it. */ from: (l: Life, s: Civic) => number;
  /** The ways it goes. */ say: (n: string, c: string) => string[];
  /** What it does: unrest, and share of trade lost. */ hurts: [number, number];
  big?: number;
}
const CRIMES: Record<string, Crime> = {
  bread: {
    from: l => l.hunger * 1.4,
    say: (n, c) => [
      `${n} is hanged in ${c} for stealing bread. The baker comes to watch, and goes home early`,
      `${n} takes a loaf in ${c} and runs. The crowd runs too, in front of the watch, and very slowly`,
      `${n} steals a goose in ${c}, for nine people. The judge has eaten, and it is a long sentence`,
    ],
    hurts: [0.05, 0],
  },
  purse: {
    from: l => 0.5 * l.trade,
    say: (n, c) => [
      `${n}, who has robbed every market stall in ${c}, is caught because of a new hat`,
      `${n} cuts purses in ${c} during a hanging, which was for cutting purses`,
      `${n} of ${c} is caught with forty purses and a very good memory of whose they were. All of them are given back, empty`,
    ],
    hurts: [0, 0.02],
  },
  coin: {
    from: l => l.trade * l.rich,
    say: (n, c) => [
      `Half the coins in ${c} turn out to be painted lead. ${n} made them, and very well`,
      `A merchant in ${c} bites a coin and leaves a tooth mark in it. By evening ${n} has left town with a small, heavy box`,
    ],
    hurts: [0.02, 0.08],
  },
  house: {
    from: l => 0.4 * l.rich,
    say: (n, c) => [
      `${n} sells the same house in ${c} to eleven families. All eleven move in`,
      `${n} collects money in ${c} for a ship to an island where the trees give butter. There is a waiting list`,
      `${n} of ${c} has been a count for nine years. A real one comes to visit, and asks after the family`,
    ],
    hurts: [0.01, 0.02],
  },
  beggars: {
    from: l => l.hunger + 0.3 * l.war,
    say: (n, c) => [
      `The beggars of ${c} choose a king, ${n}, who turns out to be better at it than the real one`,
      `The beggars of ${c} go on strike. ${n} speaks for them. By the third day the rich are asking where they are`,
    ],
    hurts: [0.01, 0],
  },
  smuggler: {
    from: l => l.sea * l.trade * 0.8,
    say: (n, c) => [
      `${n} has been bringing goods into ${c} through the drains for years. The customs men had bought most of them`,
      `Four coffins are carried into ${c} in one week, for the same dead uncle. ${n} is asked to open one, and it is full of silk`,
      `${n} of ${c} imports horses that are very fat on the way in and thin on the way out`,
    ],
    hurts: [0, 0.03],
  },
  knife: {
    from: (l, s) => s.crime * 0.8,
    say: (n, c) => [
      `Somebody is killing people in ${c} at night. It is ${n}, a quiet neighbour. Everyone says so afterwards`,
      `Three people are found by the river in ${c} in one month, all with their shoes polished. ${n}, a shoemaker, had thought it only right`,
      `The killings in ${c} stop when ${n} falls ill, and begin again when ${n} is better. A nurse works it out`,
      `${n} has been helping the watch of ${c} to look for a murderer, with excellent ideas about where to look. All of them were wrong`,
    ],
    hurts: [0.06, 0.02],
    big: 1,
  },
  poison: {
    from: (l, s) => s.crime * 0.4 + 0.3 * l.court,
    say: (n, c) => [
      `${n} of ${c} has buried five husbands. The sixth asks for the soup to be tasted first`,
      `${n} of ${c} inherits from an uncle, an aunt and two cousins in one winter, and then asks the wrong cook for a recipe`,
      `Rich people in ${c} begin to keep a cat at table. ${n}, who sells to cooks, sells up`,
    ],
    hurts: [0.01, 0],
  },
  gang: {
    from: (l, s) => s.crime * l.unrest * 1.6,
    say: (n, c) => [
      `Whole streets of ${c} pay ${n} so that nothing happens to them. The watch pays too`,
      `${n} settles quarrels in ${c} for a tenth of whatever they are about. People stop going to the judge, who takes a third`,
    ],
    hurts: [0.05, 0.06],
    big: 1,
  },
  grain: {
    from: l => l.hunger * l.rich * 1.3,
    say: (n, c) => [
      `${n} buys all the grain in ${c} in autumn and sells it in spring. By summer ${n} has moved away`,
      `Two barns full of grain are found in ${c}, behind a wall that ${n} had said was a wall. The bread queue goes to have a look`,
    ],
    hurts: [0.08, 0.02],
  },
  relic: {
    from: l => 0.35 * l.faith,
    say: (n, c) => [
      `${n} sells pilgrims in ${c} the finger of a saint. It is the ninth finger sold this year`,
      `Tears run down a statue in ${c} every feast day. ${n} is found behind it, with a sponge`,
      `${n} sells forgiveness in ${c} by the ounce, and it is found to be mostly flour`,
    ],
    hurts: [0, 0.01],
  },
};
const RIOT = { at: 0.95, chance: 0.16 };

export function crimes(w: World, c: City, s: Civic, l: Life) {
  const heat = s.crime + l.unrest;
  const p = w.own[c.cell] ? w.pol[w.own[c.cell]] : null;
  if (c.pop > 6 && heat > RIOT.at && chance(w, RIOT.chance * (heat - 0.6))) {
    crowd(w, c, l);
    return;
  }
  if (c.pop < 4 || !chance(w, 0.05 * s.crime + 0.004)) return;
  const k = wpick(w, Object.keys(CRIMES), q => CRIMES[q].from(l, s));
  if (!k) return;
  const x = CRIMES[k];
  const name = personName(w, w.langs, w.cultures[w.cul[c.cell]].lang, chance(w, 0.4));
  w.unrest[c.cell] = clamp(w.unrest[c.cell] + x.hurts[0]);
  c.trade *= 1 - x.hurts[1];
  ev(w, 'city', c.pop > 80 && p?.cap === c.cell ? (x.big ?? 0) : 0, fresh(w, x.say(name, V(c))), c.cell);
}
/** People in the street. What they are called depends on whether anyone writes it down, and on who does. */
function crowd(w: World, c: City, l: Life) {
  const i = c.cell;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const over =
    l.hunger > 0.45
      ? 'the price of bread'
      : l.thirst > 0.6
        ? 'who gets the water'
        : l.war > 0.7
          ? 'the war'
          : l.strangers > 0.4
            ? 'who the town belongs to'
            : l.faith > 0.6
              ? 'a sermon'
              : 'the taxes';
  const calm = l.era >= 6 && l.open > 0.45;
  if (calm) {
    w.unrest[i] = clamp(w.unrest[i] - 0.18);
    if (p) p.legit = clamp(p.legit - 0.02);
    ev(
      w,
      'city',
      c.pop > 150 ? 1 : 0,
      `Half of ${V(c)} walks through the streets with signs about ${over}. Nobody is hurt, and ${p ? `${P(p)} promises to think about it` : 'nobody answers'}`,
      i,
    );
    return;
  }
  c.pop *= 0.985;
  c.trade *= 0.9;
  w.unrest[i] = clamp(w.unrest[i] - 0.22);
  w.dev[i] *= 0.95;
  if (p) p.legit = clamp(p.legit - 0.025);
  const end = pick(w, l.court ? RIOTS.end.court : RIOTS.end.town).replace('DAYS', `${2 + rint(w, 9)}`);
  ev(
    w,
    'city',
    c.pop > 40 || p?.cap === i ? 1 : 0,
    fresh(w, [
      `Riots in ${V(c)} over ${over}. ${end}`,
      `${pick(w, RIOTS.start[over]).replace('CITY', V(c))}. ${end}`,
      `${pick(w, RIOTS.start[over]).replace('CITY', V(c))}. ${end}`,
    ]),
    i,
  );
}
