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

/** Rules as a short list of whole numbers, for a link. Undefined when nothing was changed. */
export function packEconomy(e: Partial<EconomyRules> | undefined): number[] | undefined {
  if (!e) return undefined;
  const r = { ...ECONOMY, ...e };
  const may = (r.states ? 1 : 0) | (r.faiths ? 2 : 0) | (r.guilds ? 4 : 0);
  const forms = FORMS.reduce((s, f, i) => s | (r.forms.includes(f.key) ? 1 << i : 0), 0);
  return [...SLIDERS.map(s => Math.round(r[s.key] * 100)), may, forms];
}
/** Reads such a list back. Anything odd is pulled inside its limits. */
export function unpackEconomy(a: unknown): Partial<EconomyRules> | undefined {
  if (!Array.isArray(a) || a.length !== 6 || !a.every(x => Number.isInteger(x))) return undefined;
  const n = a as number[];
  const out: Partial<EconomyRules> = {
    states: !!(n[4] & 1),
    faiths: !!(n[4] & 2),
    guilds: !!(n[4] & 4),
    forms: FORMS.filter((_, i) => n[5] & (1 << i)).map(f => f.key),
  };
  SLIDERS.forEach((s, i) => (out[s.key] = Math.min(s.max, Math.max(s.min, n[i] / 100))));
  return out;
}
