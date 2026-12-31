// The nature of a world: what grows, what walks, what lies under the ground, who can think, and how strong each tool is
// as a result. A pure function of the settings, so it is never stored. Earth is the case where nothing changes.
import { renamed } from './underground';
import { aged } from './ages';
import { clamp } from './dmath';
import { chance, hash, pick, rint, rnd, type HasRng } from './rng';
import { B, R, RESOURCES } from './kinds';
import type { MapConfig, StaticMap } from './terrain';
import {
  EARTH_MATTER,
  HUMAN,
  earthBeasts,
  earthPlants,
  hue,
  newBody,
  wordsmith,
  type Beast,
  type Folk,
  type Matter,
  type Plant,
} from './life';
import { PLACE, deepTime, type Moment } from './deeptime';
import { creatureFolk } from './creatures';
import { fantasyFolk, packFolk } from './fantasy';
import { packOf } from './fiction';
import type { Pack } from './fiction/pack';
import { TECHS, type Tech } from './tech';
import { alterSky, planetOf } from './planet';
import { asked, dial, makeKey } from './make';

export type NatureKind = 'magic' | 'wild' | 'fantasy' | 'creatures';
/** Worlds whose sun, plants, beasts and metals are all made up. The others stand on Earth's. */
export const isStrange = (k: string | undefined) => k === 'wild' || k === 'creatures';
/** Worlds with mana in the ground, on Earth's own plants and beasts. */
export const hasMana = (k: string | undefined) => k === 'magic' || k === 'fantasy';
export const NATURES: { key: '' | NatureKind; name: string; note: string }[] = [
  {
    key: '',
    name: 'Earth',
    note: 'Wheat, horses, copper and iron. The world you know, with other people in it.',
  },
  {
    key: 'magic',
    name: 'With magic',
    note: 'Mana runs in lines under the land. Mages, wards, walking stone, and things in the hills with hoards.',
  },
  {
    key: 'fantasy',
    name: 'Fantasy',
    note: 'Elves, orcs, dwarves, demons, beast folk, now and then a dragon with a crown. Five to nine kinds, dealt anew for each world, with mana underfoot and old grudges between them.',
  },
  {
    key: 'wild',
    name: 'From nothing',
    note: 'New sun, plants, beasts and metals, and new minds to use them. Life evolves for 600 million years before the first village.',
  },
  {
    key: 'creatures',
    name: 'Creatures only',
    note: 'Nobody here looks like you. Hives, herds, thinkers in the shallows, slow stones, forests with one mind. Bodies, families, wars and cities all come from the seed.',
  },
];
/** What is settled before the map exists. */
export interface Sky {
  kind: '' | NatureKind;
  world: string;
  star: { name: string; color: number; word: string };
  suns: number;
  moons: { name: string; color: number; size: number }[];
  year: number;
  day: number;
  tilt: number;
  pull: number;
  temp: number;
  wet: number;
  leaf: number;
  water: number;
  mana: number;
  res: number[];
  matter: Matter[];
}
export interface Nature extends Sky {
  plants: Plant[];
  beasts: Beast[];
  story: Moment[];
  folk: Folk[];
  herd: number;
  /** Wild food, 1 here. */ forage?: number;
  crop: number;
  mount: Beast | null;
  /** Names of the  goods. */ goods: string[];
  tech: Partial<Record<string, Partial<Tech>>>;
}
export const EARTH_SKY: Sky = {
  kind: '',
  world: 'Earth',
  star: { name: 'the Sun', color: 0xffe9a8, word: 'yellow' },
  suns: 1,
  moons: [{ name: 'the Moon', color: 0xd8dcd8, size: 1 }],
  year: 365,
  day: 24,
  tilt: 23,
  pull: 1,
  temp: 0,
  wet: 0,
  leaf: 0.27,
  water: 0.53,
  mana: 0,
  res: [],
  matter: EARTH_MATTER,
};
const last = <K, V>(f: (k: K) => V, key: (k: K) => string) => {
  const c = new Map<string, V>();
  return (k: K): V => {
    const q = key(k);
    let v = c.get(q);
    if (!v) {
      if (c.size > 5) c.clear();
      v = f(k);
      c.set(q, v);
    }
    return v;
  };
};
export const natureKey = (c: MapConfig) =>
  `${c.nature ?? ''}|${c.nature || c.make ? `${c.seed}|${c.w}|${c.h}|${c.shape}|${c.land}` : ''}${c.make ? `|${makeKey(c.make)}|${c.drawn ?? ''}` : ''}${c.fiction ? `|${c.fiction}` : ''}`;

