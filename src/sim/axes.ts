// The five answers that make a form of rule, and what each of them costs and gives. Data only, so that everything else
// can read it without a circle.
import type { World } from './types';

export type Who =
  | 'one'
  | 'few'
  | 'many'
  | 'priests'
  | 'soldiers'
  | 'guilds'
  | 'scholars'
  | 'machines'
  | 'god'
  | 'dead'
  | 'eldest'
  | 'mages'
  | 'beast'
  | 'dreamers';
export type How =
  | 'birth'
  | 'vote'
  | 'lot'
  | 'exam'
  | 'wealth'
  | 'strength'
  | 'prophecy'
  | 'chosen'
  | 'age'
  | 'trial'
  | 'scent'
  | 'song'
  | 'dream'
  | 'moon'
  | 'debt';
export type Parts = 'unitary' | 'federation' | 'confederation' | 'commonwealth' | 'empire';
export type Owns = 'crown' | 'lords' | 'commons' | 'owners' | 'state' | 'collectives' | 'temple' | 'itself';
export interface Axes {
  who: Who;
  how: How;
  parts: Parts;
  owns: Owns;
  /** How much of making and selling is planned, 0 to 1. */ plan: number;
}
/** What a way of ruling, or a law, does. Multipliers, except `calm`, which is taken off the anger of every province. */
export interface Fx {
  reach?: number;
  levy?: number;
  tax?: number;
  trade?: number;
  rot?: number;
  calm?: number;
}
interface Answer {
  say: string;
  fx: Fx;
  /** Only in worlds that are not Earth, and only where this holds. */ odd?: (
    w: World,
    folk: number,
  ) => boolean;
}

export const bodyOf = (w: World, folk: number) => {
  const n = w.m.nat;
  const f = n?.folk[folk];
  return f && f.beast >= 0 ? n.beasts[f.beast] : undefined;
};
const longLived = (w: World, k: number) => (w.m.nat?.folk[k]?.life ?? 1) > 1.15;
const flocks = (w: World, k: number) => (bodyOf(w, k)?.herd ?? 0) > 0.45;
const keen = (w: World, k: number) => {
  const b = bodyOf(w, k);
  return !!b && b.body.snout > 0.45;
};

