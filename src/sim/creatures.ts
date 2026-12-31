// The peoples of a world where nothing looks like you. Some come out of deep time: whatever beast had the wits, with
// whatever body it had, sea and sky included. The rest are not beasts at all: threads under a forest, plants that walk,
// stones that think slowly, clouds of small things that are one person. How they live follows from what they are.
import { PHRASE } from './words/phrases';
import { clamp } from './dmath';
import { chance, gauss, hash, pick, rint, rnd, wpick, type HasRng } from './rng';
import { B } from './kinds';
import { hue, wordsmith, type Beast, type Folk } from './life';
import { NEXT, PLACE, type Past } from './deeptime';
import { habit } from './mindset';
import { RACES, type Look, type Race, type Unit, type Words } from './race';
import { settleTastes, splitOff } from './fantasy';
import type { MapConfig, StaticMap } from './terrain';

const { Tundra, Taiga, Forest, Grass, Steppe, Desert, Savanna, Jungle, Mountain, Marsh, Mediterranean } = {
  Tundra: B.Tundra,
  Taiga: B.Taiga,
  Forest: B.Forest,
  Grass: B.Grass,
  Steppe: B.Steppe,
  Desert: B.Desert,
  Savanna: B.Savanna,
  Jungle: B.Jungle,
  Mountain: B.Mountain,
  Marsh: B.Marsh,
  Mediterranean: B.Mediterranean,
};
const LOOK: Look = {
  form: 'beast',
  skin: [],
  hair: [],
  hide: 'skin',
  ear: 'none',
  snout: 'none',
  horns: '',
  tusk: 0,
  beard: 0,
  wings: '',
  tail: 0,
  crest: 0,
  bulk: 1,
  eye: 2,
  glow: 0,
};
interface Plan {
  form: Look['form'];
  unit: Unit;
  odds: number;
  homes: number[];
  tall: [number, number];
  life: [number, number];
  dens: number;
  might: number;
  learn: number;
  hardy: number;
  barren: number;
  shore: number;
  magic: number;
  eats: string;
  ways: string[];
  words: Words;
  digs?: boolean;
}
/** Thinking things that were never beasts. */
const PLANS: Plan[] = [
  {
    form: 'web',
    unit: 'web',
    odds: 3,
    homes: [Forest, Marsh, Jungle, Taiga],
    tall: [0.5, 2.2],
    life: [2.5, 8],
    dens: 1.2,
    might: 0.86,
    learn: 1.15,
    hardy: 0.4,
    barren: 0.4,
    shore: 1,
    magic: 0.4,
    eats: 'Fallen leaves, fallen trees, fallen neighbours',
    ways: [
      'Hears footsteps three valleys away, and knows whose',
      'Is mostly underground. What you are talking to is its hat',
      'Has never been anywhere. It has been everywhere for a long time',
    ],
    words: {
      young: 'spores',
      one: 'spore',
      elder: 'old threads',
      hands: 'threads',
      greets: 'touches a stranger',
      nest: 'log',
      food: 'leaf rot',
      wedding: 'A knotting of threads',
      siblings: 'Halves of one root',
      deaths: ['dried out', 'was dug up', 'rotted from within', 'went to spore', 'forgot its own far end'],
    },
    digs: true,
  },
  {
    form: 'grove',
    unit: 'grove',
    odds: 3,
    homes: [Forest, Grass, Jungle, Savanna, Mediterranean],
    tall: [1.6, 5],
    life: [3, 9],
    dens: 0.8,
    might: 0.95,
    learn: 0.8,
    hardy: 0.2,
    barren: 0.3,
    shore: 1,
    magic: 0.6,
    eats: 'Sunlight, and rain when it is offered',
    ways: [
      'Walks at noon and roots at dusk. Arguments are left standing overnight',
      'Loses its leaves in autumn, and some of its opinions',
      'Smells of rain when pleased, and of smoke when not',
    ],
    words: {
      young: 'saplings',
      one: 'sapling',
      elder: 'old trunks',
      hands: 'branches',
      greets: 'rustles at a stranger',
      nest: 'seed bed',
      food: 'clean water',
      wedding: 'A royal grafting',
      siblings: 'Shoots of one root',
      deaths: [
        'was struck by lightning',
        'dropped its leaves and did not grow more',
        'was felled',
        'took the blight',
        'burned',
      ],
    },
  },
  {
    form: 'stone',
    unit: 'stone',
    odds: 3,
    homes: [Mountain, Desert, Tundra, Steppe],
    tall: [1.2, 4],
    life: [8, 18],
    dens: 0.42,
    might: 1.1,
    learn: 0.66,
    hardy: 0.95,
    barren: 0.55,
    shore: 0.7,
    magic: 0.7,
    eats: 'Gravel, salt and the heat of the day',
    ways: [
      'Thinks best at noon, when it is warm, and hardly at all in winter',
      'Has been considering your question since your grandparents asked it',
      'Is not slow. It is thorough',
    ],
    words: {
      young: 'pebbles',
      one: 'pebble',
      elder: 'old stones',
      hands: 'edges',
      greets: 'knocks on a stranger',
      nest: 'quarry',
      food: 'good gravel',
      wedding: 'A royal setting side by side',
      siblings: 'Stones of one cliff',
      deaths: [
        'cracked in a frost',
        'wore away',
        'cooled and did not warm again',
        'split along an old fault',
        'stood still, and was found to mean it',
      ],
    },
    digs: true,
  },
  {
    form: 'swarm',
    unit: 'swarm',
    odds: 3,
    homes: [Savanna, Marsh, Jungle, Grass, Desert],
    tall: [1, 2.4],
    life: [0.5, 1.3],
    dens: 1.4,
    might: 0.95,
    learn: 1.2,
    hardy: 0,
    barren: 0.24,
    shore: 1,
    magic: 0.3,
    eats: 'Pollen, dust and whatever sits still',
    ways: [
      'Can be in two places at once, but gets confused',
      'Counts itself every morning. It is usually right',
      'Has no face, and makes one when it wants to be polite',
    ],
    words: {
      young: 'motes',
      one: 'mote',
      hands: 'edges',
      greets: 'hums at a stranger',
      nest: 'comb',
      food: 'pollen',
      wedding: 'A royal mingling',
      siblings: 'Parts of one cloud',
      deaths: [
        'was scattered by a storm',
        'lost count of itself',
        'thinned out until no one was speaking',
        'was caught by an early frost',
      ],
    },
  },
  {
    form: 'jelly',
    unit: 'jelly',
    odds: 2,
    homes: [Marsh, Jungle, Forest, Mountain],
    tall: [0.6, 2.4],
    life: [0.8, 3],
    dens: 1.25,
    might: 0.9,
    learn: 1.15,
    hardy: 0,
    barren: 0.3,
    shore: 1.3,
    magic: 0.4,
    eats: 'Anything it can get around',
    ways: ['Learns by swallowing, and gives most of it back', 'Is the shape of whatever it last talked to'],
    words: {
      young: 'droplets',
      one: 'droplet',
      hands: 'edges',
      greets: 'touches a stranger',
      nest: 'pool',
      food: 'silt',
      wedding: 'A royal mingling',
      siblings: PHRASE.halves,
      deaths: ['dried out', 'was spilled', PHRASE.inItsSleep, PHRASE.froze],
    },
  },
  {
    form: 'tentacle',
    unit: 'school',
    odds: 3,
    homes: [Marsh, Mediterranean, Jungle, Forest, Taiga],
    tall: [1, 4],
    life: [0.6, 2.2],
    dens: 0.95,
    might: 0.95,
    learn: 1.1,
    hardy: 0.3,
    barren: 0.2,
    shore: 1.8,
    magic: 0.4,
    eats: 'Shellfish, crabs and other opened things',
    ways: [
      'Has eight arms, and each has its own view of the matter',
      'Says one thing with its skin and another with its hands',
      'Solves every lock, and leaves the door open',
    ],
    words: {
      young: 'fry',
      one: 'small fry',
      hands: 'arms',
      greets: 'offers a stranger an arm',
      nest: 'rock pool',
      food: 'mussels',
      siblings: 'Egg mates',
      deaths: [
        'faded to white',
        'was stranded by the tide',
        'died guarding the eggs',
        'a long illness',
        'old wounds',
      ],
    },
  },
];
const limbWords = (x: Beast): Words => {
  const d = x.body;
  const hide = d.hide;
  const young = x.sea
    ? 'fry'
    : { feathers: 'chicks', scales: 'hatchlings', plates: 'grubs', fur: 'cubs', skin: 'calves' }[hide];
  const one = x.sea
    ? 'small fry'
    : { feathers: 'chick', scales: 'hatchling', plates: 'grub', fur: 'cub', skin: 'calf' }[hide];
  return {
    young,
    one,
    hands: x.sea ? 'fins' : { hoof: 'hooves', claw: 'claws', paw: 'paws', pad: 'feet', fin: 'fins' }[d.foot],
    greets:
      hide === 'plates'
        ? 'touches feelers'
        : d.snout > 1.4
          ? 'offers a stranger its nose'
          : 'sniffs a stranger',
    nest: x.sea ? 'rock pool' : d.wings ? 'nest' : hide === 'plates' ? 'brood cell' : 'nest',
    food: { plants: 'fodder', meat: 'meat', anything: 'food', drift: 'krill' }[x.diet],
    wedding: 'A joining of two houses',
    siblings: 'Nest mates',
  };
};
const unitOf = (x: Beast): Unit =>
  x.sea
    ? 'school'
    : x.size < 0.3 && x.herd > 0.4
      ? 'hive'
      : x.body.wings
        ? 'flock'
        : x.diet === 'meat'
          ? 'pack'
          : x.herd > 0.45
            ? 'herd'
            : 'person';
