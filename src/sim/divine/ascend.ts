// How something becomes a god: a cult that was believed in enough, a faith whose god finally answers, or a player who
// arrives. Whatever it was before, it keeps its name, its tale and the authorities that fit it.
import { NO } from '../words/answers';
import { THING_KEYS, lineOf, thingOf, type ThingKey } from './things';
import { apart } from '../around';
import { F } from '../core';
import { clamp } from '../dmath';
import { mostGods } from '../fiction/gods';
import { skyOf, touch } from '../heaven';
import { B, R } from '../kinds';
import { nearCity } from '../land';
import { godName } from '../language';
import { hash } from '../rng';
import { HUE, awaken, count, type God, type Pan } from '../pantheon';
import { hooks } from '../hooks';
import type { World } from '../types';
import { authority, titleOf, type AuthKey, here } from './authority';
import { openCults, peopleAt, type Cult, type Told, type Was } from './cult';

const livingGods = (pan: Pan) => pan.gods.filter(g => !g.fell);
const freshHue = (pan: Pan) => {
  const used = new Set(livingGods(pan).map(g => g.color));
  return HUE.find(c => !used.has(c)) ?? HUE[pan.gods.length % HUE.length];
};
export interface Birth {
  was: Was;
  name: string;
  cell: number;
  auth: AuthKey[];
  tale: Told[];
  /** The faith it speaks from, when it speaks from one. */ from?: number;
  power: number;
  line: string;
  what?: string;
  /** Comes in even when the sky is full. */ squeeze?: boolean;
}
/** The moment itself. Everyone within earshot hears it, and the story so far becomes scripture. */
export function ascend(w: World, pan: Pan, b: Birth): God | null {
  if (!b.squeeze && livingGods(pan).length >= mostGods(w)) return null;
  const g = awaken(w, peopleAt(w, b.cell), {
    ear: 0.8,
    name: b.name,
    temper: authority(here(w, b.auth[0])).temper,
    power: b.power,
    mind: !!pan.wise,
    color: freshHue(pan),
    ...(b.from ? { from: b.from } : { at: b.cell }),
    line: b.line,
  });
  g.born = w.year;
  g.was = b.was;
  if (b.what) g.what = b.what;
  g.root = b.cell;
  g.rank = 0;
  g.auth = [...new Set(b.auth.map(k => here(w, k)))].map(k => ({
    k,
    y: w.year,
    how: 'From what it was before',
  }));
  g.tale = [
    ...b.tale,
    { y: w.year, s: `${g.name} spoke, and was answered. From that day it was a ${titleOf(g.auth)}` },
  ];
  touch(w, pan, g.id, 'rise', b.cell);
  const sky = skyOf(w, pan);
  sky.want = Math.max(sky.want, livingGods(pan).length);
  sky.gapY = w.year;
  count(w);
  return g;
}
const RISES: Record<Exclude<Was, ThingKey>, (n: string, at: string) => string> = {
  beast: (n, at) =>
    `${n}, which people near ${at} have feared for longer than anyone remembers, opens its mouth and speaks. It is a god now. It seems as surprised as anyone`,
  mortal: (n, at) =>
    `The grave of ${n} near ${at} is found open and swept. ${n} has been prayed to for so long that somebody has answered`,
  plant: (n, at) =>
    `The oldest plant near ${at} flowers in winter, all at once, and says that its name is ${n}. Bees come from three countries`,
  city: (n, at) =>
    `Lights are seen in the ruins near ${at}. ${n} has been dead for a long time, and has not forgotten one name`,
  woe: (n, at) =>
    `They gave their fear a name at ${at}, and prayed to it, and now ${n} has come to see who was asking`,
  machine: (n, at) =>
    `${n}, near ${at}, answers a question that nobody asked it. By evening there are candles`,
  faith: (n, at) => `They have prayed to ${n} at ${at} for generations. Today ${n} answers`,
  outsider: (n, at) =>
    `Something comes through at ${at}. It was told its name was ${n}, and it has decided to like it`,
  hero: (n, at) =>
    `${n} is seen in ${at} and in the camp and in both places at the same hour, and is not surprised. There is a throne standing empty, and a new voice in the sky`,
  idea: (n, at) =>
    `Nobody was there. They prayed to it anyway at ${at}, for generations, and now somebody is: ${n}, a day old, who has only ever heard what people asked for`,
  echo: (n, at) =>
    `${n} had died, and nobody at ${at} would have it. ${n} opens its eyes, and remembers most of it`,
  part: (n, at) => `There are two of them now, and the one near ${at} is called ${n}`,
  voice: (n, at) => `A voice speaks near ${at}. It says its name is ${n}, and it is listened to`,
};
/** How it is told, on the day. */
function risen(was: Was, name: string, at: string, what = ''): string {
  const t = thingOf(was);
  return t ? lineOf(t.rises, name, at, what) : RISES[was as keyof typeof RISES](name, at);
}
export function fromCult(w: World, pan: Pan, c: Cult): boolean {
  const at = nearCity(w, c.cell);
  const g = ascend(w, pan, {
    was: c.was,
    what: c.what,
    name: c.name,
    cell: c.cell,
    auth: c.auth.slice(0, 2),
    tale: c.tale,
    power: 8 + Math.round(8 * clamp(c.souls / (w.stats.pop * 0.05 + 1))),
    line: risen(c.was, c.name, at, c.what),
  });
  if (!g) return false;
  c.rose = w.year;
  if (c.was === 'idea') (w.divine!.born ??= []).push(c.ref);
  // A ruler who became a god has stopped being a ruler.
  const p = c.was === 'hero' ? w.pol[c.ref] : null;
  if (p && !p.died && p.ruler.name === c.name) hooks.life(w, p, 'became a god');
  return true;
}

