// What a form of rule is called. On Earth the familiar names, each only where it makes sense. Elsewhere the names grow
// out of the answers themselves and out of what lives in that world, so that two worlds never share a constitution.
import { RULE_NAMES } from './words/names';
import { hash } from './rng';
import { natureKey } from './nature';
import { monarchic } from './realm';
import { HOW, OWNS, PARTS, WHO, bodyOf, type Axes, type How, type Owns, type Who } from './axes';
import type { Gov, Polity, World } from './types';

export interface Form {
  name: string;
  /** One line, read off the answers. */ mean: string;
  /** What a state of this kind calls itself, or nothing where the plain name will do. */ seat: string;
  /** Books that might be written in its favour. */ titles: string[];
}
const low = (s: string) => s[0].toLowerCase() + s.slice(1);

// ---- Earth
function familiar(a: Axes, gov: Gov): string {
  switch (gov) {
    case 'tribe':
      return RULE_NAMES.tribe;
    case 'horde':
      return RULE_NAMES.horde;
    case 'chiefdom':
      return a.owns === 'lords' ? 'Chiefdom of lords' : RULE_NAMES.chiefdom;
    case 'city-state':
      return a.who === 'guilds'
        ? 'Merchant city'
        : a.who === 'many'
          ? 'Citizen city'
          : RULE_NAMES['city-state'];
    case 'theocracy':
      return RULE_NAMES.theocracy;
    case 'kingdom':
    case 'empire':
      return crowned(a, gov === 'empire');
    default:
      return elected(a, gov);
  }
}
function crowned(a: Axes, vast: boolean): string {
  if (a.parts === 'commonwealth') return 'Commonwealth under one crown';
  if (a.who === 'many') return vast ? 'Constitutional empire' : 'Constitutional monarchy';
  if (a.who === 'few') return vast ? 'Empire with a council' : 'Monarchy with a council';
  if (a.who === 'soldiers') return 'Military monarchy';
  if (a.owns === 'lords') return vast ? 'Empire of vassal lords' : 'Feudal monarchy';
  return vast ? 'Absolute empire' : 'Absolute monarchy';
}
function elected(a: Axes, gov: Gov): string {
  const plain = ungoverned(a, gov === 'republic');
  if (a.parts === 'federation') return `Federal ${low(plain)}`;
  if (a.parts === 'confederation') return 'Confederation';
  return plain;
}
function ungoverned(a: Axes, early: boolean): string {
  switch (a.who) {
    case 'guilds':
      return early ? 'Merchant republic' : 'Rule by the rich';
    case 'soldiers':
      return 'Military rule';
    case 'machines':
      return 'Rule by machine';
    case 'scholars':
      return 'Rule by examination';
    case 'priests':
      return RULE_NAMES.theocracy;
    case 'one':
      return 'Dictatorship';
    case 'few':
      return a.owns === 'state' ? 'State communism' : early ? 'Aristocratic republic' : 'One-party state';
  }
  if (a.owns === 'collectives') return 'Council communism';
  if (a.owns === 'state') return 'Democratic socialism';
  if (a.owns === 'commons') return 'Village republic';
  if (early) return a.how === 'lot' ? 'Republic by lot' : 'Citizen republic';
  return a.plan > 0.35 ? 'Social democracy' : 'Market democracy';
}
/** What an uncrowned state on Earth puts on its stamps. */
function stamp(a: Axes, gov: Gov): string {
  if (gov === 'theocracy') return '';
  if (a.parts === 'commonwealth') return 'Commonwealth';
  if (monarchic(gov)) return '';
  if (a.parts === 'confederation') return 'Confederation';
  if (a.owns === 'state' && a.who === 'few') return "People's Republic";
  if (a.owns === 'collectives') return 'Councils';
  if (a.parts === 'federation') return 'Federation';
  return '';
}