const EATS = {
  plants: 'Grass, leaves and bark',
  meat: 'Meat, preferably surprised',
  anything: 'Anything it can catch or dig up',
  drift: 'Whatever the current brings',
};
/** Things worth saying about a thinking body, all read off the body. */
function bodyWays(x: Beast, g: HasRng): string[] {
  const d = x.body;
  const o: string[] = [];
  const say = (...s: string[]) => o.push(pick(g, s));
  if (x.sea) {
    say(
      'Built its first towns where the tide could reach them, and still pays more for a wet cellar',
      'Comes ashore to argue, and goes home to think',
    );
  }
  if (d.wings && !x.sea) {
    say('Draws maps from above, and finds roads a strange idea', 'Settles disputes by altitude');
  }
  if (d.legs >= 6) {
    say(
      `Has ${d.legs} legs, and a word for each`,
      `Stands on ${d.legs - 2} legs and does everything else with two`,
    );
  }
  if (d.legs === 0 && !x.sea) say('Has no legs and no regrets', 'Has no use for stairs');
  if (d.eyes >= 4) say(`Has ${d.eyes} eyes, so nobody has ever slipped it a bad coin`);
  if (x.size < 0.3) {
    say('Would fit in a boot. A whole street of them lives in one', 'Fears rain, and builds accordingly');
  }
  if (x.size > 4) say('Builds no fences, since it would only step on them', 'Has never been told to hurry');
  if (d.neck > 1.1) say('Reads over shoulders, and cannot help it');
  if (d.snout > 1.5) say('Signs treaties with its nose');
  if (d.horns) say('Lowers its head to make a point');
  if (d.shag > 0.6) say('Is shorn in spring, and stays indoors until it grows back');
  if (x.herd > 0.75) say('Does not have a word for alone. It has one for lost');
  if (x.temper > 0.7) say('Bites first, and is sorry in writing');
  else if (x.temper < 0.12) say('Fled from everything for ten million years, and became wise on the way');
  if (!o.length) say('Counts the stars, and gets a different number each time');
  return o.slice(0, 2);
}
function fromBeast(g: HasRng, x: Beast, k: number): Folk {
  const d = x.body;
  const unit = unitOf(x);
  const h = habit(g, unit, [], { flies: d.wings > 0 && !x.sea });
  const size = clamp(x.size, 0.12, 7);
  // Big bodies need more field. Halving the exponent of size keeps giants from vanishing altogether.
  const dens = clamp(
    (1.12 / Math.sqrt(0.5 + size * 0.5)) * (x.diet === 'meat' ? 0.8 : x.diet === 'plants' ? 1.12 : 1),
    0.3,
    1.7,
  );
  const life = clamp(0.45 + Math.sqrt(size) * 0.42 + (1 - x.temper) * 0.3 + gauss(g) * 0.1, 0.45, 2.6);
  const home = x.sea ? pick(g, [Marsh, Mediterranean, Forest, Jungle, Taiga]) : x.biomes[0];
  const nm = x.name.toLowerCase();
  const cold = home === Tundra || home === Taiga || home === B.Ice;
  const race: Race = {
    key: x.sea ? 'sea' : d.wings ? 'wing' : 'beast',
    dens,
    might: h.might * (0.88 + x.temper * 0.3) * (d.wings && !x.sea ? 1.05 : 1),
    guard: h.guard * (d.hide === 'plates' ? 1.1 : 1),
    craft: 0.75 + x.wits * 0.35 + (d.hands ? 0.12 : 0) + gauss(g) * 0.05,
    learn: h.learn * (0.9 + x.herd * 0.25),
    magic: rnd(g) * 0.9 - 0.15,
    hardy: cold || d.shag > 0.5 ? 0.55 : 0.05,
    barren: 0.28,
    shore: x.sea ? 1.85 : 1,
    feud: h.feud,
    order: h.order,
    town: h.town,
    like: [],
    mix: [],
    lean: h.lean,
    mind: h.mind,
    look: { ...LOOK, body: d, skin: [d.c1, d.c2, d.c3], eye: d.eyes },
    words: limbWords(x),
    eats: EATS[x.diet],
  };
  x.folk = k;
  x.tame = 0;
  x.ride = false;
  return {
    name: nm,
    many: nm.endsWith('s') || nm.endsWith('x') ? nm : `${nm}s`,
    beast: x.id,
    skin: [d.c1, d.c2],
    ear: d.ears,
    horn: d.horns ? 1 : 0,
    brow: d.crest,
    eye: d.eyes,
    tall: size,
    life,
    breed: (h.breed * 1.05) / Math.sqrt(life),
    fit: [...new Set([home, ...(x.sea ? [Marsh, Mediterranean] : NEXT[home].filter(q => q > B.Shallows))])],
    tr: [
      (x.temper - 0.4) * 0.35,
      gauss(g) * 0.08,
      (x.herd - 0.5) * 0.25,
      h.order * 0.4 - 0.4,
      (x.wits - 0.6) * 0.25,
      x.sea ? 0.28 : d.wings ? 0.1 : -0.03,
    ],
    digs: h.digs,
    flies: d.wings > 0 && !x.sea,
    swims: x.sea,
    ways: bodyWays(x, g),
    race,
  };
}
function fromPlan(g: HasRng, p: Plan, home: number, name: string): Folk {
  const h = habit(g, p.unit, [], { digs: p.digs });
  const tone = rnd(g);
  const skin =
    p.form === 'stone'
      ? [hue(tone, 0.12, 0.5), hue(tone + 0.05, 0.16, 0.4), hue(tone, 0.08, 0.62)]
      : [hue(tone, 0.45, 0.5), hue(tone + 0.09, 0.5, 0.6), hue(tone + 0.5, 0.4, 0.4)];
  const life = p.life[0] + rnd(g) * (p.life[1] - p.life[0]);
  const race: Race = {
    key: p.form,
    dens: p.dens * (0.85 + rnd(g) * 0.3),
    might: p.might * h.might * (0.94 + rnd(g) * 0.12),
    guard: h.guard,
    craft: 0.85 + rnd(g) * 0.4,
    learn: p.learn * h.learn,
    magic: p.magic * (0.4 + rnd(g) * 1.4),
    hardy: p.hardy,
    barren: p.barren,
    shore: p.shore,
    feud: h.feud,
    order: h.order,
    town: h.town,
    like: [],
    mix: [],
    lean: h.lean,
    mind: h.mind,
    look: {
      ...LOOK,
      form: p.form,
      skin,
      eye: pick(g, [1, 2, 2, 3, 4, 6]),
      glow: p.form === 'web' || p.form === 'jelly' ? 0.35 + rnd(g) * 0.5 : chance(g, 0.3) ? 0.5 : 0,
      bulk: 0.8 + rnd(g) * 0.5,
      crest: rnd(g),
    },
    words: p.words,
    eats: p.eats,
  };
  const nm = name.toLowerCase();
  return {
    name: nm,
    many: nm.endsWith('s') || nm.endsWith('x') ? nm : `${nm}s`,
    beast: -1,
    skin,
    ear: 0,
    horn: 0,
    brow: 0,
    eye: race.look.eye,
    tall: p.tall[0] + rnd(g) * (p.tall[1] - p.tall[0]),
    life,
    breed: (h.breed * 1.05) / Math.sqrt(life),
    fit: [home, ...p.homes.filter(b => b !== home && chance(g, 0.5))],
    tr: Array.from({ length: 6 }, (_, q) => gauss(g) * 0.1 + (q === 5 && p.shore > 1.5 ? 0.25 : 0)),
    digs: h.digs,
    flies: false,
    swims: p.shore > 1.5,
    ways: [pick(g, p.ways)],
    race,
  };
}
/** Chooses who thinks, and tells deep time about it. */
export function creatureFolk(c: MapConfig, m: StaticMap, past: Past): Folk[] {
  const g = { rng: hash(c.seed, 8383) | 0 };
  const word = wordsmith(c.seed + 21);
  const area = new Array(14).fill(0);
  let shore = 0;
  for (const i of m.landCells) {
    area[m.biome[i]]++;
    if (m.coast[i]) shore++;
  }
  const [lo, hi] = RACES.creatures;
  const n = lo + rint(g, hi - lo + 1);
  const fromLife = Math.max(2, Math.round(n * (0.35 + rnd(g) * 0.3)));
  const live = past.beasts.filter(x => !x.died && x.size > 0.02);
  const folk: Folk[] = [];
  // The clever first, but never two alike: one from the sea, one from the air, one of each country.
  const seen = new Set<string>();
  const wits = live
    .map(x => ({ x, s: x.wits + rnd(g) * 0.6 + (x.sea || x.body.wings ? 0.18 : 0) }))
    .sort((a, b) => b.s - a.s || a.x.id - b.x.id);
  for (const { x } of wits) {
    if (folk.length >= fromLife) break;
    const sort = x.sea ? 'sea' : x.body.wings ? 'wing' : `${x.biomes[0]}`;
    if (seen.has(sort) || (!x.sea && area[x.biomes[0]] < 20)) continue;
    seen.add(sort);
    folk.push(fromBeast(g, x, folk.length));
  }
  const plans = PLANS.filter(p => (p.shore > 1.5 ? shore > 60 : p.homes.some(b => area[b] > 30)));
  while (folk.length < n && plans.length) {
    const p = wpick(g, plans, q => q.odds)!;
    plans.splice(plans.indexOf(p), 1);
    const home = wpick(g, p.homes, b => Math.sqrt(area[b])) ?? p.homes[0];
    folk.push(fromPlan(g, p, home, word(g, 2)));
  }
  const firsts = folk.length;
  past.story.push({
    mya: 0,
    s: `${firsts} kinds look up at the same stars: the ${folk
      .map(f => f.many)
      .join(
        ', the ',
      )}. ${firsts - fromLife > 0 ? 'Some of them were never beasts, and deep time has no record of how they began' : 'They have very little else in common'}`,
  });
  // Who may come later: a kind that parted from its own, and the cleverest beast that did not make it this time.
  const of = rint(g, firsts);
  const away = [Tundra, Taiga, Mountain, Desert, Marsh, Jungle, Steppe, Savanna].filter(
    b => area[b] > 40 && !folk[of].fit.includes(b),
  );
  if (away.length) {
    const home = wpick(g, away, b => Math.sqrt(area[b]))!;
    folk.push(splitOff(g, folk[of], of, home, word(g, 1).toLowerCase()));
  }
  const next = wits.find(({ x }) => x.folk === undefined && !x.sea && area[x.biomes[0]] > 20)?.x;
  if (next) {
    const f = fromBeast(g, next, 0);
    next.folk = undefined;
    f.race!.later = { how: 'beast', beast: next.id };
    f.ways = [
      `Lived in ${PLACE[next.biomes[0]]} without a name for sixty million years, and is making up for it`,
      ...f.ways.slice(0, 1),
    ];
    folk.push(f);
  }
  settleTastes(
    g,
    folk,
    folk.map(() => gauss(g) * 0.1),
    folk.map(() => undefined),
  );
  return folk;
}
