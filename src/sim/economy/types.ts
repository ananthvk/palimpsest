// The state of the economy. It hangs on the world as `w.econ` and is plain data, so it freezes and thaws with the rest.
import type { Form } from './rules';

/** Who stands behind a money. Custom means nobody does, and it works anyway. */
export type Issuer = 'custom' | 'realm' | 'faith' | 'guild' | 'union';
export type Shape =
  | 'round'
  | 'holed'
  | 'square'
  | 'sided'
  | 'knife'
  | 'bar'
  | 'shell'
  | 'crystal'
  | 'clay'
  | 'string'
  | 'head'
  | 'block'
  | 'bolt'
  | 'sack'
  | 'disc'
  | 'pelt'
  | 'plume'
  | 'tally';
export type Mark = 'ruler' | 'arms' | 'beast' | 'god' | 'plant' | 'letters';
/** One striking of a coin or note: whose face it was, and when. Everything a picture needs. */
export interface Face {
  y: number;
  name: string;
  house: string;
  fem: boolean;
  age: number;
  gov: string;
  era: number;
  fine: number;
}
export interface Money {
  id: number;
  /** What people call it, such as "Velish tam". */ name: string;
  /** The unit, the smaller unit, how many make one, and what the word means. */ unit: string;
  sub: string;
  ratio: number;
  gloss: string;
  form: Form;
  /** Index into the goods of this world: what it is, or what it is struck from or backed by. -1 for nothing. */ good: number;
  /** The cheaper metal of its small change, or -1. */ small: number;
  /** True while a note can be taken to a counter and turned into metal. */ backed: boolean;
  by: Issuer;
  /** Id of the realm, faith or city behind it. */ who: number;
  cul: number;
  shape: Shape;
  mark: Mark;
  color: number;
  born: number;
  died: number;
  /** The market region where it began, and the one it replaced there. */ home: number;
  after: number;
  /** The money that took most of its markets. */ over: number;
  lost: Record<number, number>;
  /** Share of precious metal left in it. */ fine: number;
  /** Price of an ordinary basket, 1 when it began. Yearly rise, smoothed. */ level: number;
  heat: number;
  /** Worth of the good behind it when it began. */ was: number;
  /** One unit bought this many days of ordinary work when it began. */ worth: number;
  /** Lending on top of what is really there. */ boom: number;
  /** Tied to another money. */ peg: number;
  /** Realms sharing it, for a union. */ with: number[];
  /** Regions and people using it. */ n: number;
  pop: number;
  peak: number;
  /** Year, price level, metal left, people using it. */ hist: [number, number, number, number][];
  story: [number, string][];
  faces: Face[];
}
export interface Economy {
  /** Dice of its own, so that a coin toss at the mint never changes the weather. */ rng: number;
  /** Price of each good in each region against its usual price. Region major. */ rel: Float32Array;
  /** How badly each region needs a money, from failed barter. */ want: Float32Array;
  /** The money used in each region, 0 for none. */ use: Uint16Array;
  /** All moneys ever. The first place is empty. */ all: Money[];
  /** Every change of money: year, region, money. Flat. */ log: number[];
  first: Record<string, number>;
}
export type DueKey =
  'gifts' | 'tribute' | 'labour' | 'share' | 'service' | 'coin' | 'wages' | 'companies' | 'plan' | 'machines';
/** What the economy knows about a realm. The four multipliers are ready to use and close to 1. */
export interface RealmEconomy {
  /** The money it strikes, or 0. */ cur: number;
  due: DueKey;
  since: number;
  why: string;
  past: [number, DueKey, string][];
  tax: number;
  levy: number;
  town: number;
  /** Added to the pull towards unrest. */ fret: number;
}