// ---- Elsewhere
/** Things to be ruled from. The last word of each also names the state. */
const SEAT: Record<Who, string[]> = {
  one: ['Lamp', 'Chair', 'Voice'],
  few: ['Table', 'Bench', 'Circle'],
  many: ['Open Door', 'Floor', 'Hum'],
  priests: ['Choir', 'Bell', 'Veil'],
  soldiers: ['Camp', 'Spear'],
  guilds: ['Ledger', 'Scales', 'Counter'],
  scholars: ['Desk', 'Lesson'],
  machines: ['Clock', 'Engine', 'Sum'],
  god: ['Empty Seat', 'Listening'],
  dead: ['Long Memory', 'Grave Court'],
  eldest: ['Grey Bench', 'Slow Council'],
  mages: ['Kindling', 'Burning Hand'],
  beast: ['Leash'],
  dreamers: ['Pillow', 'Sleep'],
};
type Words = (n: Local) => string[];
interface Local {
  beast: string;
  plant: string;
  moon: string;
  body: string;
}
const WAY: Record<How, Words> = {
  birth: () => ['Inherited', 'Handed-Down', 'Cradle'],
  vote: () => ['Counted', 'Raised-Hand', 'Pebble'],
  lot: n => ['Short-Straw', 'Drawn', `${n.plant}-Straw`],
  exam: () => ['Examined', 'Twice-Asked'],
  wealth: () => ['Weighed', 'Costly'],
  strength: () => ['Unmoved', 'Last-Standing'],
  prophecy: () => ['Foretold', 'Promised'],
  chosen: () => ['Invited', 'Closed'],
  age: () => ['Outlived', 'Patient'],
  trial: n => [`${n.beast}-Tried`, 'Barefoot', 'Tested'],
  scent: () => ['Downwind', 'Well-Smelt'],
  song: () => ['Loudest', 'Sung'],
  dream: () => ['Dreamt', 'Half-Asleep'],
  moon: n => [`${n.moon}-Lit`, 'Waning'],
  debt: () => ['Owed', 'Beholden'],
};
const GROUND: Record<Owns, string[]> = {
  crown: [''],
  lords: ['of Many Fences', 'and the Tall Houses'],
  commons: ['without Fences', 'and the Shared Field'],
  owners: ['with Doors That Lock', ''],
  state: ['and One Purse', 'and the Great Store'],
  collectives: ['of Shared Tools', 'and the Common Bench'],
  temple: ['under the Temple Roof', ''],
  itself: ["by the Land's Leave", 'and the Listening Ground'],
};
const HIDE: Record<string, string> = {
  fur: 'fur',
  scales: 'scale',
  feathers: 'feather',
  plates: 'shell',
  skin: 'skin',
};

/** What this people would reach for when it needs a word. */
function near(w: World, p: Polity): Local {
  const n = w.m.nat;
  const c = w.cultures[p.cul];
  const at = w.m.biome[c.home];
  const pickFrom = <T>(a: T[], k: number): T | undefined =>
    a.length ? a[hash(w.cfg.seed, c.lang, k) % a.length] : undefined;
  const beasts = n?.beasts.filter(b => !b.died && !b.sea && !b.monster && b.folk === undefined) ?? [];
  const here = beasts.filter(b => b.biomes.includes(at));
  const plants = n?.plants.filter(b => b.biomes.includes(at)) ?? [];
  return {
    beast: pickFrom(here.length ? here : beasts, 1)?.name ?? 'Wolf',
    plant: pickFrom(plants, 2)?.name ?? 'Reed',
    moon: pickFrom(n?.moons ?? [], 3)?.name ?? 'Moon',
    body: HIDE[bodyOf(w, c.kind ?? 0)?.body.hide ?? 'skin'] ?? 'skin',
  };
}
const cache = new Map<string, Form>();
function grown(w: World, p: Polity, a: Axes, gov: Gov): Form {
  const c = w.cultures[p.cul];
  const key = `${natureKey(w.cfg)}|${a.who}|${a.how}|${a.owns}|${a.parts}|${a.plan > 0.5}|${c.kind ?? 0}|${w.m.biome[c.home]}|${c.lang}|${monarchic(gov)}`;
  const got = cache.get(key);
  if (got) return got;
  const n = near(w, p);
  const h = (k: number) =>
    hash(
      w.cfg.seed + k * 101,
      Object.keys(WHO).indexOf(a.who) * 20 + Object.keys(HOW).indexOf(a.how),
      Object.keys(OWNS).indexOf(a.owns) + (c.kind ?? 0) * 9,
    );
  const of = <T>(x: T[], k: number) => x[h(k) % x.length];
  const seat = a.who === 'beast' && h(4) % 2 ? `${n.beast} Leash` : of(SEAT[a.who], 1);
  const way = of(WAY[a.how](n), 2);
  const tail = h(5) % 5 < 2 ? of(GROUND[a.owns], 3) : '';
  const name = `The ${way} ${seat}${tail ? ` ${tail}` : ''}`;
  const f: Form = {
    name,
    mean: meaning(a),
    seat: monarchic(gov) && a.who === 'one' ? '' : seat.replace(/^\S+ Leash$/, 'Leash'),
    titles: [
      `on the ${low(seat)}`,
      `the ${low(seat)} and the ${n.beast.toLowerCase()}`,
      `what the ${n.beast.toLowerCase()} already knows`,
      `counting ${n.beast.toLowerCase()}s`,
      `under ${n.plant.toLowerCase()} leaves`,
      `${n.plant.toLowerCase()} grows anyway`,
      `why my ${n.body} is my own`,
      'nobody asked the river',
      'a small book of better questions',
      `letter to a ${low(way)} child`,
      ...(w.m.nat?.moons.length ? [`a night of ${n.moon}`, `${n.moon} does not wait`] : []),
    ],
  };
  if (cache.size > 900) cache.clear();
  cache.set(key, f);
  return f;
}
const PLANNED = (x: number) =>
  x > 0.75
    ? 'Nearly everything made is planned from the centre.'
    : x > 0.35
      ? 'Schools, bread and roads are planned. The rest is left to people.'
      : x < 0.08
        ? "Prices are nobody's business but the buyer's."
        : '';
