// What goes on in a great beast. Each is born with a nature of its own. What it does follows from that nature, from who
// lives near it and from how it has been treated, so the same kind of beast can be one valley's guardian and the next
// one's nightmare, and can change from one to the other.
import { clamp } from './dmath';
import { hash, pick, rnd } from './rng';
import type { Beast } from './life';
import type { World } from './types';

/** What a beast is like, each from 0 to 1. Only wrath, heart and pride change with what happens to it. */
export interface Mind {
  hunger: number;
  greed: number;
  pride: number;
  /** Fondness for those who live near. */ heart: number;
  wit: number;
  sloth: number;
  /** Cannot bear that another has more. */ envy: number;
  /** Longs for company, songs and beauty. */ lust: number;
  wrath: number;
}
/** What it is about just now. */
export type Stance = 'alone' | 'raids' | 'tribute' | 'guards' | 'sleeps';
export type Toll = 'gold' | 'lives' | 'herds' | 'company';
/** Something it did or that was done to it, for its own page. */
export interface Deed {
  y: number;
  s: string;
  /** How often it happened, and the last time, when it is one of many alike. */ n?: number;
  to?: number;
}
/** Somebody who went up there. */
export interface Foe {
  y: number;
  who: string;
  /** The realm that sent them, or 0. */ pol: number;
  /** What they came to do, and how it ended. */ why: 'kill' | 'talk' | 'offer';
  end: 'slew' | 'died' | 'fled' | 'friend' | 'refused';
}
export interface Lair {
  id: number;
  beast: number;
  name: string;
  cell: number;
  sea: boolean;
  since: number;
  gone: number;
  by: string;
  hoard: number;
  raids: number;
  /** Thousands it has killed. */ dead: number;
  /** Ships it has taken. */ sunk: number;
  tried: number;
  mind: Mind;
  stance: Stance;
  /** The realm that pays it, what it takes, and since when. */
  pact?: { pol: number; takes: Toll; since: number; ruler: number };
  /** The people it watches over. */ ward?: { cul: number; since: number };
  /** It went to live in a palace: the realm it took. */ throne?: number;
  life: Deed[];
  foes: Foe[];
}
const DEEDS_KEPT = 40;
export const told = (w: World, q: Lair, s: string) => {
  const last = q.life[q.life.length - 1];
  if (last?.s === s) {
    last.n = (last.n ?? 1) + 1;
    last.to = w.year;
    return;
  }
  q.life.push({ y: w.year, s });
  if (q.life.length > DEEDS_KEPT) q.life.splice(1, 1);
};
/** The name of a beast as a link to its page. */
export const Q = (q: Lair) => `[[b${q.id}|${q.name}]]`;

export function newMind(w: World, kind: Beast): Mind {
  const lean = (base: number, by = 0.8) => clamp(base + (rnd(w) - 0.5) * by);
  return {
    hunger: lean(0.55),
    greed: lean(kind.monster!.hoards ? 0.75 : 0.25, 0.5),
    pride: lean(0.5, 1),
    heart: lean(0.38, 0.9),
    wit: lean(kind.wits, 0.5),
    sloth: lean(0.4, 0.9),
    envy: lean(0.35, 0.9),
    lust: lean(0.35, 0.9),
    wrath: 0,
  };
}
/** How much a beast is drawn to each way of living, given how many people live near it, in thousands. */
function drawn(q: Lair, near: number): Record<Stance, number> {
  const { hunger, greed, pride, heart, wit, sloth, envy, wrath } = q.mind;
  const company = near > 6;
  return {
    alone: 0.42 + (1 - wit) * 0.15,
    raids: company ? hunger * 0.6 + greed * 0.35 + envy * 0.2 + wrath * 1.3 - heart * 0.8 : 0,
    tribute: company && wit > 0.35 ? pride * 0.75 + wit * 0.35 + greed * 0.3 - heart * 0.55 : 0,
    guards: near > 3 ? heart * 1.25 + wit * 0.15 - wrath * 1.6 - hunger * 0.25 : 0,
    sleeps: sloth * 0.95 - wrath * 0.7,
  };
}
/** What it would now rather do. It keeps to its habits unless something else is clearly better. */
export function decide(w: World, q: Lair, near: number): Stance {
  const all = drawn(q, near);
  let best: Stance = q.stance;
  let most = all[q.stance] + 0.18;
  for (const s of Object.keys(all) as Stance[]) {
    const v = all[s] + (rnd(w) - 0.5) * 0.3;
    if (v > most) {
      most = v;
      best = s;
    }
  }
  return best;
}
/** What it asks for, from what it is like. */
export const tollOf = (q: Lair): Toll =>
  q.mind.lust > 0.62 && q.mind.lust > q.mind.greed
    ? 'company'
    : q.mind.greed > 0.6
      ? 'gold'
      : q.mind.hunger > 0.55 && q.mind.heart < 0.45
        ? 'lives'
        : 'herds';

const WORDS: [key: keyof Mind, high: string[], low: string[]][] = [
  ['wrath', ['nursing a grudge', 'furious'], []],
  ['heart', ['fond of people', 'gentle with children'], ['without pity', 'indifferent to weeping']],
  ['pride', ['vain', 'very proud'], ['modest, for its size']],
  ['wit', ['fond of riddles', 'cleverer than most kings'], ['not clever']],
  ['greed', ['greedy for bright things'], ['bored by gold']],
  ['hunger', ['always hungry'], ['a small eater']],
  ['envy', ['jealous of other beasts', 'unable to bear a rival'], ['content with what it has']],
  ['lust', ['lonely, and easily in love', 'fond of singers'], ['above such things']],
  ['sloth', ['slow to rise'], ['restless']],
];
/** Its character in a few words, the strongest first. */
export function character(q: Lair): string {
  const said = WORDS.map(([k, high, low], n) => {
    const v = q.mind[k];
    const far = k === 'wrath' ? v : Math.abs(v - 0.5) * 2;
    const from = v > 0.5 || k === 'wrath' ? high : low;
    return { far, s: from.length ? pick({ rng: hash(q.id, n) | 0 }, from) : '' };
  })
    .filter(x => x.far > 0.35 && x.s)
    .sort((a, b) => b.far - a.far)
    .slice(0, 3)
    .map(x => x.s);
  if (said.length < 2) return said[0] ?? 'hard to read';
  return `${said.slice(0, -1).join(', ')} and ${said[said.length - 1]}`;
}
