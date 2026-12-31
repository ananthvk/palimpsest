// The kinds of work that people band together over. To add one, add an entry: when a town has it, what it is called, what
// it holds in its hands, what stands still without it, and what its people ask for that nobody else would.
import { know } from '../core';
import { R } from '../kinds';
import { TK } from '../tech';
import type { City, World } from '../types';

export interface Job {
  key: string;
  /** "weavers". */ they: string;
  /** "the Loom". */ sign: string;
  /** What has to be known, and what makes an end of the trade. */ needs?: string;
  until?: string;
  /** How much of it there is in a town. 0 for none. */ much: (w: World, c: City) => number;
  /** What can be seen on the first day without them. */ still: string[];
  asks: string[];
}
const near = (w: World, c: City, ...of: R[]) => {
  let n = of.includes(w.m.res[c.cell]) ? 2 : 0;
  for (let d = 0; d < 8; d++) {
    const j = w.m.nb[c.cell * 8 + d];
    if (j >= 0 && of.includes(w.m.res[j])) n++;
  }
  return n;
};
export const JOBS: Job[] = [
  {
    key: 'weavers',
    they: 'weavers',
    sign: 'the Loom',
    needs: 'pottery',
    until: 'minds',
    much: (w, c) => 1 + c.trade * 0.02,
    still: ['The looms are quiet, and one can hear how loud they were', 'No cloth leaves the town, and the tailors discover patience'],
    asks: ['a lamp on every second loom', 'to be paid by the day and not by the ell', 'that the master’s ell be as long as everybody’s'],
  },
  {
    key: 'dockers',
    they: 'dockers',
    sign: 'the Hook',
    needs: 'sailing',
    until: 'minds',
    much: (w, c) => (w.m.coast[c.cell] ? 1.4 + c.trade * 0.04 : 0),
    still: ['The ships lie at anchor, and the lemons in them begin to be noticed', 'Nothing is carried down a plank. Captains play cards'],
    asks: ['to be hired for the week and not for the hour', 'two people to every sack that weighs as much as one', 'that nobody be chosen in the morning for bringing the foreman a hen'],
  },
  {
    key: 'miners',
    they: 'miners',
    sign: 'the Lamp',
    needs: 'bronze',
    until: 'minds',
    much: (w, c) => near(w, c, R.Copper, R.Iron, R.Gold, R.Silver, R.Coal, R.Gems, R.Heavy) * 1.6,
    still: ['The baskets hang still over the shaft', 'Smoke stops, first from the pit and then from the smithies'],
    asks: ['timber for the galleries before anybody goes down again', 'that the way down be counted as work', 'that the widows keep the house'],
  },
  {
    key: 'masons',
    they: 'masons',
    sign: 'the Square',
    needs: 'masonry',
    until: 'towers',
    much: (_, c) => 0.5 + c.wonders.length * 0.7,
    still: ['A wall stays half a wall', 'The scaffolding stands empty, and pigeons move in'],
    asks: ['beer that has seen malt', 'ropes younger than the people who hang on them', 'to be paid in winter too'],
  },
  {
    key: 'bakers',
    they: 'bakers',
    sign: 'the Peel',
    needs: 'farming',
    much: (_, c) => 0.5 + c.pop * 0.004,
    still: ['There is no smell of bread in the morning, and people are up early to talk about it', 'The ovens are cold. The rich find out where their cook has been buying'],
    asks: ['one night in seven to sleep like other people', 'that no chalk go into the flour, for they have to eat it too'],
  },
  {
    key: 'salters',
    they: 'salters',
    sign: 'the White Hand',
    much: (w, c) => near(w, c, R.Salt, R.Fish) * 0.8,
    still: ['Fish is landed and nobody salts it. By the third day everybody has an opinion', 'The pans dry out'],
    asks: ['oil for cracked hands', 'shoes', 'fresh water that is not taken off the wage'],
  },
  {
    key: 'carters',
    they: 'carters',
    sign: 'the Wheel',
    needs: 'wheel',
    until: 'lift',
    much: (_, c) => 0.4 + c.trade * 0.03,
    still: ['Carts stand across the gate, by accident, all of them', 'Whatever is needed is always somewhere else'],
    asks: ['a road with fewer holes than road', 'that the toll be paid by those who own the load'],
  },
  {
    key: 'scribes',
    they: 'scribes',
    sign: 'the Quill',
    needs: 'writing',
    until: 'printing',
    much: (w, c) => (w.pol[w.own[c.cell]]?.cap === c.cell ? 1.3 : 0.1),
    still: ['Nothing is written down, and the palace finds out how much it did not know', 'Taxes cannot be asked for, because nobody can find the list'],
    asks: ['a window', 'that a mistake cost a line and not a finger'],
  },
  {
    key: 'printers',
    they: 'printers',
    sign: 'the Black Finger',
    needs: 'printing',
    until: 'computers',
    much: (_, c) => 0.5 + c.trade * 0.02,
    still: ['For the first time in years nobody knows what happened yesterday', 'A single sheet is printed. It says why there is nothing to read'],
    asks: ['a ten hour day, printed and signed', 'milk against the lead', 'that no master’s name stand over words that are not his'],
  },
  {
    key: 'spinners',
    they: 'mill hands',
    sign: 'the Bell',
    needs: 'steam',
    until: 'minds',
    much: (_, c) => 1 + c.pop * 0.008 + c.trade * 0.02,
    still: ['The whistle goes at five, and nobody comes', 'The chimneys have stopped, and washing on the line stays white'],
    asks: ['ten hours and not a minute more', 'that no child under ten stand at a machine', 'a rail round the great wheel', 'that the clock hang where all can see it'],
  },
  {
    key: 'railmen',
    they: 'railway workers',
    sign: 'the Signal',
    needs: 'railways',
    until: 'gate',
    much: (_, c) => 0.6 + c.trade * 0.04,
    still: ['The trains stand where they stood at midnight, one of them on a bridge', 'Grass is seen between the rails, and people walk to the next town and meet its inhabitants'],
    asks: ['that nobody who has been awake for a day and a night set a signal', 'one timetable for people and trains', 'a pension for the leg'],
  },
  {
    key: 'typists',
    they: 'office workers',
    sign: 'the Lunch Hour',
    needs: 'electric',
    until: 'minds',
    much: (_, c) => 0.5 + c.pop * 0.004,
    still: ['Telephones ring until they are tired', 'Not one form is stamped, and a surprising number of things go on without'],
    asks: ['the lunch hour', 'the same pay for the same desk', 'an end that is written down, and is before dark'],
  },
  {
    key: 'coders',
    they: 'people who tend the machines',
    sign: 'the Off Switch',
    needs: 'computers',
    until: 'minds',
    much: (_, c) => 0.6 + c.trade * 0.03,
    still: ['Every screen in the town shows the same polite sentence', 'The machines go on by themselves for six days, longer than anybody had promised'],
    asks: ['not to be woken at night by a machine', 'to know what it is for', 'that the machine not be asked who should be dismissed'],
  },
  {
    key: 'lampers',
    they: 'people who draw mana',
    sign: 'the Blue Hands',
    much: (w, c) => ((w.m.mana?.[c.cell] ?? 0) > 0.45 ? 2 : 0),
    still: ['The lights that need no oil go out, street by street', 'The charms in the shops are only pretty for a while'],
    asks: ['gloves', 'a year on land that does not hum for every five that they draw', 'that those who glow be looked after when they stop'],
  },
];
export const job = (k: string) => JOBS.find(j => j.key === k)!;
/** The trades of a town, with how much of each there is. */
export const jobsIn = (w: World, c: City): [Job, number][] =>
  JOBS.filter(j => (!j.needs || know(w, c.cell, TK[j.needs])) && (!j.until || !know(w, c.cell, TK[j.until])))
    .map((j): [Job, number] => [j, j.much(w, c)])
    .filter(q => q[1] > 0);
