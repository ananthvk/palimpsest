// What faiths ask of people. Each teaching is a building block: a rule about one side of life, the lands and temperaments it
// suits, and what keeping it does. A founder picks a handful, a schism changes one, a joined faith takes from both parents,
// and a rule that does more harm than good is one day read differently. To add a teaching, add a line.
import { clamp } from './dmath';
import { chance, pick, wpick } from './rng';
import { TK, has } from './tech';
import type { Religion, World } from './types';

/** What keeping a rule changes. 0.1 is a tenth more. */
export interface Works {
  /** Mouths the land can feed. */ food: number;
  births: number;
  /** Less sickness. */ health: number;
  trade: number;
  /** Willing soldiers. */ war: number;
  learning: number;
  /** Fewer riots. */ calm: number;
  /** Building and tidying. */ works: number;
}
export type Side =
  | 'food'
  | 'fasting'
  | 'dead'
  | 'after'
  | 'pictures'
  | 'war'
  | 'money'
  | 'marriage'
  | 'rest'
  | 'washing'
  | 'strangers'
  | 'beasts'
  | 'truth'
  | 'learning'
  | 'journeys'
  | 'offerings'
  | 'priests'
  | 'land';
/** What a founder looks round and sees. */
interface Birthplace {
  coast: boolean;
  dry: boolean;
  trees: boolean;
  grass: boolean;
  cold: boolean;
  river: boolean;
  /** From the people: war, piety, openness, order, craft, sea. */ tr: number[];
  /** From the new faith. */ zeal: number;
  milit: number;
  hier: number;
  toler: number;
  letters: boolean;
}
export interface Teaching {
  side: Side;
  say: string;
  /** How well it suits, 1 when nothing is given. */ suits?: (b: Birthplace) => number;
  does?: Partial<Works>;
}
const t = (side: Side, say: string, does?: Partial<Works>, suits?: Teaching['suits']): Teaching => ({
  side,
  say,
  does,
  suits,
});
const when = (yes: boolean, much = 3, little = 0.3) => (yes ? much : little);