// ---- organised faiths
/** What a faith's god is god of: the country it comes from, and what its founders cared about. */
export function faithAuth(w: World, id: number): AuthKey[] {
  const r = w.religions[id];
  const m = w.m;
  const at = r.holy >= 0 ? r.holy : (w.cultures[r.cul]?.home ?? m.landCells[0]);
  const c = w.cultures[w.cul[at]] ?? w.cultures[1];
  const by: [number, AuthKey][] = [
    [r.milit * 1.2, 'war'],
    [r.hier, 'law'],
    [r.toler * 0.8, 'love'],
    [r.zeal * 0.8, 'dream'],
    [m.fert[at] * 1.1, 'harvest'],
    [m.coast[at] ? 0.75 + c.tr[5] * 0.4 : 0, 'sea'],
    [m.flux[at] > 60 ? 0.85 : 0, 'river'],
    [m.biome[at] === B.Mountain ? 0.95 : 0, 'mountain'],
    [m.biome[at] === B.Desert ? 0.9 : 0, 'sand'],
    [m.trees[at] * 0.9, 'forest'],
    [m.temp[at] < 0.35 ? 0.85 : 0, 'frost'],
    [c.tr[4] * 0.85, 'craft'],
    [w.res[at] === R.Gold ? 0.8 : 0, 'hoard'],
    [(m.mana?.[at] ?? 0) * 0.9, 'mana'],
    [0.55, 'sky'],
    [0.5, 'death'],
  ];
  return by
    .map(([v, k], i) => [v + (hash(w.cfg.seed, id * 31 + i, 77) % 100) / 220, k] as [number, AuthKey])
    .sort((x, y) => y[0] - x[0])
    .slice(0, 3)
    .map(x => x[1]);
}
/** The greatest faiths whose god has never answered, from the largest. */
export const silentFaiths = (w: World, pan: Pan, least: number) =>
  w.religions
    .filter(
      r =>
        r && !r.died && !r.folk && !pan.of[r.id] && r.pop > least * (w.stats.pop + 1) && w.year - r.born > 60,
    )
    .sort((a, b) => b.pop - a.pop || a.id - b.id);
export function fromFaith(w: World, pan: Pan, id: number): God | null {
  const r = w.religions[id];
  let at = r.holy >= 0 && w.rel[r.holy] === id ? r.holy : -1;
  if (at < 0) for (const i of w.m.landCells) if (w.rel[i] === id && (at < 0 || w.pop[i] > w.pop[at])) at = i;
  if (at < 0) return null;
  const tale: Told[] = [
    {
      y: r.born,
      s: `${r.how}. They called their faith ${F(r)}, and prayed to ${r.god}, who did not say anything`,
    },
  ];
  return ascend(w, pan, {
    was: 'faith',
    name: r.god,
    cell: at,
    auth: faithAuth(w, id).slice(0, 2),
    tale,
    from: id,
    power: 12,
    line: RISES.faith(r.god, nearCity(w, at)),
  });
}

