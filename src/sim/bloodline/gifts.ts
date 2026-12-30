// What can run in a family, and where it can come from. A gift from a beast follows from the body of that beast.
import type { Beast } from '../life';
import type { Ruler } from '../types';

export interface Gift {
  /** "fire does not burn them" */ says: string;
  /** What others notice first. */ mark: string;
  /** How well it fits a beast. */ beast?: (b: Beast) => number;
  /** How well it fits a place where the ground hums, and a god. */ mana?: number;
  god?: number;
  /** What it does to whoever rules. */ does: Partial<
    Record<'mart' | 'stew' | 'dipl' | 'piety' | 'amb', number>
  >;
  /** What it adds in a fight, from 0 to 1. */ fight: number;
}
export const GIFTS = {
  fire: {
    says: 'fire does not burn them',
    mark: 'they pick coals out of the hearth by hand',
    beast: b => (b.body.wings && b.body.hide === 'scales' ? 3 : b.body.hide === 'scales' ? 1 : 0),
    mana: 0.5,
    does: { mart: 0.25, amb: 0.2 },
    fight: 0.6,
  },
  skin: {
    says: 'a knife slides off their skin',
    mark: 'their barbers charge double',
    beast: b => (b.body.hide === 'plates' ? 3 : b.body.hide === 'scales' ? 1.5 : 0),
    does: { mart: 0.3 },
    fight: 0.8,
  },
  sight: {
    says: 'they see in the dark as others do at noon',
    mark: 'their eyes shine when a lamp is brought in',
    beast: b => (b.body.eyes > 2 ? 3 : b.body.wings ? 1.5 : 0.5),
    does: { stew: 0.15, mart: 0.12 },
    fight: 0.4,
  },
  deep: {
    says: 'they can stay under water for an hour',
    mark: 'they are always a little damp',
    beast: b => (b.sea ? 4 : 0),
    does: { mart: 0.12, stew: 0.15 },
    fight: 0.3,
  },
  strong: {
    says: 'they lift what four others cannot',
    mark: 'they are careful with doors',
    beast: b => (b.size > 3 ? 1.6 : 0.6),
    does: { mart: 0.35 },
    fight: 1,
  },
  herd: {
    says: 'animals do what they ask',
    mark: 'dogs stand up when they come in',
    beast: b => (b.body.horn !== 'none' ? 1.6 : 0.5),
    god: 0.4,
    does: { dipl: 0.15, stew: 0.15 },
    fight: 0.35,
  },
  poison: {
    says: 'no poison works on them',
    mark: 'nobody at their table waits for the taster',
    beast: b => (b.body.legs === 0 ? 3 : b.body.legs > 4 ? 2 : 0.2),
    does: { stew: 0.12, amb: 0.2 },
    fight: 0.2,
  },
  truth: {
    says: 'they hear it when somebody lies',
    mark: 'conversations with them are short',
    beast: b => (b.body.ears > 0.4 ? 1 : 0.2),
    mana: 1,
    god: 1.2,
    does: { dipl: 0.3, stew: 0.1 },
    fight: 0,
  },
  spells: {
    says: 'magic comes to them without study',
    mark: 'their hair moves before a storm',
    mana: 3,
    does: { mart: 0.2, piety: 0.15 },
    fight: 0.7,
  },
  awe: {
    says: 'people believe them, whatever they say',
    mark: 'rooms go quiet when they enter',
    beast: b => (b.monster ? 0.7 : 0),
    god: 3,
    does: { dipl: 0.3, piety: 0.2, amb: 0.1 },
    fight: 0.1,
  },
  dreams: {
    says: 'they dream of things a week before they happen',
    mark: 'they are never surprised by visitors',
    mana: 1.5,
    god: 1.4,
    does: { stew: 0.25, dipl: 0.1 },
    fight: 0.25,
  },
} satisfies Record<string, Gift>;
export type GiftKey = keyof typeof GIFTS;
/** Makes a ruler what their blood says, as far as there is any left. */
export function lend(r: Ruler, gifts: GiftKey[], strong: number) {
  for (const g of gifts) {
    const d: Gift['does'] = GIFTS[g].does;
    for (const k of Object.keys(d) as (keyof Gift['does'])[]) {
      r[k] = Math.max(0, Math.min(1, r[k] + d[k]! * strong));
    }
  }
}