export const WHO: Record<Who, Answer> = {
  one: { say: 'One person has the last word.', fx: {} },
  few: { say: 'A few families decide together.', fx: { reach: 0.98, rot: 1.08, calm: 0.006 } },
  many: {
    say: 'Everyone counted as a citizen has a say.',
    fx: { reach: 0.97, tax: 1.03, rot: 0.9, calm: 0.02 },
  },
  priests: { say: 'Priests decide, and say who told them.', fx: { tax: 0.97, calm: 0.012 } },
  soldiers: { say: 'The army decides.', fx: { levy: 1.12, trade: 0.92, calm: -0.02 } },
  guilds: { say: 'Those who trade decide.', fx: { trade: 1.15, levy: 0.92, rot: 1.05 } },
  scholars: { say: 'Those who passed the tests decide.', fx: { tax: 1.05, levy: 0.94, rot: 0.9 } },
  machines: { say: 'Machines decide, and show their sums.', fx: { tax: 1.08, rot: 0.6, calm: -0.015 } },
  god: {
    say: 'A god rules. The seat is kept empty, and clerks write down what it seems to say.',
    fx: { reach: 1.03, trade: 0.96, calm: 0.02 },
    odd: () => true,
  },
  dead: {
    say: 'The dead rule. Nothing may be done that the last seven rulers would not have allowed.',
    fx: { rot: 0.85, trade: 0.94, calm: 0.02 },
    odd: () => true,
  },
  eldest: {
    say: 'The oldest alive decide, slowly.',
    fx: { rot: 0.8, levy: 0.92, calm: 0.02 },
    odd: longLived,
  },
  mages: {
    say: 'Those who can use mana decide for those who cannot.',
    fx: { levy: 1.08, calm: -0.015 },
    odd: w => !!w.m.nat?.mana,
  },
  beast: {
    say: 'A sacred animal decides, by what it walks toward.',
    fx: { tax: 0.95, rot: 0.8, calm: 0.015 },
    odd: w => !!w.m.nat?.beasts.some(b => !b.died && !b.sea && !b.monster && b.folk === undefined),
  },
  dreamers: {
    say: 'Those who dream the same dream on the same night decide.',
    fx: { tax: 0.96, calm: 0.02 },
    odd: () => true,
  },
};
export const HOW: Record<How, { say: string; term: number; odd?: Answer['odd'] }> = {
  birth: { say: 'Power is inherited.', term: 0 },
  vote: { say: 'They are voted in.', term: 5 },
  lot: { say: 'They are drawn by lot, and nobody may refuse.', term: 3 },
  exam: { say: 'They sit an examination.', term: 12 },
  wealth: { say: 'A seat costs money, openly.', term: 8 },
  strength: { say: 'Whoever cannot be thrown out stays.', term: 24 },
  prophecy: { say: 'Signs point them out.', term: 18 },
  chosen: { say: 'Those already in choose who comes next.', term: 14 },
  age: { say: 'One waits for it, and most die waiting.', term: 9, odd: longLived },
  trial: { say: 'They must pass a trial in the open, and many do not.', term: 10, odd: () => true },
  scent: { say: 'They are known by their smell, and it is said to be reliable.', term: 7, odd: keen },
  song: { say: 'Whoever the crowd joins in singing is in.', term: 6, odd: flocks },
  dream: { say: 'A child is asked who was in the dream.', term: 12, odd: () => true },
  moon: {
    say: 'They hold power until the moon comes round again, and count carefully.',
    term: 4,
    odd: w => !!w.m.nat?.moons.length,
  },
  debt: { say: 'Whoever is owed the most favours is in, until they are repaid.', term: 9, odd: () => true },
};
export const PARTS: Record<Parts, Answer> = {
  unitary: { say: 'The provinces do as the capital says.', fx: {} },
  federation: {
    say: 'The provinces keep laws of their own and share one army and one purse.',
    fx: { reach: 1.05, tax: 0.95, levy: 0.97, rot: 0.92, calm: 0.02 },
  },
  confederation: {
    say: 'Each part can say no, and may leave.',
    fx: { reach: 1.02, tax: 0.88, levy: 0.95, rot: 0.85, calm: 0.03 },
  },
  commonwealth: {
    say: 'Several lands share one crown and little else, and each has its own assembly.',
    fx: { reach: 1.06, tax: 0.93, trade: 1.05, calm: 0.025 },
  },
  empire: { say: 'One land rules the others, and they pay for it.', fx: { calm: -0.004 } },
};
export const OWNS: Record<Owns, Answer> = {
  crown: { say: 'Land belongs to the crown and is lent out.', fx: {} },
  lords: { say: 'Land belongs to lords, who owe soldiers for it.', fx: { levy: 1.06, tax: 0.93, rot: 1.05 } },
  commons: {
    say: 'Fields and pastures are held in common by each village.',
    fx: { tax: 0.97, trade: 0.97, calm: 0.012 },
  },
  owners: {
    say: 'Land and workshops have private owners and can be bought.',
    fx: { trade: 1.08, tax: 1.02, calm: -0.008 },
  },
  state: {
    say: 'The state owns the land and the workshops.',
    fx: { levy: 1.08, trade: 0.85, tax: 1.05, rot: 1.12 },
  },
  collectives: {
    say: 'Those who work a field or a workshop own it together.',
    fx: { trade: 0.95, levy: 0.97, rot: 0.9, calm: 0.015 },
  },
  temple: { say: 'Land belongs to the temple.', fx: { tax: 0.94, calm: 0.008 } },
  itself: {
    say: 'The land belongs to itself. People ask it for leave, and pay in kind.',
    fx: { tax: 0.95, calm: 0.012 },
    odd: () => true,
  },
};

/** Which answers this world allows, for a people of this kind. */
export function allowed<K extends string>(
  t: Record<K, { odd?: Answer['odd'] }>,
  w: World,
  folk: number,
): K[] {
  return (Object.keys(t) as K[]).filter(k => {
    const o = t[k].odd;
    return !o || (!!w.cfg.nature && o(w, folk));
  });
}
/** Two sets of effects at once. */
export const join = (a: Fx, b: Fx): Fx => ({
  reach: (a.reach ?? 1) * (b.reach ?? 1),
  levy: (a.levy ?? 1) * (b.levy ?? 1),
  tax: (a.tax ?? 1) * (b.tax ?? 1),
  trade: (a.trade ?? 1) * (b.trade ?? 1),
  rot: (a.rot ?? 1) * (b.rot ?? 1),
  calm: (a.calm ?? 0) + (b.calm ?? 0),
});
/** A little planning steadies prices. A lot of it means nobody will say that the harvest was bad. */
const planFx = (x: number): Fx => ({
  trade: 1 - 0.14 * x,
  tax: 1 + 0.08 * x,
  rot: 1 + 0.25 * Math.max(0, x - 0.5),
  calm: 0.03 * x * (1.2 - x),
});
export const fxOf = (a: Axes): Fx =>
  [WHO[a.who].fx, PARTS[a.parts].fx, OWNS[a.owns].fx, planFx(a.plan)].reduce(join, {});
