// What a god is a god of. An authority is one entry of data: a name, the miracles that come easily with it, and the
// temper it gives. Gods get theirs from what they were before anyone prayed to them, and can lose them to other gods.
import type { PowerKey } from '../powers';
import type { Temper } from '../pantheon';

export interface Authority {
  /** After "god of". */ name: string;
  /** The miracles it makes cheap. */ does: PowerKey[];
  temper: Temper;
  /** How much a newborn god pays for it, in divine points. */ price: number;
}
const a = (name: string, temper: Temper, price: number, ...does: PowerKey[]): Authority => ({
  name,
  temper,
  price,
  does,
});
export const AUTHORITIES = {
  sea: a('the sea', 'harvest', 3, 'settle', 'gold', 'quake'),
  storm: a('storms', 'war', 3, 'drought', 'bless', 'smite'),
  river: a('rivers', 'harvest', 3, 'bless', 'settle', 'heal'),
  mountain: a('mountains', 'craft', 3, 'quake', 'shrine', 'unearth'),
  fire: a('fire', 'war', 4, 'volcano', 'inspire', 'revolt'),
  forest: a('forests', 'harvest', 2, 'heal', 'bless', 'rouse'),
  frost: a('frost', 'shadow', 2, 'drought', 'calm', 'plague'),
  sand: a('sand and thirst', 'shadow', 2, 'drought', 'unearth', 'settle'),
  sky: a('the sky', 'craft', 4, 'meteor', 'prophet', 'bless'),
  harvest: a('the harvest', 'harvest', 4, 'bless', 'settle', 'heir'),
  beasts: a('beasts', 'war', 3, 'rouse', 'heal', 'smite'),
  war: a('war', 'war', 4, 'anoint', 'hatred', 'holywar'),
  law: a('law', 'craft', 3, 'calm', 'peace', 'crown'),
  love: a('love', 'harvest', 3, 'marry', 'heir', 'peace'),
  trade: a('markets', 'craft', 3, 'gold', 'settle', 'peace'),
  craft: a('the forge', 'craft', 3, 'inspire', 'shrine', 'gold'),
  lore: a('hidden things', 'craft', 4, 'inspire', 'unearth', 'prophet'),
  dream: a('dreams', 'shadow', 3, 'prophet', 'madden', 'convert'),
  death: a('the dead', 'shadow', 4, 'smite', 'plague', 'unearth'),
  sickness: a('sickness', 'shadow', 4, 'plague', 'heal', 'discord'),
  memory: a('memory', 'craft', 2, 'unearth', 'convert', 'calm'),
  freedom: a('broken chains', 'war', 3, 'revolt', 'schism', 'convert'),
  crowns: a('crowns', 'craft', 3, 'crown', 'heir', 'grant'),
  hoard: a('gold', 'shadow', 3, 'gold', 'madden', 'grant'),
  mana: a('the lines in the ground', 'craft', 4, 'inspire', 'rouse', 'shrine'),
  thought: a('thinking metal', 'craft', 4, 'inspire', 'discord', 'convert'),
  sun: a('daylight', 'harvest', 4, 'bless', 'drought', 'heal'),
  night: a('the night', 'shadow', 3, 'madden', 'calm', 'prophet'),
  luck: a('luck', 'craft', 3, 'gold', 'heir', 'discord'),
  moon: a('the moon', 'shadow', 3, 'calm', 'madden', 'settle'),
  wind: a('the wind', 'war', 2, 'settle', 'drought', 'prophet'),
  hearth: a('the hearth', 'harvest', 3, 'heal', 'marry', 'calm'),
  swarm: a('all that crawls', 'shadow', 3, 'plague', 'rouse', 'gold'),
  void: a('what is outside', 'shadow', 6, 'madden', 'discord', 'meteor', 'rouse'),
  making: a('the making of things', 'craft', 9, 'bless', 'heal', 'quake', 'volcano', 'settle', 'meteor'),
} satisfies Record<string, Authority>;
export type AuthKey = keyof typeof AUTHORITIES;
export const isAuthority = (k: unknown): k is AuthKey =>
  typeof k === 'string' && Object.hasOwn(AUTHORITIES, k);

export interface Held {
  k: AuthKey;
  /** Since this year. */ y: number;
  /** The god it was taken from. */ from?: number;
  how: string;
}
/** What a miracle costs against its plain price: cheap inside an authority, dear outside all of them. */
export const reachOf = (g: { auth?: Held[] } | null | undefined, k: PowerKey): number => {
  if (!g?.auth) return 1;
  return g.auth.some(h => (AUTHORITIES[h.k].does as PowerKey[]).includes(k)) ? 0.65 : 1.35;
};
export const titleOf = (auth: Held[] | undefined): string => {
  const n = (auth ?? []).map(h => AUTHORITIES[h.k].name);
  if (!n.length) return 'god of nothing any more';
  return `god of ${n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0]}`;
};
