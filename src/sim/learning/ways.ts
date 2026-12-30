// How a people brings up those who come after. No way of teaching is on a list. Each is put together from five answers:
// who teaches, where, by what means, how a pupil shows that it worked, and what it costs. The answers a people gives
// follow from its country, its temper and its tools. What a way of teaching is good at follows from the answers. To give
// the world one more answer, add an entry here.
import { know } from '../core';
import { clamp } from '../dmath';
import { hash01, pick, wpick } from '../rng';
import { TK } from '../tech';
import type { Culture, World } from '../types';
import type { CraftKey } from './crafts';

/** What a way of teaching comes to. */
export interface Worth {
  /** How much of what the teacher can do gets across. */ keeps: number;
  /** How many learn it, named or not. */ wide: number;
  /** How likely the teacher's own secret is told. */ tells: number;
  /** How welcome pupils from elsewhere are. */ open: number;
  /** How likely a pupil finds something new. */ fresh: number;
}
interface Answer {
  say: string;
  tech?: string;
  /** Thousands of people a town needs for it. */ from?: number;
  fit: (w: World, c: Culture, i: number) => number;
  does: Partial<Worth>;
  /** What it teaches better than the rest. */ suits?: Partial<Record<CraftKey, number>>;
}
const table = <T extends Record<string, Answer>>(t: T) => t;
export const TEACHERS = table({
  kin: {
    say: 'by an aunt or an uncle, never by a parent, who would be too kind',
    fit: () => 0.4,
    does: { wide: -0.15, tells: 0.3 },
  },
  elder: {
    say: 'by whoever is oldest',
    fit: (_w, c) => 0.3 + 0.6 * c.tr[3],
    does: { keeps: 0.02, tells: 0.15, fresh: -0.1 },
  },
  master: {
    say: 'by a master with a name',
    fit: (_w, c) => 0.5 + 0.4 * c.tr[2],
    does: { keeps: 0.05, wide: -0.05, open: 0.15 },
  },
  priest: {
    say: 'by priests',
    tech: 'writing',
    fit: (w, _c, i) => (w.rel[i] ? 1.1 * w.religions[w.rel[i]].zeal : 0),
    does: { wide: 0.12, tells: -0.15, fresh: -0.12 },
    suits: { scholar: 0.08, painter: 0.05, fighter: -0.06 },
  },
  crown: {
    say: 'by officers of the state, who follow a plan',
    tech: 'law',
    from: 25,
    fit: (_w, c) => 0.3 + 0.8 * c.tr[1],
    does: { wide: 0.28, keeps: -0.05, tells: -0.1, open: -0.05 },
    suits: { fighter: 0.06, scholar: 0.03 },
  },
  older: {
    say: 'by the pupils one year ahead',
    from: 6,
    fit: (_w, c) => 0.2 + 0.5 * c.tr[2],
    does: { wide: 0.2, keeps: -0.06, fresh: 0.05 },
  },
  scholars: {
    say: 'by scholars who disagree with each other',
    tech: 'universities',
    from: 40,
    fit: (_w, c) => 0.8 + 0.8 * c.tr[4],
    does: { wide: 0.3, keeps: 0.02, tells: 0.2, open: 0.4, fresh: 0.15 },
    suits: { scholar: 0.1, healer: 0.06 },
  },
  recorded: {
    say: 'by a teacher who was recorded once and is played ever since',
    tech: 'computers',
    from: 40,
    fit: () => 1.3,
    does: { wide: 0.6, keeps: -0.1, tells: 0.3, open: 0.5 },
    suits: { fighter: -0.1, healer: -0.05 },
  },
  engine: {
    say: 'by a machine that thinks, and does not get tired',
    tech: 'minds',
    from: 40,
    fit: () => 1.1,
    does: { wide: 0.6, keeps: 0.05, open: 0.5 },
  },
  dreamer: {
    say: 'by the teacher, in the dreams of the pupils',
    fit: (w, _c, i) => clamp((w.m.mana?.[i] ?? 0) * 2.2 - 0.8),
    does: { keeps: 0.08, wide: -0.1, tells: 0.4 },
    suits: { mage: 0.1 },
  },
});
export const PLACES = table({
  hearth: { say: 'at home', fit: () => 0.45, does: { wide: -0.1 } },
  shop: {
    say: 'in the workshop, between customers',
    tech: 'pottery',
    from: 4,
    fit: () => 0.8,
    does: { keeps: 0.02 },
    suits: { smith: 0.05, weaver: 0.05, scholar: -0.05 },
  },
  house: {
    say: "in the teacher's house, where the pupils live, sweep and listen",
    fit: (w, c, i) => 0.3 + 0.5 * c.tr[3] + 0.4 * w.m.trees[i],
    does: { keeps: 0.05, tells: 0.2, open: 0.1, wide: -0.03 },
  },
  tree: {
    say: 'under one particular tree',
    fit: (w, _c, i) => 0.7 * w.m.trees[i] * clamp(w.m.temp[i] * 1.6 - 0.3),
    does: { open: 0.15, wide: 0.05 },
  },
  road: {
    say: 'on the road, walking',
    fit: (w, _c, i) => 0.2 + 0.8 * w.m.graze[i],
    does: { open: 0.35, fresh: 0.08 },
    suits: { healer: 0.04, smith: -0.06 },
  },
  ship: {
    say: 'on board, from the age of nine',
    tech: 'sailing',
    fit: (w, _c, i) => (w.m.coast[i] ? 0.7 : 0),
    does: { open: 0.2 },
    suits: { sailor: 0.1, builder: -0.05 },
  },
  peak: {
    say: 'on a mountain that takes three days to climb',
    fit: (w, _c, i) => clamp(w.m.rough[i] - 0.3),
    does: { keeps: 0.06, wide: -0.12 },
    suits: { fighter: 0.07, mage: 0.05 },
  },
  temple: {
    say: 'in the courtyard of a temple',
    tech: 'masonry',
    from: 6,
    fit: (w, _c, i) => (w.rel[i] ? 0.6 : 0),
    does: { wide: 0.1 },
    suits: { painter: 0.05 },
  },
  hall: {
    say: 'in a hall with rows of benches',
    tech: 'law',
    from: 20,
    fit: () => 1,
    does: { wide: 0.25, keeps: -0.04 },
  },
  barracks: {
    say: 'in barracks, all year',
    tech: 'iron',
    from: 12,
    fit: (_w, c) => 1.1 * c.tr[0],
    does: { wide: 0.15, open: -0.2, fresh: -0.08 },
    suits: { fighter: 0.1, painter: -0.05 },
  },
  wires: {
    say: 'nowhere in particular, over wires',
    tech: 'computers',
    from: 40,
    fit: () => 1.4,
    does: { wide: 0.35, open: 0.4, keeps: -0.05 },
    suits: { smith: -0.06 },
  },
});
export const MEANS = table({
  watch: {
    say: 'by watching for seven years before touching anything',
    fit: (_w, c) => 0.3 + 0.4 * c.tr[3],
    does: { keeps: 0.05, fresh: -0.06 },
  },
  hands: { say: 'by doing it badly until it is good', fit: () => 0.7, does: { fresh: 0.05 } },
  heart: {
    say: 'by heart, in verse, with their eyes shut',
    fit: (_w, c) => 0.3 + 0.5 * c.tr[3],
    does: { keeps: 0.03, fresh: -0.12 },
    suits: { scholar: 0.03, sailor: 0.04 },
  },
  quarrel: {
    say: 'by arguing with the teacher',
    fit: (_w, c) => 0.2 + 0.7 * c.tr[2] + 0.2 * c.tr[4],
    does: { fresh: 0.18, tells: 0.1 },
    suits: { scholar: 0.06 },
  },
  errands: {
    say: 'by being sent out on errands that get more dangerous every year',
    fit: (_w, c) => 0.15 + 0.9 * c.tr[0] * (0.5 + c.tr[4]),
    does: { fresh: 0.1, wide: -0.08 },
    suits: { fighter: 0.12, mage: 0.06, healer: 0.04, scholar: -0.04 },
  },
  contest: {
    say: 'by contests, with the scores on the door',
    fit: (_w, c) => 0.15 + 0.7 * c.tr[4],
    does: { fresh: 0.06, tells: -0.1 },
    suits: { fighter: 0.06, painter: 0.03 },
  },
  copy: {
    say: 'by copying the old works line for line',
    tech: 'writing',
    fit: (_w, c) => 0.3 + 0.5 * c.tr[1],
    does: { keeps: 0.06, fresh: -0.1, wide: 0.05 },
    suits: { painter: 0.05, scholar: 0.03 },
  },
  play: {
    say: 'by games whose purpose is explained at the end',
    fit: (_w, c) => 0.7 * (1 - c.tr[3]),
    does: { fresh: 0.1, wide: 0.04 },
  },
  silence: {
    say: 'without one spoken word',
    fit: (_w, c) => 0.5 * c.tr[3] * (1 - c.tr[2]),
    does: { keeps: 0.02, tells: -0.15 },
    suits: { mage: 0.06, fighter: 0.04 },
  },
  test: {
    say: 'by experiment, with notes',
    tech: 'science',
    fit: () => 1.3,
    does: { fresh: 0.25, wide: 0.1 },
    suits: { healer: 0.08, smith: 0.06, scholar: 0.06 },
  },
});
export const PROOFS = table({
  work: {
    say: 'one piece of work that the teacher cannot tell from their own',
    fit: () => 0.6,
    does: { keeps: 0.03 },
  },
  away: {
    say: 'a year alone in the wild, and coming back',
    fit: (_w, c) => 0.2 + 0.6 * c.tr[0],
    does: { fresh: 0.04, wide: -0.05 },
    suits: { fighter: 0.03, healer: 0.03 },
  },
  kill: {
    say: 'killing something that has killed',
    fit: (w, c) => 0.9 * c.tr[0] * ((w.lairs ?? []).some(q => !q.gone) ? 1 : 0.15),
    does: { wide: -0.12 },
    suits: { fighter: 0.12, mage: 0.05 },
  },
  words: {
    say: 'defending an opinion for a whole day',
    tech: 'writing',
    fit: (_w, c) => 0.3 + 0.5 * c.tr[2],
    does: { fresh: 0.06 },
    suits: { scholar: 0.05 },
  },
  paper: {
    say: 'a paper written in a locked room',
    tech: 'law',
    fit: (_w, c) => 0.3 + 0.8 * c.tr[1],
    does: { wide: 0.15, keeps: -0.03 },
    suits: { scholar: 0.04, smith: -0.03 },
  },
  beat: {
    say: 'beating the teacher once',
    fit: (_w, c) => 0.15 + 0.6 * c.tr[4],
    does: { keeps: 0.04, tells: -0.1 },
    suits: { fighter: 0.06 },
  },
  none: { say: 'nothing at all. One day the teacher simply stops explaining', fit: () => 0.3, does: {} },
  teach: { say: 'teaching it to somebody else', fit: () => 0.35, does: { wide: 0.12, keeps: 0.02 } },
});
export const PRICES = table({
  work: { say: 'seven years of work', fit: () => 0.6, does: {} },
  gold: { say: 'money, in advance', tech: 'coinage', fit: () => 0.5, does: { wide: -0.08, open: 0.15 } },
  free: { say: 'nothing', fit: (_w, c) => 0.2 + 0.4 * c.tr[2], does: { wide: 0.12 } },
  oath: {
    say: 'an oath never to tell',
    fit: (_w, c) => 0.1 + 0.4 * c.tr[3],
    does: { tells: 0.15, open: -0.2 },
  },
  service: {
    say: 'ten years of service afterwards',
    tech: 'law',
    fit: (_w, c) => 0.6 * c.tr[1],
    does: { wide: 0.06, open: -0.1 },
  },
  taxes: {
    say: 'nothing, because everybody pays taxes for it',
    tech: 'printing',
    from: 20,
    fit: () => 1.1,
    does: { wide: 0.25 },
  },
  beasts: {
    say: 'two goats and a promise',
    tech: 'herding',
    fit: (w, _c, i) => 0.6 * w.m.graze[i],
    does: {},
  },
});
const PARTS = { who: TEACHERS, where: PLACES, means: MEANS, proof: PROOFS, price: PRICES } as const;
export type Part = keyof typeof PARTS;
export const PART_KEYS = Object.keys(PARTS) as Part[];
export type Answers = Record<Part, string>;
export interface Schooling extends Answers {
  id: number;
  /** What its people call it. */ name: string;
  cul: number;
  y: number;
  /** The one it grew out of, and which part changed. */ from?: number;
  changed?: Part;
  /** Masters it has made. */ made: number;
}
/** An answer that a later version of the game took away counts as the first in its table. */
export const answer = (p: Part, k: string): Answer => {
  const t = PARTS[p] as Record<string, Answer>;
  return t[k] ?? Object.values(t)[0];
};

