// What a god is a god of. An authority is one entry of data: a name, the miracles that come easily with it, and the
// temper it gives. Gods get theirs from what they were before anyone prayed to them, and can lose them to other gods.
import type { PowerKey } from '../powers';
import { hash } from '../rng';
import { SCALES, type Nature, type Pole } from './nature';
import type { World } from '../types';
import type { Temper } from '../pantheon';

export interface Authority {
  /** After "god of". */ name: string;
  /** The miracles it makes cheap. */ does: PowerKey[];
  temper: Temper;
  /** What it is like, see nature.ts: hot, wet, swift, living, orderly and bright, each from -1 to 1. */ nature: Nature;
  /** How much a newborn god pays for it, in divine points. */ price: number;
}
const a = (name: string, temper: Temper, price: number, nature: Nature, ...does: PowerKey[]): Authority => ({
  name,
  temper,
  price,
  nature,
  does,
});
/** The ones people have words for. Read them through `authority`, which knows the others too. */
export const AUTHORITIES = {
  sea: a('the sea', 'harvest', 3, [0, 1, 0.5, 0.2, -0.3, -0.2], 'settle', 'gold', 'quake'),
  storm: a('storms', 'war', 3, [0, 0.6, 1, 0, -0.9, 0.1], 'drought', 'bless', 'smite'),
  river: a('rivers', 'harvest', 3, [0, 1, 0.6, 0.6, 0.2, 0], 'bless', 'settle', 'heal'),
  mountain: a('mountains', 'craft', 3, [-0.3, -0.2, -1, 0, 0.5, 0.1], 'quake', 'shrine', 'unearth'),
  fire: a('fire', 'war', 4, [1, -0.6, 0.4, 0, -0.6, 0.6], 'volcano', 'inspire', 'revolt'),
  forest: a('forests', 'harvest', 2, [0, 0.4, -0.6, 1, -0.3, -0.3], 'heal', 'bless', 'rouse'),
  frost: a('frost', 'shadow', 2, [-1, 0.1, -0.7, -0.4, 0.1, 0.2], 'drought', 'calm', 'plague'),
  sand: a('sand and thirst', 'shadow', 2, [0.6, -1, 0.3, -0.5, -0.1, 0.4], 'drought', 'unearth', 'settle'),
  sky: a('the sky', 'craft', 4, [0, 0, 0.3, 0.1, 0.3, 1], 'meteor', 'prophet', 'bless'),
  harvest: a('the harvest', 'harvest', 4, [0.3, 0.3, 0, 1, 0.5, 0.3], 'bless', 'settle', 'heir'),
  beasts: a('beasts', 'war', 3, [0.3, 0, 0.7, 0.8, -0.8, -0.1], 'rouse', 'heal', 'smite'),
  war: a('war', 'war', 4, [0.6, 0, 0.7, -0.8, -0.2, 0], 'anoint', 'hatred', 'holywar'),
  law: a('law', 'craft', 3, [-0.1, 0, -0.6, 0, 1, 0.4], 'calm', 'peace', 'crown'),
  love: a('love', 'harvest', 3, [0.5, 0.2, 0.1, 0.8, -0.1, 0.2], 'marry', 'heir', 'peace'),
  trade: a('markets', 'craft', 3, [0, 0, 0.9, 0.2, 0.5, 0.1], 'gold', 'settle', 'peace'),
  craft: a('the forge', 'craft', 3, [0.7, -0.3, 0.1, 0, 0.8, 0], 'inspire', 'shrine', 'gold'),
  lore: a('hidden things', 'craft', 4, [0, 0, -0.4, 0, 0.3, -0.7], 'inspire', 'unearth', 'prophet'),
  dream: a('dreams', 'shadow', 3, [0, 0.2, 0.4, 0, -0.6, -0.7], 'prophet', 'madden', 'convert'),
  death: a('the dead', 'shadow', 4, [-0.5, 0, -0.7, -1, 0.2, -0.6], 'smite', 'plague', 'unearth'),
  sickness: a('sickness', 'shadow', 4, [0.2, 0.5, 0.3, -0.9, -0.5, -0.2], 'plague', 'heal', 'discord'),
  memory: a('memory', 'craft', 2, [0, 0, -0.9, 0.1, 0.5, -0.1], 'unearth', 'convert', 'calm'),
  freedom: a('broken chains', 'war', 3, [0.3, 0, 0.8, 0.3, -1, 0.3], 'revolt', 'schism', 'convert'),
  crowns: a('crowns', 'craft', 3, [0, 0, -0.4, 0, 0.9, 0.5], 'crown', 'heir', 'grant'),
  hoard: a('gold', 'shadow', 3, [0, -0.2, -0.8, -0.2, 0.3, -0.3], 'gold', 'madden', 'grant'),
  mana: a('the lines in the ground', 'craft', 4, [0, 0, 0.5, 0.3, -0.2, 0.5], 'inspire', 'rouse', 'shrine'),
  thought: a('thinking metal', 'craft', 4, [-0.3, -0.6, 0, -0.5, 1, 0.2], 'inspire', 'discord', 'convert'),
  sun: a('daylight', 'harvest', 4, [0.9, -0.4, 0, 0.5, 0.3, 1], 'bless', 'drought', 'heal'),
  night: a('the night', 'shadow', 3, [-0.4, 0.1, -0.2, -0.1, -0.2, -1], 'madden', 'calm', 'prophet'),
  luck: a('luck', 'craft', 3, [0, 0, 0.6, 0, -0.7, 0.1], 'gold', 'heir', 'discord'),
  moon: a('the moon', 'shadow', 3, [-0.5, 0.4, 0.3, 0, 0.2, -0.2], 'calm', 'madden', 'settle'),
  wind: a('the wind', 'war', 2, [-0.1, -0.4, 1, 0, -0.4, 0.1], 'settle', 'drought', 'prophet'),
  hearth: a('the hearth', 'harvest', 3, [0.7, 0, -0.5, 0.6, 0.5, 0.4], 'heal', 'marry', 'calm'),
  swarm: a('all that crawls', 'shadow', 3, [0.2, 0, 0.6, 0.5, 0.3, -0.5], 'plague', 'rouse', 'gold'),
  void: a(
    'what is outside',
    'shadow',
    6,
    [-0.6, 0, 0, -0.7, -0.8, -0.9],
    'madden',
    'discord',
    'meteor',
    'rouse',
  ),
  making: a(
    'the making of things',
    'craft',
    9,
    [0.2, 0.2, 0.2, 0.6, 0.6, 0.6],
    'bless',
    'heal',
    'quake',
    'volcano',
    'settle',
    'meteor',
  ),
} satisfies Record<string, Authority>;
/** One of the authorities that people have a word for, or one put together from two ends of two scales. */
export type AuthKey = keyof typeof AUTHORITIES | `${Pole}+${Pole}`;
// ---- authorities of worlds made from nothing
interface Part {
  /** What a god of it has in hand, and how the other half colours that. */ is: string;
  like: string;
  does: [PowerKey, PowerKey];
  temper: Temper;
}
const PARTS: Record<Pole, Part> = {
  hot: { is: 'embers', like: 'burning', does: ['volcano', 'inspire'], temper: 'war' },
  cold: { is: 'ice', like: 'cold', does: ['drought', 'calm'], temper: 'shadow' },
  wet: { is: 'water', like: 'drowned', does: ['bless', 'settle'], temper: 'harvest' },
  dry: { is: 'dust', like: 'thirsty', does: ['drought', 'unearth'], temper: 'shadow' },
  swift: { is: 'roads', like: 'running', does: ['settle', 'gold'], temper: 'war' },
  still: { is: 'stone', like: 'sleeping', does: ['calm', 'quake'], temper: 'craft' },
  living: { is: 'roots', like: 'growing', does: ['heal', 'bless'], temper: 'harvest' },
  dead: { is: 'bones', like: 'dead', does: ['plague', 'smite'], temper: 'shadow' },
  orderly: { is: 'patterns', like: 'counted', does: ['peace', 'crown'], temper: 'craft' },
  wild: { is: 'noise', like: 'feral', does: ['revolt', 'rouse'], temper: 'war' },
  bright: { is: 'light', like: 'shining', does: ['prophet', 'inspire'], temper: 'craft' },
  dark: { is: 'shadow', like: 'unlit', does: ['madden', 'discord'], temper: 'shadow' },
};
const madeUp = new Map<string, Authority>();
function put(k: string): Authority {
  const [a, b] = k.split('+') as [Pole, Pole];
  const nature = SCALES.map(([up, down]) =>
    a === up ? 1 : a === down ? -1 : b === up ? 0.7 : b === down ? -0.7 : 0,
  );
  return {
    name: `${PARTS[b].like} ${PARTS[a].is}`,
    temper: PARTS[a].temper,
    price: 3,
    nature: nature as unknown as Nature,
    does: [...new Set([PARTS[a].does[0], PARTS[b].does[0], PARTS[a].does[1]])],
  };
}
export function authority(k: AuthKey): Authority {
  if (Object.hasOwn(AUTHORITIES, k)) return AUTHORITIES[k as keyof typeof AUTHORITIES];
  let a = madeUp.get(k);
  if (!a) madeUp.set(k, (a = put(k)));
  return a;
}
/** What an authority is in this world. One made from nothing has no word for the sea or for the law. It has something
 *  like it, put together from what such a thing is like, and it is the same thing for everybody there. */
