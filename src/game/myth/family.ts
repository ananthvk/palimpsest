// The gods of one faith: who they are, what they look after, who is whose child, and who is not speaking to whom.
// They are drawn from the land. A people without a sea has no god of it.
import { hash, hash01 } from '../../sim/rng';
import { cap, word } from '../../sim/language';
import type { Religion, World } from '../../sim/types';
import type { Temper } from '../../sim/pantheon';
import type { Place } from './place';
import type { MythSettings } from '../../sim/mythsettings';

export type Realm =
  | 'sky'
  | 'sea'
  | 'river'
  | 'mountain'
  | 'fire'
  | 'forest'
  | 'herd'
  | 'grain'
  | 'storm'
  | 'winter'
  | 'sand'
  | 'moon'
  | 'night'
  | 'death'
  | 'craft'
  | 'war'
  | 'market'
  | 'road'
  | 'dream'
  | 'mana';
interface About {
  /** After "looks after". */ of: string;
  /** What others want from this god. */ thing: string;
  temper: Temper;
  color: number;
  /** How much a country calls for this god. */ call: (p: Place, r: Religion) => number;
}
const has = (p: Place, ...f: Place['has']) => (f.some(q => p.has.includes(q)) ? 1 : 0);
export const REALMS: Record<Realm, About> = {
  sky: { of: 'the sky', thing: 'the best view', temper: 'craft', color: 0x6f9fc4, call: () => 0.8 },
  sea: {
    of: 'the sea',
    thing: 'the salt',
    temper: 'shadow',
    color: 0x2f7f93,
    call: p => 1.4 * has(p, 'sea'),
  },
  river: {
    of: 'the river',
    thing: 'the water',
    temper: 'harvest',
    color: 0x4f9f8f,
    call: p => 1.4 * has(p, 'river'),
  },
  mountain: {
    of: 'the mountains',
    thing: 'the high ground',
    temper: 'craft',
    color: 0x8a8178,
    call: p => 1.2 * has(p, 'mountain'),
  },
  fire: { of: 'fire', thing: 'the fire', temper: 'war', color: 0xd0632f, call: p => 0.6 + has(p, 'volcano') },
  forest: {
    of: 'the woods',
    thing: 'the shade',
    temper: 'harvest',
    color: 0x4f8a4a,
    call: p => 1.1 * has(p, 'forest', 'jungle'),
  },
  herd: {
    of: 'the herds',
    thing: 'the herds',
    temper: 'harvest',
    color: 0xb58a4f,
    call: p => 1.1 * has(p, 'grass'),
  },
  grain: { of: 'the fields', thing: 'the first loaf', temper: 'harvest', color: 0xd9b04a, call: () => 0.7 },
  storm: {
    of: 'storms',
    thing: 'the thunder',
    temper: 'war',
    color: 0x5c6f9f,
    call: p => 0.4 + 0.5 * has(p, 'sea', 'jungle'),
  },
  winter: {
    of: 'the cold',
    thing: 'the quiet',
    temper: 'shadow',
    color: 0x9fc0cf,
    call: p => 1.6 * has(p, 'ice'),
  },
  sand: {
    of: 'the desert',
    thing: 'the only well',
    temper: 'shadow',
    color: 0xd6a565,
    call: p => 1.5 * has(p, 'desert'),
  },
  moon: {
    of: 'the moon',
    thing: 'the night',
    temper: 'craft',
    color: 0xb9b6d6,
    call: p => 0.8 * has(p, 'moon', 'moons'),
  },
  night: {
    of: 'the dark',
    thing: 'the last word',
    temper: 'shadow',
    color: 0x3f3a66,
    call: p => 0.3 + 1.2 * has(p, 'dark'),
  },
  death: { of: 'the dead', thing: 'the keys', temper: 'shadow', color: 0x5a4a5f, call: () => 1 },
  craft: {
    of: 'tools and those who mend them',
    thing: 'the good hammer',
    temper: 'craft',
    color: 0xb5723a,
    call: () => 0.6,
  },
  war: { of: 'war', thing: 'the first blow', temper: 'war', color: 0xb03a48, call: (_, r) => 0.2 + r.milit },
  market: {
    of: 'bargains',
    thing: 'the scales',
    temper: 'craft',
    color: 0xc99a2f,
    call: (_, r) => 0.2 + r.toler * 0.6,
  },
  road: {
    of: 'roads and those who are lost',
    thing: 'the shoes',
    temper: 'craft',
    color: 0x7a9f6a,
    call: p => 0.3 + 0.4 * has(p, 'grass', 'desert'),
  },
  dream: { of: 'sleep', thing: 'the pillow', temper: 'shadow', color: 0x7d6fb0, call: () => 0.4 },
  mana: {
    of: 'the hum under the ground',
    thing: 'the deep note',
    temper: 'craft',
    color: 0x7a5ad0,
    call: p => (p.n.mana ? 1.3 : 0),
  },
};
export type Tie = 'first' | 'child' | 'sibling' | 'mate' | 'rival' | 'servant' | 'stranger' | 'elder';
export interface Deity {
  name: string;
  /** Absent for a god that is everything. */ realm?: Realm;
  of: string;
  temper: Temper;
  color: number;
  tie: Tie;
  /** Index of the parent in the family. */ under: number;
  beast: string;
  she: boolean;
  /** The id of a god of the Pantheon, when this is one. */ pan?: number;
}
const RUDE = /shit|fuc?k|cunt|dick|cock|nig|fag|rape|slut|jesus|allah|buddh|krishna|zeus|thor$|odin|isis/i;
/** Gods of one language family have names that can be heard to be the same. */
export function nameFor(w: World, lang: number, key: number, not: string[]): string {
  for (let i = 0; i < 9; i++) {
    const s = cap(word(w.langs, lang, 4100 + key + i * 131, 2));
    if (s.length > 2 && s.length < 10 && !RUDE.test(s) && !not.includes(s)) return s;
  }
  return 'The Nameless';
}
const KEYS = Object.keys(REALMS) as Realm[];
/** How many gods this kind of faith has room for beside the first. */
function room(r: Religion, set: MythSettings): number {
  const full = Math.max(0, Math.min(8, Math.round(set.gods) - 1));
  switch (r.kind) {
    case 'many gods':
      return full;
    case 'mother goddess':
      return Math.min(full, 4);
    case 'two powers':
      return Math.min(full, 1 + (hash(r.id, 3) % 2));
    case 'one god':
      return Math.min(full, 1 + (hash(r.id, 3) % 2));
    case 'philosophy':
    case 'world spirit':
      return Math.min(full, 2);
    default:
      return Math.min(full, 3);
  }
}
export function familyOf(w: World, r: Religion, p: Place, set: MythSettings, seed: number): Deity[] {
  const lang = w.cultures[r.cul].lang;
  const luck = (k: number) => hash01(seed, k, 91);
  const beasts = [...p.beasts.all, ...p.beasts.fish];
  const beast = (k: number) => (beasts.length ? beasts[hash(seed, k, 92) % beasts.length] : '');
  const wanted = KEYS.map((k, i) => ({ k, v: REALMS[k].call(p, r) * (0.35 + luck(i)) }))
    .filter(x => x.v > 0.2)
    .sort((a, b) => b.v - a.v)
    .map(x => x.k);
  const g = w.pan?.of[r.id] ? w.pan.gods[w.pan.of[r.id] - 1] : null;
  const folk = r.folk || r.kind === 'many gods';
  const own = folk ? wanted.shift() : undefined;
  const first: Deity = {
    name: oneOf(r.god),
    realm: own,
    of: g
      ? ({ war: 'war', harvest: 'the harvest', craft: 'the lamp', shadow: 'shadows' } as const)[g.temper]
      : own
        ? REALMS[own].of
        : (FIRSTS[r.kind] ?? 'everything'),
    temper:
      g?.temper ??
      (own ? REALMS[own].temper : (['craft', 'harvest', 'war', 'shadow'] as const)[hash(seed, 4) % 4]),
    color: g?.color ?? r.color,
    tie: 'first',
    under: -1,
    beast: beast(100),
    she: r.kind === 'mother goddess' || luck(77) < 0.5,
    ...(g ? { pan: g.id } : {}),
  };
  const out = [first];
  const old = w.religions[r.parents[0]];
  // The old god of the hearth is not thrown out. It is given less to do.
  if (old && old.god !== r.god && !r.god.includes(old.god) && set.gods > 1 && r.kind !== 'philosophy') {
    out.push({
      ...plain(oneOf(old.god), wanted.shift() ?? 'dream', beast(101), luck(78) < 0.5),
      tie: r.kind === 'two powers' ? 'rival' : r.kind === 'one god' ? 'servant' : 'elder',
      under: -1,
    });
  }
  const n = room(r, set);
  for (let i = 0; out.length <= n && i < wanted.length; i++) {
    const k = wanted[i];
    const at = KEYS.indexOf(k);
    const name = nameFor(
      w,
      lang,
      at * 7,
      out.map(q => q.name),
    );
    out.push({ ...plain(name, k, beast(at), luck(200 + at) < 0.5), ...tie(r, out, luck(300 + i)) });
  }
  return out;
}
const FIRSTS: Record<string, string> = {
  'one god': 'everything',
  'two powers': 'the light half',
  philosophy: 'nothing, and said so',
  'mother goddess': 'everything living',
  'world spirit': 'nothing, being all of it',
};
/** A story needs a god it can call "he" or "she". "The ancestors" are too many, so the first of them is told of. */
const oneOf = (god: string) => (god === 'the ancestors' ? 'the first ancestor' : god);
const plain = (name: string, k: Realm, beast: string, she: boolean): Omit<Deity, 'tie' | 'under'> => ({
  name,
  realm: k,
  of: REALMS[k].of,
  temper: REALMS[k].temper,
  color: REALMS[k].color,
  beast,
  she,
});
function tie(r: Religion, out: Deity[], q: number): Pick<Deity, 'tie' | 'under'> {
  const n = out.length;
  if (r.kind === 'two powers') {
    return n === 1 || !out.some(d => d.tie === 'rival')
      ? { tie: 'rival', under: -1 }
      : { tie: 'servant', under: -1 };
  }
  if (r.kind === 'one god' || r.kind === 'philosophy') return { tie: 'servant', under: 0 };
  if (r.kind === 'world spirit' || r.kind === 'mother goddess') return { tie: 'child', under: 0 };
  if (n === 1 && q < 0.45) return { tie: 'mate', under: -1 };
  if (q > 0.86) return { tie: 'stranger', under: -1 };
  if (q > 0.68) return { tie: 'sibling', under: -1 };
  // Grandchildren, when there are children to have them.
  const kids = out.map((d, i) => ({ d, i })).filter(x => x.d.tie === 'child' && x.d.under === 0);
  if (kids.length > 1 && q < 0.25) return { tie: 'child', under: kids[Math.floor(q * 4 * kids.length)].i };
  return { tie: 'child', under: 0 };
}
/** A god of the Pantheon as others see it: by name and temper, and not one of the family. */
export const outsider = (g: { id: number; name: string; temper: Temper; color: number }): Deity => ({
  name: g.name,
  of: ({ war: 'war', harvest: 'the harvest', craft: 'the lamp', shadow: 'shadows' } as const)[g.temper],
  temper: g.temper,
  color: g.color,
  tie: 'stranger',
  under: -1,
  beast: '',
  she: false,
  pan: g.id,
});