export const TEACHINGS: Record<string, Teaching> = {
  // Food
  nomeat: t(
    'food',
    'Nothing that had a mother may be eaten',
    { food: -0.06, health: 0.08, calm: 0.02 },
    b => when(!b.cold && !b.grass, 1.4) * (1.2 - b.milit),
  ),
  noscale: t('food', 'Fish are the thoughts of the sea and are not food', { food: -0.05 }, b =>
    when(!b.coast, 1.2, 0.5),
  ),
  nodrink: t(
    'food',
    'What clouds the mind is left in the jar',
    { calm: 0.02, health: 0.04, trade: -0.03 },
    b => when(b.dry, 2, 0.8),
  ),
  noblood: t(
    'food',
    'Meat is drained and salted, for blood belongs to the giver of it',
    { health: 0.05, trade: 0.02 },
    b => when(b.grass, 2, 0.8),
  ),
  noroot: t(
    'food',
    'What must be torn up to be eaten is left in the ground',
    { food: -0.07, calm: 0.02 },
    b => 0.5 * (1.3 - b.milit),
  ),
  shared: t('food', 'Bread must be shared before sunset', { calm: 0.05, food: 0.02, trade: -0.02 }),
  kitchen: t(
    'food',
    'Every temple keeps a kitchen, and nobody is asked who they are',
    { calm: 0.06, births: 0.03, trade: -0.03 },
    b => 0.6 + b.toler,
  ),
  // Fasting
  month: t(
    'fasting',
    'One moon in the year is kept without food by day',
    { calm: 0.03, food: 0.02 },
    b => 0.6 + b.zeal,
  ),
  ninth: t('fasting', 'One day in nine is silent', { calm: 0.03, works: -0.02 }),
  lean: t('fasting', 'The last weeks of winter are eaten thin, out of respect', { food: 0.03 }, b =>
    when(b.cold, 3, 0.7),
  ),
  feast: t(
    'fasting',
    'Hunger is no gift to anyone. Feasts are prayers',
    { food: -0.03, births: 0.04, calm: 0.02 },
    b => 1.2 - 0.6 * b.hier,
  ),
  // The dead
  ash: t('dead', 'The dead are burned, so that they may leave quickly', { health: 0.06 }, b =>
    when(b.trees, 2, 0.5),
  ),
  birds: t('dead', 'The dead are given to the birds, as a last kindness', { health: 0.04 }, b =>
    when(!b.trees && !b.coast, 2, 0.3),
  ),
  hearth: t('dead', 'The dead sit at the hearth, and are told the news', { calm: 0.04, learning: -0.02 }),
  river: t('dead', 'The dead return as rivers', { health: -0.05, works: 0.02 }, b => when(b.river, 3, 0.4)),
  deep: t(
    'dead',
    'The dead are buried with what they will need',
    { works: 0.04, trade: 0.02, food: -0.01 },
    b => 0.7 + b.hier,
  ),
  wave: t('dead', 'The sea lends us and takes us back', { health: 0.02, trade: 0.03 }, b =>
    when(b.coast, 3, 0),
  ),
  // What comes after
  again: t(
    'after',
    'Everyone comes back, as something, and is owed what they did',
    { calm: 0.05, learning: 0.02 },
    b => 1.3 - 0.5 * b.milit,
  ),
  garden: t('after', 'A garden waits for those who kept the rules', { war: 0.06, calm: 0.03 }, b =>
    when(b.dry, 2, 0.9),
  ),
  weigh: t('after', 'Every life is weighed once, and the scales are fair', { calm: 0.04, trade: 0.02 }),
  nothing: t(
    'after',
    'Nothing comes after, so be kind while it lasts',
    { learning: 0.06, calm: 0.02, war: -0.04 },
    b => 0.5 + 0.8 * b.toler - 0.4 * b.zeal,
  ),
  endsoon: t(
    'after',
    'The world has ended twice already, and is late for the third time',
    { war: 0.04, works: -0.05 },
    b => 0.4 + b.zeal,
  ),
  wheel: t(
    'after',
    'The goal is to stop coming back',
    { births: -0.05, calm: 0.05, learning: 0.03 },
    b => 1.1 - 0.6 * b.milit,
  ),
  // Pictures and signs
  noimage: t(
    'pictures',
    'Images are forbidden',
    { learning: 0.03, works: -0.02 },
    b => when(b.dry, 1.8, 0.9) * (1.2 - 0.5 * b.toler),
  ),
  thousand: t(
    'pictures',
    'The holy has a thousand faces, and all of them should be carved',
    { works: 0.05, learning: 0.02 },
    b => 0.6 + b.tr[4],
  ),
  name: t('pictures', 'The true name is written and never said', { learning: 0.04 }, b =>
    when(b.letters, 1.6, 0.4),
  ),
  mask: t('pictures', 'Whoever wears the mask is the god until it comes off', { calm: 0.03 }, b =>
    when(b.trees, 2, 0.8),
  ),
  stone: t('pictures', 'The oldest stone in the village was here first, and is asked first', { works: 0.02 }),
  // War
  sword: t('war', 'The sword is a form of prayer', { war: 0.12, calm: -0.03 }, b => 4 * sharp(b.milit)),
  spears: t(
    'war',
    'Paradise lies under the shadow of spears',
    { war: 0.15, births: -0.02, calm: -0.03 },
    b => 3 * sharp(b.milit),
  ),
  noharm: t(
    'war',
    'No one may shed blood in anger',
    { war: -0.14, calm: 0.06, births: 0.02 },
    b => 3 * sharp(1 - b.milit),
  ),
  breath: t(
    'war',
    'All living things share one breath',
    { war: -0.1, calm: 0.05 },
    b => 2.4 * sharp(1 - b.milit),
  ),
  just: t(
    'war',
    'War is lawful only when it is announced, limited and regretted',
    { war: -0.03, calm: 0.03, trade: 0.02 },
    b => 0.6 + b.hier,
  ),
  shield: t(
    'war',
    'Those who cannot fight are defended by those who can, whatever they pray to',
    { war: 0.06, calm: 0.04 },
    b => 0.5 + b.toler,
  ),
  // Money
  nointerest: t('money', 'Money may not have children', { trade: -0.06, calm: 0.05 }),
  test: t('money', 'Wealth is a test', { trade: 0.02, calm: 0.02 }),
  tenth: t('money', 'A tenth of the harvest is not yours', { works: 0.05, food: -0.02 }, b => 0.4 + b.hier),
  jubilee: t(
    'money',
    'Every fiftieth year all debts are forgotten',
    { calm: 0.07, trade: -0.04 },
    b => 0.6 + b.tr[2],
  ),
  calling: t(
    'money',
    'Honest work done well is praise',
    { trade: 0.07, works: 0.06, calm: -0.01 },
    b => 0.5 + b.tr[4],
  ),
  own: t('money', 'Own only what you can carry', { trade: -0.05, war: 0.03, calm: 0.03 }, b =>
    when(b.grass, 2, 0.5),
  ),
  debt: t('money', 'The world is a debt to be repaid', { works: 0.04, trade: 0.03 }),
  // Marriage and children
  many: t('marriage', 'A full house is a full prayer', { births: 0.1, food: -0.02 }),
  one: t('marriage', 'Two people, one promise, no second chances', { calm: 0.03 }),
  free: t(
    'marriage',
    'A promise can be handed back, politely',
    { calm: 0.02, learning: 0.02 },
    b => 0.4 + b.tr[2],
  ),
  wide: t('marriage', 'Marry outside the village, always', { health: 0.05, trade: 0.03 }, b => 0.5 + b.tr[2]),
  late: t('marriage', 'Nobody marries before they have read the book', { births: -0.05, learning: 0.07 }, b =>
    when(b.letters, 1.4, 0),
  ),
  // Rest and days
  seventh: t('rest', 'One day in seven nobody works, the ox included', {
    health: 0.04,
    calm: 0.04,
    works: -0.03,
  }),
  dawn: t('rest', 'The day begins with a prayer before the light', { works: 0.04 }, b => 0.5 + b.zeal),
  five: t(
    'rest',
    'Five times a day the world is put down and picked up again',
    { calm: 0.04, works: -0.02, war: 0.03 },
    b => 0.3 + b.zeal,
  ),
  still: t(
    'rest',
    'Sit down. Breathe. That is most of it',
    { calm: 0.05, learning: 0.02, war: -0.03 },
    b => 1.4 - b.zeal,
  ),
  dance: t(
    'rest',
    'The god is met by dancing until somebody falls over',
    { calm: 0.03, health: -0.01 },
    b => 1.3 - b.hier,
  ),
  // Washing
  wash: t('washing', 'Hands, face and feet are washed before anything holy', { health: 0.14 }, b =>
    when(b.dry || b.river, 1.6, 0.9),
  ),
  bath: t('washing', 'A new life begins under water', { health: 0.05, calm: 0.01 }, b =>
    when(b.river || b.coast, 2, 0.6),
  ),
  dust: t('washing', 'Dust is honest. Only the vain wash', { health: -0.1 }, b => when(b.dry, 0.7, 0.2)),
  smoke: t('washing', 'Smoke cleans what water cannot', { health: 0.04 }, b =>
    when(b.trees || b.cold, 1.8, 0.5),
  ),
  hair: t('washing', 'Hair is not cut, for it was not asked about', { calm: 0.01 }),
  // Strangers
  shore: t(
    'strangers',
    'The word must be carried to every shore',
    { trade: 0.04, war: 0.02 },
    b => 3 * sharp(b.zeal),
  ),
  everysoul: t('strangers', 'Every soul can be saved', { calm: 0.03 }, b => 2.6 * sharp(b.zeal)),
  chosen: t(
    'strangers',
    'The chosen are born, not made',
    { calm: 0.04, trade: -0.03 },
    b => 2.4 * sharp(1 - b.zeal),
  ),
  ask: t('strangers', 'Truth comes only to those who ask', { learning: 0.03 }, b => 2.4 * sharp(1 - b.zeal)),
  guest: t('strangers', 'A guest is a god until the third day', { trade: 0.07, calm: 0.02 }, b =>
    when(b.dry || b.grass, 2, 0.8),
  ),
  apart: t(
    'strangers',
    'Those outside are not hated, only not eaten with',
    { trade: -0.04, calm: 0.03, health: 0.04 },
    b => 1.3 - b.toler,
  ),
  // Beasts
  cow: t('beasts', 'The animal that pulls the plough is a relative', { food: 0.02, health: -0.01 }, b =>
    when(!b.cold && !b.coast, 1.6, 0.5),
  ),
  ancestor: t('beasts', 'Animals were people once', { food: -0.01, calm: 0.02 }, b => when(b.trees, 2, 0.8)),
  grove: t('beasts', 'Some groves are not ours, and are walked round', { food: -0.02, health: 0.04 }, b =>
    when(b.trees, 2.6, 0.2),
  ),
  herd: t('beasts', 'The sky is the first herd', { war: 0.03, food: 0.02 }, b => when(b.grass, 3, 0.2)),
  seed: t('beasts', 'Whoever cuts a tree plants two', { food: 0.03 }, b => when(!b.trees, 1.6, 0.8)),
  // Truth and law
  oath: t('truth', 'An oath is a thing, and can be broken like one', { trade: 0.06, calm: 0.03 }),
  confess: t('truth', 'What is confessed is lighter', { calm: 0.05 }, b => 0.4 + b.hier),
  doubt: t(
    'truth',
    'Whoever has not doubted has not looked',
    { learning: 0.09, calm: -0.02 },
    b => 0.2 + 1.4 * b.toler - 0.6 * b.hier,
  ),
  twopowers: t('truth', 'Two powers fight in everyone, and one of them is tired', { war: 0.04, calm: 0.02 }),
  middle: t(
    'truth',
    'The middle way is the only one without a ditch',
    { calm: 0.05, war: -0.03 },
    b => 1.4 - b.zeal,
  ),
  mirror: t('truth', 'Do to nobody what you would hate', { calm: 0.05, trade: 0.02 }),
  fate: t('truth', 'It was all written down before', { war: 0.04, works: -0.02 }),
  // Learning
  book: t('learning', 'Every child learns to read the holy words', { learning: 0.12 }, b =>
    when(b.letters, 1.6, 0),
  ),
  stars: t('learning', 'The stars are written law', { learning: 0.05 }),
  heart: t(
    'learning',
    'The words are learned by heart and never written',
    { learning: -0.03, calm: 0.02 },
    b => when(!b.letters, 2, 0.4),
  ),
  debate: t('learning', 'A holy question is one with two good answers', { learning: 0.1 }, b =>
    b.letters ? 0.4 + b.toler : 0,
  ),
  oneBook: t('learning', 'One book is enough', { learning: -0.09, calm: 0.03 }, b =>
    b.letters ? 1.3 - b.toler : 0,
  ),
  // Journeys
  pilgrim: t(
    'journeys',
    'Everyone who can walk must once walk to the holy city',
    { trade: 0.08, health: -0.04 },
    b => 0.4 + b.zeal,
  ),
  spring: t('journeys', 'Every spring has a spirit', { health: 0.03 }, b => when(b.river, 2, 0.8)),
  mountain: t('journeys', 'The mountain must be fed', { food: -0.01, calm: 0.02 }, b =>
    when(b.cold, 1.6, 0.6),
  ),
  home: t(
    'journeys',
    'The holy place is wherever the lamp is lit',
    { calm: 0.02, trade: 0.02 },
    b => 1.3 - b.hier,
  ),
  // Offerings
  fire: t('offerings', 'Fire is holy', { works: 0.02 }, b => when(b.cold || b.dry, 1.8, 0.8)),
  first: t('offerings', 'The first of everything goes back', { food: -0.02, calm: 0.03 }),
  blood: t(
    'offerings',
    'The sun is thirsty, and must be given what it likes',
    { births: -0.06, war: 0.1, calm: -0.03 },
    b => 1.6 * sharp(b.milit) * (0.3 + b.hier),
  ),
  giveaway: t(
    'offerings',
    'The greatest are those who have given everything away, in public',
    { calm: 0.05, trade: 0.02 },
    b => when(b.coast, 1.5, 0.7),
  ),
  smallgift: t(
    'offerings',
    'A bowl of rice will do. It was never about the bowl',
    { calm: 0.02 },
    b => 1.4 - b.hier,
  ),
  // Priests
  voice: t(
    'priests',
    'The high priest speaks with the voice of heaven',
    { works: 0.05, learning: -0.03 },
    b => 3 * sharp(b.hier),
  ),
  obey: t(
    'priests',
    'Obedience is the first virtue',
    { calm: 0.05, learning: -0.04, war: 0.03 },
    b => 3 * sharp(b.hier),
  ),
  anyone: t('priests', 'Any believer may lead the prayer', { learning: 0.03 }, b => 3 * sharp(1 - b.hier)),
  noone: t(
    'priests',
    'No one stands between the soul and the light',
    { learning: 0.04, calm: -0.01 },
    b => 3 * sharp(1 - b.hier),
  ),
  robes: t(
    'priests',
    'Some live apart, own nothing and marry no one, so that others need not',
    { births: -0.04, learning: 0.08, works: 0.02 },
    b => 0.7 + 0.6 * b.hier,
  ),
  reborn: t(
    'priests',
    'When the holy one dies, a child somewhere already knows the way home',
    { calm: 0.04 },
    b => 0.2 + 0.8 * b.hier,
  ),
  // The land
  measure: t('land', 'The field has a rest year too', { food: 0.04 }, b => when(!b.coast, 1.3, 0.8)),
  water: t('land', 'Water may not be sold', { calm: 0.04, health: 0.04, trade: -0.02 }, b =>
    when(b.dry, 3, 0.4),
  ),
  lawn: t('land', 'The land belongs to those not yet born', { food: 0.02, calm: 0.02, trade: -0.01 }),
  tame: t(
    'land',
    'The world was given to be put to use',
    { works: 0.06, food: 0.02, health: -0.02 },
    b => 0.4 + b.tr[4],
  ),
};
/** Pushes a leaning toward its ends, so that a warlike faith seldom picks peace. */
function sharp(x: number) {
  return clamp((x - 0.35) / 0.5);
}
const KEYS = Object.keys(TEACHINGS);
export const TEACH = {
  /** Rules a new faith has, and the customs of a hearth. */ few: 6,
  folk: 2,
  /** How often, a year, a faith looks again at a rule that hurts it. */ reform: 0.006,
};

