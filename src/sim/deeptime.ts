// Six hundred million years in a few milliseconds. Before a generated world has a history it has a past: lineages spread
// from the shallows, change to suit where they live, crowd each other out, and are cut down by catastrophe. Whatever is
// alive at the end is the wildlife. The cleverest line with something to hold a stone in becomes the people.
import { clamp } from './dmath';
import { chance, hash, pick, rint, rnd, wpick, type HasRng } from './rng';
import { B } from './kinds';
import type { StaticMap } from './terrain';
import {
  hue,
  mutate,
  newBody,
  wordsmith,
  type Beast,
  type Body,
  type Diet,
  type Folk,
  type Hide,
  type Mark,
} from './life';

export interface Moment {
  mya: number;
  s: string;
  died?: number;
}
export interface Past {
  beasts: Beast[];
  story: Moment[];
  folk: Folk[];
}
export const EPOCHS = 60;
export const STEP = 10;
/** Which country leads into which. Life walks this graph. */
export const NEXT: Record<number, number[]> = {
  [B.Ocean]: [B.Shallows],
  [B.Shallows]: [B.Ocean, B.Marsh, B.Ice],
  [B.Ice]: [B.Tundra, B.Shallows],
  [B.Tundra]: [B.Taiga, B.Ice, B.Steppe],
  [B.Taiga]: [B.Forest, B.Tundra],
  [B.Forest]: [B.Taiga, B.Grass, B.Mountain, B.Marsh],
  [B.Grass]: [B.Forest, B.Steppe, B.Savanna],
  [B.Steppe]: [B.Grass, B.Desert, B.Mountain],
  [B.Desert]: [B.Steppe, B.Savanna],
  [B.Savanna]: [B.Jungle, B.Grass, B.Desert, B.Mediterranean],
  [B.Jungle]: [B.Savanna, B.Marsh],
  [B.Mountain]: [B.Forest, B.Steppe],
  [B.Marsh]: [B.Forest, B.Jungle, B.Shallows],
  [B.Mediterranean]: [B.Savanna, B.Grass],
};
const COLD = new Set<number>([B.Ice, B.Tundra, B.Taiga, B.Mountain]);
const WET = new Set<number>([B.Ocean, B.Shallows]);
export const PLACE = [
  'the open sea',
  'the shallows',
  'the ice',
  'the tundra',
  'the northern woods',
  'the woods',
  'the grassland',
  'the steppe',
  'the desert',
  'the savanna',
  'the jungle',
  'the mountains',
  'the marshes',
  'the dry woods',
];

