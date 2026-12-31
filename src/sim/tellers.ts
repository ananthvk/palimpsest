// Who tells the history. A teller changes how often the laws of a world let things happen, and some of them change their
// mind as the world goes on. No teller makes anything happen: whatever follows still follows from the laws. A law that the
// player set by hand stays as the player set it.
//
// To add one, add an entry to TELLERS. `laws` holds from the first year on, `turn` is asked every year.
import { chance, rnd } from './rng';
import { RULES, type RuleKey } from './rules/list';
import type { World } from './types';

/** What the teller of a world has in mind. */
export interface Told {
  /** Laws as the teller wants them now, in the form of World.rules. */ laws: Record<string, number>;
  /** How much has happened lately. Great events add to it, quiet years take away. */ heat: number;
  /** The year of the last change of mind. */ since: number;
  /** What the teller is up to, for tellers with moods. */ mood?: string;
}
export interface Teller {
  name: string;
  says: string;
  laws?: Record<string, number>;
  turn?: (w: World, t: Told) => void;
}
/** The same chances for a list of laws. */
const odds = (by: number, ...keys: RuleKey[]) => Object.fromEntries(keys.map(k => [`${k}.odds`, by]));
const STRIFE: RuleKey[] = ['raids', 'unity', 'intrigue', 'family', 'late'];
/** How easily realms go to war. The odds of the law of neighbours would not do: they speed up weddings and alliances too. */
const temper = (by: number) => ({ 'diplomacy.temper': by });
const WOE: RuleKey[] = ['calamities', 'accidents', 'skies', 'disease', 'poison'];
const CRAFT: RuleKey[] = ['art', 'learning', 'feasts', 'games', 'journeys', 'building', 'relics'];

/** The playwright's three moods, by how much has happened. */
const ACTS: Record<string, Record<string, number>> = {
  rest: { ...temper(0.35), ...odds(0.45, ...STRIFE, ...WOE), ...odds(1.6, ...CRAFT) },
  rising: { ...odds(1.8, 'intrigue', 'family', 'outlaws', 'vices', 'companies', 'traders'), ...odds(0.8, 'calamities', 'disease') },
  storm: { ...temper(2.6), ...odds(2.6, ...STRIFE, ...WOE), ...odds(0.6, ...CRAFT) },
};
const HOT = 5;
const COLD = 1.6;
/** Nobody changes the play sooner than this. */
const ACT = 25;
function playwright(w: World, t: Told) {
  if (w.year - t.since < ACT) return;
  // After much has happened comes rest, out of rest comes trouble, and trouble that leads nowhere becomes a storm.
  const next = t.heat > HOT ? 'rest' : t.mood === 'rest' ? (t.heat < COLD * 1.5 ? 'rising' : 'rest') : t.heat < COLD ? 'storm' : (t.mood ?? 'rising');
  if (next === t.mood) return;
  t.mood = next;
  t.since = w.year;
  t.laws = { ...ACTS[next] };
}
/** From a fifth to five times as likely, as often less as more. */
const throwDice = (w: World) => {
  const by = 1 + rnd(w) * 4;
  return Math.round((rnd(w) < 0.5 ? 1 / by : by) * 100) / 100;
};
function gambler(w: World, t: Told) {
  if (t.since > 0 && (w.year - t.since < 30 || !chance(w, 0.02))) return;
  t.since = w.year;
  t.laws = {};
  for (const [key, rule] of Object.entries(RULES)) {
    if (!('sure' in rule && rule.sure)) t.laws[`${key}.odds`] = throwDice(w);
  }
}
/** Turns everything over to the other side now and then: what was rare is common, what was common is rare. */
function weathercock(w: World, t: Told) {
  if (t.since > 0 && w.year - t.since < 200) return;
  t.since = w.year;
  t.mood = t.mood === 'dark' ? 'bright' : 'dark';
  t.laws =
    t.mood === 'dark'
      ? { ...temper(2.2), ...odds(2.2, ...WOE, ...STRIFE, 'decayKnowledge'), ...odds(0.5, ...CRAFT, 'knowledge') }
      : { ...temper(0.3), ...odds(0.4, ...WOE, ...STRIFE, 'decayKnowledge'), ...odds(1.8, ...CRAFT), 'knowledge.odds': 1.4 };
}
export const TELLERS = {
  plain: { name: 'Nobody', says: 'The laws as they stand. Quiet and stormy centuries come as they come.' },
  playwright: {
    name: 'The playwright',
    says: 'Watches how much has happened. Lets a tired world rest, and stirs one that has been quiet for too long.',
    turn: playwright,
  },
  gambler: {
    name: 'The gambler',
    says: 'Throws dice for every law, and throws them all again when it feels like it.',
    turn: gambler,
  },
  weathercock: {
    name: 'The weathercock',
    says: 'Two hundred years of light, then two hundred of darkness, and round again.',
    turn: weathercock,
  },
  gardener: {
    name: 'The gardener',
    says: 'Mild skies and patient rulers. Towns, workshops and long friendships have time to grow.',
    laws: { ...temper(0.3), ...odds(0.35, ...STRIFE, ...WOE, 'outlaws', 'scramble'), ...odds(1.7, ...CRAFT), 'traders.crash': 0.4, 'diplomacy.swallow': 0.5 },
  },
  crow: {
    name: 'The crow',
    says: 'Hunger, sickness, fire and flood. Whoever is left at the end has a story to tell.',
    laws: { ...temper(1.6), ...odds(3, ...WOE, 'outlaws'), ...odds(1.6, ...STRIFE), 'keeping.rot': 3.6, 'accidents.spoils': 0.9 },
  },
  gossip: {
    name: 'The gossip',
    says: 'Cares little for borders. Marriages, heirs, poison, trials and what the neighbours say.',
    laws: {
      ...odds(2.8, 'intrigue', 'family', 'vices', 'trials', 'bloodlines', 'feasts'),
      ...temper(0.5),
      ...odds(0.6, 'raids', 'calamities', 'skies'),
      'family.outside': 2.2,
      'family.war': 1.8,
    },
  },
  chronicler: {
    name: 'The clerk',
    says: 'Keeps to what the records of the Earth show: long reigns, slow invention, few miracles.',
    laws: { ...temper(0.8), ...odds(0.7, 'calamities', 'skies', 'intrigue'), 'diplomacy.swallow': 0.6, 'regions.peace': 1.3 },
  },
} satisfies Record<string, Teller>;
export type TellerKey = keyof typeof TELLERS;
export const cleanTeller = (x: unknown): TellerKey | undefined =>
  typeof x === 'string' && Object.hasOwn(TELLERS, x) && x !== 'plain' ? (x as TellerKey) : undefined;
export const tellerOf = (w: World): Teller => TELLERS[cleanTeller(w.cfg.teller) ?? 'plain'];

/** How fast a great event is forgotten: half of it after about 23 years. */
const COOLING = 0.97;
/** Lets the teller look at the world. It comes first in a year, so that the year is already told its way. */
export function tell(w: World) {
  const teller = tellerOf(w);
  if (!teller.laws && !teller.turn) return;
  w.telling ??= { laws: { ...teller.laws }, heat: COLD * 2, since: 0 };
  teller.turn?.(w, w.telling);
}
/** At the end of a year, what of it was great. */
export function remember(w: World) {
  if (!w.telling) return;
  let great = 0;
  for (let k = w.out.length - 1; k >= 0 && w.out[k].y === w.year; k--) if (w.out[k].i >= 3) great++;
  w.telling.heat = w.telling.heat * COOLING + Math.min(great, 3);
}
