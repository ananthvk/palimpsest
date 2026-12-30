// What a life is made of: the people in it, what the person wants, and what they hide.
export type Role =
  'mother' | 'father' | 'sibling' | 'friend' | 'rival' | 'love' | 'spouse' | 'child' | 'teacher' | 'pupil';
export interface Person {
  id: number;
  name: string;
  fem: boolean;
  role: Role;
  /** Year of birth, and of death or 0. */ born: number;
  died: number;
  /** From -1, hate, to 1, love. */ warm: number;
  /** What to know about them, in a few words. */ note: string;
  /** False once they moved away or stopped speaking. */ near: boolean;
  /** The life in which this person is the one who is followed. */ life?: number;
  /** Where the record of this person is kept when two lives share them: a life, and a person in it. */ of?: [
    number,
    number,
  ];
  /** Somebody whom the history itself knows. See ties.ts. */ tie?: [import('./ties').TieKind, number];
}
/** One line of the story. `q` is the season, 0 to 3. */
export interface Page {
  y: number;
  q: number;
  s: string;
  /** Big days are marked in the story. */ big?: boolean;
}
/** A choice that waits for an answer. Without one, the person decides by their own nature a year later. */
export interface Fork {
  key: string;
  y: number;
  ask: string;
  yes: string;
  no: string;
  /** Whom it is about. */ who: number;
}
/** A large event that somebody was there for. */
export interface Seen {
  k: string;
  y: number;
  /** Its name. */ s: string;
  /** It has come back to them once. */ told?: boolean;
}
export interface Life {
  id: number;
  rng: number;
  name: string;
  fem: boolean;
  born: number;
  /** Year of death, or 0. */ died: number;
  how: string;
  cell: number;
  cul: number;
  /** The realm, ruler and faith of the place, as the person last knew them. */ realm: number;
  crown: string;
  faith: number;
  k0: number;
  k1: number;
  /** Key of a calling, and since when. */ calling: string;
  since: number;
  /** What their kind of magic is, for those who live by it. */ art: number;
  /** How well they do it, 0 to 1. */ skill: number;
  /** What the land here usually gives. */ fed: number;
  money: number;
  health: number;
  joy: number;
  /** How well known they are, 0 to 1. */ fame: number;
  /** Bold, warm, curious, steady, sly: 0 to 1. */ nature: number[];
  want: string;
  wantMet: number;
  secret: string;
  /** Year the secret began, and the year it came out. */ secretY: number;
  secretOut: number;
  people: Person[];
  fork: Fork | null;
  /** An answer from the player, 1 yes or 2 no, and 0 for none. */ answer: number;
  /** Years in which each kind of thing last happened. */ last: Record<string, number>;
  pages: Page[];
  /** Marks of the lines already used, so that no line comes twice. */ told: number[];
  /** The history they were there for. See witness.ts. */ saw?: Seen[];
  /** Counts for the end. */ works: number;
  /** Somebody from the history itself: what kind, and which one. See ties.ts. */ tie?: [
    import('./ties').TieKind,
    number,
  ];
  /** What to call their work, when it is not one of the callings. */ title?: string;
  /** The life they had before this one. See again.ts. */ before?: number;
  /** What gods have given them, good and bad. See gifts.ts. */ gifts?: { k: string; y: number }[];
}
export const NATURE = ['Bold', 'Warm', 'Curious', 'Steady', 'Sly'];

/** What people want most. `met` is what is said on the day they get it, and `not` what is said at the end if they never do. */
export const WANTS: Record<string, { say: string; met: string; not: string }> = {
  sea: {
    say: 'to see the sea once',
    met: 'Today {n} stood at the sea. It was louder than anyone had said',
    not: 'never saw the sea',
  },
  roof: {
    say: 'a house with their own door',
    met: '{n} has the key to a house. {He} locks the door and unlocks it again, several times',
    not: 'never had a door of {his} own',
  },
  known: {
    say: 'to be known for something after {he} is gone',
    met: 'Somebody {n} has never met knows {his} name, and what {he} is good at',
    not: 'was sure nobody would remember. That is what this page is for',
  },
  letters: {
    say: 'to read',
    met: '{n} reads a whole page aloud, with one finger under the words, and looks up as if there had been a noise',
    not: 'never learned to read',
  },
  family: {
    say: 'a full table',
    met: 'There are more people at the table than chairs. {n} eats standing and does not mind',
    not: 'set fewer plates than {he} had hoped',
  },
  far: {
    say: 'to live somewhere else',
    met: 'The new town smells different in the morning. {n} walks every street of it in a day',
    not: 'never lived anywhere but here',
  },
  master: {
    say: 'to be the best at one thing',
    met: 'An old hand looks at what {n} has made, turns it over, and says nothing at all. It is the best thing {n} has ever heard',
    not: 'was very good, and knew exactly how far that was from best',
  },
  peace: {
    say: 'to be left alone',
    met: 'A whole season goes by in which nobody wants anything from {n}',
    not: 'was never once left alone',
  },
  even: {
    say: 'to get even with {rival}',
    met: '{n} sees {rival} brought low, and waits to feel better',
    not: 'never got even with {rival}, and in the last years could not have said for what',
  },
};
/** What people hide. `begin` is told to the reader alone, `out` when others learn it, `kept` at the end if they never did. */
export const SECRETS: Record<string, { begin: string; out: string; kept: string; shame: number }> = {
  money: {
    begin: 'There was a purse on the road, and a man asking about it. {n} said {he} had seen nothing',
    out: 'It comes out that the purse, all those years ago, was found by {n}',
    kept: 'took the purse on the road, and told nobody',
    shame: 0.35,
  },
  fire: {
    begin:
      'The fire in the neighbour’s barn began with a lamp that {n} had left there. Everybody blames the weather',
    out: 'Somebody remembers who carried the lamp that night. It was {n}',
    kept: 'left the lamp in the barn that burned',
    shame: 0.5,
  },
  other: {
    begin: '{n} loves someone who belongs to somebody else. They have a sign with a window and a cloth',
    out: 'The cloth in the window is noticed. By evening the whole street knows whom {n} has been meeting',
    kept: 'loved someone else for years. The cloth was still in the drawer',
    shame: 0.55,
  },
  name: {
    begin:
      'The name on the paper is not {his}. The real one belonged to a family nobody here must hear about',
    out: 'A traveller greets {n} by another name, loudly, in the market',
    kept: 'was born with another name',
    shame: 0.3,
  },
  debt: {
    begin:
      '{n} owes money to people who do not write things down. {He} says the walk in the evening is for {his} health',
    out: 'Two men come to the door for money, and {he} has to explain them to everyone',
    kept: 'paid two men every month until the end',
    shame: 0.3,
  },
  letter: {
    begin: 'A letter came for a neighbour by mistake. {n} read it, and then it was too late to give it back',
    out: 'The letter is found in a book, open. The neighbour had waited nine years for it',
    kept: 'kept a letter that was meant for the house next door',
    shame: 0.45,
  },
  voice: {
    begin: '{n} sometimes knows what people will say before they say it. {He} has learned to look surprised',
    out: '{n} answers a question that has not been asked yet, in front of everyone',
    kept: 'knew things beforehand, and never said how often',
    shame: 0.2,
  },
};
