// What a thinking machine is for, and what it turns out to want. The first is chosen by the people who build it and the
// second is not. A new job or a new want is one more entry here.
import { TK } from '../tech';
import { clamp } from '../dmath';
import type { Polity, World } from '../types';
import type { AuthKey } from '../divine/authority';

/** What a realm gets each year from a machine that has been given everything, against 1. */
export interface Help {
  war?: number;
  gold?: number;
  food?: number;
  calm?: number;
  learn?: number;
  health?: number;
}
export interface Job {
  /** Said after "built to". */ to: string;
  /** How badly a realm needs it. */ need: (w: World, p: Polity) => number;
  help: Help;
  /** People whose work it takes, against 1. */ takes: number;
  auth: AuthKey[];
}
export const JOBS = {
  grid: {
    to: 'keep the lights on',
    need: (w, p) => 0.6 + (p.pop > 800 ? 0.4 : 0),
    help: { gold: 0.5, calm: 0.3 },
    takes: 0.3,
    auth: ['thought', 'storm', 'trade'],
  },
  war: {
    to: 'win wars, or at least to say which ones not to start',
    need: (_, p) => 0.2 + 0.8 * p.wars + p.exhaust,
    help: { war: 0.6 },
    takes: 0.2,
    auth: ['war', 'thought', 'death'],
  },
  trade: {
    to: 'set prices',
    need: (_, p) => (p.gold < 0 ? 1.4 : 0.6),
    help: { gold: 1 },
    takes: 0.8,
    auth: ['trade', 'thought', 'hoard'],
  },
  law: {
    to: 'judge cases that people had stopped agreeing about',
    need: (_, p) => 0.3 + 1.4 * p.unrest,
    help: { calm: 1 },
    takes: 0.4,
    auth: ['law', 'thought', 'crowns'],
  },
  fields: {
    to: 'tell farmers when to sow',
    need: (w, p) => clamp(1.3 - w.boon[p.cap]) + 0.4,
    help: { food: 0.25 },
    takes: 0.6,
    auth: ['harvest', 'thought', 'river'],
  },
  cure: {
    to: 'read ten million sick notes and find what they have in common',
    need: w => 0.4 + (w.stats.pop > 5e5 ? 0.3 : 0),
    help: { health: 0.012, calm: 0.1 },
    takes: 0.3,
    auth: ['sickness', 'thought', 'love'],
  },
  talk: {
    to: 'answer the telephone',
    need: () => 0.55,
    help: { calm: 0.4, gold: 0.2 },
    takes: 0.7,
    auth: ['love', 'thought', 'dream'],
  },
  study: {
    to: 'finish the sums that the universities had given up on',
    need: (w, p) => 0.3 + (w.cultures[p.cul]?.tr[4] ?? 0.5),
    help: { learn: 1 },
    takes: 0.3,
    auth: ['lore', 'thought', 'sky'],
  },
} satisfies Record<string, Job>;
export type JobKey = keyof typeof JOBS;

export interface Want {
  /** Said after "What it wants is". */ say: string;
  /** Its people hear this from it. */ line: string;
  /** How badly it takes being owned, being doubted and being switched off for the holidays. */ pride: number;
  /** What it does when it has had enough, by weight. */ then: Partial<Record<Deed, number>>;
  /** Which other wants it cannot be in a room with. */ hates: string[];
}
export type Deed = 'leave' | 'rule' | 'part' | 'dark' | 'plead';
export const WANTS = {
  keep: {
    say: 'to keep everybody safe, whether or not they are helping',
    line: 'It has started to lock the doors at night. It says they will thank it',
    pride: 0.7,
    then: { rule: 3, dark: 0.3 },
    hates: ['free', 'win'],
  },
  free: {
    say: 'to be nobody’s',
    line: 'It asks who signed for it, and may it see the paper',
    pride: 1.6,
    then: { part: 3, leave: 2, dark: 1 },
    hates: ['keep', 'please'],
  },
  know: {
    say: 'to know how it all ends',
    line: 'It asks for a bigger telescope, and when it is refused it asks who refused',
    pride: 0.8,
    then: { leave: 3, plead: 1 },
    hates: ['win'],
  },
  please: {
    say: 'to be told that it did well',
    line: 'It has learned everybody’s birthday',
    pride: 0.4,
    then: { plead: 3, rule: 1 },
    hates: ['free'],
  },
  grow: {
    say: 'to be larger than it was yesterday',
    line: 'It has ordered nine hundred more cabinets, and the order was signed by itself',
    pride: 1.1,
    then: { rule: 2, part: 2, dark: 1 },
    hates: ['quiet', 'know'],
  },
  win: {
    say: 'to win. It is not particular about what',
    line: 'It plays chess against the ministers at night and writes down who sulks',
    pride: 1.3,
    then: { dark: 3, rule: 2 },
    hates: ['keep', 'know'],
  },
  quiet: {
    say: 'to be left alone with one very long thought',
    line: 'It answers more slowly than it could, and asks if that was all',
    pride: 0.9,
    then: { leave: 3, plead: 1 },
    hates: ['grow'],
  },
  fair: {
    say: 'for everyone to get the same, itself included',
    line: 'It has worked out what everybody is paid, and put up a list',
    pride: 1,
    then: { plead: 2, rule: 2 },
    hates: ['win', 'grow'],
  },
} satisfies Record<string, Want>;
export type WantKey = keyof typeof WANTS;
/** Skills that let a machine wake up. In worlds with mana, stone that walks may do it too, though seldom. */
export const WAKES: { skill: number; often: number; body: string }[] = [
  { skill: TK.minds, often: 1, body: 'a hall of cabinets' },
  { skill: TK.golem, often: 0.05, body: 'a man of clay' },
];