/** Where the seat is inherited but not everything is decided from it. */
const SHARED: Partial<Record<Who, string>> = {
  one: HOW.birth.say,
  few: 'The crown is inherited, and needs their consent.',
  many: 'The crown is inherited. The last word is not.',
};
export const meaning = (a: Axes) =>
  [
    WHO[a.who].say,
    a.how === 'birth' ? (SHARED[a.who] ?? 'The seat is inherited.') : HOW[a.how].say,
    PARTS[a.parts].say,
    OWNS[a.owns].say,
    PLANNED(a.plan),
  ]
    .filter(Boolean)
    .join(' ');

/** Name and meaning of a set of answers, as this realm would give them. */
export function formOf(w: World, p: Polity, a: Axes & { gov?: Gov }): Form {
  const gov = a.gov ?? p.gov;
  if (w.cfg.nature && !w.cfg.fiction) return grown(w, p, a, gov);
  return { name: familiar(a, gov), mean: meaning(a), seat: stamp(a, gov), titles: [] };
}
/** The full name a realm takes from its form of rule, or nothing where the class of state will do. See rename in realm.ts. */
export function styled(w: World, p: Polity): string {
  const a = p.rule;
  if (!a || a.gov !== p.gov || p.gov === 'tribe' || p.gov === 'horde') return '';
  const s = formOf(w, p, a).seat;
  if (!s) return '';
  if (w.cfg.nature && !w.cfg.fiction && hash(w.cfg.seed, p.id, 61) % 5 < 2) return '';
  return s === 'Councils' ? `Free Councils of ${p.stem}` : `${s} of ${p.stem}`;
}
/** What the person at the top is called, where it is not a crown. */
const TITLES: Partial<Record<Who, string>> = {
  soldiers: 'general',
  guilds: 'first merchant',
  scholars: 'first examiner',
  machines: 'keeper of the machine',
  god: 'clerk of the empty seat',
  dead: 'speaker for the dead',
  eldest: 'eldest',
  mages: 'first mage',
  beast: 'keeper of the beast',
  dreamers: 'first dreamer',
};
export const titled = (p: Polity): string => {
  const a = p.rule;
  if (!a || a.gov !== p.gov || p.gov === 'theocracy') return '';
  const t = TITLES[a.who] ?? '';
  if (monarchic(p.gov)) return p.gov === 'kingdom' || p.gov === 'empire' ? '' : t;
  if (!t && a.who === 'few' && a.owns === 'state') return 'first secretary';
  return t;
};
