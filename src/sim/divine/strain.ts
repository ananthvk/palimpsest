// Nothing grows without a bound, not even a god. How much one can carry depends on how high it stands and on how well
// the things it is a god of get on with each other. What it holds above that pulls at it for years, and everybody can
// see the signs. If nothing gives, it comes apart into two lesser gods. The authorities and the faithful are divided, and
// what is left over does not go to anybody: it falls to the ground, as bone, as light in the soil, as something awake.
import { addRel, ev, fresh } from '../core';
import { apart } from '../around';
import { clamp } from '../dmath';
import { HEAVEN, befriend, blame, seat } from '../heaven';
import { nearCity } from '../land';
import { godName } from '../language';
import { remains } from '../metals';
import { count, type God, type Pan } from '../pantheon';
import { chance } from '../rng';
import { num } from '../rules';
import type { World } from '../types';
import { ascend } from './ascend';
import { authority, type AuthKey } from './authority';
import { SCALES, pull, type Pole } from './nature';
import { peopleAt, tell, type Told } from './cult';

/** Share of all people that a god of each rank carries without effort. */
const CARRY = [0.14, 0.24, 0.36, 0.5];
/** What a god loses to the world when it comes apart, as a share of its power. */
const LOST = 0.2;
/** What it costs to make a lesser god, in divine points. */
export const RAISE = 8;

/** How badly two authorities sit together: 0 well, 1 not at all. */
export const clash = (a: AuthKey, b: AuthKey) => pull(authority(a).nature, authority(b).nature);
/** The two that get on worst, and how badly. */
export function worst(g: God): { a: AuthKey; b: AuthKey; v: number } | null {
  let out: { a: AuthKey; b: AuthKey; v: number } | null = null;
  const all = g.auth ?? [];
  all.forEach((x, i) =>
    all.slice(i + 1).forEach(y => {
      const v = clash(x.k, y.k);
      if (!out || v > out.v) out = { a: x.k, b: y.k, v };
    }),
  );
  return out;
}
/** What it holds against what it can carry. Above 1 the strain grows, below 1 it eases. The weight of the faithful grows
 *  faster than their number, and a god that has let itself be feared is heavier for a long time. */
