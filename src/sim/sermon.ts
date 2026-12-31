// How the first sermon of a faith is told. The opening looks at where the founder stands and what is going on there, and the
// ending at the rule the faith leads with. So a prophet comes down from a mountain only where there is one.
import { apart } from './around';
import { F, fresh } from './core';
import { nearCity } from './land';
import { chance } from './rng';
import { TEACHINGS, type Side } from './teachings';
import type { Religion, World } from './types';

interface Scene {
  w: World;
  cell: number;
  /** People in the town, in thousands. */ crowd: number;
}
type Opening = [when: (s: Scene) => boolean, (who: string, town: string, faith: string) => string];
const beside = (s: Scene, test: (cell: number) => boolean) => {
  if (test(s.cell)) return true;
  for (let d = 0; d < 8; d++) {
    const j = s.w.m.nb[s.cell * 8 + d];
    if (j >= 0 && test(j)) return true;
  }
  return false;
};
const fightNear = ({ w, cell }: Scene) => {
  for (let k = 2; k < w.clash.length; k += 3) if (apart(w.m, w.clash[k], cell) < 20) return true;
  return false;
};
const MOUNTAINS = 11;
const DESERT = 8;
const anywhere = () => true;
/** To add an opening, say when it is true and how it goes. */
const OPENINGS: Opening[] = [
  [
    s => beside(s, j => s.w.m.biome[j] === MOUNTAINS),
    (who, town, faith) => `${who} comes down from the mountain above ${town} after forty days, with ${faith}`,
  ],
  [
    s => beside(s, j => s.w.m.biome[j] === MOUNTAINS),
    (who, town, faith) => `The pass above ${town} is shut by snow, and ${who} walks out of it with ${faith}`,
  ],
  [
    s => beside(s, j => s.w.m.biome[j] === DESERT),
    (who, town, faith) => `${who} walks out of the desert into ${town} with cracked lips, no luggage and ${faith}`,
  ],
  [
    s => s.w.m.coast[s.cell] > 0,
    (who, town, faith) => `${who} stands on a crate between the boats at ${town} and explains ${faith} to people mending nets`,
  ],
  [
    s => s.w.m.coast[s.cell] > 0,
    (who, town, faith) => `The tide leaves ${who} on the beach at ${town}, alive, and with ${faith}`,
  ],
  [
    s => s.w.m.flux[s.cell] > 14,
    (who, town, faith) => `${who} wades into the river at ${town} and says that whoever follows belongs to ${faith}`,
  ],
  [
    s => s.w.m.trees[s.cell] > 0.5,
    (who, town, faith) => `${who} has sat under one tree outside ${town} for a year. Visitors go home with ${faith}`,
  ],
  [
    s => s.w.m.graze[s.cell] > 0.6,
    (who, town, faith) => `${who} counts sheep outside ${town} until the number means something, and it means ${faith}`,
  ],
  [
    s => s.w.m.temp[s.cell] < 0.35,
    (who, town, faith) => `Winter keeps ${town} indoors for months. When the doors open, ${who} has worked out ${faith}`,
  ],
  [
    s => s.w.unrest[s.cell] > 0.35,
    (who, town, faith) => `${town} is angry already. ${who} tells it what about, and calls it ${faith}`,
  ],
  [
    s => s.w.unrest[s.cell] > 0.35,
    (who, town, faith) => `A crowd in ${town} comes to shout and stays to listen. ${who} is speaking, and it is ${faith}`,
  ],
  [
    fightNear,
    (who, town, faith) => `With armies in the next valley, ${who} is the only one in ${town} who talks of something else: ${faith}`,
  ],
  [
    s => s.crowd > 60,
    (who, town, faith) => `Nobody can hear one voice in the din of ${town}, so ${who} preaches ${faith} from a roof`,
  ],
  [
    s => s.crowd > 60,
    (who, town, faith) => `${town} has a preacher on every corner. ${who} takes the middle of the street, for ${faith}`,
  ],
  [
    s => s.crowd < 12,
    (who, town, faith) => `${town} is small, and by noon ${who} has talked to all of it about ${faith}`,
  ],
  [anywhere, (who, town, faith) => `In ${town} a fever breaks, and ${who} wakes with ${faith} complete in every word`],
  [anywhere, (who, town, faith) => `${who} is thrown out of a temple in ${town} and starts ${faith} on its steps`],
  [anywhere, (who, town, faith) => `Twelve people in ${town} listen to ${who}. By winter ${faith} needs a bigger room`],
  [anywhere, (who, town, faith) => `Nobody in ${town} will rent ${who} a room, so ${faith} is first preached in the street`],
  [
    anywhere,
    (who, town, faith) => `${who} is asked one question too many in ${town}, and the answer turns out to be ${faith}`,
  ],
  [
    anywhere,
    (who, town, faith) =>
      `The neighbours of ${who} in ${town} complain about the singing. A year later they are singing too, and it is called ${faith}`,
  ],
];
/** What people make of the rule it leads with, by the side of life the rule is about. */
const ANSWERS: Record<Side, string[]> = {
  food: ['The cooks have questions', 'Half the market has to be thrown away, or says so', 'Supper is suddenly a matter of conscience'],
  fasting: ['Those who are hungry anyway join first', 'The innkeepers argue against it, with examples', 'It is easier in summer'],
  dead: ['The gravediggers want it in writing', 'Several grandmothers are looked at with new interest', 'Everybody has somebody it applies to'],
  after: ['The old ask for the details', 'It is the first thing anybody has promised them in years', 'Nobody comes back to say otherwise'],
  pictures: ['A painter leaves town that night', 'The potters are asked what they meant by it', 'Some walls are looked at again'],
  war: ['The garrison listens from the back', 'Two soldiers put down their spears and pick them up again', 'Mothers and generals hear different things in it'],
  money: ['The lenders do not clap', 'Those who owe the most believe it first', 'Purses are held a little tighter'],
  marriage: ['Couples walk home without talking', 'The matchmakers call a meeting', 'Several engagements do not survive the evening'],
  rest: ['Employers call it a dangerous idea', 'This is the part that everybody remembers', 'The donkeys are for it'],
  washing: ['There is a queue at the well by evening', 'The front row moves back a little', 'It is taken personally by some'],
  strangers: ['A stranger at the back is given a chair', 'People look round to see who is new', 'The innkeepers nod'],
  beasts: ['The dogs of the town notice no change', 'The butchers go home early', 'A goat is present, and is quoted later'],
  truth: ['The lawyers ask for exceptions', 'The market is very quiet the next day', 'Three old quarrels turn out to be true'],
  learning: ['Children are sent to hear it, and ask why', 'The scribes are pleased and hide it badly', 'Somebody starts writing it down'],
  journeys: ['People go and look, which is the point', 'Some leave the same week', 'Everybody knows somebody who should go'],
  offerings: ['Somebody goes to fetch a bowl', 'The poor give first, as usual', 'The old temple counts what it will lose'],
  priests: ['The priests of the old temple are not asked, and answer', 'It ends with a vote, or a scuffle', 'Everybody looks at the same man'],
  land: ['The farmers have always thought so', 'Surveyors are looked at coldly', 'An old field is left alone from that day on'],
};
/** Two sentences on how a faith was first preached: where and how, and the rule it leads with. */
export function sermon(w: World, x: Religion, cell: number): string {
  const town = w.cities.find(c => c && !c.dead && c.cell === cell);
  const scene = { w, cell, crowd: town?.pop ?? 20 };
  const place = nearCity(w, cell);
  // What only holds here is told more often than what could have happened anywhere.
  const own = OPENINGS.filter(([when]) => when !== anywhere && when(scene));
  const fitting = own.length && chance(w, 0.75) ? own : OPENINGS.filter(([when]) => when === anywhere);
  const opening = fresh(
    w,
    fitting.map(([, line]) => line(x.founder, place, F(x))),
  );
  const rule = x.teach && TEACHINGS[x.teach[0]];
  if (!rule) return opening;
  return `${opening}. “${rule.say}” is the first rule. ${fresh(w, ANSWERS[rule.side])}`;
}