function birthplace(w: World, cell: number, r: Religion): Birthplace {
  const m = w.m;
  return {
    coast: m.coast[cell] > 0,
    dry: m.moist[cell] < 0.27 && m.temp[cell] > 0.4,
    trees: m.trees[cell] > 0.4,
    grass: m.graze[cell] > 0.5,
    cold: m.temp[cell] < 0.4,
    river: m.flux[cell] > 14,
    tr: w.cultures[r.cul].tr,
    zeal: r.zeal,
    milit: r.milit,
    hier: r.hier,
    toler: r.toler,
    letters: has(w.k0[cell], w.k1[cell], TK.writing),
  };
}
const suit = (k: string, b: Birthplace) => Math.max(0, TEACHINGS[k].suits?.(b) ?? 1);
/** One more rule, on a side of life not yet spoken for. */
function choose(w: World, have: string[], b: Birthplace, side?: Side): string | undefined {
  const taken = new Set(have.map(k => TEACHINGS[k].side));
  return wpick(
    w,
    KEYS.filter(
      k => !have.includes(k) && (side ? TEACHINGS[k].side === side : !taken.has(TEACHINGS[k].side)),
    ),
    k => suit(k, b),
  );
}
function settle(r: Religion, keys: string[]) {
  r.teach = keys;
  r.tenets = keys.map(k => TEACHINGS[k].say);
  r.works = worksOf(keys);
}
const NOTHING: Works = { food: 0, births: 0, health: 0, trade: 0, war: 0, learning: 0, calm: 0, works: 0 };
export function worksOf(keys: string[]): Works {
  const all = { ...NOTHING };
  for (const k of keys) {
    for (const [what, much] of Object.entries(TEACHINGS[k].does ?? {})) all[what as keyof Works] += much;
  }
  return all;
}
/** What keeping the rules of a faith does. Folk customs bind loosely, and a tired faith is kept on holy days only. */
export const works = (r: Religion | null, what: keyof Works) =>
  !r ? 0 : (r.works?.[what] ?? 0) * (r.folk ? 0.7 : 0.45 + 0.7 * r.zeal);

