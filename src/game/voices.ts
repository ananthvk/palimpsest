// People in a town, talking. What they talk about is true there today: see TOPICS, each entry says when it is on people's
// minds. How they say it comes from who they are: a temper, a trade, an age, and the manner of speaking of their people,
// which is made from the land they live in. To give them something new to talk about, add a topic.
import { C, F, P, V, know } from '../sim/core';
import { personName, wordFor, type Concept } from '../sim/language';
import { CALLINGS } from '../sim/lives/callings';
import { openCallings } from '../sim/lives/work';
import { marksOf, SPOILED } from '../sim/accidents/marks';
import { herbName } from '../sim/herbs';
import { gangsIn } from '../sim/outlaws';
import { isReal } from '../sim/real';
import { hash, hash01, pick } from '../sim/rng';
import { heldBy } from '../sim/relics';
import { TK } from '../sim/tech';
import type { City, Polity, World } from '../sim/types';
import { beastsOf, plantsOf } from './view';

export interface Voice {
  name: string;
  /** Trade, age and people. */ who: string;
  says: string;
}
type Mood = 'bad' | 'good' | 'odd';
type Temper = 'bitter' | 'hopeful' | 'sly' | 'proud' | 'tired' | 'devout' | 'plain';
interface Topic {
  mood: Mood;
  /** How much it is on people's minds, 0 for not at all. */ on: (x: Ctx) => number;
  /** What they say about it. {kin} is somebody of theirs. */ says: (x: Ctx) => string[];
}
interface Ctx {
  w: World;
  c: City;
  p: Polity | null;
  g: { rng: number };
  god: string;
  foe: Polity | null;
  kin: string;
  trade: string;
  near: City | null;
}
const FAMILY = [
  'My brother {n}',
  'My daughter {n}',
  'My son {n}',
  'My cousin {n}',
  'Our neighbour {n}',
  'My aunt {n}',
  'The man who rents our loft, {n},',
  'My old teacher {n}',
];
const TOPICS: Record<string, Topic> = {
  hunger: {
    mood: 'bad',
    on: x => 3 * Math.max(0, 1 - (x.c.civic?.food ?? 1)),
    says: x => [
      'Bread costs what a coat used to cost, and coats have not become cheaper',
      `${x.kin} counts the beans now. Aloud, so that we all know`,
      'We eat at noon. It saves having to call the other two breakfast and supper',
      'The baker weighs every loaf twice, once for us and once for himself',
      'You can tell who has a cousin on a farm. They still have cheeks',
    ],
  },
  plenty: {
    mood: 'good',
    on: x => 0.7 * Math.max(0, (x.c.civic?.food ?? 1) - 1.3) + 0.4 * Math.max(0, x.w.boon[x.c.cell] - 1),
    says: x => [
      'The barns are so full that people have started to be polite about each other’s cooking',
      `${x.kin} was sent to buy flour and came back with flour and an opinion about flour`,
      'They are feeding bread to the ducks by the gate. My grandmother would have eaten the ducks',
      'Nobody here has been hungry for a while, and you can hear it in what they complain about',
    ],
  },
  thirst: {
    mood: 'bad',
    on: x => 3 * Math.max(0, 1 - (x.c.civic?.water ?? 1)),
    says: x => [
      'The queue at the well begins before it is light. Marriages have been arranged in it',
      `${x.kin} sells water from a barrel, and is becoming somebody`,
      'We wash on the day we are told, and on the other days we stand apart',
      'The well has gone brown again. The council has decided to call it clay',
    ],
  },
  cold: {
    mood: 'bad',
    on: x => 2 * Math.max(0, 1 - (x.c.civic?.fuel ?? 1)),
    says: x => [
      'There is not a fence left standing in our street. They were nice fences, and they burned well',
      `${x.kin} walks a whole day for wood now. The forest used to be at the end of the road`,
      'We have one warm room and eleven people in it, and one of them sings',
    ],
  },
  war: {
    mood: 'bad',
    on: x => (x.foe ? 2.2 : 0),
    says: x => [
      `${x.kin} went off against ${P(x.foe!)}. We lay a place at the table, and then we put it away again`,
      `They say we are winning against ${P(x.foe!)}. They said it last year too, a little further from here`,
      `I have nothing against anybody from ${P(x.foe!)}. I sold them pots for years. They paid`,
      `Horses first, then carts, then boys. That is what the war with ${P(x.foe!)} has taken from this street, in that order`,
      `Somebody asked what the war with ${P(x.foe!)} is about. Three people answered, and there was nearly a second war`,
    ],
  },
  ruler: {
    mood: 'odd',
    on: x => (x.p ? 1 : 0),
    says: x => {
      const r = x.p!.ruler;
      const age = x.w.year - r.born;
      return [
        r.stew > 0.65
          ? `Say what you like about ${r.name}, the roads are mended`
          : r.stew < 0.3
            ? `${r.name} has never once asked what a loaf costs. I would settle for a guess`
            : `${r.name} is all right. I have not met anybody who has met ${r.name}`,
        r.mart > 0.65
          ? `${r.name} looks at a map the way my uncle looks at a pie`
          : `${r.name} would sooner talk than fight, and does, at length, I am told`,
        age > 60
          ? `${r.name} is ${age}. Nobody says anything, but the black cloth has gone up in price`
          : age < 22
            ? `${r.name} is ${age}. I have shoes that are older`
            : `${x.kin} stood this close to ${r.name} at the last parade, and has not been bearable since`,
        r.piety > 0.65
          ? `${r.name} prays before every decision, and then the taxes go up. I do not know who to be angry with`
          : `You do not see ${r.name} at prayers much. You see the chair`,
      ];
    },
  },
  rot: {
    mood: 'bad',
    on: x => (x.p ? 2.5 * Math.max(0, x.p.rot - 0.35) : 0),
    says: x => [
      `To see the clerk you pay the porter. To pay the porter you have to know his brother. ${x.kin} knows his brother`,
      'My case has been before the judge for six years. We send him a goose at new year, and so does the other side',
      'There is a new office for complaints. It is upstairs, and there are no stairs',
    ],
  },
  gang: {
    mood: 'bad',
    on: x => (gangsIn(x.w, x.c.id).length ? 1.8 : 0),
    says: x => {
      const g = gangsIn(x.w, x.c.id)[0];
      const o = `[[o${g.id}|${g.name}]]`;
      return [
        `I do not know anything about ${o}. I have never heard of them, and neither has anybody else in this very quiet street`,
        `${x.kin} works for ${o} now. We say it is a job in transport`,
        `At least ${o} tell you the price first. The tax office just turns up`,
        `${g.boss.name} paid for the roof of the school. Everybody knows what with, and it does not leak`,
        `The watch walks down our street once a month, on the day that ${o} do not`,
      ];
    },
  },
  crime: {
    mood: 'bad',
    on: x => 1.6 * Math.max(0, (x.c.civic?.crime ?? 0) - 0.35),
    says: x => [
      'We have three locks. The last thief complimented us on the second one',
      `${x.kin} was robbed on the way home, and then again by somebody who had not heard`,
      'I carry two purses, one for me and one for whoever asks',
    ],
  },
  sick: {
    mood: 'bad',
    on: x => {
      const s = x.c.annals?.sick ?? [];
      return s.length && x.w.year - s[s.length - 1] < 8 ? 2.4 : 0;
    },
    says: x => [
      `${x.kin} was well on market day. That is the thing you cannot get used to`,
      'They have painted marks on some doors. People walk in the middle of the road',
      'The bell stopped ringing for each one. Now it rings once, in the evening, for all of them',
      'Everybody has a cure. The man who sold me mine is dead',
    ],
  },
  faith: {
    mood: 'odd',
    on: x => (x.w.rel2[x.c.cell] && x.w.rmix[x.c.cell] > 0.15 ? 1.6 : 0),
    says: x => {
      const a = F(x.w.religions[x.w.rel[x.c.cell]]);
      const b = F(x.w.religions[x.w.rel2[x.c.cell]]);
      return [
        `Half of my customers follow ${a} and the rest ${b}. I am very careful about the weather, and what I thank for it`,
        `${x.kin} has gone over from ${a} to ${b}. At supper we talk about the soup`,
        `There is a wall between the two graveyards, ${a} on the one side and ${b} on the other. The cats have not been told`,
      ];
    },
  },
  god: {
    mood: 'good',
    on: x => (x.god ? 0.5 + 0.5 * x.w.cultures[x.w.cul[x.c.cell]].tr[1] : 0),
    says: x => [
      `I asked ${x.god} for a sign and got a cold. I am still thinking about what it means`,
      `${x.kin} says ${x.god} hears everything. Then why, I say, do you shout`,
      `When it thunders I count, and when I get to ten I thank ${x.god}. I have always got to ten`,
      `We leave the first of everything for ${x.god}. It is gone by morning, and so is the dog`,
    ],
  },
  beast: {
    mood: 'bad',
    on: x => (lairNear(x) ? 2 : 0),
    says: x => {
      const q = lairNear(x)!;
      const b = `[[b${q.beast}|${q.name}]]`;
      return [
        `You get used to ${b}. You get used to counting the sheep, too`,
        `${x.kin} has seen ${b}. It gets a little larger each time we hear about it`,
        q.pact
          ? `They pay ${b} to leave us alone. I have asked whether I could be paid for that as well`
          : `Somebody ought to do something about ${b}. Somebody did, last year. We put up a stone`,
      ];
    },
  },
  spoiled: {
    mood: 'odd',
    on: x => (markNear(x) ? 2.2 : 0),
    says: x => {
      const q = markNear(x)!;
      return [
        `Do not go to ${q.town}. ${SPOILED[q.act].now}. My grandmother had a sister there`,
        `The masters say that ${q.town} was one mistake in a thousand. I asked how many they have made since`,
      ];
    },
  },
  relic: {
    mood: 'good',
    on: x => (heldBy(x.w, 'town', x.c.id).length ? 1.6 : 0),
    says: x => {
      const q = heldBy(x.w, 'town', x.c.id)[0];
      return [
        `People come from three rivers away to look at [[i${q.id}|${q.name}]]. I have lived next door for thirty years, and I keep meaning to go`,
        `${x.kin} touched [[i${q.id}|${q.name}]] once, as a child, and has been insufferable about the hand`,
      ];
    },
  },
  ban: {
    mood: 'odd',
    on: x => (x.p?.habit ? 1.3 : 0),
    says: x => {
      const h = x.p!.habit!;
      const n = herbName(x.w, h.key);
      return h.ban
        ? [
            `You can still get ${n}. You ask for the good tea, and look at the ceiling`,
            `Since they forbade ${n} it costs four times as much and is half chalk. ${x.kin} says so. I would not know`,
          ]
        : [
            `${x.kin} says that ${n} is a comfort. It must be, there has been nothing else in that house since spring`,
            `The ${n} house on the corner never closes. You see people go in who used to have horses`,
          ];
    },
  },
  neighbour: {
    mood: 'odd',
    on: x => (x.near ? 1 : 0),
    says: x => [
      `They think a great deal of themselves in ${V(x.near!)}. We have been there. It is a street with a hat on`,
      `Everything is cheaper in ${V(x.near!)}, until you have walked home with it`,
      `${x.kin} married somebody from ${V(x.near!)}. We visit at new year, and stay at an inn`,
      `If you hear that we burned the bridge to ${V(x.near!)}, that was a different time, and it was also a very bad bridge`,
    ],
  },
  mixed: {
    mood: 'odd',
    on: x => (x.w.cul2[x.c.cell] && x.w.mix[x.c.cell] > 0.15 ? 1.4 : 0),
    says: x => {
      const o = C(x.w.cultures[x.w.cul2[x.c.cell]]);
      return [
        `The ${o} in the lower streets put too much of something in their food. I have it every week`,
        `My children speak to each other the way the ${o} do. I only understand it when it is about me`,
        `They were here before us, the ${o} say. I said, then you will know where the old wells are`,
      ];
    },
  },
  empire: {
    mood: 'bad',
    on: x => (x.p && x.p.cul !== x.w.cul[x.c.cell] ? 1.7 : 0),
    says: x => [
      `The tax man is one of the ${C(x.w.cultures[x.p!.cul])}. He has learned one sentence of our language, and it has a number in it`,
      `They have changed the signs. We know where the baker is, so it only annoys the strangers`,
      `${x.kin} says good morning to the soldiers. Somebody has to live here afterwards, that is the argument`,
    ],
  },
  ruins: {
    mood: 'odd',
    on: x => (x.c.over ? 0.9 : 0),
    says: x => [
      `When you dig a cellar here you find somebody else’s cellar. Theirs were better`,
      `We have a pot from the old town of ${x.w.cities[x.c.over!].name}. It does not leak, and ours does`,
    ],
  },
  scar: {
    mood: 'bad',
    on: x => ((x.c.scars ?? []).some(s => x.w.year - s[0] < 60) ? 1.8 : 0),
    says: x => {
      const s = x.c.scars![x.c.scars!.length - 1];
      return [
        `My mother does not talk about year ${s[0]}. She checks the bucket by the door every night, and that is how she talks about it`,
        `You can see where it stopped, in year ${s[0]}. New roofs on that side, old roofs on this one`,
      ];
    },
  },
  work: {
    mood: 'good',
    on: x => (x.c.wonders.some(q => !q.gone) ? 0.9 : 0),
    says: x => {
      const q = x.c.wonders.filter(k => !k.gone);
      const w0 = q[hash(x.c.id, x.w.year, 3) % q.length];
      const n = w0.name.replace(/ of [^ ]+$/, '');
      return [
        `Strangers stand in front of the ${n} with their mouths open. We use it to tell the time, by who is standing there`,
        x.w.year - w0.y > 90
          ? `My great grandfather carried stones for the ${n}. He is not on the sign`
          : `${x.kin} worked on the ${n}, and nods at it when we pass`,
        `They say the ${n} brings luck to the town. It has certainly brought inns`,
      ];
    },
  },
  dirt: {
    mood: 'bad',
    on: x => (x.c.pop > 120 ? 1.3 : 0),
    says: x => [
      'There are streets in this town that have never met each other',
      `${x.kin} pays more for one window here than we paid for the farm`,
      'I have lived on this stair for nine years. I know everybody’s cough, and nobody’s name',
    ],
  },
  small: {
    mood: 'good',
    on: x => (x.c.pop < 6 ? 1 : 0),
    says: x => [
      'You cannot get lost here. You can only be found',
      `If I sneeze, ${x.kin.charAt(0).toLowerCase()}${x.kin.slice(1)} hears about it before I have a handkerchief out`,
      'We have one of everything, and two inns',
    ],
  },
  machines: {
    mood: 'odd',
    on: x => (know(x.w, x.c.cell, TK.computers) ? 1.3 : know(x.w, x.c.cell, TK.steam) ? 1 : 0),
    says: x =>
      know(x.w, x.c.cell, TK.computers)
        ? [
            'I asked the machine about my knee, and it was very kind. My doctor is never kind, and is usually right',
            `${x.kin} works from the kitchen, for a firm that is nowhere. The wages are real`,
          ]
        : [
            'The whistle goes at six. Before the whistle there was only morning, and you could argue with it',
            `${x.kin} went to look after the big wheel, and came home with nine fingers and a pension`,
          ],
  },
  magic: {
    mood: 'odd',
    on: x => (x.w.m.mana && know(x.w, x.c.cell, TK.sight) ? 1.3 : 0),
    says: x => [
      'My milk went sour the night the school at the end of the street was lit up. I say nothing. I only say which night',
      `${x.kin} was tested for the gift. It turned out to be damp`,
      'They can light a lamp from across the room. They cannot, it seems, pay for the lamp',
    ],
  },
  sea: {
    mood: 'odd',
    on: x => (x.w.m.coast[x.c.cell] && know(x.w, x.c.cell, TK.boats) ? 1 : 0),
    says: x => [
      `${x.kin} is at sea. We do not say for how long, and we do not say it at night`,
      'The sea is very beautiful, if you have somebody else to go out on it',
      'You can smell what sort of day it was from here, before the boats are even in',
    ],
  },
};
function lairNear(x: Ctx) {
  return (x.w.lairs ?? []).find(q => !q.gone && near(x.w, q.cell, x.c.cell, 9));
}
function markNear(x: Ctx) {
  return marksOf(x.w).find(q => !q.over && q.city !== x.c.id && near(x.w, q.cell, x.c.cell, 16));
}
function near(w: World, a: number, b: number, far: number): boolean {
  const W = w.m.w;
  let dx = Math.abs((a % W) - (b % W));
  dx = Math.min(dx, W - dx);
  const dy = Math.floor(a / W) - Math.floor(b / W);
  return dx * dx + dy * dy <= far * far;
}
/** What somebody of each temper adds, by how the thing sits with them. */
const VIEWS: Record<Temper, Record<Mood, string[]>> = {
  bitter: {
    bad: [
      'And who pays? Look at my hands and guess',
      'It was all said years ago, by people who were laughed at',
      'Write that down. No, do not write it down',
      'I am not angry. This is how I look now',
    ],
    good: [
      'It will not last',
      'Enjoy it. Somebody is already counting it',
      'My father saw good years too. He described them',
    ],
    odd: ['Do not ask me what I think of it', 'It is the same as before with a different hat'],
  },
  hopeful: {
    bad: [
      'Still, the swallows came back, and they are no fools',
      'It has been worse. I have it from somebody who was there',
      'By spring we will laugh about it, those who laugh',
      'There is always the next harvest. That is the whole trick of it',
    ],
    good: [
      'I wake up early just to have more of it',
      'If my mother could see it. She would find something, but still',
    ],
    odd: [
      'I find it interesting. Nobody else in my house does',
      'You have to be curious, or you only get older',
    ],
  },
  sly: {
    bad: [
      'I know somebody, if you are interested',
      'There is money in it, as there is in most sad things',
      'I did not say that, and you did not hear it from me at a price',
    ],
    good: [
      'Now is the time to buy, but do not tell anybody I told you',
      'I bought two years ago. I say it only so that somebody knows',
    ],
    odd: ['What would it be worth to you to know more?', 'I tell everybody something different, and compare'],
  },
  proud: {
    bad: [
      'We have stood here through worse, and we did not lean',
      'Let them come and say it to my face. It is a good face for it',
      'In other towns they would be crying. Here we have only stopped singing',
    ],
    good: ['Nowhere else, my friend. Nowhere else', 'Of course it is good. It is ours'],
    odd: [
      'Strangers never understand it. That is how you know them',
      'We do it that way because we do it that way',
    ],
  },
  tired: {
    bad: [
      'I would mind more if I had slept',
      'You get up, you do it, you lie down. Ask me on a feast day',
      'I have stopped counting. It saves time',
    ],
    good: [
      'It is nice. I sat down for a moment to think how nice it is, and it was evening',
      'I will be glad about it when the washing is in',
    ],
    odd: [
      'I heard. I was carrying something at the time',
      'Somebody will explain it to me some day, when I am sitting',
    ],
  },
  devout: {
    bad: [
      'We are being asked something, and I do not think we have answered',
      'I light a candle for it. It is a small candle, there are many things',
      'It is written somewhere. Everything is, if you read long enough',
    ],
    good: [
      'I give thanks quietly, so that nobody asks for a share',
      'It was given, and it can be counted as given',
    ],
    odd: [
      'The priest had a word for it. It was a long word',
      'I leave that to those above. They have the view',
    ],
  },
  plain: {
    bad: ['That is how it is'],
    good: ['So we do not complain'],
    odd: ['Everybody sees it a little differently'],
  },
};
const TEMPERS: Temper[] = ['bitter', 'hopeful', 'sly', 'proud', 'tired', 'devout'];

