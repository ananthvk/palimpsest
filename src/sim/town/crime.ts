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
      `A sack of flour leaves a white line through ${c}, all the way to the door of ${n}. The watch follows it slowly, and finds the children asleep`,
      `${n} of ${c} breaks into a mill, eats, sweeps the floor and leaves a note`,
      `A pig is missing in ${c}. ${n} has a cradle by the fire, and will not let the watch look at the baby`,
      `The bakers of ${c} put bars on their windows. ${n} has a very thin son`,
    ],
    hurts: [0.05, 0],
  },
  purse: {
    from: l => 0.5 * l.trade,
    say: (n, c) => [
      `${n}, who has robbed every market stall in ${c}, is caught because of a new hat`,
      `${n} cuts purses in ${c} during a hanging, which was for cutting purses`,
      `${n} of ${c} is caught with forty purses and a very good memory of whose they were. All of them are given back, empty`,
      `${n} teaches children in ${c} to pick pockets, with a coat full of bells`,
      `${n} faints in the market of ${c} three times a week. Those who help feel lighter afterwards`,
      `A preacher in ${c} talks about greed until everybody weeps. ${n} works the back rows`,
      `${n} has six fingers on one hand and is the best thief in ${c}, and the easiest to describe`,
      `${n} of ${c} returns a stolen ring, because it was ugly. That is the mistake`,
    ],
    hurts: [0, 0.02],
  },
  coin: {
    from: l => l.trade * l.rich,
    say: (n, c) => [
      `Half the coins in ${c} turn out to be painted lead. ${n} made them, and very well`,
      `A merchant in ${c} bites a coin and leaves a tooth mark in it. By evening ${n} has left town with a small, heavy box`,
      `${n} shaves a little silver from every coin that passes through ${c}. After ten years it is a silver table`,
      `The new coins in ${c} are better than the old ones. They are also made by ${n}, in a cellar`,
      `${n} promises the merchants of ${c} to turn lead into gold, and needs only some gold to begin with`,
      `The scales in half the shops of ${c} come from ${n}, and so does the difference`,
      `${n} pays for a house in ${c} with a chest of coins. The top layer is real`,
    ],
    hurts: [0.02, 0.08],
  },
  house: {
    from: l => 0.4 * l.rich,
    say: (n, c) => [
      `${n} sells the same house in ${c} to eleven families. All eleven move in`,
      `${n} collects money in ${c} for a ship to an island where the trees give butter. There is a waiting list`,
      `${n} of ${c} has been a count for nine years. A real one comes to visit, and asks after the family`,
      `${n} sells the only bridge of ${c} to a man from the country, who sets up a table and begins to collect`,
      `${n} arrives in ${c} as a doctor, stays as a judge and leaves as a widow. The watch is looking for three people`,
      `A lost heir comes home to a rich family in ${c}. It is ${n}. The dog is the only one who says so`,
      `${n} reads the future of the ladies of ${c}, and has asked their maids about the past`,
      `${n} is collecting for the poor of ${c}. The poor of ${c} have heard about it too`,
      `${n} marries in ${c} for the fifth time this year. The guests of the second wedding know the speech`,
    ],
    hurts: [0.01, 0.02],
  },
  beggars: {
    from: l => l.hunger + 0.3 * l.war,
    say: (n, c) => [
      `The beggars of ${c} choose a king, ${n}, who turns out to be better at it than the real one`,
      `The beggars of ${c} go on strike. ${n} speaks for them. By the third day the rich are asking where they are`,
      `A blind man in ${c} is run over by a cart that he had seen coming. ${n} manages forty more like him`,
      `${n} rents out crutches in ${c}, by the day`,
      `${n} dies on the temple steps in ${c}, after thirty years of begging there. There is enough gold in the mattress for a hospital`,
      `The best corners in ${c} are written down in a book, with names and hours. ${n} keeps the book`,
    ],
    hurts: [0.01, 0],
  },
  smuggler: {
    from: l => l.sea * l.trade * 0.8,
    say: (n, c) => [
      `${n} has been bringing goods into ${c} through the drains for years. The customs men had bought most of them`,
      `Four coffins are carried into ${c} in one week, for the same dead uncle. ${n} is asked to open one, and it is full of silk`,
      `${n} of ${c} imports horses that are very fat on the way in and thin on the way out`,
      `Every fishing boat of ${c} goes out at night and comes back without fish. ${n} buys the drinks`,
      `The customs house of ${c} is robbed by ${n}, who only wants the stamps`,
      `A procession with a very large saint enters ${c} and pays no duty. ${n} is inside the saint`,
      `The tide leaves a hundred barrels on the beach at ${c}. By the time the watch has its boots on there is only ${n}, looking at the sunrise`,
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
      `A song about a murder is popular in ${c} before the body is found. ${n} wrote it`,
      `${n} of ${c} lets rooms to travellers. The travellers are never seen to leave`,
      `Letters come to the watch of ${c} in a fine hand, saying where to dig. After the fourth, a schoolteacher knows the hand. It is that of ${n}`,
      `A dog in ${c} keeps going to the same cellar. ${n} had an answer for the neighbours, but none for the dog`,
      `Nobody in ${c} walks home alone this winter. Those who can afford it are walked home by ${n}, and that is how it is found out`,
      `${n} confesses in ${c} to a murder, and then to eight that nobody had noticed`,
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
      `A cook in ${c} is praised for a stew by everybody who is still able. ${n} had wanted only one of them`,
      `${n} of ${c} sells a powder for difficult uncles. It is called sugar on the bill`,
      `Two sisters in ${c} each invite the other to dinner. ${n} is the one who had not eaten`,
      `The old lord’s doctor, cook and heir are the same person, it turns out in ${c}: ${n}`,
      `${n} of ${c} grows flowers that no bee will go near, and is a widow again`,
    ],
    hurts: [0.01, 0],
  },
  gang: {
    from: (l, s) => s.crime * l.unrest * 1.6,
    say: (n, c) => [
      `Whole streets of ${c} pay ${n} so that nothing happens to them. The watch pays too`,
      `${n} settles quarrels in ${c} for a tenth of whatever they are about. People stop going to the judge, who takes a third`,
      `${n} buries a rival in ${c} with forty carriages, sends the largest wreath, and is thanked by the family`,
      `A new inn in ${c} burns twice. The third time the owner goes to see ${n} first, and it does not burn`,
      `${n} is arrested in ${c}. By evening every witness has remembered being somewhere else`,
      `The docks, the dice and the undertakers of ${c} belong to ${n}, who gives generously to the temple`,
      `In ${c} a judge finds a horse’s head on the bench, sends it to the kitchen, and carries on. ${n} is said to be impressed`,
    ],
    hurts: [0.05, 0.06],
    big: 1,
  },
  grain: {
    from: l => l.hunger * l.rich * 1.3,
    say: (n, c) => [
      `${n} buys all the grain in ${c} in autumn and sells it in spring. By summer ${n} has moved away`,
      `Two barns full of grain are found in ${c}, behind a wall that ${n} had said was a wall. The bread queue goes to have a look`,
      `${n} tells everybody in ${c} that the harvest is lost, buys, and then finds that it was not lost after all`,
      `The bread in ${c} has been one third chalk since the winter. ${n} is made to eat a loaf in public`,
      `A ship full of wheat waits outside ${c} for the price to rise. ${n} owns it. Some people swim out`,
      `${n} of ${c} prays loudly for rain, and more quietly, in the barn, for a little less of it`,
    ],
    hurts: [0.08, 0.02],
  },
  relic: {
    from: l => 0.35 * l.faith,
    say: (n, c) => [
      `${n} sells pilgrims in ${c} the finger of a saint. It is the ninth finger sold this year`,
      `Tears run down a statue in ${c} every feast day. ${n} is found behind it, with a sponge`,
      `${n} sells forgiveness in ${c} by the ounce, and it is found to be mostly flour`,
      `A hermit outside ${c} has eaten nothing for a year. ${n} is seen going up the hill with a basket`,
      `${n} sells water in ${c} from a holy spring. The bucket is known from the well behind the inn`,
      `The bones of a holy woman are shown in ${c}. A butcher in the front row says something, and ${n} closes the box`,
      `${n} hears the voice of heaven in ${c}. Heaven would like a house with a garden`,
      `A dead man sits up at his funeral in ${c} and praises ${n}, who had prayed over him. He also sat up in the last town`,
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