/** Gives a new faith its rules. A schism keeps all but one of its parent's. A joined faith takes from both. */
export function teach(
  w: World,
  r: Religion,
  cell: number,
  parents: Religion[],
  how: 'folk' | 'prophet' | 'schism' | 'syncretic',
) {
  const b = birthplace(w, cell, r);
  const keys: string[] = [];
  const [p, q] = parents;
  if (how === 'schism' && p?.teach) {
    keys.push(...p.teach);
    const at = Math.floor(keys.length * 0.999 * ((w.year * 0.618034 + r.id * 0.37) % 1));
    const other = choose(w, keys, b, TEACHINGS[keys[at]].side) ?? choose(w, keys, b);
    if (other) keys[at] = other;
  } else if (how === 'syncretic' && p?.teach && q?.teach) {
    const pool = [...p.teach, ...q.teach];
    while (pool.length && keys.length < TEACH.few - 1) {
      const k = pick(w, pool);
      pool.splice(pool.indexOf(k), 1);
      if (!keys.some(x => TEACHINGS[x].side === TEACHINGS[k].side)) keys.push(k);
    }
  } else if (p?.teach?.length && how === 'prophet') {
    // Even a prophet grew up somewhere.
    keys.push(pick(w, p.teach));
  }
  const most = how === 'folk' ? TEACH.folk : TEACH.few;
  // A preached faith has something to say on war, strangers and priests before anything else.
  if (how !== 'folk') {
    for (const side of ['war', 'strangers', 'priests'] as Side[]) {
      if (keys.length < most && !keys.some(k => TEACHINGS[k].side === side)) {
        const k = choose(w, keys, b, side);
        if (k) keys.push(k);
      }
    }
  }
  while (keys.length < most) {
    const k = choose(w, keys, b);
    if (!k) break;
    keys.push(k);
  }
  settle(r, keys);
}
/** Rules that hurt are read again. Returns what was dropped and what took its place, or nothing. */
export function reread(w: World, r: Religion): [string, string] | null {
  if (!r.teach || !chance(w, TEACH.reform * (1.3 - r.zeal) * (0.4 + r.toler))) return null;
  const cost = (k: string) => Object.values(TEACHINGS[k].does ?? {}).reduce((s, x) => s + x, 0);
  const worst = [...r.teach].sort((a, b) => cost(a) - cost(b))[0];
  if (cost(worst) > 0.01) return null;
  const next = choose(w, r.teach, birthplace(w, r.holy, r), TEACHINGS[worst].side);
  if (!next || cost(next) <= cost(worst)) return null;
  settle(
    r,
    r.teach.map(k => (k === worst ? next : k)),
  );
  return [TEACHINGS[worst].say, TEACHINGS[next].say];
}
/** Where two faiths differ on the same side of life, for the quarrel between them. */
export function quarrel(a: Religion, b: Religion): [string, string] | null {
  for (const k of a.teach ?? []) {
    const other = b.teach?.find(x => x !== k && TEACHINGS[x].side === TEACHINGS[k].side);
    if (other) return [TEACHINGS[k].say, TEACHINGS[other].say];
  }
  return null;
}