/** How a people speaks: what they swear by, what they compare things with, and how they begin and end. */
interface Manner {
  open: string[];
  oath: string[];
  like: string[];
  end: string[];
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const an = (s: string) => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`;
const WEATHER: Record<number, string[]> = {
  3: ['the long dark', 'the first snow', 'black ice'],
  4: ['deep snow', 'the thaw', 'resin smoke'],
  5: ['autumn rain', 'the leaf fall', 'morning frost'],
  6: ['the tall grass', 'the hay wind', 'summer thunder'],
  7: ['the dust wind', 'the empty sky', 'the spring mud'],
  8: ['the noon sun', 'the dry well', 'the sand wind'],
  9: ['the first rain', 'the red dust', 'the grass fire'],
  10: ['the afternoon rain', 'the green dark', 'the river rising'],
  11: ['the rockfall', 'the pass in winter', 'thin air'],
  12: ['the fog', 'the soft ground', 'the reed fire'],
  13: ['the dry month', 'the olive wind', 'the hot stones'],
};
export function mannerOf(w: World, cul: number): Manner {
  const q = w.cultures[cul];
  const b = w.m.biome[q.home] ?? 5;
  const seed = (k: number) => hash(w.cfg.seed ^ 0x51ed, cul, k);
  const from = <T>(a: T[], k: number): T => a[seed(k) % a.length];
  const land = beastsOf(w).filter(x => !x.monster && !x.sea && x.folk === undefined && x.biomes.includes(b));
  const grows = plantsOf(w).filter(x => x.biomes.includes(b));
  const beast = (from(land, 1) ?? beastsOf(w)[0]).name.toLowerCase();
  const other = (from(land, 9) ?? beastsOf(w)[0]).name.toLowerCase();
  const plant = (from(grows, 2) ?? plantsOf(w)[0]).name.toLowerCase();
  const sky = from(WEATHER[b] ?? WEATHER[5], 3);
  const own = from<Concept>(
    ['winter', 'mother', 'wind', 'fire', 'salt', 'water', 'star', 'iron', 'moon', 'old'],
    4,
  );
  const cry = cap(wordFor(w.langs, q.lang, own));
  const friend = cap(
    wordFor(w.langs, q.lang, from<Concept>(['mother', 'hill', 'horse', 'oak', 'bridge', 'river'], 5)),
  );
  // Each people keeps a few habits out of many, so that two peoples do not sound the same.
  const some = <T>(a: T[], n: number, k: number) =>
    a
      .map((s, j) => [hash(w.cfg.seed + k, cul, j), s] as const)
      .sort((x, y) => x[0] - y[0])
      .slice(0, n)
      .map(x => x[1]);
  return {
    open: some(
      [
        `${friend}, listen`,
        'I will say it once',
        'You are not from here, so I will tell you',
        'Sit down first',
        'Do I look like somebody who complains',
        'Ask anybody',
        `${friend}, ${friend}`,
        'Two things',
        'I should not say this',
        'Since you ask',
        'Well',
        'My mother used to say that a guest should be told the truth, slowly',
      ],
      3,
      11,
    ),
    oath: some(
      [
        `${cry}!`,
        `By ${sky}`,
        `${cap(beast)} and ${plant}!`,
        `May ${an(beast)} have my hat if it is not so`,
        `${cry} on it`,
        `By my mother’s ${plant}`,
        `As ${sky} is my witness`,
      ],
      2,
      12,
    ),
    like: some(
      [
        `as sure as ${sky}`,
        `like ${an(beast)} at a wedding`,
        `like ${plant} after rain`,
        `the way ${an(other)} looks at a gate`,
        `like ${sky} on a feast day`,
        `as quiet as ${an(other)} with something in its mouth`,
        `like ${an(beast)} that has been shown a mirror`,
      ],
      3,
      13,
    ),
    end: some(
      [
        'That is all',
        'You understand',
        'But what do I know',
        'I have to get back',
        'Mind the step',
        'Drink something',
        'Greet your people',
        'Do not tell my sister',
        'That will be two coppers',
        `So, ${friend}`,
        'And that is the short version',
        'Is that yours, over there? No? Then watch it',
      ],
      3,
      14,
    ),
  };
}
const dot = (s: string) => (/[.?!]$/.test(s) ? s : `${s}.`);
/** One person says what they think of one thing, in the manner of their people. */
function speak(g: { rng: number }, m: Manner | null, t: Temper, mood: Mood, fact: string): string {
  const view = pick(g, VIEWS[t][mood]);
  if (!m) return `${dot(fact)} ${dot(view)}`;
  const like = () => `It goes ${pick(g, m.like)}`;
  const shapes: (() => string[])[] = [
    () => [fact, view],
    () => [pick(g, m.open), fact, view],
    () => [pick(g, m.oath), fact, pick(g, m.end)],
    () => [fact, like(), view],
    () => [view, fact],
    () => [fact, view, pick(g, m.end)],
    () => [pick(g, m.open), fact, pick(g, m.oath)],
    () => [fact],
  ];
  return pick(g, shapes)().map(dot).join(' ');
}
export function voices(w: World, id: number): Voice[] {
  const c = w.cities[id];
  if (!c || c.dead) return [];
  const i = c.cell;
  const real = isReal(w);
  // People go on about a thing for some years, and then it is something else.
  const g = { rng: hash(w.cfg.seed ^ 0x7a1, id, Math.floor(w.year / 4)) | 0 };
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const foe = p?.wars
    ? ([...p.relto.keys()].map(q => w.pol[q]).find(q => q && !q.died && fights(w, p, q)) ?? null)
    : null;
  const god = real ? '' : (w.religions[w.rel[i]]?.god ?? '');
  const by = w.cities.filter(q => q && !q.dead && q.id !== id && near(w, q.cell, i, 14));
  const trades = openCallings(w, i).open.filter(k => !real || k !== 'mage');
  const used = new Set<string>();
  const out: Voice[] = [];
  const n = Math.min(6, 2 + Math.round(Math.sqrt(c.pop) / 3));
  for (let k = 0; k < n; k++) {
    // Not everybody in a town belongs to the people that most of it belongs to.
    const cul = w.cul2[i] && hash01(id, k, w.year >> 2) < w.mix[i] ? w.cul2[i] : w.cul[i];
    const lang = w.cultures[cul].lang;
    const trade = CALLINGS[pick(g, trades)]?.name ?? 'farmer';
    const x: Ctx = {
      w,
      c,
      p,
      g,
      god,
      foe,
      kin: pick(g, FAMILY).replace('{n}', personName(g, w.langs, lang, hash01(id, k, 7) < 0.5)),
      trade,
      near: by.length ? pick(g, by) : null,
    };
    let best = '';
    let top = 0;
    for (const [key, t] of Object.entries(TOPICS)) {
      if (used.has(key)) continue;
      const v = t.on(x) * (0.3 + hash01(g.rng, key.length, key.charCodeAt(0)));
      if (v > top) [best, top] = [key, v];
    }
    if (!best) break;
    used.add(best);
    const t = TOPICS[best];
    const fem = hash01(id * 7 + k, w.year >> 2, 3) < 0.5;
    const age = 36 + Math.floor(46 * hash01(id * 3 + k, w.year >> 2, 5));
    const temper = real ? 'plain' : pick(g, TEMPERS);
    out.push({
      name: personName(g, w.langs, lang, fem),
      who: `${trade}, ${age}${cul === w.cul[i] ? '' : `, one of the ${C(w.cultures[cul])}`}`,
      says: speak(g, real ? null : mannerOf(w, cul), temper, t.mood, pick(g, t.says(x))),
    });
  }
  return out;
}
const fights = (w: World, p: Polity, q: Polity) =>
  w.wars.some(
    x =>
      x &&
      !x.to &&
      ((x.a.includes(p.id) && x.d.includes(q.id)) || (x.d.includes(p.id) && x.a.includes(q.id))),
  );