export const load = (g: God) => weights(g).reduce((s, x) => s + x.v, 0);
/** What weighs on a god, one thing after another. It can carry 1. */
export function weights(g: God): { v: number; why: string }[] {
  const people = g.share / CARRY[g.rank ?? 0];
  const bad = worst(g);
  const many = Math.max(0, (g.auth?.length ?? 0) - 2);
  return [
    { v: 0.45 * people + 0.17 * people * people, why: 'the number of the faithful' },
    { v: 0.25 * (g.power / HEAVEN.full), why: 'unspent power' },
    {
      v: 0.42 * (bad?.v ?? 0),
      why: bad ? `${authority(bad.a).name} and ${authority(bad.b).name}, which want to be apart` : '',
    },
    { v: 0.14 * many, why: 'more than two things to answer for' },
    { v: 0.13 * (g.dread ?? 0), why: 'the fear of people who remember' },
  ].filter(x => x.v > 0.005);
}
const told = (g: God) => (g.tale ??= []) && (g as { tale: Told[] });
const SIGNS: [number, 1 | 2, (n: string, at: string, g: God) => string[]][] = [
  [
    0.3,
    1,
    (n, at) => [
      `Two people near ${at} pray to ${n} for the same thing in the same hour, and get different answers`,
      `Bells in the temples of ${n} ring a little apart from each other. The one at ${at} has been taken down twice to be looked at`,
    ],
  ],
  [
    0.6,
    2,
    (n, at, g) => {
      const x = worst(g);
      return [
        x && x.v > 0.4
          ? `Statues of ${n} crack from the head down, all in one night. ${n} is a god of ${authority(x.a).name} and of ${authority(x.b).name}, and those two have stopped speaking`
          : `Statues of ${n} crack from the head down, all in one night. The priests at ${at} say that it is the frost. It is summer`,
        `${n} is seen at ${at} and at the other end of the world on the same day, and each of them asks about the other`,
      ];
    },
  ],
  [
    0.85,
    2,
    (n, at) => [
      `The shadow of ${n} at ${at} has two heads now. There are too many prayers in it, and it cannot hold them all`,
      `Prayers to ${n} are answered twice, by two voices, and the second one says to ignore the first. This cannot go on`,
    ],
  ],
];
export function strain(w: World, pan: Pan) {
  const by = num(w, 'godhood.strain');
  for (const g of pan.gods) {
    if (g.fell) continue;
    if (!by) {
      g.strain = 0;
      continue;
    }
    if (g.dread) g.dread = Math.max(0, g.dread - 1 / 45);
    const was = g.strain ?? 0;
    const over = load(g) - 1;
    g.strain = clamp(was + (over > 0 ? 0.026 * Math.min(2, over) * by : 0.05 * over), 0, 1);
    const at = seat(w, pan, g.id);
    for (const [from, weight, says] of SIGNS) {
      if (was >= from || g.strain < from) continue;
      const line = fresh(w, says(g.name, nearCity(w, at), g));
      tell(told(g), w.year, line);
      ev(w, 'god', g.id === pan.you ? 2 : weight, line, at);
    }
    if (g.id !== pan.you && g.strain > 0.62 && ease(w, pan, g)) continue;
    if (g.strain >= 1) comeApart(w, pan, g);
  }
}
/** Some gods notice in time, and put something down. Others let it out on whoever is below. The proud do nothing. */
function ease(w: World, pan: Pan, g: God): boolean {
  const wise = { harvest: 0.03, craft: 0.035, shadow: 0.012, war: 0.004 }[g.temper];
  const cruel = { harvest: 0.004, craft: 0.008, shadow: 0.05, war: 0.06 }[g.temper];
  if (chance(w, cruel)) return !vent(w, pan, g);
  const x = worst(g);
  if (!x || (g.auth?.length ?? 0) < 2 || !chance(w, wise)) return false;
  const k = g.auth![0].k === x.a ? x.b : x.a;
  if (g.share > 0.12 && g.power > RAISE + 4) raiseLesser(w, pan, g, k);
  else letGo(w, pan, g, k);
  return true;
}
// ---- letting it out
/** What it looks like from below, by what the god is most like. */
const VENTS: Record<Pole, string[]> = {
  hot: [
    'At noon every hayrick near TOWN catches fire by itself, and then the roofs do',
    'The wells of TOWN boil. The fish in the pond are found cooked, and so, by the evening, are some of the people',
  ],
  cold: [
    'It snows on the ripe fields near TOWN, and the snow does not melt for a month',
    'The sea of wheat round TOWN is white and stiff one morning in summer. It rings when it is touched, and then it breaks',
  ],
  wet: [
    'The water near TOWN rises on a clear day, without rain, and stays in the houses for a week',
    'It rains on TOWN for sixty days. On the last ones it rains upwards',
  ],
  dry: [
    'Every well near TOWN is dry in the morning, and full of sand by the evening',
    'Leather cracks, doors shrink out of their frames, and nobody near TOWN can weep for those who have died of it',
  ],
  swift: [
    'A wind goes through TOWN that takes the roofs, the carts and the smaller cattle, and puts them down somewhere else',
    'Everything loose in TOWN starts to run downhill, although TOWN is not on one',
  ],
  still: [
    'The ground near TOWN gives one shrug. What was standing is not standing any more',
    'The people of one street in TOWN are found where they stood, grey, and heavier than they were',
  ],
  living: [
    'Everything near TOWN grows for three days and nights, through floors and walls and people who had sat down',
    'The bread in TOWN will not stay baked. It rises in the cupboard, and then in those who ate it',
  ],
  dead: [
    'In one street after another of TOWN people sit down on the step, and do not get up',
    'Nothing that is born near TOWN that spring takes a breath, in the houses or in the stalls',
  ],
  orderly: [
    'For nine days everybody in TOWN does the same thing at the same moment. Nobody eats, because nobody begins',
    'The people of TOWN line up in the fields by height, and cannot say why, and it is the harvest month',
  ],
  wild: [
    'The animals of TOWN turn on their owners, and then the owners turn on each other',
    'Everybody in TOWN forgets for one night what a door is, and whose house is whose, and what a neighbour is for',
  ],
  bright: [
    'There is no night near TOWN for two weeks. Nobody can sleep, and then nobody can see',
    'A light stands over TOWN for an hour. Shadows stay on the walls where people had been',
  ],
  dark: [
    'There are eleven days near TOWN without a morning. People walk into the river, thinking that it is the road',
    'No lamp will burn near TOWN, and no fire. The cold does the rest, and it is not quick',
  ],
};
/** What people say afterwards, the first time and when it is no longer the first. */
const SORRY = [
  'NAME had held it for as long as it could',
  'The priests of NAME say that it was necessary, and do not say for whom',
  'It is said that NAME is sorry. It is not said by anyone who lives there',
  'NAME feels better',
];
const AGAIN = [
  'It is not the first time. People have begun to count, and some have begun to pack',
  'The last one is not forgotten yet, and now NAME has done it again',
  'The temples of NAME are full the next day, and it is not love that fills them',
];
const mostLike = (g: God): Pole => {
  const n = authority(g.auth?.[0]?.k ?? 'sky').nature;
  let best = 0;
  n.forEach((v, i) => {
    if (Math.abs(v) > Math.abs(n[best])) best = i;
  });
  return SCALES[best][n[best] > 0 ? 0 : 1];
};
/** How much strain one calamity lets out. Each one that people still remember makes the next worth less. */
export const relief = (g: God) => 0.45 / (1 + (g.dread ?? 0));
/** Lets the strain out as a calamity, on its own people, since they are the ones who hold it up. They remember. Faith goes
 *  to other gods or to nobody, and what stays is afraid, which weighs more. */
