// What a spirit can be, what it gives, and what it asks. A spirit is not on a list: a river, a wood or a dead queen that
// was talked to for long enough wakes, and is then one of these kinds. The kind only says what such a thing is able to do.
import { clamp } from '../dmath';
import type { Was } from '../divine/cult';
import type { Polity, World } from '../types';
import type { Spirit } from './index';

export type SpiritKey = 'water' | 'wood' | 'stone' | 'beast' | 'fire' | 'wind' | 'elder' | 'echo' | 'house';
interface Kind {
  name: string;
  /** Written with “an”. */ an?: boolean;
  /** Which sort of thing wakes as this. */ from: Was[];
  /** Wakes by itself where the ground hums. */ wild?: (w: World, i: number) => number;
  gives: GiftKey[];
  /** How it shows itself. */ seen: string[];
  /** Kind to people, or not, before anybody has done anything. */ heart: number;
  /** What it does near its home when it is kind, and when it is not. AT is the place, IT its name. */
  good: string[];
  bad: string[];
}
export const SPIRITS: Record<SpiritKey, Kind> = {
  water: {
    name: 'water spirit',
    from: ['river', 'sea', 'spring', 'whale'],
    wild: (w, i) => clamp(w.m.flux[i] / 120) + (w.m.coast[i] ? 0.2 : 0),
    gives: ['rain', 'roads', 'health'],
    seen: [
      'It speaks when a cup is filled too full',
      'Children say it plays with them, and they are always brought back dry',
    ],
    heart: 0.2,
    good: [
      'A child falls into the race above AT and is put back on the bank, combed',
      'The ford near AT is shallow for exactly as long as the midwife needs it',
      'In a dry month one well near AT stays full. IT is thanked with a cup, poured back',
    ],
    bad: [
      'The river near AT gives back a man who had been missing for a year. IT kept his hands',
      'Everybody in AT dreams of the same staircase going down into water, and four of them go to look for it',
      'IT pulls down the new bridge near AT, one stone a night, and stacks them neatly',
    ],
  },
  wood: {
    name: 'wood spirit',
    from: ['grove', 'plant'],
    wild: (w, i) => 0.7 * w.m.trees[i] * (1 - w.dev[i]),
    gives: ['health', 'arms', 'roads'],
    seen: [
      'Paths in its wood lead home, or do not, and it depends on what one has in one’s hand',
      'It counts trees at night, aloud',
    ],
    heart: 0,
    good: [
      'A woman with no firewood wakes near AT to find it stacked at her door, sawn to her length. IT will not be thanked',
      'Pigs lost in the wood by AT come home in autumn, fatter, in single file',
      'A soldier running from a battle sleeps in the wood of IT and is not found, though they walked over him twice',
    ],
    bad: [
      'IT has moved the path near AT again. Four people walk into the bog, in good order',
      'The axes of AT are found in the morning, all of them, in one trunk, up to the handle',
      'A surveyor measures the wood near AT and gets a different answer each day. On the ninth the surveyor is not there',
    ],
  },
  stone: {
    name: 'stone spirit',
    from: ['mountain', 'city', 'cave', 'stone', 'ice', 'bell', 'crossroads'],
    wild: (w, i) => 0.6 * clamp(w.m.elev[i]),
    gives: ['ore', 'walls', 'arms'],
    seen: [
      'It takes a year to say good morning. People in a hurry have never noticed it',
      'Miners leave it the first piece and it gives back the second',
    ],
    heart: 0.1,
    good: [
      'A mine near AT coughs, everybody goes out to look, and then it falls in. Nobody was inside',
      'The slope over AT has been about to slide for thirty years. IT is holding it, and mentions this to nobody',
    ],
    bad: [
      'A quarry near AT closes at noon with the shift still in it. IT had said good morning, and nobody had answered',
      'Every house in AT that was built from the old wall cracks in the same place on the same night',
    ],
  },
  beast: {
    name: 'wolf that is not a wolf',
    from: ['beast', 'wolves', 'herd', 'snake'],
    wild: (w, i) => 0.35 * w.m.graze[i],
    gives: ['arms', 'sight', 'roads'],
    seen: [
      'It is larger every time, and always goes round the sheep',
      'It walks beside people who are lost, just outside the light',
    ],
    heart: 0,
    good: [
      'A pedlar who should have frozen near AT arrives with warm feet, and has IT to thank',
      'Raiders on their way to AT turn round at the ford. They say afterwards that it was the weather, and that the weather had teeth',
      'IT brings home three children and a dog that had got lost near AT. Nobody had missed the dog, which is noted',
    ],
    bad: [
      'Every sheep in one field near AT is dead in the morning, and none has a mark on it. The dogs will not discuss it',
      'A hunter from AT shoots at IT and hits. The next evening the hunter’s own dogs do not know the hunter',
    ],
  },
  fire: {
    name: 'fire spirit',
    from: ['woe', 'machine', 'smoke', 'furnace'],
    wild: (w, i) => 0.6 * clamp(w.m.fault[i]),
    gives: ['ore', 'arms', 'walls'],
    seen: [
      'It lives in one oven and is very proud of the bread',
      'It is polite, and must never be asked in twice',
    ],
    heart: -0.25,
    good: [
      'Half of AT should have burned down that night. The fire goes round three houses with children in them, and out',
      'A smith near AT gets an edge that nobody can get twice, and leaves a cake in the forge. The cake is gone',
    ],
    bad: [
      'Every stove in AT goes out at the same moment, in frost. At one house, where somebody apologises, it comes back',
      'Two charcoal burners near AT go out for water and come back old. IT says that they were rude',
      'A barn near AT burns for nine days and is still standing. Nobody will store anything in it',
    ],
  },
  wind: {
    name: 'wind spirit',
    from: ['idea', 'fog', 'dune', 'bees', 'locusts', 'crows', 'spider'],
    wild: (w, i) => 0.25 * (1 - w.m.trees[i]) * clamp(1 - w.dev[i]),
    gives: ['rain', 'sight', 'roads'],
    seen: [
      'It knows what was said in other countries, and repeats it, not always to the right person',
      'It closes doors. Nobody has ever seen it open one',
    ],
    heart: 0,
    good: [
      'A letter is blown through a window in AT. It is for that house, and the sender had not found the courage to post it',
      'Ships off AT should have been on the rocks. The wind turned round for an hour, and then went back to what it had been doing',
    ],
    bad: [
      'For a week everybody in AT hears what the neighbours say about them. IT finds this very funny',
      'The mill at AT turns all night with nothing in it, and grinds something',
    ],
  },
  elder: {
    name: 'ancestor',
    an: true,
    from: ['mortal', 'hero', 'voice'],
    gives: ['sight', 'health', 'walls'],
    seen: [
      'It sits by the fire on feast days and disapproves of how things are done now',
      'It wakes the house when something is burning',
    ],
    heart: 0.45,
    good: [
      'A fire starts at night in AT, and everybody is already awake, because somebody had shouted at them in an old-fashioned way',
      'Two brothers near AT, who have not spoken for years, get the same scolding in the same dream, and share the field',
    ],
    bad: [
      'A wedding in AT is stopped by a voice from the fireplace that knows whose child the bride is',
      'The cradle in one house in AT rocks by itself. The child in it has begun to speak, about taxes',
    ],
  },
  echo: {
    name: 'what is left of a god',
    from: ['echo', 'faith', 'outsider'],
    gives: ['arms', 'rain', 'sight'],
    seen: ['It gives orders to the weather, and is hurt each time', 'It remembers being enormous'],
    heart: -0.1,
    good: [
      'Lightning strikes a gallows near AT before it can be used. IT is seen looking at its own hand, amazed',
      'A blind woman near AT prays to the wrong god by mistake. IT is so touched that she can see until the next holy day',
    ],
    bad: [
      'Every mirror in AT shows the same face for a day, and it is the face of IT',
      'IT orders the people of AT to kneel, and they find that they have. It lasts an hour, and nobody speaks of it',
    ],
  },
  house: {
    name: 'house spirit',
    from: [],
    wild: (w, i) => (w.city[i] ? 0.25 : 0),
    gives: ['health', 'walls'],
    seen: [
      'It turns the milk when there is quarrelling, and does the washing up when there is not',
      'It lives behind the stove and will not discuss the cat',
    ],
    heart: 0.35,
    good: [
      'In one house in AT the bread has not run out all winter. The family has been told not to count it, and does not',
      'A thief gets into a house in AT and is found in the morning with the dishes done and no memory of offering',
    ],
    bad: [
      'The stairs of a house in AT have had one step too many since the quarrel. People keep putting a foot on it',
      'All the milk in AT is sour, and all the clocks are right. IT is waiting for an apology, and will not say from whom',
    ],
  },
};
/** “a water spirit”, “an ancestor”, “what is left of a god”. */
export const called = (k: SpiritKey) =>
  SPIRITS[k].name.startsWith('what') ? SPIRITS[k].name : `${SPIRITS[k].an ? 'an' : 'a'} ${SPIRITS[k].name}`;
