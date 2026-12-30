// Every number of the economy that a player might want to turn. The world builder edits a copy of this, and
// `cfg.economy` holds only what differs from it, so an ordinary world has no such field at all.
import type { MapConfig } from '../terrain';

/** What money can be made of, from the thing itself to a number somewhere. */
export type Form = 'goods' | 'weight' | 'coin' | 'note' | 'ledger' | 'energy';
export const FORMS: { key: Form; name: string; note: string }[] = [
  { key: 'goods', name: 'Useful things', note: 'Shells, salt, cattle, grain, cloth, or whatever is at hand' },
  { key: 'weight', name: 'Metal by weight', note: 'Bars and scraps, and a pair of scales nobody trusts' },
  { key: 'coin', name: 'Coins', note: 'Metal with a promise stamped on it' },
  { key: 'note', name: 'Paper', note: 'Only the promise' },
  { key: 'ledger', name: 'Numbers in machines', note: 'Money with nothing to hold' },
  { key: 'energy', name: 'Stored power', note: 'Late money that can also boil a kettle' },
];
export interface EconomyRules {
  /** How much trouble with barter people put up with before they settle on a money. Higher is later. */
  patience: number;
  /** How rare a thing must be before it is trusted as money. */
  scarcity: number;
  /** How strongly prices answer when money is watered down. */
  inflation: number;
  /** How much money, dues and prices weigh on income, armies and tempers. 0 makes them only a story. */
  weight: number;
  /** Who may strike money besides custom itself. */
  states: boolean;
  faiths: boolean;
  guilds: boolean;
  /** The forms money can take here. */
  forms: Form[];
}
export const ECONOMY: EconomyRules = {
  patience: 1,
  scarcity: 1,
  inflation: 1,
  weight: 1,
  states: true,
  faiths: true,
  guilds: true,
  forms: ['goods', 'weight', 'coin', 'note', 'ledger', 'energy'],
};
/** Limits and names of the sliders, for the settings page. */
export const SLIDERS: {
  key: 'patience' | 'scarcity' | 'inflation' | 'weight';
  name: string;
  lo: string;
  hi: string;
  min: number;
  max: number;
}[] = [
  {
    key: 'patience',
    name: 'Patience with barter',
    lo: 'Money comes early',
    hi: 'Money comes late',
    min: 0.4,
    max: 2.5,
  },
  {
    key: 'scarcity',
    name: 'How rare money must be',
    lo: 'Pebbles will do',
    hi: 'Only treasure',
    min: 0.3,
    max: 2.5,
  },
  { key: 'inflation', name: 'How fast prices run away', lo: 'Never', hi: 'Quickly', min: 0, max: 3 },
  { key: 'weight', name: 'How much money matters', lo: 'A story only', hi: 'It rules', min: 0, max: 2.5 },
];
export const rulesOf = (c: MapConfig): EconomyRules => (c.economy ? { ...ECONOMY, ...c.economy } : ECONOMY);

/** Reads rules from a link or a form. Keeps only what differs from the usual, and nothing odd. */
export function cleanEconomy(x: unknown): Partial<EconomyRules> | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const from = x as Record<string, unknown>;
  const out: Partial<EconomyRules> = {};
  for (const s of SLIDERS) {
    const v = from[s.key];
    if (typeof v === 'number' && Number.isFinite(v) && v !== 1) {
      out[s.key] = Math.min(s.max, Math.max(s.min, v));
    }
  }
  for (const k of ['states', 'faiths', 'guilds'] as const) if (from[k] === false) out[k] = false;
  if (Array.isArray(from.forms)) {
    const forms = FORMS.map(f => f.key).filter(k => (from.forms as unknown[]).includes(k));
    if (forms.length < FORMS.length) out.forms = forms;
  }
  return Object.keys(out).length ? out : undefined;
}
