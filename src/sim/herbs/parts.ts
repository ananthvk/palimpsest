// What is in a plant. Each part of each plant may do something to whoever eats, smokes or spreads it. In made up worlds
// this is rolled once from the seed. On Earth's own plants it is what they really do.
import type { Plant } from '../life';
import { natureOf, type Nature } from '../nature';
import { hash, rnd } from '../rng';
import type { StaticMap } from '../terrain';

export type Effect =
  | 'feeds'
  | 'heals'
  | 'pain'
  | 'wounds'
  | 'wakes'
  | 'sleep'
  | 'visions'
  | 'calm'
  | 'poison'
  | 'might'
  | 'mana'
  | 'binds'
  | 'glows'
  | 'keeps';
export type Part = 'root' | 'bark' | 'leaf' | 'flower' | 'fruit' | 'seed' | 'sap' | 'cap';
export type Boon = 'health' | 'war' | 'calm' | 'learn' | 'food';
interface EffectKind {
  /** After "it": "takes away fever". */ says: string;
  /** What a people gains that uses it, for each unit of strength. */ gives: Partial<Record<Boon, number>>;
  /** How easily it makes itself needed, for each unit. */ hook: number;
  /** It changes the mind of whoever takes it. */ mind?: true;
  /** What it undoes when mixed. */ against?: Effect;
  /** How common it is. */ odds: number;
  needs?: 'mana' | 'strange';
}
/** To give plants something new to do, add it here. */
export const EFFECTS: Record<Effect, EffectKind> = {
  feeds: { says: 'fills the stomach', gives: { food: 0.05 }, hook: 0, odds: 5 },
  heals: { says: 'takes away fever', gives: { health: 0.5 }, hook: 0, against: 'poison', odds: 2 },
  pain: { says: 'takes away pain', gives: { health: 0.12, war: 0.03 }, hook: 0.75, mind: true, odds: 1.1 },
  wounds: { says: 'closes wounds', gives: { health: 0.18, war: 0.05 }, hook: 0, odds: 1.6 },
  wakes: {
    says: 'keeps people awake',
    gives: { learn: 0.12, war: 0.02 },
    hook: 0.3,
    mind: true,
    against: 'sleep',
    odds: 1.4,
  },
  sleep: {
    says: 'brings sleep',
    gives: { calm: 0.1, health: 0.05 },
    hook: 0.25,
    mind: true,
    against: 'wakes',
    odds: 1.2,
  },
  visions: {
    says: 'shows things that are not there',
    gives: { learn: 0.02 },
    hook: 0.12,
    mind: true,
    against: 'calm',
    odds: 1.1,
  },
  calm: {
    says: 'makes people content for an evening',
    gives: { calm: 0.2 },
    hook: 0.45,
    mind: true,
    against: 'visions',
    odds: 1.2,
  },
  poison: { says: 'kills', gives: { war: 0.05 }, hook: 0, against: 'heals', odds: 2.4 },
  might: {
    says: 'makes arms strong for a day and weak for a week',
    gives: { war: 0.16 },
    hook: 0.6,
    mind: true,
    odds: 0.7,
    needs: 'strange',
  },
  mana: {
    says: 'lets mana through where there was none',
    gives: { war: 0.12, learn: 0.08 },
    hook: 0.65,
    mind: true,
    odds: 0.9,
    needs: 'mana',
  },
  binds: { says: 'sets hard as horn', gives: {}, hook: 0, odds: 0.8 },
  glows: { says: 'gives light for a night', gives: { learn: 0.03 }, hook: 0, odds: 0.4, needs: 'strange' },
  keeps: { says: 'stops meat from going bad', gives: { food: 0.05 }, hook: 0, odds: 0.7 },
};
const kept = new WeakMap<StaticMap, Nature>();
/** What lives in a world, also where the map does not carry it. */
function nature(m: StaticMap): Nature {
  if (m.nat) return m.nat;
  let n = kept.get(m);
  if (!n) kept.set(m, (n = natureOf(m.cfg, m)));
  return n;
}
const HAS: Partial<Record<Plant['form'], Part[]>> = {
  tree: ['bark', 'leaf', 'flower', 'fruit', 'sap'],
  fir: ['bark', 'leaf', 'sap', 'seed'],
  palm: ['fruit', 'leaf', 'sap'],
  bush: ['root', 'leaf', 'flower', 'fruit'],
  grass: ['root', 'seed'],
  cactus: ['flower', 'fruit', 'sap'],
  fern: ['root', 'leaf'],
  cap: ['cap', 'root'],
  vine: ['root', 'leaf', 'fruit', 'seed'],
  flower: ['root', 'leaf', 'flower', 'seed', 'sap'],
  weed: ['leaf', 'root'],
};
export interface Dose {
  /** How strong each effect is, 0 to 1. Craft can push it above. */ does: Partial<Record<Effect, number>>;
  /** How much it makes people want it again, 0 to 1. */ hook: number;
}
/** What Earth's plants do, by name and part. Only things that are known to be so. */
const EARTH: Record<string, Partial<Record<Part, Partial<Record<Effect, number>>>>> = {
  Wheat: { seed: { feeds: 1 } },
  Rice: { seed: { feeds: 1 } },
  Maize: { seed: { feeds: 1 } },
  Oak: { bark: { wounds: 0.4 } },
  Birch: { bark: { pain: 0.25 }, sap: { feeds: 0.2 } },
  Fir: { leaf: { heals: 0.25 }, sap: { wounds: 0.35, binds: 0.5 } },
  Olive: { fruit: { feeds: 0.6, keeps: 0.4 } },
  Vine: { fruit: { feeds: 0.4, calm: 0.5 } },
  'Date palm': { fruit: { feeds: 0.8 } },
  Acacia: { sap: { binds: 0.8 }, bark: { wounds: 0.3 } },
  Saguaro: { fruit: { feeds: 0.5 } },
  Pepper: { fruit: { keeps: 0.3 } },
  Tea: { leaf: { wakes: 0.6 } },
  Bracken: { leaf: { poison: 0.4 } },
  'Fly agaric': { cap: { visions: 0.6, poison: 0.6 } },
  Poppy: { sap: { pain: 1, sleep: 0.6 }, seed: { feeds: 0.3 } },
  Reed: { root: { feeds: 0.3 } },
  Lichen: { leaf: { wounds: 0.4 } },
  Kelp: { leaf: { feeds: 0.4 } },
};
export const hookOf = (does: Dose['does']) =>
  Math.min(
    1,
    Object.entries(does).reduce((s, [k, v]) => s + v * EFFECTS[k as Effect].hook, 0),
  );