function choose(w: World, c: Culture, i: number, pop: number, p: Part): string {
  const t = PARTS[p] as Record<string, Answer>;
  const keys = Object.keys(t).filter(
    k => pop >= (t[k].from ?? 0) && (!t[k].tech || know(w, i, TK[t[k].tech!])),
  );
  // Two peoples in the same country still do not agree about everything.
  return (
    wpick(
      w,
      keys,
      k =>
        t[k].fit(w, c, i) *
        t[k].fit(w, c, i) *
        (0.4 + 1.2 * hash01(c.id, k.length * 31 + k.charCodeAt(0), 77)),
    ) ?? keys[0]
  );
}
export const firstWay = (w: World, c: Culture, i: number, pop: number): Answers => ({
  who: choose(w, c, i, pop, 'who'),
  where: choose(w, c, i, pop, 'where'),
  means: choose(w, c, i, pop, 'means'),
  proof: choose(w, c, i, pop, 'proof'),
  price: choose(w, c, i, pop, 'price'),
});
/** One answer is given anew. Null when the old one is still the best they can think of. */
export function rethink(w: World, c: Culture, i: number, pop: number, old: Answers): [Answers, Part] | null {
  const p = pick(w, PART_KEYS);
  const k = choose(w, c, i, pop, p);
  return k === old[p]
    ? null
    : [{ who: old.who, where: old.where, means: old.means, proof: old.proof, price: old.price, [p]: k }, p];
}
const BASE: Worth = { keeps: 0.88, wide: 0.3, tells: 0.45, open: 0.15, fresh: 0.12 };
export function worth(s: Answers, craft?: CraftKey): Worth {
  const o = { ...BASE };
  for (const p of PART_KEYS) {
    const a = answer(p, s[p]);
    for (const k in a.does) o[k as keyof Worth] += a.does[k as keyof Worth]!;
    if (craft) o.keeps += a.suits?.[craft] ?? 0;
  }
  o.keeps = clamp(o.keeps, 0.6, 1.08);
  o.wide = clamp(o.wide, 0.08, 1.2);
  o.tells = clamp(o.tells, 0.05, 1);
  o.open = clamp(o.open);
  o.fresh = clamp(o.fresh, 0.02, 0.6);
  return o;
}
