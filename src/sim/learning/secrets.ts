// What a master can find out that nobody else knows. A secret is put together: a deed of that craft, a thing from the
// country the master lives in, and what comes of it. A line stands alone where it needs nothing from the land.
import { choose } from '../building';
import { STUFF } from '../building/stuff';
import { earthBeasts, earthPlants } from '../life';
import { metalName } from '../metals';
import { chance, pick } from '../rng';
import type { Culture, World } from '../types';

export interface Trick {
  /** After "how to". `{x}` is the thing. */ does: string[];
  /** What the craft works with here. */ with: (w: World, i: number, c: Culture) => string[];
  /** What comes of it. */ so: string[];
  /** Secrets that are no recipe. */ alone: string[];
}
const plantsAt = (w: World, i: number) =>
  (w.m.nat?.plants ?? earthPlants()).filter(p => p.biomes.includes(w.m.biome[i])).map(p => p.name.toLowerCase());
const beastsAt = (w: World, i: number) =>
  (w.m.nat?.beasts ?? earthBeasts())
    .filter(b => !b.died && !b.sea && b.biomes.includes(w.m.biome[i]))
    .map(b => b.name.toLowerCase());
const or = (all: string[], other: string) => (all.length ? all : [other]);
const plants = (w: World, i: number) => or(plantsAt(w, i), 'grass');
const beasts = (w: World, i: number) => or(beastsAt(w, i), 'dog');
const stuff = (w: World, i: number) => [STUFF[choose(w, w.cities[w.city[i]]) as keyof typeof STUFF].name];
/** What the sky and the water do here, for those who must read them. */
const signs = (w: World, i: number) => [
  'clouds',
  'the swell',
  'the colour of the water',
  'birds',
  ...(w.m.temp[i] < 0.35 ? ['drifting ice', 'northern light'] : []),
  ...(w.m.temp[i] > 0.65 ? ['warm rain', 'still air'] : []),
];

export const TRICKS = {
  smith: {
    does: ['cool {x} in the juice of {plant}', 'fold {x} nine times', 'beat {x} thin as a leaf', 'join {x} to itself', 'read the colour of {x} by night', 'melt {x} with half the wood'],
    with: (w, _i, c) => [metalName(w, c.metal!.best.blade!)],
    so: ['so that it does not crack', 'until the lines in it look like water', 'so that it sings when struck', 'and leave no seam', 'so that it bends and comes back', 'without anybody smelling it next door'],
    alone: [],
  },
  builder: {
    does: ['make {x} carry a roof', 'set {x} without mortar', 'raise a dome of {x}', 'lay {x} on wet ground', 'cut {x} by the light of one lamp', 'hang a stair of {x} from one wall'],
    with: stuff,
    so: ['that nobody dares to stand under', 'so that it stands through an earthquake', 'with no wood below it', 'so that it is warm in winter', 'so that a whisper crosses it', 'in half the time and tell nobody'],
    alone: ['where a wall will crack, years before it does', 'which of two hills will slide'],
  },
  healer: {
    does: ['boil {x}', 'dry {x} in smoke', 'give {x} to a child', 'mix {x} with ash', 'pick {x} in the right week', 'keep {x} over the winter'],
    with: plants,
    so: ['so that it heals and does not kill', 'and stop a bleeding with it', 'so that a fever breaks by morning', 'so that the sick sleep and wake again', 'and draw out what is under the skin', 'so that the pain goes and the mind stays'],
    alone: ['how to tell from the breath what will happen', 'how to set a bone so that it forgets', 'when to say nothing at all'],
  },
  fighter: {
    does: ['stand like the {x}', 'wait like the {x}', 'fall like the {x}', 'turn as the {x} turns', 'strike where the {x} strikes', 'breathe like the {x} before it jumps'],
    with: beasts,
    so: ['and not be pushed over', 'until the other one is tired', 'and get up behind somebody', 'with an empty hand', 'against two at once', 'when it is too dark to see'],
    alone: ['how to lose on purpose until the last moment', 'where to look, which is not at the sword', 'which of five men will run first'],
  },
  weaver: {
    does: ['draw red out of {x}', 'draw a blue out of {x}', 'spin the stalks of {x}', 'wash wool in {x}', 'draw a black out of {x}', 'press the pattern of {x} into cloth'],
    with: plants,
    so: ['that no washing takes away', 'so thin that customs men miss it', 'that keeps the rain out', 'that looks another colour by lamplight', 'that moths will not touch', 'and sell it as something from far away'],
    alone: ['a knot that nobody has managed to copy', 'how to mend a tear so that its owner cannot find it'],
  },
  sailor: {
    does: ['read {x}', 'steer by {x}', 'follow {x}', 'tell a storm from {x}', 'smell {x} before it can be seen'],
    with: signs,
    so: ['and be home three days before the others', 'when there are no stars', 'and find land that is on no chart', 'and wait in harbour when others sail', 'a day before it matters'],
    alone: ['a road over open water that is on no chart', 'which stars lie, and in what month', 'where a harbour lets boats in at night'],
  },
  scholar: {
    does: ['work out {x} from one field', 'reckon {x} without fingers', 'write down {x} on one page', 'prove {x} to somebody who is asleep', 'weigh {x} without scales', 'hide {x} in a letter about the weather'],
    with: () => ['a harvest', 'the age of a wall', 'the height of a hill', 'a tax', 'the day of an eclipse', 'the width of the world', 'a debt'],
    so: ['and be right', 'and be wrong by less than anybody', 'so that a child can follow it', 'in the time it takes to boil an egg', 'which makes the treasury nervous'],
    alone: ['three books by heart that exist nowhere else', 'a proof that everybody understands only while it is being explained'],
  },
  painter: {
    does: ['make a blue from {x}', 'make a gold without gold, from {x}', 'grind {x} so fine', 'keep the red of {x}', 'mix {x} with egg'],
    with: plants,
    so: ['that does not fade in the sun', 'that nobody else can match', 'so that skin looks warm', 'so that night looks deep', 'that dries in an hour'],
    alone: ['how to paint eyes that follow whoever owes money', 'how to leave out the right thing', 'how to paint wind'],
  },
  mage: {
    does: ['ask a {x} for the loan of its strength', 'call a {x} by the name it uses for itself', 'see through the eyes of a {x}', 'borrow the sleep of a {x}', 'leave a thought in a {x}'],
    with: beasts,
    so: ['and give it back', 'for the length of one breath', 'without waking the ground', 'and pay with one day of memory', 'when the moon is no help'],
    alone: ['one word that has to be forgotten after each use', 'how to draw from the ground without being drawn into it', 'the name the river uses for itself'],
  },
} satisfies Record<string, Trick>;
/** A secret of a craft, as it stands after "knows". */
export function secret(w: World, craft: keyof typeof TRICKS, c: Culture, i: number): string {
  const t: Trick = TRICKS[craft];
  if (t.alone.length && chance(w, 0.15)) return pick(w, t.alone);
  const deed = pick(w, t.does)
    .replace('{plant}', () => pick(w, plants(w, i)))
    .replace('{x}', () => pick(w, t.with(w, i, c)));
  return `how to ${deed} ${pick(w, t.so)}`.replace(/\ba (?=[aeiou])/g, 'an ');
}