/** Skin that suits the country: pale in snow, sand in sand, dark under leaves, with a taste of its own. */
function paint(g: HasRng, bio: number, own: number, wild: number): [number, number, number] {
  const base: [number, number, number][] = [
    [0.55, 0.3, 0.45],
    [0.52, 0.35, 0.5],
    [0.58, 0.1, 0.88],
    [0.1, 0.1, 0.72],
    [0.08, 0.2, 0.42],
    [0.08, 0.35, 0.38],
    [0.1, 0.35, 0.5],
    [0.1, 0.35, 0.56],
    [0.1, 0.45, 0.64],
    [0.09, 0.45, 0.52],
    [0.25, 0.4, 0.36],
    [0.07, 0.12, 0.5],
    [0.2, 0.3, 0.4],
    [0.08, 0.4, 0.46],
  ];
  const [h, s, l] = base[bio];
  const H = h * (1 - wild) + own * wild + (rnd(g) - 0.5) * 0.06;
  const S = clamp(s + wild * 0.25);
  const L = clamp(l + (rnd(g) - 0.5) * 0.12, 0.2, 0.86);
  return [
    hue(H, S, L),
    hue(H + (rnd(g) - 0.5) * 0.12, S * 0.7, clamp(L + 0.24, 0.3, 0.92)),
    hue(H + 0.04, S * 0.6, L * 0.38),
  ];
}
function adapt(g: HasRng, x: Beast, wild: number) {
  const d = x.body;
  const at = x.biomes[0];
  const cold = COLD.has(at);
  const wet = WET.has(at);
  d.girth = mutate(g, d.girth, 0.09, 0.09, 0.72);
  d.neck = mutate(g, d.neck, x.diet === 'plants' ? 0.16 : 0.07, 0, 1.9);
  d.head = mutate(g, d.head, 0.05, 0.13, 0.5);
  d.snout = mutate(g, d.snout, 0.2, 0.15, 2.1);
  d.ears = wet ? d.ears * 0.6 : mutate(g, d.ears, 0.2, 0, 1.6) * (cold ? 0.85 : 1);
  d.tail = mutate(g, d.tail, 0.16, 0.05, 1.6);
  d.brush = mutate(g, d.brush, 0.15, 0, 1);
  d.crest = mutate(g, d.crest, 0.14, 0, 1);
  d.arch = mutate(g, d.arch, 0.1, 0, 1);
  d.shag = clamp(d.shag + (cold ? 0.16 : -0.1) + (rnd(g) - 0.5) * 0.1);
  if (wet) {
    d.fins = clamp(d.fins + 0.3);
    if (d.fins > 0.8 && chance(g, 0.5)) d.legs = 0;
  } else {
    d.fins = clamp(d.fins - 0.35);
    if (d.legs) d.leg = mutate(g, d.leg, 0.16, 0.18, 1.6);
  }
  if (x.diet === 'plants' && !wet) {
    if (chance(g, 0.12)) {
      d.horn = pick(g, ['point', 'curl', 'branch', 'single'] as const);
      d.horns = d.horn === 'single' ? 1 : pick(g, [2, 2, 2, 4]);
    }
    if (d.leg > 0.7 && chance(g, 0.4)) d.foot = 'hoof';
  } else if (x.diet === 'meat') {
    if (chance(g, 0.3)) d.foot = 'claw';
    if (d.horn !== 'tusk' && chance(g, 0.2)) {
      d.horn = 'none';
      d.horns = 0;
    }
  }
  if (x.diet === 'anything' && chance(g, 0.06)) {
    d.horn = 'tusk';
    d.horns = 2;
  }
  if (chance(g, 0.1)) d.mark = pick(g, ['plain', 'spots', 'stripes', 'bands', 'belly', 'mask'] as Mark[]);
  if (d.legs >= 4 && x.size < 1.4 && !wet && !d.wings && chance(g, 0.011)) {
    d.wings = 1;
    d.legs = Math.max(2, d.legs - 2);
    d.hide = d.hide === 'fur' ? 'skin' : d.hide;
  }
  if (d.wings && (wet || chance(g, 0.02))) {
    d.wings = 0;
    if (!wet) d.legs += 2;
  }
  if (
    d.legs >= 4 &&
    x.size < 1.6 &&
    (at === B.Jungle || at === B.Forest || at === B.Savanna || at === B.Marsh) &&
    !d.hands &&
    chance(g, 0.03)
  ) {
    d.hands = true;
    d.foot = 'paw';
  }
  [d.c1, d.c2, d.c3] = paint(g, at, (x.id * 0.618) % 1, wild);
  x.size = Math.min(wet ? 26 : 9, Math.max(0.05, x.size * (0.72 + rnd(g) * 0.62)));
  if (d.wings) x.size = Math.min(x.size, 2.2);
  x.herd = clamp(x.herd + (rnd(g) - 0.5) * 0.3);
  x.temper = clamp(x.temper + (rnd(g) - 0.5) * 0.24 + (x.diet === 'meat' ? 0.04 : -0.03));
  if (chance(g, 0.07)) {
    x.diet = pick(g, wet ? (['drift', 'meat'] as Diet[]) : (['plants', 'meat', 'anything'] as Diet[]));
  }
  // A brain is expensive. It pays only for those who live together, eat anything, and have something to hold things with.
  x.wits = clamp(
    x.wits +
      (x.herd - 0.5) * 0.04 +
      (x.diet === 'anything' ? 0.025 : x.diet === 'meat' ? 0.008 : 0) +
      (d.hands ? 0.04 : 0) -
      x.wits * 0.06 +
      (rnd(g) - 0.5) * 0.07,
  );
}
const DISASTER: { s: string; hit: (x: Beast) => number }[] = [
  { s: 'A mountain falls out of the sky', hit: x => 0.35 + Math.min(0.5, x.size * 0.12) },
  { s: 'The ground opens and burns for a million years', hit: x => (x.sea ? 0.45 : 0.55) },
  {
    s: 'Ice covers most of the land',
    hit: x => (COLD.has(x.biomes[0]) ? 0.1 : x.body.shag > 0.4 ? 0.2 : 0.6),
  },
  { s: 'The seas lose their air', hit: x => (x.sea ? 0.8 : 0.08) },
  {
    s: 'The rains stop for an age',
    hit: x => (x.biomes[0] === B.Desert || x.biomes[0] === B.Steppe ? 0.08 : x.size > 2 ? 0.7 : 0.35),
  },
];
const line = (x: Beast) => x.name;
export function deepTime(
  seed: number,
  m: StaticMap,
  wild: number,
  thinkers: number,
  /** Room for how many kinds, against the usual. */ kinds = 1,
  /** How fierce life is. */ fierce = 1,
): Past {
  const g = { rng: hash(seed, 6161) | 0 };
  const word = wordsmith(seed);
  const all: Beast[] = [];
  const story: Moment[] = [];
  const area = new Array(14).fill(0);
  for (let i = 0; i < m.n; i++) area[m.biome[i]]++;
  // Every world settles early on how many limbs an animal has, and then is stuck with it.
  const limbs = pick(g, [4, 4, 6, 6, 8]);
  const eyes = pick(g, [2, 2, 2, 4, 6]);
  const hides = pick(g, [
    ['scales', 'fur'],
    ['plates', 'feathers'],
    ['skin', 'fur'],
    ['scales', 'feathers'],
    ['plates', 'skin'],
  ] as Hide[][]);
  const add = (from: Beast | null, bio: number, epoch: number): Beast => {
    const body: Body = from
      ? { ...from.body }
      : newBody({
          legs: limbs,
          leg: 0.25,
          foot: 'fin',
          girth: 0.28,
          neck: 0.05,
          head: 0.26,
          snout: 0.4,
          eyes,
          ears: 0,
          tail: 0.7,
          fins: 0.9,
          hide: hides[0],
        });
    const x: Beast = {
      ...(from ?? {
        size: 0.2,
        diet: 'drift' as Diet,
        herd: 0.5,
        wits: 0.05,
        temper: 0.2,
        tame: 0,
        ride: false,
        life: 3,
      }),
      id: all.length,
      name: word(g, from ? 2 : 1),
      parent: from ? from.id : -1,
      born: epoch,
      died: 0,
      body,
      biomes: [bio],
      sea: WET.has(bio),
      ways: [],
    };
    all.push(x);
    return x;
  };
  let live = [add(null, B.Shallows, 0), add(null, B.Shallows, 0)];
  live[1].diet = 'meat';
  story.push({
    mya: EPOCHS * STEP,
    s: `Two kinds of swimmer share the shallows. Each has ${limbs} limbs and ${eyes} eyes, and nearly everything after them will too`,
  });
  let ashore = false;
  let flown = false;
  let handed = false;
  let warm = false;
  let next = 9 + rint(g, 9);
  for (let e = 1; e < EPOCHS; e++) {
    const mya = (EPOCHS - e) * STEP;
    for (const x of [...live]) {
      adapt(g, x, wild);
      if (!x.sea && !warm && e > 22 && chance(g, 0.05)) {
        x.body.hide = hides[1];
        warm = true;
        story.push({
          mya,
          s: `The ${line(x)} trades ${hides[0]} for ${hides[1] === 'fur' ? 'fur' : hides[1] === 'feathers' ? 'feathers' : 'bare skin'}, and stays warm at night`,
        });
      } else if (warm && !x.sea && chance(g, 0.03)) x.body.hide = pick(g, hides);
      const room = 1 - live.length / (44 * kinds);
      if (chance(g, 0.34 * room + (live.length < 6 ? 0.4 : 0))) {
        const to = wpick(
          g,
          [...NEXT[x.biomes[0]], x.biomes[0]].filter(q => area[q] > 0),
          q => (WET.has(q) || ashore || e > 11 ? 1 : 0.02) * (q === x.biomes[0] ? 0.8 : 1),
        );
        if (to === undefined) continue;
        const y = add(x, to, e);
        if (x.sea && !y.sea) {
          y.body.legs = Math.max(y.body.legs, limbs);
          y.body.fins = 0.5;
          y.body.leg = 0.3;
          if (y.diet === 'drift') y.diet = 'anything';
        }
        adapt(g, y, wild);
        live.push(y);
        if (!y.sea && !ashore) {
          ashore = true;
          story.push({
            mya,
            s: `The ${line(y)} crawls out of the marsh and finds that no one is there to eat it`,
          });
        }
        if (y.body.wings && !flown) {
          flown = true;
          story.push({ mya, s: `The ${line(y)} jumps off something high and does not come down` });
        }
        if (y.body.hands && !handed) {
          handed = true;
          story.push({ mya, s: `The ${line(y)} picks something up and looks at it` });
        }
      }
    }
    // Two of a kind in one place: the better one stays.
    const slot = new Map<string, Beast[]>();
    for (const x of live) {
      const k = `${x.biomes[0]}|${x.diet}|${x.size < 0.4 ? 0 : x.size < 1.8 ? 1 : 2}|${x.body.wings ? 1 : 0}`;
      const a = slot.get(k) ?? [];
      a.push(x);
      slot.set(k, a);
    }
    const gone = new Set<Beast>();
    for (const a of slot.values()) {
      if (a.length > 2) {
        a.sort((x, y) => y.wits + rnd(g) * 0.6 - x.wits - rnd(g) * 0.3);
        for (const x of a.slice(2)) gone.add(x);
      }
    }
    if (e === next && e < EPOCHS - 5) {
      next = e + 9 + rint(g, 12);
      const d = pick(g, DISASTER);
      const n = live.length;
      for (const x of live) if (chance(g, d.hit(x))) gone.add(x);
      const left = live.filter(x => !gone.has(x));
      if (left.length < 3) for (const x of live.slice(-4)) gone.delete(x);
      const dead = live.filter(x => gone.has(x)).length;
      const heir = live.filter(x => !gone.has(x)).sort((a, b) => a.size - b.size)[0];
      story.push({
        mya,
        died: Math.round((100 * dead) / n),
        s: `${d.s}. ${Math.round((100 * dead) / n)} in every 100 kinds are gone.${heir ? ` The ${line(heir)}, ${heir.size < 0.5 ? 'which is small and not fussy' : 'which was lucky'}, inherits the rest` : ''}`,
      });
    }
    for (const x of gone) x.died = e;
    live = live.filter(x => !gone.has(x));
  }
  const end = EPOCHS;
  if (!live.some(x => !x.sea)) {
    // Nothing is left on land, or nothing ever went. Somebody has to be first.
    const dry = Object.values(NEXT)
      .flat()
      .filter(q => !WET.has(q) && area[q] > 0)
      .sort((a, b) => area[b] - area[a])[0];
    const x = [...live].sort((a, b) => b.wits - a.wits)[0] ?? all[all.length - 1];
    const y = add(x, dry ?? x.biomes[0], end - 1);
    y.sea = false;
    y.body.legs = Math.max(y.body.legs, limbs);
    y.body.leg = 0.4;
    if (y.diet === 'drift') y.diet = 'anything';
    live.push(y);
    story.push({
      mya: STEP,
      s: `The land is empty. The ${line(y)} comes out of the water to see why, and there is nobody to ask`,
    });
  }
  const land = live
    .filter(x => !x.sea)
    .sort(
      (a, b) =>
        b.wits +
        (b.body.hands ? 0.5 : 0) +
        (b.size > 0.4 && b.size < 3 ? 0.2 : 0) -
        a.wits -
        (a.body.hands ? 0.5 : 0) -
        (a.size > 0.4 && a.size < 3 ? 0.2 : 0),
    );
  const folk: Folk[] = [];
  for (const x of live) {
    x.life = Math.round(4 + Math.sqrt(x.size) * 14 + x.wits * 25);
    if (!x.sea && !x.body.wings) {
      x.tame = clamp((x.diet === 'meat' ? 0.1 : 0.6) + x.herd * 0.5 - x.temper * 0.8 * fierce);
      x.ride = x.tame > 0.35 && x.size > 1.6 && x.size < 7 && x.body.leg > 0.45;
    }
  }
  if (!thinkers) {
    // Someone else decides who thinks. See creatures.ts.
    for (const x of live) x.ways = ways(x, all, g);
    return { beasts: all, story, folk };
  }
  const kin = (a: Beast, c: Beast) => {
    const up = new Set<number>();
    for (let q: Beast | undefined = a; q; q = all[q.parent]) up.add(q.id);
    for (let q: Beast | undefined = c; q; q = all[q.parent]) if (up.has(q.id)) return q;
    return null;
  };
  for (const x of land.slice(0, Math.max(1, thinkers))) {
    x.folk = folk.length;
    x.body.hands = true;
    x.wits = Math.max(0.92, x.wits);
    x.size = Math.min(2.6, Math.max(0.9, x.size));
    x.tame = 0;
    x.ride = false;
    const d = x.body;
    const C = x.biomes[0];
    const tall = x.size;
    const tr = [
      x.temper - 0.4,
      0,
      x.herd - 0.5,
      x.herd * 0.3 - 0.1,
      x.wits - 0.95,
      C === B.Marsh || C === B.Mediterranean ? 0.15 : 0,
    ].map(v => Math.max(-0.2, Math.min(0.22, v * 0.5)));
    const nm = x.name.toLowerCase();
    const life = Math.min(1.5, Math.max(0.72, 0.6 + tall * 0.18 + (1 - x.temper) * 0.3));
    folk.push({
      name: nm,
      many: nm.endsWith('s') || nm.endsWith('x') ? nm : `${nm}s`,
      beast: x.id,
      skin: [d.c1, d.c2, hue(((x.id * 0.618) % 1) * wild + 0.08 * (1 - wild), 0.35, 0.5)],
      ear: d.ears,
      horn: d.horns ? (d.horn === 'branch' ? 3 : d.horn === 'curl' ? 2 : 1) : 0,
      brow: d.crest,
      eye: d.eyes,
      tall,
      life,
      breed: 1 / life,
      fit: [C, ...NEXT[C].filter(q => !WET.has(q))],
      tr,
      ways: [],
    });
  }
  if (folk.length > 1) {
    const a = kin(all[folk[0].beast], all[folk[1].beast]);
    story.push({
      mya: 0,
      s: `The ${folk.map(f => f.many).join(' and the ')} look up at the same stars. ${a ? `Their last shared grandmother was a ${a.name}, ${(end - a.born) * STEP} million years ago` : 'They last shared a grandmother when neither had legs'}`,
    });
  } else story.push({ mya: 0, s: `The ${folk[0].many} look up at the stars and ask the first question` });
  for (const x of live) x.ways = ways(x, all, g);
  return { beasts: all, story, folk };
}
/** What can be said about a beast, all of it read off the record. */
function ways(x: Beast, all: Beast[], g: HasRng): string[] {
  const o: string[] = [];
  const d = x.body;
  const p = all[x.parent];
  const add = (...s: string[]) => o.push(pick(g, s));
  if (x.folk !== undefined) return ['Builds fires, tells stories, and counts the others'];
  if (x.herd > 0.75) {
    add('Travels in crowds that take a day to pass', 'Is never seen alone, and seems unwell if it is');
  } else if (x.herd < 0.2) {
    add('Lives alone and defends the arrangement', 'Meets others of its kind once a year, briefly');
  }
  if (x.temper > 0.7) {
    add(
      x.diet === 'plants'
        ? 'Eats grass, and will kill to be left to it'
        : 'Attacks first and tastes afterwards',
    );
  } else if (x.temper < 0.12) add('Has never been seen to fight', 'Runs from its own shadow, sensibly');
  if (d.neck > 1.1) add('Eats from the tops of trees');
  if (d.wings && !x.sea) add('Crosses mountains without noticing them', 'Nests where nothing else can climb');
  if (d.shag > 0.6) add('Its coat keeps out a winter that stops rivers');
  if (d.snout > 1.5) add('Uses its nose for everything, including thinking');
  if (d.horn === 'branch') add('The size of its antlers settles most arguments');
  if (d.horn === 'single') add('Everyone agrees that the horn means something');
  if (d.legs === 0 && !x.sea) add('Gave up its legs and has not looked back');
  if (x.wits > 0.7) add('Remembers faces', 'Uses stones as tools when it thinks no one is looking');
  if (x.size > 5) add('The ground knows when it is coming');
  if (x.size < 0.15) add('Ten would fit in a boot');
  if (x.ride) add('Lets itself be ridden, once it has been asked properly');
  else if (x.tame > 0.6) add('Will follow anyone who feeds it');
  if (p) {
    const sis = all.filter(q => q.parent === x.parent && q.id !== x.id && !q.died);
    if (sis.length) add(`Nearest living relative: the ${sis[0].name}`);
  }
  return o.slice(0, 3);
}
