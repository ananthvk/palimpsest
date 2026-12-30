// Ghost stories made of parts. Something was left behind in a certain kind of spot; it does something it should not; there
// is a price or a rule. Each part is a small table, so two towns, and two worlds, almost never tell the same one.
import { pick } from '../sim/rng';

export interface Yarn {
  title: string;
  body: string;
}
interface Left {
  thing: string;
  /** What it can do that it should not. */ does: string[];
}
const ALWAYS = [
  'is warm in the morning, as if somebody had just let go of it',
  'is never where it was left, but always close by',
  'answers, if you ask it something you already know',
  'throws two shadows when there are only strangers about',
  'cannot be drawn. The paper comes out with something else on it',
  'gets wet a day before it rains',
  'is heavier when you carry it away than when you bring it back',
  'has been thrown out nine times and paid for once',
];
const LEFT: Record<string, Left[]> = {
  oldest: [
    {
      thing: 'hearthstone',
      does: ['will not let a fire go out on a lie', 'cracks when an heir is born, and heals when one is not'],
    },
    {
      thing: 'doorframe',
      does: ['is one hand lower each time somebody comes home rich', 'still expects a door'],
    },
    { thing: 'ladder', does: ['has a rung more going down', 'leans towards whoever is going to need it'] },
  ],
  market: [
    {
      thing: 'pair of scales',
      does: ['tips when an honest man walks by, from surprise', 'weighs a promise, and finds it short'],
    },
    {
      thing: 'empty stall',
      does: ['smells of fruit that nobody here has ever sold', 'has a queue, very early'],
    },
  ],
  temple: [
    {
      thing: 'candle',
      does: [
        'burns downwards on feast days and upwards in a bad year',
        'lights itself for somebody who has not been buried yet',
      ],
    },
    {
      thing: 'prayer bench',
      does: ['is worn on the side where nobody kneels', 'creaks in another language'],
    },
  ],
  palace: [
    {
      thing: 'mirror',
      does: ['is a little late', 'shows the room as it was before the last time it was painted'],
    },
    {
      thing: 'inkwell',
      does: [
        'fills up when a law is about to be broken',
        'writes a very good hand, and signs for somebody dead',
      ],
    },
  ],
  harbour: [
    { thing: 'rope', does: ['is tied every night to a ship that went down', 'pulls'] },
    { thing: 'oar', does: ['points at bad weather', 'will only row home'] },
  ],
  river: [
    {
      thing: 'stepping stone',
      does: ['is there on the way over and not on the way back', 'hums when the water is about to rise'],
    },
    { thing: 'washing line', does: ['has a shirt on it that belongs to nobody, and it is clean'] },
  ],
  wall: [
    {
      thing: 'watchman’s stool',
      does: ['is always turned to face inwards by morning', 'is still being sat on'],
    },
    {
      thing: 'arrow',
      does: [
        'cannot be pulled out, and grows leaves some springs',
        'has moved a finger’s width closer since it was measured',
      ],
    },
  ],
  gate: [
    {
      thing: 'hinge',
      does: ['says a name, and it is not a nice name', 'opens for one person who has never come'],
    },
    {
      thing: 'pair of boots',
      does: ['is a day’s walk dirtier every morning', 'faces the road when somebody is about to leave'],
    },
  ],
  edge: [
    {
      thing: 'bucket',
      does: ['comes up full from a dry well', 'has somebody else’s face at the bottom of it, and it nods'],
    },
    {
      thing: 'fence post',
      does: ['is counted every year, and there is one more', 'leans away from one house'],
    },
  ],
  home: [
    {
      thing: 'cradle',
      does: ['rocks when there is good news on the road', 'has never been empty, according to the cat'],
    },
    {
      thing: 'spoon',
      does: ['stirs the other way for liars', 'makes everything taste of the year it was carved'],
    },
    {
      thing: 'chair',
      does: ['is pulled out before guests arrive', 'does not like to be sat on by a tall man'],
    },
  ],
  works: [
    { thing: 'hammer', does: ['is heard after the shift, one stroke at a time', 'misses thumbs'] },
    { thing: 'lunch box', does: ['is found full every morning, on the same shelf'] },
  ],
  wonder: [
    {
      thing: 'chisel',
      does: ['is still in the stone, and still sharp', 'is asked for by a mason nobody has hired'],
    },
    { thing: 'scaffold pole', does: ['has not been needed since, and cannot be moved'] },
  ],
  scar: [
    {
      thing: 'kettle',
      does: [
        'boils on the day of it, with no fire under it',
        'cannot be scoured clean on the side that faced the street',
      ],
    },
    {
      thing: 'key',
      does: ['fits no door in the town, and turns', 'is cold when somebody from away holds it'],
    },
    { thing: 'stair', does: ['goes up to a floor that burned', 'is swept, and nobody sweeps it'] },
  ],
};
const PRICE = [
  'You may borrow it, if you tell it something true first',
  'Whoever laughs at it moves away within the year, for good reasons',
  'It has been left alone since a cousin of somebody tried to sell it',
  'You must greet it if you have been away for more than a winter',
  'It is lent to couples before a wedding, for one night. Some give it back early',
  'Whoever finds it by accident owes the street a round',
  'Nobody may own it. The family that keeps it says “we only dust it”',
  'It likes to be told the news, and prefers the bad',
  'Twice a year it is carried once around the quarter, by whoever has slept worst',
  'It cannot be asked for by name, so people ask for the other thing, and look at the wall',
];
/** Whose it was, by what happened. X is the foe, the god, the beast or the person the story hangs on. */
const WHOSE: Record<string, string[]> = {
  founding: ['came with the first cart', 'was here before the first house, and nobody had brought it'],
  buried: ['came up with the soil of X', 'belonged to somebody in X, who has not been told'],
  sack: ['was dropped by somebody running from X', 'is all that was left standing after X'],
  star: [
    'was found in the hole that the star made',
    'was iron before the star came down, and is something else now',
  ],
  sickness: [
    'belonged to the last one who died of the sickness',
    'was left outside a door during the sickness, and nobody came out for it',
  ],
  work: ['was forgotten here by the builders of the X', 'was walled into the X, and got out'],
  lostwork: ['is the only thing that was saved from the X', 'still thinks that the X is standing'],
  lair: [
    'was brought back from the lair of X, by nobody in particular',
    'was left here by X, politely, as a payment',
  ],
  slain: ['was in the stomach of X', 'was in the hand of the one who really killed X'],
  faith: [
    'was carried out of the temple the night before X was carried in',
    'was blessed by both sides, which is once too often',
  ],
  name: ['still has the name X on it', 'was made when the town was X, and has not accepted the change'],
  seat: [
    'was left behind when the court moved',
    'was on the list of things to be sent after the court, and was crossed out by nobody',
  ],
  siege: [
    'was on the wall for the whole war against X',
    'was counted, polished and prayed to in the war against X',
  ],
  person: ['belonged to X, who never spoke of it', 'was thrown at a visitor by X'],
  tool: ['was made the week before X came to town, and has been offended since'],
  river: ['came down the river one spring, upright', 'is what the river gave back for something else'],
  mana: ['stood on the line for a hundred years before anybody asked why', 'was made of the wood that hums'],
};
export function weave(g: { rng: number }, kind: string, at: string, x: string, sort: string): Yarn {
  const left = pick(g, LEFT[at] ?? LEFT.home);
  const whose = pick(g, WHOSE[kind] ?? WHOSE.founding).replace('X', sort ? `${x} the ${sort}` : x);
  const does = pick(g, [...left.does, ...left.does, ...ALWAYS]);
  const price = pick(g, PRICE);
  const a = /^[aeiou]/.test(left.thing) ? 'an' : 'a';
  const body = pick(g, [
    `there is ${a} ${left.thing} here that ${whose}. It ${does}. ${price}`,
    `the ${left.thing} on this corner ${does}. It ${whose}. ${price}`,
    `one ${left.thing} in this street ${whose}, and that is why it ${does}`,
    `if you see ${a} ${left.thing} lying about here, leave it. It ${whose}, and it ${does}. ${price}`,
  ]);
  const title = pick(g, [
    `The ${left.thing} that stayed`,
    `The ${left.thing}`,
    `Nobody’s ${left.thing}`,
    `What the ${left.thing} wants`,
    `The other ${left.thing}`,
  ]);
  return { title, body };
}