const cache = new WeakMap<StaticMap, Map<string, Dose>>();
/** Everything that grows in this world and does something, by key: plant id, a dot, and the part. */
export function bounty(m: StaticMap): Map<string, Dose> {
  const old = cache.get(m);
  if (old) return old;
  const out = new Map<string, Dose>();
  for (const p of nature(m).plants) {
    const known = EARTH[p.name];
    const parts = HAS[p.form] ?? ['leaf'];
    for (const part of parts) {
      const does = known ? known[part] : rolled(m, p, part);
      if (does && Object.keys(does).length) out.set(`${p.id}.${part}`, { does, hook: hookOf(does) });
    }
  }
  cache.set(m, out);
  return out;
}
function rolled(m: StaticMap, p: Plant, part: Part): Dose['does'] | undefined {
  const g = { rng: hash(m.cfg.seed, p.seed, part.length * 31 + part.charCodeAt(0)) | 0 };
  if (p.use === 'grain' && part === 'seed') return { feeds: 1 };
  if (p.use === 'medicine' && (part === 'bark' || part === 'leaf' || part === 'cap')) {
    return { heals: 0.5 + rnd(g) * 0.5 };
  }
  if (p.use === 'drink' && part === 'leaf') return { wakes: 0.4 + rnd(g) * 0.4 };
  if (rnd(g) < 0.52) return undefined;
  const all = (Object.keys(EFFECTS) as Effect[]).filter(
    e => !EFFECTS[e].needs || (EFFECTS[e].needs === 'mana' ? !!m.mana : !!m.nat),
  );
  const does: Dose['does'] = {};
  const n = rnd(g) < 0.3 ? 2 : 1;
  for (let k = 0; k < n; k++) {
    let at = rnd(g) * all.reduce((s, e) => s + EFFECTS[e].odds, 0);
    const e = all.find(x => (at -= EFFECTS[x].odds) <= 0) ?? 'feeds';
    does[e] = Math.round((0.25 + 0.75 * rnd(g)) * 100) / 100;
  }
  return does;
}
export const plantOf = (m: StaticMap, key: string): Plant =>
  nature(m).plants.find(p => p.id === +key.split('.')[0])!;
export const PART_NAME: Record<Part, string> = {
  root: 'root',
  bark: 'bark',
  leaf: 'leaf',
  flower: 'flower',
  fruit: 'fruit',
  seed: 'seeds',
  sap: 'sap',
  cap: 'cap',
};
/** "poppy sap", in the middle of a sentence. */
export const partName = (m: StaticMap, key: string) =>
  `${plantOf(m, key).name.toLowerCase()} ${PART_NAME[key.split('.')[1] as Part]}`;