/** What is above the map and in the ground under it, with whatever the settings asked for. */
export const skyOf = last((c: MapConfig): Sky => {
  const s = alterSky(c, ownSky(c));
  const pack = packOf(c);
  if (pack) named(s, pack);
  // Mana by request, in a world that had none: its gems hold it.
  if (s.mana && !s.matter.some(q => q.glow)) {
    s.matter = s.matter.map(q => (q.role === R.Gems ? { ...q, ...(s.kind ? { glow: 0.8 } : MANASTONE) } : q));
    s.res[R.Gems] *= 3.2;
  }
  return s;
}, natureKey);
/** What the sky and the metals of a world of fiction are called there. */
function named(s: Sky, pack: Pack) {
  s.world = pack.world;
  if (pack.moons) s.moons = s.moons.map((q, i) => ({ ...q, name: pack.moons![i] ?? q.name }));
  s.matter = s.matter.map(q => {
    const own = pack.matter?.[q.role];
    if (!own) return q;
    return { ...q, name: own.name, color: own.color ?? q.color, glow: own.glow ?? 0, ways: [own.says] };
  });
}
const MANASTONE = {
  name: 'Manastone',
  color: 0x6a5ad0,
  glow: 0.8,
  hard: 8,
  ways: ['Hums when it is near another. So do the people who carry it'],
};
function ownSky(c: MapConfig): Sky {
  if (!c.nature) return EARTH_SKY;
  const g = { rng: hash(c.seed, c.nature === 'creatures' ? 4343 : 4242) | 0 };
  const word = wordsmith(c.seed);
  const wild = isStrange(c.nature);
  const res = new Array(RESOURCES.length).fill(1);
  if (!wild) {
    res[R.Gems] = 3.2;
    res[R.Coal] = 0.6;
    const deep = { rng: hash(c.seed, 6161) | 0 };
    const mm = EARTH_MATTER.map(q => (q.role === R.Gems ? { ...q, ...MANASTONE } : renamed(q, deep)));
    return {
      ...EARTH_SKY,
      kind: c.nature,
      world: word(g, 2),
      star: { name: 'the Sun', color: 0xffe9a8, word: 'yellow' },
      moons: [
        { name: word(g, 1), color: 0xd8dcf0, size: 1 },
        { name: word(g, 1), color: 0xb9a0e0, size: 0.5 },
      ],
      year: 340 + rint(g, 60),
      mana: 1,
      res,
      matter: mm,
    };
  }
  const s = pick(g, [
    { word: 'red', color: 0xf08a5a, leaf: 0.0, temp: -0.05 },
    { word: 'orange', color: 0xf6b36a, leaf: 0.12, temp: -0.02 },
    { word: 'yellow', color: 0xffe9a8, leaf: 0.27, temp: 0 },
    { word: 'white', color: 0xf4f6ff, leaf: 0.5, temp: 0.03 },
    { word: 'blue', color: 0xbcd4ff, leaf: 0.78, temp: 0.06 },
  ]);
  const mana = chance(g, 0.35) ? 0.7 + rnd(g) * 0.5 : 0;
  const moons = Array.from({ length: pick(g, [0, 1, 1, 2, 2, 3]) }, () => ({
    name: word(g, 1),
    color: hue(rnd(g), 0.15, 0.75),
    size: 0.4 + rnd(g),
  }));
  const metal = (role: R, hard: number, rare: number): Matter => {
    const h = hard * (0.6 + rnd(g) * 0.95);
    const heat = Math.round(500 + rnd(g) * 1500);
    const common = rare * (0.4 + rnd(g) * 1.4);
    return {
      role,
      name: word(g, 2),
      kind: 'metal',
      color: hue(rnd(g), 0.15 + rnd(g) * 0.4, 0.4 + rnd(g) * 0.3),
      shine: 0.4 + rnd(g) * 0.6,
      sides: 3 + rint(g, 5),
      spread: 0.4 + rnd(g) * 0.7,
      hard: h,
      heat,
      common,
      glow: 0,
      ways: [],
    };
  };
  const stone = (role: R, kind: Matter['kind'], hard: number, common: number, l: number): Matter => ({
    role,
    name: word(g, 2),
    kind,
    color: hue(rnd(g), 0.3 + rnd(g) * 0.4, l),
    shine: rnd(g),
    sides: 3 + rint(g, 6),
    spread: rnd(g) * 0.9 + 0.1,
    hard: hard * (0.7 + rnd(g) * 0.6),
    heat: Math.round(700 + rnd(g) * 1400),
    common: common * (0.5 + rnd(g)),
    glow: 0,
    ways: [],
  });
  const matter = [
    metal(R.Copper, 3, 1),
    metal(R.Iron, 5.5, 1),
    metal(R.Gold, 2.5, 0.3),
    metal(R.Silver, 3, 0.4),
    stone(R.Salt, 'salt', 2, 1, 0.8),
    stone(R.Gems, 'gem', 9, 0.25, 0.5),
    stone(R.Marble, 'stone', 4, 0.8, 0.7),
    stone(R.Coal, 'fuel', 2, 1, 0.24),
    stone(R.Oil, 'fuel', 0.5, 0.6, 0.2),
    metal(R.Heavy, 6, 0.2),
    metal(R.Rare, 4, 0.3),
  ];
  matter[8].sides = 0;
  if (mana) {
    matter[5].glow = 0.8;
    matter[5].common *= 3;
  }
  for (const q of matter) {
    res[q.role] = Math.min(2.6, Math.max(0.25, q.common / EARTH_MATTER.find(x => x.role === q.role)!.common));
    q.ways = matterWays(q, g);
  }
  return {
    kind: c.nature,
    world: word(g, 2),
    star: { name: word(g, 2), color: s.color, word: s.word },
    suns: chance(g, 0.18) ? 2 : 1,
    moons,
    year: 120 + rint(g, 700),
    day: 12 + rint(g, 30),
    tilt: rint(g, 40),
    pull: Math.round((0.6 + rnd(g) * 0.9) * 100) / 100,
    temp: s.temp + (rnd(g) - 0.5) * 0.12,
    wet: (rnd(g) - 0.5) * 0.2,
    leaf: s.leaf + (rnd(g) - 0.5) * 0.08,
    water: (0.4 + rnd(g) * 0.3) % 1,
    mana,
    res,
    matter,
  };
}
function matterWays(q: Matter, g: HasRng): string[] {
  const o: string[] = [];
  if (q.kind === 'metal') {
    o.push(
      q.hard > 7
        ? 'Takes an edge that lasts a lifetime'
        : q.hard > 4.5
          ? 'Hard enough for a blade and cheap enough for a plough'
          : q.hard > 2.6
            ? 'Bends before it breaks, which is not what a sword is for'
            : 'Can be marked with a fingernail',
    );
    o.push(
      q.heat > 1500
        ? `Melts at ${q.heat} degrees, so only a people with good furnaces can use it`
        : q.heat < 850
          ? `Melts at ${q.heat} degrees, in a cooking fire`
          : `Melts at ${q.heat} degrees`,
    );
  } else if (q.kind === 'fuel') {
    o.push(pick(g, ['Burns for a day and stinks for a week', 'Catches slowly and will not go out']));
  } else if (q.kind === 'gem') {
    o.push(
      q.glow
        ? 'Glows in the hand of someone who is angry'
        : `Scratches everything but itself, at ${q.hard.toFixed(1)} on the scale`,
    );
  } else if (q.kind === 'salt') o.push('Keeps meat through the winter');
  else o.push(pick(g, ['Splits into slabs a house can be made of', 'Polishes like water']));
  o.push(
    q.common < 0.35
      ? 'Rare'
      : q.common > 1.2
        ? 'Found almost everywhere'
        : 'Found in most countries, if one digs',
  );
  return o;
}
const FORMS: Record<number, Plant['form'][]> = {
  [B.Ocean]: ['weed'],
  [B.Shallows]: ['weed', 'grass'],
  [B.Ice]: ['weed'],
  [B.Tundra]: ['weed', 'bush', 'flower'],
  [B.Taiga]: ['fir', 'tree', 'cap'],
  [B.Forest]: ['tree', 'tree', 'fern', 'cap'],
  [B.Grass]: ['grass', 'flower', 'bush'],
  [B.Steppe]: ['grass', 'flower'],
  [B.Desert]: ['cactus', 'palm', 'bush'],
  [B.Savanna]: ['tree', 'grass', 'palm'],
  [B.Jungle]: ['tree', 'vine', 'fern', 'palm'],
  [B.Mountain]: ['fir', 'flower', 'weed'],
  [B.Marsh]: ['grass', 'fern', 'weed'],
  [B.Mediterranean]: ['bush', 'vine', 'tree'],
};
const TALL: Record<Plant['form'], number> = {
  tree: 18,
  fir: 26,
  palm: 14,
  bush: 1.8,
  grass: 1.2,
  cactus: 5,
  fern: 1.6,
  cap: 1.2,
  vine: 5,
  flower: 0.7,
  weed: 2,
};
function flora(c: MapConfig, m: StaticMap, sky: Sky): Plant[] {
  const g = { rng: hash(c.seed, 5151) | 0 };
  const word = wordsmith(c.seed + 5);
  const area = new Array(14).fill(0);
  const out: Plant[] = [];
  for (let i = 0; i < m.n; i++) area[m.biome[i]]++;
  const uses: Plant['use'][] = [
    'grain',
    'fruit',
    'timber',
    'spice',
    'dye',
    'drink',
    'medicine',
    'grain',
    ...(sky.mana ? (['mana', 'mana'] as Plant['use'][]) : []),
  ];
  for (let q = 0; q < 14; q++) {
    if (!area[q]) continue;
    const n = Math.max(1, Math.round((q <= 2 ? 1 : area[q] > m.n * 0.03 ? 3 : 2) * dial(c, 'plants')));
    const fs = [...FORMS[q]];
    for (let k = 0; k < n; k++) {
      const form = fs.length ? fs.splice(rint(g, fs.length), 1)[0] : pick(g, FORMS[q]);
      const h = sky.leaf + (rnd(g) - 0.5) * 0.1;
      const near = [
        q,
        ...(chance(g, 0.4)
          ? [
              pick(
                g,
                [B.Forest, B.Grass, B.Savanna, B.Steppe, B.Marsh].filter(x => area[x] && x !== q),
              ),
            ].filter(x => x !== undefined)
          : []),
      ];
      out.push({
        id: out.length,
        name: word(g, 2),
        form,
        biomes: near,
        height: (TALL[form] * (0.5 + rnd(g) * 1.3)) / Math.sqrt(sky.pull),
        seed: hash(c.seed, out.length, 3),
        angle: form === 'grass' ? 6 + rnd(g) * 24 : 16 + rnd(g) * 34,
        depth: 4 + rint(g, 2),
        leaf: hue(h, 0.25 + rnd(g) * 0.35, q === B.Desert || q === B.Tundra ? 0.5 : 0.32 + rnd(g) * 0.2),
        bark: hue(h + 0.5 * rnd(g), 0.15 + rnd(g) * 0.2, 0.25 + rnd(g) * 0.25),
        bloom: chance(g, 0.45) ? hue(rnd(g), 0.6, 0.6) : 0,
        fruit: 0,
        shape: 0.3 + rnd(g) * 0.7,
        use: '',
        gives: 0,
        ways: [],
      });
    }
  }
  for (const u of uses) {
    const ok = out.filter(
      p =>
        !p.use &&
        p.biomes[0] > 1 &&
        (u === 'timber'
          ? p.form === 'tree' || p.form === 'fir' || p.form === 'palm'
          : u === 'grain'
            ? p.form === 'grass' || p.form === 'bush' || p.form === 'fern'
            : true),
    );
    if (!ok.length) continue;
    const p = pick(g, ok);
    p.use = u;
    p.gives = 0.5 + rnd(g) * 0.9;
    if (u === 'grain' || u === 'fruit' || u === 'spice') p.fruit = hue(rnd(g) * 0.2 + 0.98, 0.6, 0.5);
    if (u === 'mana') p.bloom = hue(0.7 + rnd(g) * 0.12, 0.7, 0.7);
  }
  for (const p of out) p.ways = plantWays(p, g);
  return out;
}
function plantWays(p: Plant, g: HasRng): string[] {
  const o: string[] = [];
  const say: Record<string, string[]> = {
    grain: [p.gives > 1 ? 'One field feeds a village' : 'Feeds those who are not too particular'],
    fruit: ['Ripens all at once, so that everyone is ill together'],
    timber: ['Stands in the rain for a century, as a tree or as a roof'],
    spice: ['Worth its weight in silver, two countries away'],
    dye: ['Stains hands for a week and cloth for ever'],
    drink: ['Boiled, it keeps a scribe awake. Fermented, the reverse'],
    medicine: ['Takes away fever, in small amounts. The large amounts are not discussed'],
    mana: ['Opens at night and gives back the light it borrowed', 'Grows only where the ground hums'],
  };
  if (p.use) o.push(pick(g, say[p.use]));
  if (p.height > 30) o.push(`Stands ${Math.round(p.height)} metres tall, and has weather of its own`);
  else if (p.height < 0.4) o.push('Best seen lying down');
  if (p.form === 'weed') o.push('Spreads without ever seeming to move');
  if (p.form === 'cap') o.push('Appears overnight, in rings, uninvited');
  if (p.form === 'cactus') o.push('Stores a year of water behind a wall of needles');
  if (p.bloom && !p.use) {
    o.push(
      pick(g, [
        'Flowers for four days, and everything with wings knows which',
        'Opens at dusk and is finished by morning',
        'Smells of rain, and only before it',
        'Turns to face the light, and is late every evening',
        'Picked for weddings, and for apologies',
        'The colour means either welcome or poison. It is worth learning which',
      ]),
    );
  }
  if (!o.length) o.push(`Common in ${PLACE[p.biomes[0]]}, and missed when it is gone`);
  return o.slice(0, 2);
}
/** Great beasts of the water: how they are made and what they do. */
const SWIMMERS = [
  {
    does: 'pulls down whatever casts a shadow',
    weak: 'cannot follow into shallow water',
    hoards: true,
    power: 0.9,
    size: 40,
    b: {
      legs: 0,
      girth: 0.16,
      neck: 0.5,
      head: 0.2,
      snout: 0.9,
      ears: 0.5,
      tail: 1.9,
      fins: 1,
      crest: 1,
      foot: 'fin' as const,
      hide: 'scales' as const,
      mark: 'bands' as const,
    },
    at: [B.Ocean, B.Shallows],
  },
  {
    does: 'lies still for so long that birds nest on it',
    weak: 'hates the sound of bells',
    hoards: false,
    power: 0.7,
    size: 60,
    b: {
      legs: 0,
      girth: 0.62,
      neck: 0,
      head: 0.34,
      snout: 0.5,
      ears: 0,
      tail: 0.8,
      fins: 1,
      crest: 0.3,
      horns: 1,
      horn: 'tusk' as const,
      foot: 'fin' as const,
      hide: 'plates' as const,
      mark: 'spots' as const,
    },
    at: [B.Ocean],
  },
];
/** What storytellers have always called them. Only fantasy worlds use the old names. */
const GENRE: Record<string, string> = {
  'burns what it cannot carry': 'Dragon',
  'walks through walls that were built without its leave': 'Troll',
  'calls travellers by name from the reeds': 'Marsh serpent',
  'hunts only those who are being talked about': 'Night hound',
  'sits on roads and asks for the answer to a question': 'Riddler',
};
/** Things that should not be there. They live where mana is thick and people are few. */
function monsters(c: MapConfig, sky: Sky, n: number, first: number): Beast[] {
  const g = { rng: hash(c.seed, 7171) | 0 };
  const word = wordsmith(c.seed + 9);
  const out: Beast[] = [];
  const kinds = [
    {
      does: 'burns what it cannot carry',
      weak: 'fears cold iron',
      hoards: true,
      power: 1,
      size: 14,
      b: {
        legs: 4,
        leg: 0.55,
        girth: 0.34,
        neck: 0.9,
        head: 0.24,
        snout: 1.1,
        ears: 0.3,
        horns: 2,
        horn: 'point' as const,
        tail: 1.4,
        wings: 1.5,
        crest: 1,
        foot: 'claw' as const,
        hide: 'scales' as const,
        mark: 'belly' as const,
      },
      at: [B.Mountain, B.Desert],
    },
    {
      does: 'walks through walls that were built without its leave',
      weak: 'cannot cross running water',
      hoards: false,
      power: 0.7,
      size: 5,
      b: {
        legs: 2,
        leg: 0.7,
        girth: 0.6,
        neck: 0.05,
        head: 0.26,
        snout: 0.3,
        ears: 0.1,
        tail: 0.05,
        hands: true,
        shag: 0.8,
        crest: 0.4,
        foot: 'pad' as const,
        hide: 'plates' as const,
      },
      at: [B.Mountain, B.Tundra, B.Taiga],
    },
    {
      does: 'calls travellers by name from the reeds',
      weak: 'forgets everything at sunrise',
      hoards: true,
      power: 0.55,
      size: 6,
      b: {
        legs: 0,
        girth: 0.14,
        neck: 0.4,
        head: 0.2,
        snout: 0.9,
        ears: 0.9,
        tail: 1.8,
        crest: 1,
        hide: 'scales' as const,
        mark: 'bands' as const,
        eyes: 6,
      },
      at: [B.Marsh, B.Jungle],
    },
    {
      does: 'hunts only those who are being talked about',
      weak: 'cannot bear music',
      hoards: false,
      power: 0.6,
      size: 3.4,
      b: {
        legs: 6,
        leg: 0.9,
        girth: 0.32,
        neck: 0.3,
        head: 0.34,
        snout: 1,
        ears: 0.9,
        tail: 1,
        brush: 1,
        shag: 0.7,
        eyes: 4,
        foot: 'claw' as const,
        hide: 'fur' as const,
        mark: 'mask' as const,
      },
      at: [B.Forest, B.Taiga, B.Steppe],
    },
    {
      does: 'sits on roads and asks for the answer to a question',
      weak: 'will leave if the answer is good',
      hoards: true,
      power: 0.8,
      size: 4,
      b: {
        legs: 4,
        leg: 0.6,
        girth: 0.42,
        neck: 0.4,
        head: 0.34,
        snout: 0.3,
        ears: 0.5,
        tail: 1,
        wings: 1,
        horn: 'single' as const,
        horns: 1,
        foot: 'paw' as const,
        hide: 'feathers' as const,
      },
      at: [B.Desert, B.Savanna, B.Mediterranean, B.Grass],
    },
  ];
  // At least one of them swims. The rest are drawn from those that walk.
  const swimmers = SWIMMERS.map(q => ({ ...q, b: { ...q.b } }));
  const swim = 1 + rint(g, swimmers.length);
  for (let k = 0, want = Math.min(n, kinds.length) + swim; k < want; k++) {
    const from = k < swim ? swimmers : kinds;
    const q = from.splice(rint(g, from.length), 1)[0];
    const h = rnd(g);
    const body = newBody({
      ...q.b,
      c1: hue(h, 0.45, 0.34),
      c2: hue(h + 0.08, 0.5, 0.6),
      c3: hue(h + 0.5, 0.6, 0.3),
    });
    out.push({
      id: first + k,
      name: word(g, 2),
      parent: -1,
      born: 0,
      died: 0,
      body,
      biomes: q.at,
      sea: k < swim,
      size: q.size * (0.7 + rnd(g) * 0.6),
      diet: 'meat',
      herd: 0,
      wits: 0.5 + rnd(g) * 0.45,
      temper: 0.95,
      tame: 0,
      ride: false,
      life: 400 + rint(g, 2000),
      monster: { power: q.power * (0.8 + rnd(g) * 0.4), hoards: q.hoards, does: q.does, weak: q.weak },
      ways: [`It ${q.does}`, `It ${q.weak}`],
    });
  }
  return out;
}
function magicFolk(c: MapConfig): Folk[] {
  const g = { rng: hash(c.seed, 8181) | 0 };
  const word = wordsmith(c.seed + 13);
  const mk = (skin: number[], o: Partial<Folk>, way: string): Folk => {
    const n = word(g, 1).toLowerCase();
    return {
      ...HUMAN,
      name: n,
      many: n.endsWith('s') || n.endsWith('x') ? n : `${n}s`,
      skin,
      ...o,
      ways: [way],
    };
  };
  const p = [
    mk(
      [0xcfe0c0, 0xb7cfa6, 0xe6e2c8],
      {
        ear: 1.3,
        tall: 1.95,
        life: 1.55,
        breed: 0.7,
        fit: [B.Forest, B.Taiga, B.Jungle],
        tr: [-0.08, 0.05, -0.08, 0.05, 0.12, 0],
      },
      'Plants trees it means to sit under',
    ),
    mk(
      [0xa89a90, 0xc4a68e, 0x8f8a8c],
      {
        ear: 0.3,
        brow: 0.7,
        tall: 1.25,
        life: 1.25,
        breed: 0.85,
        fit: [B.Mountain, B.Tundra],
        tr: [0.05, 0, -0.12, 0.14, 0.12, -0.15],
      },
      'Trusts stone, contracts and beards, in that order',
    ),
    mk(
      [0x8fa06a, 0x6f8a5e, 0xa3a878],
      {
        ear: 0.8,
        horn: 1,
        brow: 0.9,
        tall: 2.05,
        life: 0.78,
        breed: 1.3,
        fit: [B.Steppe, B.Marsh, B.Savanna, B.Desert],
        tr: [0.18, 0.04, 0.02, -0.1, -0.05, 0],
      },
      'Settles by noon what others would take to court',
    ),
    mk(
      [0xc06a5a, 0xd98a70, 0x9a5068],
      {
        ear: 0.5,
        horn: 2,
        tall: 1.75,
        life: 1.1,
        breed: 0.95,
        fit: [B.Desert, B.Mediterranean, B.Savanna],
        tr: [0, 0.14, 0.08, 0, 0.05, 0.06],
      },
      'Remembers every promise, including yours',
    ),
  ];
  const n = asked(c, 'thinkers') ? Math.round(dial(c, 'thinkers')) - 1 : 2 + rint(g, 2);
  while (p.length > n) p.splice(rint(g, p.length), 1);
  return [HUMAN, ...p];
}