// ---- the player
export interface Seat {
  /** What an act names it by. */ code: number;
  was: Was;
  name: string;
  cell: number;
  /** Up to four to choose two from. */ auth: AuthKey[];
  tale: Told[];
  /** Divine points it leaves a newborn god with, before authorities are paid for. */ points: number;
  /** Thousands within earshot. */ souls: number;
  from?: number;
  cult?: number;
  what?: string;
}
const KIND: Was[] = [
  'beast',
  'mortal',
  'city',
  'woe',
  'machine',
  'faith',
  'outsider',
  'voice',
  'plant',
  'hero',
  'idea',
  'echo',
  ...THING_KEYS,
];
const code = (was: Was, ref: number) => ref * 64 + KIND.indexOf(was);
/** Everything in the world today that a god could turn out to have been. Read off the world, so it differs every year. */
export function seats(w: World): Seat[] {
  const pan = w.pan;
  if (!pan) return [];
  const out: Seat[] = [];
  const near = (c: number, r: number) => {
    let s = 0;
    for (const i of w.m.landCells) if (apart(w.m, i, c) < r * r) s += w.pop[i];
    return s;
  };
  // The most prayed to, and not two of a kind before everybody else had a turn.
  const nth = new Map<Was, number>();
  const list = [...openCults(w)]
    .sort((a, b) => b.heat - a.heat)
    .map(c => {
      const n = nth.get(c.was) ?? 0;
      nth.set(c.was, n + 1);
      return { c, n };
    })
    .sort((a, b) => a.n - b.n || b.c.heat - a.c.heat)
    .slice(0, 10);
  for (const { c } of list) {
    out.push({
      code: code(c.was, c.id),
      was: c.was,
      what: c.what,
      name: c.name,
      cell: c.cell,
      auth: c.auth,
      tale: c.tale,
      points: 12 + Math.round(c.heat / 12),
      souls: c.souls,
      cult: c.id,
    });
  }
  for (const r of silentFaiths(w, pan, 0.01).slice(0, 4)) {
    out.push({
      code: code('faith', r.id),
      was: 'faith',
      name: r.god,
      cell: r.holy >= 0 ? r.holy : (w.cultures[r.cul]?.home ?? w.m.landCells[0]),
      auth: faithAuth(w, r.id),
      tale: [{ y: r.born, s: r.how }],
      points: 9,
      souls: r.pop,
      from: r.id,
    });
  }
  const peoples = w.cultures
    .filter(c => c && !c.died && c.cells > 6)
    .sort((a, b) => b.pop - a.pop || a.id - b.id)
    .slice(0, 5);
  for (const c of peoples) {
    let at = c.home;
    for (const i of w.m.landCells) {
      if (w.cul[i] === c.id && (w.cul[at] !== c.id || w.pop[i] > w.pop[at])) at = i;
    }
    const auth: AuthKey[] = ['harvest', 'war', 'lore', 'dream'];
    if (w.m.coast[at]) auth[2] = 'sea';
    else if (w.m.flux[at] > 40) auth[0] = 'river';
    out.push({
      code: code('voice', c.id),
      was: 'voice',
      name: '',
      cell: at,
      auth,
      tale: [
        {
          y: w.year,
          s: `Nobody had ever heard it before. The ${c.name} heard it first, near ${nearCity(w, at)}`,
        },
      ],
      points: 15,
      souls: near(at, 8),
    });
  }
  const quiet = w.m.landCells.reduce((a, b) => (w.unrest[b] * w.pop[b] > w.unrest[a] * w.pop[a] ? b : a));
  out.push({
    code: code('outsider', 0),
    was: 'outsider',
    name: '',
    cell: quiet,
    auth: ['void', 'dream', 'sickness', 'freedom'],
    tale: [{ y: w.year, s: 'It is not from here, and does not say where it is from' }],
    points: 14,
    souls: near(quiet, 8),
  });
  for (const s of out) s.auth = [...new Set(s.auth.map(k => here(w, k)))];
  return out;
}
/** The player is born. `a` says as what, `b` which of its authorities, one bit each. */
export function arrive(w: World, pan: Pan, a: number, b: number, name: string): string {
  const now = pan.gods[(pan.you ?? 0) - 1];
  if (now && !now.fell) return 'You are a god already.';
  const s = seats(w).find(x => x.code === a);
  if (!s) return 'That is gone from the world.';
  const auth = s.auth.filter((_, i) => (b >> i) & 1).slice(0, 2);
  if (!auth.length) return 'A god of nothing is not much of a god.';
  const price = auth.reduce((n, k) => n + authority(k).price, 0);
  const nm = name.trim().slice(0, 18) || s.name || godName(w, w.langs, w.cultures[peopleAt(w, s.cell)].lang);
  const tale =
    s.name && nm !== s.name
      ? [...s.tale, { y: w.year, s: `It had been called ${s.name}. It said that its name was ${nm}` }]
      : s.tale;
  const g = ascend(w, pan, {
    was: s.was,
    what: s.what,
    name: nm,
    cell: s.cell,
    auth,
    tale,
    from: s.from,
    squeeze: true,
    power: Math.max(3, s.points - price),
    line: risen(s.was, nm, nearCity(w, s.cell), s.what),
  });
  if (!g) return NO.answer;
  const c = s.cult ? w.divine!.cults.find(x => x.id === s.cult) : null;
  if (c) c.rose = w.year;
  g.player = true;
  pan.you = g.id;
  pan.prayers = [];
  pan.nextPrayer = w.year + 3;
  pan.nextOffer = w.year + 30;
  pan.nextPlot = w.year + 50;
  return '';
}

// ---- the beginning
/** Before the people there was at least one who made things. It sleeps now, and its work is everywhere. */
export interface First {
  name: string;
  made: string;
  cell: number;
  /** Set if somebody robbed it, or woke it. */ robbed?: { y: number; by: number };
}
export function firstPowers(w: World): First[] {
  const m = w.m;
  const n = 1 + (hash(w.cfg.seed, 12, 901) % 3);
  const made = [
    'the ground',
    'the water',
    'the lights in the sky',
    'the wind, and regretted it',
    'the first two animals',
    'death, so that there would be room',
  ];
  const g = { rng: hash(w.cfg.seed, 13, 902) | 0 };
  return Array.from({ length: n }, (_, k) => ({
    name: godName(g, w.langs, w.cultures[1 + (k % Math.max(1, w.cultures.length - 1))].lang),
    made: made[(hash(w.cfg.seed, k, 903) + k) % made.length],
    cell: m.landCells[hash(w.cfg.seed, k, 904) % m.landCells.length],
  }));
}
