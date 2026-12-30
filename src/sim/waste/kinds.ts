// What living leaves behind. Every town makes some of each, more as it grows and learns, and nothing that is made is ever
// gone by itself at once. To add a kind, add an entry here and say in ways.ts what can be done with it.
import type { Life } from '../town/buildings';

export type Stuff = 'sewage' | 'rubbish' | 'smoke' | 'ward' | 'hot' | 'dregs';
/** What decides how much of each there is. */
export interface Maker extends Life {
  /** Parts of its fire that come from coal and oil, from atoms and from mana, 0 to 1. */ soot: number;
  atoms: number;
  hum: number;
  /** How built up the place is, 0 to 1. */ dev: number;
  /** Doctors who use a thing once and throw it away. */ doctors: number;
  /** People buy things they do not keep. */ wares: number;
}
export interface Kind {
  name: string;
  /** For somebody who has never thought about it. */ says: string;
  color: string;
  /** How thick it would lie in a town if nobody did anything, where 1 is unbearable. */ made: (
    l: Maker,
  ) => number;
  /** The part that is still there five years later if no more came. */ lasts: number;
  /** What it does to people who live with it: how ill, how angry, how much smaller the town stays. */
  ill: number;
  angry: number;
  /** How much people mind it before and after they know where sickness comes from. */ minded: [
    number,
    number,
  ];
}
/** A village can throw it over the fence. A city is somebody's fence all the way round. */
const crowd = (l: Life) => l.pop / (l.pop + 32);

export const KINDS: Record<Stuff, Kind> = {
  sewage: {
    name: 'Sewage',
    says: 'Everybody makes it, and nobody made room for it',
    color: '#8a7a3c',
    made: l => 1.25 * crowd(l) * (0.8 + 0.3 * l.wet),
    lasts: 0.35,
    ill: 0.5,
    angry: 0.25,
    minded: [0.55, 1.1],
  },
  rubbish: {
    name: 'Rubbish',
    says: 'Bones and broken pots at first. Later mostly wrapping. Flies like all of it',
    color: '#8c5a3c',
    made: l => crowd(l) * (0.3 + 0.3 * l.dev + 0.75 * l.wares),
    lasts: 0.6,
    ill: 0.22,
    angry: 0.3,
    minded: [0.45, 0.7],
  },
  smoke: {
    name: 'Smoke',
    says: 'What was burned and did not turn into heat',
    color: '#5a5f69',
    made: l => crowd(l) * (0.12 + 1.5 * l.soot * (0.35 + 0.65 * l.dev)),
    lasts: 0.1,
    ill: 0.3,
    angry: 0.25,
    minded: [0.3, 0.7],
  },
  ward: {
    name: 'What hospitals throw out',
    says: 'Bandages, needles and worse. It remembers every patient',
    color: '#a83c4a',
    made: l => crowd(l) * 0.9 * l.doctors,
    lasts: 0.4,
    ill: 0.55,
    angry: 0.15,
    minded: [0.35, 1.2],
  },
  hot: {
    name: 'Ash that glows',
    says: 'What is left when atoms have given what they had. It stays dangerous for longer than any language lasts',
    color: '#4aa86a',
    made: l => 1.5 * l.atoms * (0.4 + 0.6 * crowd(l)),
    lasts: 0.985,
    ill: 0.4,
    angry: 0.5,
    minded: [0.8, 1.2],
  },
  dregs: {
    name: 'Dregs',
    says: 'Mana that has been used once. It still hums, but not in tune, and what stands in it too long begins to hum along',
    color: '#8a5aa8',
    made: l => 1.1 * l.hum * (0.4 + 0.6 * crowd(l)),
    lasts: 0.8,
    ill: 0.35,
    angry: 0.35,
    minded: [0.5, 0.9],
  },
};
export const STUFF = Object.keys(KINDS) as Stuff[];