export const natureOf = (c: MapConfig, m: StaticMap) => {
  keep = m;
  return whole(c);
};
let keep: StaticMap | null = null;
const whole = last((c: MapConfig): Nature => {
  const m = keep!;
  const sky = skyOf(c);
  if (!c.nature) {
    const beasts = earthBeasts();
    const plain: Nature = {
      ...sky,
      plants: earthPlants(),
      beasts,
      story: [],
      folk: [HUMAN],
      herd: 1,
      crop: 1,
      mount: beasts[0],
      goods: RESOURCES,
      tech: {},
    };
    return c.make ? altered(c, m, plain) : plain;
  }
  const g = { rng: hash(c.seed, 3131) | 0 };
  let beasts: Beast[];
  let story: Moment[] = [];
  let folk: Folk[];
  let plants: Plant[];
  let herd = 1;
  let crop = 1;
  let mount: Beast | null;
  if (!isStrange(c.nature)) {
    beasts = earthBeasts();
    plants = [
      ...earthPlants(),
      ...flora(c, m, sky)
        .filter(p => p.use === 'mana' || p.bloom)
        .slice(0, 5)
        .map((p, i) => ({ ...p, id: 100 + i })),
    ];
    beasts.push(...monsters(c, sky, 5, beasts.length));
    const pack = packOf(c);
    if (pack) {
      for (const x of beasts) if (x.monster) x.name = pack.beasts?.[x.monster.does] ?? x.name;
      beasts = beasts.filter(x => x.name).map((x, id) => ({ ...x, id }));
    }
    if (pack) folk = pack.kinds ? packFolk(c, pack, beasts) : [HUMAN];
    else if (c.nature === 'fantasy') {
      for (const x of beasts) if (x.monster) x.name = GENRE[x.monster.does] ?? x.name;
      folk = fantasyFolk(c, m, beasts);
    } else folk = magicFolk(c);
    mount = beasts[0];
  } else {
    const free = c.nature === 'creatures';
    const past = deepTime(
      free ? c.seed + 77 : c.seed,
      m,
      free ? 0.6 + rnd(g) * 0.4 : 0.35 + rnd(g) * 0.5,
      free ? 0 : asked(c, 'thinkers') ? (rnd(g), Math.round(dial(c, 'thinkers'))) : pick(g, [1, 1, 2, 2, 3]),
      dial(c, 'beasts'),
      asked(c, 'wildness') ? dial(c, 'wildness') : 1,
    );
    beasts = past.beasts;
    story = past.story;
    folk = free ? creatureFolk(c, m, past) : past.folk;
    plants = flora(c, m, sky);
    if (sky.mana) beasts.push(...monsters(c, sky, 3, beasts.length));
    const live = beasts.filter(x => !x.died && !x.sea && !x.monster && x.folk === undefined);
    mount = live.filter(x => x.ride).sort((a, b) => b.body.leg * b.tame - a.body.leg * a.tame)[0] ?? null;
    const best = live.reduce((a, x) => Math.max(a, x.tame * Math.min(1, x.size)), 0);
    herd = 0.3 + best * 1.1;
    const gr = plants.filter(p => p.use === 'grain' || p.use === 'fruit');
    crop = clamp(0.7 + gr.reduce((a, p) => a + p.gives, 0) * 0.15, 0.7, 1.2);
  }
  const n: Nature = {
    ...sky,
    plants,
    beasts,
    story,
    folk,
    herd,
    crop,
    mount,
    goods: RESOURCES,
    tech: tools(sky, mount, plants, herd, crop),
  };
  n.goods = RESOURCES.map((_, r) => goodName(n, r));
  return c.make ? altered(c, m, n) : n;
}, natureKey);
/** A nature with the settings about life, people and the planet worked into it. */
function altered(c: MapConfig, m: StaticMap, n: Nature): Nature {
  const p = planetOf(c);
  const plants = dial(c, 'plants');
  const kinds = dial(c, 'beasts');
  if (!isStrange(n.kind)) {
    // Our own list of life cannot be redrawn, but it can be cut short, or be joined by things that never were.
    if (kinds < 1) {
      n.beasts = n.beasts.filter((x, i) => x.monster || i < Math.max(4, n.beasts.length * kinds));
    }
    if (plants < 1) n.plants = n.plants.slice(0, Math.max(5, Math.round(n.plants.length * plants)));
    if (plants > 1) {
      const more = flora(c, m, n).slice(0, Math.round((plants - 1) * 12));
      n.plants = [...n.plants, ...more.map((q, i) => ({ ...q, id: 200 + i }))];
    }
    if (!c.nature && asked(c, 'thinkers')) n.folk = magicFolk(c);
    // More kinds to choose from means better ones in the field and the yard.
    n.crop *= clamp(0.55 + 0.45 * Math.sqrt(plants), 0.7, 1.3);
    n.herd *= clamp(0.4 + 0.6 * Math.sqrt(kinds), 0.6, 1.25);
  }
  if (asked(c, 'monsters')) {
    if (!dial(c, 'monsters')) n.beasts = n.beasts.filter(x => !x.monster);
    else if (!n.beasts.some(x => x.monster)) n.beasts = [...n.beasts, ...monsters(c, n, 5, n.beasts.length)];
  }
  n.forage = dial(c, 'abundance');
  n.herd *= n.forage * clamp(1.25 - 0.25 * dial(c, 'wildness'), 0.4, 1.25);
  if (!dial(c, 'mounts')) n.mount = null;
  n.folk = n.folk.map(f => ({
    ...f,
    life: (f.life * dial(c, 'life')) / p.years,
    breed: f.breed * dial(c, 'births') * Math.sqrt(p.years),
  }));
  n.tech = suited(c, n, p);
  n.goods = RESOURCES.map((_, r) => goodName(n, r));
  return n;
}
/** What this planet does to each tool: fires that will not burn, wings on heavy air, a sky that kills wires. */
function suited(c: MapConfig, n: Nature, p: ReturnType<typeof planetOf>): Nature['tech'] {
  const t = { ...n.tech };
  const change = (key: string, f: (t: Tech) => Partial<Tech>) => {
    const now = { ...TECHS_AS_WRITTEN.get(key)!, ...t[key] };
    t[key] = { ...t[key], ...f(now) };
  };
  if (n.mana && !n.kind) Object.assign(t, tools({ ...n, kind: 'magic' }, n.mount, n.plants, n.herd, n.crop));
  if (!n.mount) for (const k of ['riding', 'stirrup']) t[k] = { ...t[k], off: true };
  if (n.kind !== 'wild' && n.crop !== 1) change('farming', q => ({ food: q.food! * n.crop }));
  if (p.forge !== 1) {
    for (const k of ['bronze', 'iron', 'steel', 'steam', 'gunpowder']) change(k, q => ({ w: q.w * p.forge }));
  }
  if (asked(c, 'mass', 'air')) {
    change('flight', q => ({ w: q.w * clamp(Math.sqrt(dial(c, 'air') / n.pull), 0.15, 3) }));
    change('space', q => ({ w: q.w * clamp(1 / (n.pull * n.pull), 0.1, 4) }));
  }
  if (p.storms) {
    for (const k of ['telegraph', 'electric', 'radio', 'computers']) {
      change(k, q => ({ w: q.w / (1 + p.storms) }));
    }
  }
  return t;
}
const TECHS_AS_WRITTEN = new Map(TECHS.map(t => [t.key, { ...t }]));
/** How strong each tool is here, and what people call it, given what the tool is made from. */
function tools(sky: Sky, mount: Beast | null, plants: Plant[], herd: number, crop: number): Nature['tech'] {
  const t: Nature['tech'] = {};
  const by = (r: R) => sky.matter.find(q => q.role === r)!;
  const a = by(R.Copper);
  const b = by(R.Iron);
  const f = by(R.Coal);
  const o = by(R.Oil);
  const wild = isStrange(sky.kind);
  const low = (s: string) => s.toLowerCase();
  if (wild) {
    const ease = (heat: number) => Math.min(1.6, Math.max(0.35, 1300 / heat));
    const grain = plants.find(p => p.use === 'grain');
    t.farming = {
      food: 1.6 * crop,
      note: grain
        ? `${grain.name} can be stored, taxed and stolen.`
        : 'Roots and berries, planted on purpose. They do not keep.',
    };
    t.herding = { food: 0.5 * herd, w: 1.5 * Math.min(1.2, herd) };
    t.bronze = {
      name: `${a.name} working`,
      mil: 0.35 * (a.hard / 3),
      w: 1.2 * ease(a.heat),
      note:
        a.hard > b.hard
          ? `The common ${low(a.name)} is harder than anything found later. The first smiths are the best armed for an age.`
          : `Soft ${low(a.name)} makes blades, and a warrior elite to hold them.`,
    };
    t.iron = {
      name: `${b.name} working`,
      mil: 0.35 * (b.hard / 5),
      food: 0.35 * Math.min(1.5, b.hard / 5),
      w: 0.8 * ease(b.heat),
      note:
        b.heat > 1600
          ? `${b.name} needs a fire hotter than any before it.`
          : `Cheap ${low(b.name)} arms the many.`,
    };
    t.steel = { name: `Tempered ${low(b.name)}`, mil: 0.35 * (b.hard / 5) };
    t.plough = { note: 'Opens the heavy soils.' };
    if (mount) {
      const v = Math.min(1.7, 0.5 + mount.body.leg * 0.7);
      t.riding = {
        name: `${mount.name} riding`,
        mil: 0.3 * v,
        reach: 2 * v,
        note: `The ${low(mount.name)} lets itself be ridden, and the open plain becomes a highway.`,
      };
      t.stirrup = {
        name: `Armoured ${low(mount.name)}s`,
        mil: 0.3 * v,
        note: 'Riders that can break a line.',
      };
    } else {
      t.riding = { off: true };
      t.stirrup = { off: true };
    }
    t.steam = {
      food: 0.8 * f.common,
      trade: 0.4 * f.common,
      note: `${f.name} does the work of a million arms.`,
    };
    t.flight = {
      w: 0.3 * Math.sqrt(1 / sky.pull),
      note:
        sky.pull < 0.85
          ? 'The air is easy here. Everyone wonders why it took so long.'
          : `${o.name} lifts what muscle never could.`,
    };
    t.space = { note: `The first ${'people'} leave the page.` };
  }
  if (sky.mana) {
    const g = by(R.Gems);
    const s = low(g.name);
    Object.assign(t, {
      sight: { off: false },
      wards: { off: false },
      charms: { off: false },
      battle: { off: false, note: `A ${s} on a stick, held by someone who has not slept.` },
      golem: { off: false },
      gates: { off: false },
      unquiet: { off: false },
    });
    if (!wild) {
      Object.assign(t, {
        steam: {
          name: 'Mana engines',
          needs: R.Gems,
          note: 'Manastone does the work of a million arms, and sings while it works.',
        },
        telegraph: { name: 'Speaking mirrors', note: 'News outruns armies.' },
        electric: { name: 'Lamps that need no oil', note: 'Night becomes optional.' },
        flight: { name: 'Sky ships', needs: R.Gems, note: 'Borders gain a third dimension.' },
        radio: { name: 'Dream casting', note: 'One voice in every sleeper.' },
        computers: { name: 'Thinking crystals', note: 'Thought at the speed of light.' },
        atom: { name: 'The unmaking word', note: 'The power to end history, in four syllables.' },
        space: { name: 'The moon road', note: 'The first people leave the page.' },
        fusion: { name: 'Tame stars' },
        gunpowder: { name: 'Alchemy of fire' },
      });
    }
  }
  return t;
}
/** Words for things this world does not have, replaced by the nearest thing it does have. */
export function local(m: StaticMap, s: string): string {
  const n = m.nat;
  if (!n || !isStrange(n.kind) || !s) return s;
  const land = n.beasts.filter(x => !x.died && !x.sea && !x.monster && x.folk === undefined);
  const low = (x?: { name: string }) => x?.name.toLowerCase();
  const by = (f: (x: Beast) => number) =>
    land.reduce<Beast | undefined>((a, x) => (f(x) > (a ? f(a) : 0.01) ? x : a), undefined);
  const as: Record<string, () => string | undefined> = {
    horse: () => low(n.mount ?? by(x => x.tame)),
    wolf: () => low(by(x => (x.diet === 'meat' ? x.temper + x.herd : 0))),
    eagle: () => low(by(x => (x.body.wings ? x.size : 0))),
    oak: () => low(n.plants.find(p => p.use === 'timber')),
    grain: () => low(n.plants.find(p => p.use === 'grain')),
    bear: () => low(by(x => x.size * x.temper)),
    ox: () => low(by(x => (x === n.mount ? 0 : x.tame * x.size))),
    deer: () => low(by(x => (x.diet === 'meat' ? 0 : (1 - x.tame) * (1 - x.temper)))),
    fox: () => low(by(x => (x.diet === 'meat' && x.size < 0.8 ? x.wits : 0))),
    crane: () => low(by(x => (x.body.wings ? 1 / (1 + x.size) : 0))),
    iron: () => n.goods[R.Iron].toLowerCase(),
    gold: () => n.goods[R.Gold].toLowerCase(),
  };
  return s.replace(/\b(horse|wolf|eagle|oak|bear|ox|deer|fox|crane|grain|iron|gold)(s?)\b/g, (a, k: string, e: string) => {
    const v = as[k]();
    return v ? v + e : a;
  });
}
let worn = '';
let plain: Tech[] | null = null;
/** Puts this world's tools on the shared tree. Cheap to call every year, because it usually finds the work already done. */
export function dress(c: MapConfig, m: StaticMap) {
  const own = !!c.nature || !!c.make || !!c.age;
  if (!own && !worn) return;
  const k = own ? `${natureKey(c)}|${c.age ? JSON.stringify(c.age) : ''}` : '';
  if (k !== worn) {
    plain ??= TECHS.map(t => ({ ...t }));
    TECHS.forEach((t, i) => {
      for (const q of Object.keys(t)) delete (t as unknown as Record<string, unknown>)[q];
      Object.assign(t, plain![i], m.nat?.tech[plain![i].key] ?? {}, aged(c, plain![i]));
    });
    worn = k;
  }
}
const goodName = (n: Nature, r: number): string => {
  if (!n.kind) return r === R.Gems && n.mana ? 'Manastone' : RESOURCES[r];
  if (r === R.Horses) return n.mount ? `${n.mount.name}s` : 'Open grass';
  const q = n.matter.find(x => x.role === r);
  if (q) return q.name;
  if (isStrange(n.kind)) {
    const p = n.plants.find(
      x => x.use === (r === R.Spice ? 'spice' : r === R.Dyes ? 'dye' : r === R.Wine ? 'drink' : '-'),
    );
    if (p) return p.name;
    if (r === R.Furs) return 'Hides';
  }
  return RESOURCES[r];
};