/** What people can get by asking. */
export type GiftKey = 'rain' | 'roads' | 'health' | 'arms' | 'ore' | 'walls' | 'sight';
interface Gift {
  says: string;
  /** What it does in a year, for a realm that has a contract. */ does?: (
    w: World,
    p: Polity,
    s: Spirit,
    by: number,
  ) => void;
}
const nearHome = (w: World, s: Spirit, f: (i: number) => void) => {
  f(s.cell);
  for (let d = 0; d < 8; d++) {
    const j = w.m.nb[s.cell * 8 + d];
    if (j >= 0 && w.m.land[j]) f(j);
  }
};
export const GIFTS: Record<GiftKey, Gift> = {
  rain: {
    says: 'rain when it is needed',
    does: (w, p, s, by) => nearHome(w, s, i => (w.boon[i] = Math.max(w.boon[i], 1 + 0.25 * by))),
  },
  roads: {
    says: 'nobody lost on the road, and nothing robbed on it',
    does: (w, p, s, by) => {
      for (const r of w.routes) if (r.path.includes(s.cell)) r.v *= 1 + 0.03 * by;
    },
  },
  health: {
    says: 'children who do not cough',
    does: (w, p, s, by) => nearHome(w, s, i => (w.pop[i] *= 1 + 0.002 * by)),
  },
  arms: { says: 'to come when the horns are blown' },
  ore: {
    says: 'to be shown where to dig',
    does: (w, p, s, by) => (p.gold += 0.12 * by * Math.min(4, 1 + p.income * 0.1)),
  },
  walls: {
    says: 'doors that stay shut to enemies',
    does: (w, p, s, by) => (w.ctl[s.cell] = clamp(w.ctl[s.cell] + 0.03 * by)),
  },
  sight: {
    says: 'to be told what is coming',
    does: (w, p, _s, by) => (p.legit = clamp(p.legit + 0.004 * by)),
  },
};
/** What it costs. Every price can be kept, and every price is a nuisance in the end. */
interface Price {
  says: string;
  fits: SpiritKey[];
  /** Broken this year? Read off the world, so nobody has to remember it. */
  broken: (w: World, p: Polity, s: Spirit) => string;
}
export const PRICES: Price[] = [
  {
    says: 'that nobody cuts wood near its home',
    fits: ['wood', 'beast', 'wind'],
    broken: (w, p, s) => (w.dev[s.cell] > s.pact!.was + 0.22 ? 'There are fields now where it lived' : ''),
  },
  {
    says: 'that the crown stays with the people who asked',
    fits: ['elder', 'stone', 'echo', 'house'],
    broken: (w, p, s) => (p.cul !== s.pact!.cul ? 'Another people sits on the throne' : ''),
  },
  {
    says: 'that its name is said at every coronation',
    fits: ['elder', 'echo', 'fire', 'water'],
    broken: (w, p) =>
      p.ruler.piety < 0.22 ? `${p.ruler.name} found the old words embarrassing, and left them out` : '',
  },
  {
    says: 'that they never pray to anybody else',
    fits: ['echo', 'water', 'stone', 'wind'],
    broken: (w, p, s) => (p.rel !== s.pact!.rel ? 'The court has taken another faith' : ''),
  },
  {
    says: 'that no blood is spilled at its door',
    fits: ['water', 'wood', 'house', 'elder'],
    broken: (w, p, s) => (w.battles.includes(s.cell) ? 'There was a battle at its door' : ''),
  },
  {
    says: 'one year of the ruler’s life for every ten',
    fits: ['fire', 'beast', 'echo', 'wind'],
    broken: (w, p) =>
      w.year - p.ruler.from > 45
        ? `${p.ruler.name} has been on the throne for longer than anybody who pays`
        : '',
  },
  {
    says: 'a tenth of what comes out of the ground',
    fits: ['stone', 'fire'],
    broken: (w, p) => (p.gold < 0 ? 'The treasury was empty, and the tenth was not paid' : ''),
  },
];