export function here(w: World, k: AuthKey): AuthKey {
  if (w.cfg.nature !== 'wild' || k.includes('+')) return k;
  const n = authority(k).nature;
  const scale = n
    .map((v, i) => ({
      i,
      v: Math.abs(v) + 0.5 * ((hash(w.cfg.seed, i, authority(k).name.length * 31 + k.length) % 100) / 100),
    }))
    .sort((a, b) => b.v - a.v);
  const end = (i: number): Pole =>
    SCALES[i][(n[i] || (hash(w.cfg.seed, i, k.length) % 2 ? 1 : -1)) > 0 ? 0 : 1];
  return `${end(scale[0].i)}+${end(scale[1].i)}`;
}
/** Is it, whatever it is called here, about this end of a scale? */
export const about = (k: AuthKey, p: Pole) => k.startsWith(`${p}+`);
export const isAuthority = (k: unknown): k is AuthKey =>
  typeof k === 'string' &&
  (Object.hasOwn(AUTHORITIES, k) ||
    (k.split('+').length === 2 && k.split('+').every(p => Object.hasOwn(PARTS, p))));

export interface Held {
  k: AuthKey;
  /** Since this year. */ y: number;
  /** The god it was taken from. */ from?: number;
  how: string;
}
/** What a miracle costs against its plain price: cheap inside an authority, dear outside all of them. */
export const reachOf = (g: { auth?: Held[] } | null | undefined, k: PowerKey): number => {
  if (!g?.auth) return 1;
  return g.auth.some(h => authority(h.k).does.includes(k)) ? 0.65 : 1.35;
};
export const titleOf = (auth: Held[] | undefined): string => {
  const n = (auth ?? []).map(h => authority(h.k).name);
  if (!n.length) return 'god of nothing any more';
  return `god of ${n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0]}`;
};