export function vent(w: World, pan: Pan, g: God): string {
  if ((g.strain ?? 0) < 0.2) return 'There is nothing to let out.';
  const at = seat(w, pan, g.id);
  const dread = g.dread ?? 0;
  const pole = mostLike(g);
  const reach = 90 + 60 * dread;
  let dead = 0;
  const elsewhere = w.religions
    .filter(r => r && !r.died && pan.of[r.id] !== g.id)
    .sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
  for (const i of w.m.landCells) {
    if (pan.of[w.rel[i]] !== g.id) continue;
    const near = clamp(1 - apart(w.m, i, at) / reach);
    if (near > 0) {
      const lost = w.pop[i] * (0.05 + 0.13 * near);
      w.pop[i] -= lost;
      dead += lost;
      w.boon[i] = clamp(w.boon[i] * (1 - 0.4 * near), 0.2, 1.8);
      w.unrest[i] = clamp(w.unrest[i] + 0.3 * near);
    }
    // Everybody hears of it. Those with another altar in the village go to that one.
    const other = w.rel2[i] && pan.of[w.rel2[i]] !== g.id ? w.rel2[i] : near > 0.2 ? (elsewhere?.id ?? 0) : 0;
    if (other) addRel(w, i, other, (0.1 + 0.3 * near) * (1 + 0.6 * dread));
  }
  for (const r of w.religions)
    {if (r && pan.of[r.id] === g.id) r.zeal = clamp(r.zeal * (0.93 - 0.05 * Math.min(3, dread)));}
  w.stats.dead += dead;
  g.strain = clamp((g.strain ?? 0) - relief(g));
  g.power *= 0.6;
  g.dread = dread + 1;
  const what = fresh(w, VENTS[pole]);
  const after = fresh(w, dread > 0.6 ? AGAIN : SORRY);
  const line = `${what.replaceAll('TOWN', nearCity(w, at))}. ${after.replaceAll('NAME', g.name)}`;
  tell(told(g), w.year, line);
  ev(w, 'god', 2, line, at);
  count(w);
  return '';
}
/** Puts an authority down. Whoever is fit for it will pick it up. */
export function letGo(w: World, pan: Pan, g: God, k: AuthKey): string {
  if ((g.auth?.length ?? 0) < 2) return 'It is the only thing you are a god of. Without it there is nobody.';
  g.auth = g.auth!.filter(h => h.k !== k);
  (w.divine!.loose ??= []).push({ k, of: g.name, y: w.year });
  g.strain = clamp((g.strain ?? 0) - 0.3);
  const line = `${g.name} puts down ${authority(k).name}, and walks away from it, a good deal lighter`;
  tell(told(g), w.year, line);
  ev(w, 'god', 2, line, seat(w, pan, g.id));
  return '';
}
/** The seat of the second one: where its people are many, and far from the first. */
function otherSeat(w: World, pan: Pan, g: God): number {
  const home = seat(w, pan, g.id);
  let best = -1;
  let most = 0;
  for (const i of w.m.landCells) {
    if (pan.of[w.rel[i]] !== g.id) continue;
    const v = w.pop[i] * Math.min(400, apart(w.m, i, home));
    if (v > most) {
      most = v;
      best = i;
    }
  }
  return best;
}
/** A second god made from a part of the first. `share` of the faithful go with it. */
function born(
  w: World,
  pan: Pan,
  g: God,
  auth: AuthKey[],
  power: number,
  share: number,
  line: string,
): God | null {
  const cell = otherSeat(w, pan, g);
  if (cell < 0) return null;
  const home = seat(w, pan, g.id);
  const mine = w.m.landCells.filter(i => pan.of[w.rel[i]] === g.id);
  const name = godName(w, w.langs, w.cultures[peopleAt(w, cell)].lang);
  const twin = ascend(w, pan, {
    was: 'part',
    what: `a part of ${g.name}`,
    name,
    cell,
    auth,
    tale: [
      { y: g.born ?? 0, s: `It was ${g.name} once, or a part of it, and has the older half of the memories` },
    ],
    power,
    squeeze: true,
    line: line.replaceAll('TWIN', name).replaceAll('TOWN', nearCity(w, cell)),
  });
  if (!twin) return null;
  // The people go to whoever is nearer, until its share is full.
  let left = share * mine.reduce((n, i) => n + w.pop[i], 0);
  const near = (i: number) => apart(w.m, i, cell) - apart(w.m, i, home);
  for (const i of [...mine].sort((a, b) => near(a) - near(b) || a - b)) {
    if (left <= 0) break;
    addRel(w, i, twin.rel, 0.85);
    left -= w.pop[i];
  }
  return twin;
}
/** A god chooses to be less: somebody new looks after one of its cares, and is grateful. */
export function raiseLesser(w: World, pan: Pan, g: God, k: AuthKey): string {
  if ((g.auth?.length ?? 0) < 2) return 'It is the only thing you are a god of.';
  if (g.power < RAISE) return `That costs ${RAISE} divine points. You have ${Math.floor(g.power)}.`;
  const twin = born(
    w,
    pan,
    g,
    [k],
    RAISE * 0.8,
    0.22,
    `${g.name} takes ${authority(k).name} out of itself with two fingers, near TOWN, and sets it down. It stands up. Its name is TWIN`,
  );
  if (!twin) return 'Nobody down there would hear it.';
  g.power -= RAISE;
  g.auth = g.auth!.filter(h => h.k !== k);
  g.strain = clamp((g.strain ?? 0) - 0.55);
  tell(told(g), w.year, `Made ${twin.name} out of a part of itself, and gave it ${authority(k).name}`);
  count(w);
  befriend(w, pan, g.id, twin.id, 80);
  return '';
}
/** Which authorities go with the second one: those that sit badly with the first and strongest. */
function divide(g: God): [AuthKey[], AuthKey[]] {
  const all = (g.auth ?? []).map(h => h.k);
  const [first, ...rest] = all;
  if (!rest.length) return [all, all];
  const off = [...rest]
    .sort((a, b) => clash(first, b) - clash(first, a))
    .slice(0, Math.ceil(rest.length / 2));
  return [all.filter(k => !off.includes(k)), off];
}
export function comeApart(w: World, pan: Pan, g: God) {
  const [keeps, goes] = divide(g);
  const home = seat(w, pan, g.id);
  const lost = g.power * LOST;
  const half = (g.power - lost) / 2;
  const twin = born(
    w,
    pan,
    g,
    goes,
    half,
    0.45,
    `${g.name} comes apart. There is a sound like ice on a lake, from one horizon to the other, and then there are two of them, neither as large, and the second one says near TOWN that its name is TWIN`,
  );
  g.strain = 0.15;
  if (!twin) return;
  g.power = half;
  g.auth = g.auth!.filter(h => keeps.includes(h.k));
  g.rank = Math.max(0, (g.rank ?? 0) - 1);
  twin.rank = Math.max(0, g.rank - 1);
  tell(
    told(g),
    w.year,
    `Held more than it could carry, and came apart. The other half is called ${twin.name}`,
  );
  count(w);
  blame(w, pan, g.id, twin.id, 0.35);
  fallout(w, g, home, lost);
}
/** What belongs to neither half stays below. */
function fallout(w: World, g: God, home: number, lost: number) {
  remains(w, home, g.name);
  const m = w.m;
  const used = w.magic?.spent;
  for (const i of m.landCells) {
    const d = apart(m, i, home);
    if (d > 60) continue;
    if (used) used[i] = clamp(used[i] - 0.05 * lost * (1 - d / 60));
    w.boon[i] = clamp(w.boon[i] * 1.15, 0.2, 1.8);
  }
  // The rest is awake, and does not know whose it is.
  if (w.divine) {
    (w.divine.shards ??= []).push({ y: w.year, cell: home, of: g.name, might: clamp(0.3 + lost / 20) });
  }
}
