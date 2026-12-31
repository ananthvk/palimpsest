// Art. When a town has more than it eats, somebody carves, weaves or paints. What they make it of comes from the country,
// what they show is something that is really there or really happened, and how they show it is the manner of their school.
// Schools rise against their teachers. Pieces are carried off, smashed for their faces, melted for spears, and forgotten.
import { C, P, V, ev, fresh } from '../core';
import { clamp } from '../dmath';
import { R } from '../kinds';
import { personName } from '../language';
import { earthPlants } from '../life';
import { metalName } from '../metals';
import { chance, pick, rnd, wpick } from '../rng';
import { skill } from '../learning';
import { num } from '../rules';
import { eraOf } from '../tech';
import type { City, Culture, World } from '../types';
import { BODIES, LINES, SPACES, freshManner, type Manner } from './manner';
import { MEDIA, can, type Medium, type MediumKey } from './media';

export type Topic =
  'ruler' | 'god' | 'battle' | 'beast' | 'land' | 'town' | 'people' | 'plant' | 'plague' | 'pattern';
export interface School {
  id: number;
  name: string;
  cul: number;
  y: number;
  city: number;
  master: string;
  manner: Manner;
  /** The school it broke away from, and over what. */ from?: number;
  over?: string;
  died?: number;
  pieces: number;
}
export interface Piece {
  id: number;
  title: string;
  by: string;
  school: number;
  y: number;
  /** Where it was made, and where it is. */ made: number;
  city: number;
  medium: MediumKey;
  /** The metal of a cast statue. */ metal?: number;
  topic: Topic;
  /** Whom or what it shows: a realm, faith, war, beast or plant. */ of: number;
  /** Who sat for it, as they were: their people, sex, place in the line, the realm's colours, and the people of the enemy. */ as?: {
    cul: number;
    fem?: boolean;
    nth?: number;
    colors: number[];
    foe?: number;
  };
  seed: number;
  /** 0 to 1. */ fame: number;
  gone?: number;
  /** What happened to it, with years. */ fate: [number, string][];
}
export interface Canon {
  schools: School[];
  pieces: Piece[];
  /** Pieces ever made. */ n: number;
}
const KEEP = 260;
export const begin = (w: World): Canon => (w.canon ??= { schools: [], pieces: [], n: 0 });
export const schoolOf = (w: World, id: number) => w.canon!.schools[id - 1];
const EARTH_PLANTS = () => earthPlants();
const plantsHere = (w: World, i: number) =>
  (w.m.nat?.plants ?? EARTH_PLANTS()).filter(p => p.biomes.includes(w.m.biome[i]));
const faceless = (w: World, i: number) => !!w.religions[w.rel[i]]?.teach?.includes('noimage');

/** Colours that can be had here: earth, soot and chalk everywhere, the rest from ores and flowers. */
function hues(w: World, i: number): number[] {
  const o = [0xe9dfc4, 0x3a302a, 0xa8553a, 0xd0a24a];
  const near = new Set<number>();
  for (let d = 0; d < 8; d++) near.add(w.res[Math.max(0, w.m.nb[i * 8 + d])]);
  near.add(w.res[i]);
  if (near.has(R.Copper)) o.push(0x3f8f7a);
  if (near.has(R.Dyes)) o.push(0x7a2f6a);
  if (near.has(R.Gold)) o.push(0xe0b040);
  if (near.has(R.Gems)) o.push(0x2f5f9a);
  for (const p of plantsHere(w, i).slice(0, 5)) if (p.bloom) o.push(p.bloom);
  for (const p of plantsHere(w, i).slice(0, 2)) o.push(p.leaf);
  const back = pick(w, [0xe9dfc4, 0xdcc59a, 0xc99a6a, 0x2c3a4a, 0x7a3a2c]);
  const rest = o.filter(x => x !== back);
  const out = [back];
  while (out.length < 6 && rest.length) out.push(rest.splice(Math.floor(rnd(w) * rest.length), 1)[0]);
  return out;
}
const rich = (c: City) => clamp((c.trade / (4 + c.pop * 0.06)) * 0.7 + c.pop / 400);

function found(w: World, c: City, cul: Culture, old: School | null): School {
  const K = begin(w);
  const i = c.cell;
  const era = eraOf(w.k0[i], w.k1[i]);
  const master = personName(w, w.langs, cul.lang, chance(w, 0.45));
  let manner: Manner;
  let over: string | undefined;
  if (old) {
    manner = { ...old.manner };
    const next = freshManner(w, hues(w, i), faceless(w, i), era);
    const part = pick(w, ['line', 'body', 'space'] as const);
    if (next[part] === manner[part] && part !== 'body') {
      next.line = pick(w, ['hard', 'soft', 'dots', 'blocks', 'brush'] as const);
    }
    const was =
      part === 'line' ? LINES[manner.line] : part === 'body' ? BODIES[manner.body] : SPACES[manner.space];
    manner = { ...manner, [part]: next[part], hues: chance(w, 0.5) ? next.hues : manner.hues };
    if (faceless(w, i)) manner.body = 'none';
    else if (manner.body === 'none') manner.body = 'stiff';
    over = part === 'body' && old.manner.body === 'none' ? 'the ban on faces' : was;
  } else manner = freshManner(w, hues(w, i), faceless(w, i), era);
  const s: School = {
    id: K.schools.length + 1,
    name: old ? `the school of ${master}` : `the ${cul.adj} manner`,
    cul: cul.id,
    y: w.year,
    city: c.id,
    master,
    manner,
    from: old?.id,
    over,
    pieces: 0,
  };
  K.schools.push(s);
  cul.school = s.id;
  if (old) {
    old.died ??= w.cultures.some(q => q && !q.died && q.school === old.id) ? undefined : w.year;
    ev(
      w,
      'culture',
      c.pop > 50 && chance(w, 0.3) ? 1 : 0,
      `${master} of ${V(c)} is tired of the old rule, “${over}”, and says so in public. The younger painters of the ${C(cul)} follow. The older ones have commissions`,
      i,
    );
  }
  return s;
}
interface Theme {
  topic: Topic;
  of: number;
  title: string;
  weight: number;
}
/** What there is to show here, this year. All of it is true, or at least believed. */
function themes(w: World, c: City): Theme[] {
  const i = c.cell;
  const o: Theme[] = [];
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const add = (topic: Topic, of: number, title: string, weight: number) =>
    o.push({ topic, of, title, weight });
  const veil = faceless(w, i);
  if (p && !veil && p.ruler.beast === undefined) {
    const r = p.ruler;
    const w2 = p.cap === i ? 1.4 : 0.5;
    add(
      'ruler',
      p.id,
      pick(w, [r.name, `${r.name} at the age of ${w.year - r.born}`, `${r.name}, standing`]),
      w2 * (0.5 + p.legit * 0.6),
    );
    if (r.won > 0) add('ruler', p.id, `${r.name}, who won`, w2 * 0.8);
  }
  const rel = w.religions[w.rel[i]];
  if (rel) {
    add(
      'god',
      rel.id,
      veil
        ? `The name of ${rel.god}`
        : pick(w, [
            rel.god,
            `${rel.god}, listening`,
            `${rel.god} giving the law`,
            `${rel.god} before the first morning`,
          ]),
      0.6 + rel.zeal,
    );
  }
  for (const x of w.wars.slice(-30)) {
    if (!x?.to || w.year - x.to > 12 || !p) continue;
    if (x.a.includes(p.id) || x.d.includes(p.id)) {
      const loud = clamp(x.dead / 400);
      add(
        'battle',
        x.id,
        pick(w, [
          `The ${x.name}`,
          `The last day of the ${x.name}`,
          `Those who did not come back from the ${x.name}`,
        ]),
        0.4 + loud,
      );
    }
  }
  if (w.plag[i] > 0) {
    add(
      'plague',
      w.rel[i],
      pick(w, ['The empty street', 'Death and the baker', `The bad year in ${c.name}`]),
      1,
    );
  }
  add(
    'town',
    c.id,
    pick(w, [`${c.name} in the evening`, `A view of ${c.name}`, `${c.name} from the road`]),
    0.35,
  );
  add(
    'land',
    w.m.biome[i],
    pick(w, [
      'Rain is coming',
      'The field behind the house',
      'First snow, or the hope of it',
      'Morning, with birds',
      'The road home',
    ]),
    0.45,
  );
  const mine = c.known.slice(-3);
  for (const k of mine) if (w.year - k.y < 40 && !veil) add('people', c.id, `${k.name}, ${k.what}`, 0.6);
  add(
    'people',
    c.id,
    veil
      ? 'Six empty chairs'
      : pick(w, [
          'Three bakers',
          'A wedding',
          'The card players',
          'Woman reading a letter',
          'Children who should be asleep',
          'A man who has just sat down',
          'The tax collector',
          'Two old friends, not talking',
        ]),
    0.6,
  );
  const plants = plantsHere(w, i);
  if (plants.length) {
    const x = pick(w, plants);
    add('plant', x.id, pick(w, [x.name, `${x.name} in a bowl`, `Study of ${x.name.toLowerCase()}`]), 0.35);
  }
  for (const b of w.m.nat?.beasts ?? []) {
    if (!b.died && b.biomes.includes(w.m.biome[i]) && b.folk === undefined && chance(w, 0.2)) {
      add(
        'beast',
        b.id,
        pick(w, [b.name, `Hunting the ${b.name}`, `The ${b.name} at rest`]),
        b.monster ? 0.9 : 0.3,
      );
    }
  }
  add(
    'pattern',
    0,
    pick(w, ['Untitled', 'Knots', 'For the floor of a rich house', 'Number nine']),
    veil ? 1.6 : 0.2,
  );
  return o;
}
/** Writes down who was in front of the painter, since rulers change and realms fall. */
function sat(w: World, t: Theme, i: number): Piece['as'] {
  if (t.topic === 'ruler') {
    const p = w.pol[t.of];
    return { cul: p.cul, fem: p.ruler.fem, nth: p.reigns.length, colors: [p.color] };
  }
  if (t.topic !== 'battle') return undefined;
  const x = w.wars[t.of];
  const ours = x.a.includes(w.own[i]) ? x.a : x.d;
  const foe = w.pol[(ours === x.a ? x.d : x.a)[0]];
  const us = w.pol[w.own[i]];
  return { cul: us.cul, colors: [us.color, foe.color], foe: foe.cul };
}
/** How the news of a great piece travels. */
const NEWS = [
  'people walk for days to stand in front of it',
  'nobody who has seen it agrees with anybody else about it',
  'the price is not discussed',
  'three rivals give up, and one moves in next door to watch',
  'it is said to be better in the morning',
  'people lower their voices near it, without being asked',
];
function make(w: World, c: City) {
  const K = begin(w);
  const i = c.cell;
  const cul = w.cultures[w.cul[i]];
  const s = cul.school ? schoolOf(w, cul.school) : found(w, c, cul, null);
  const keys = (Object.keys(MEDIA) as MediumKey[]).filter(k => can(w, i, k));
  const era = eraOf(w.k0[i], w.k1[i]);
  const key = wpick(w, keys, k => {
    const m: Medium = MEDIA[k];
    // The poorest kinds of art are only made where nothing better is known.
    return m.here(w, i) * (era > 3 && m.worth < 0.35 ? 0.12 : 1) * (0.3 + m.worth);
  });
  if (!key) return;
  const m: Medium = MEDIA[key];
  let all = themes(w, c);
  // Nobody casts a view of the evening.
  if (m.surface === 'statue') all = all.filter(t => ['ruler', 'god', 'people', 'beast'].includes(t.topic));
  const t = wpick(w, all, x => x.weight);
  if (!t) return;
  const g = rnd(w);
  const fame = clamp(
    g * g * g * 0.8 + 0.25 * rich(c) * m.worth + 0.1 * cul.tr[4] + 0.2 * skill(w, cul.id, 'painter'),
  );
  const by = personName(w, w.langs, cul.lang, chance(w, 0.45));
  const own = chance(w, 0.4) && w.year - s.y < 45 ? s.master : by;
  const x: Piece = {
    id: ++K.n,
    title: t.title,
    by: own,
    school: s.id,
    y: w.year,
    made: c.id,
    city: c.id,
    medium: key,
    metal: m.stuff === 'metal' ? cul.metal?.best.statue : undefined,
    topic: t.topic,
    of: t.of,
    as: sat(w, t, i),
    seed: Math.floor(rnd(w) * 1e6),
    fame,
    fate: [],
  };
  K.pieces.push(x);
  s.pieces++;
  c.trade *= 1 - 0.03 * m.worth;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  if (p && t.topic === 'ruler') p.legit = clamp(p.legit + 0.012 * m.worth);
  if (fame > 0.7) {
    ev(
      w,
      'culture',
      fame > 0.9 ? 1 : 0,
      `${own} of ${V(c)} finishes ${m.name}. It is called “[[a${x.id}|${t.title}]]”, and ${pick(w, NEWS)}`,
      i,
    );
  }
}
const what = (x: Piece) => `“[[a${x.id}|${x.title}]]” by ${x.by}`;
const end = (w: World, x: Piece, how: string) => {
  x.gone = w.year;
  x.fate.push([w.year, how]);
};
/** What the year did to one piece. */
function wear(w: World, x: Piece) {
  const c = w.cities[x.city];
  const i = c.cell;
  const m: Medium = MEDIA[x.medium];
  const loud = (k = 0.8) => (x.fame > k ? 1 : 0);
  if (m.lasts < 3) return end(w, x, 'the wind took it, as intended');
  if (c.dead) return chance(w, 0.04) ? end(w, x, `lost with ${c.name}`) : undefined;
  if (w.year - x.y > m.lasts * (0.6 + (x.seed % 90) / 100) && chance(w, 0.02)) {
    return end(w, x, 'time had it');
  }
  const s = c.scars?.[c.scars.length - 1];
  const hit = s && s[0] === w.year ? s[1] : 0;
  const o = w.own[i];
  if (
    hit &&
    /took|burned the city/.test(s![2]) &&
    m.moves &&
    o &&
    w.pol[o].cap !== i &&
    w.city[w.pol[o].cap]
  ) {
    const to = w.cities[w.city[w.pol[o].cap]];
    if (to.id !== c.id && chance(w, 0.25 + x.fame * 0.6)) {
      x.city = to.id;
      const home = w.cities[x.made] === to;
      x.fate.push([w.year, home ? `brought home to ${to.name}` : `carried off to ${to.name}`]);
      if (x.fame > 0.45) {
        ev(
          w,
          'war',
          loud(),
          home
            ? fresh(w, [
                `${P(w.pol[o])} brings ${what(x)} home to ${V(to)}. It is put up a little higher than before`,
                `After a long time abroad ${what(x)} is back in ${V(to)}. Somebody has kept the old nail`,
                `${V(to)} has ${what(x)} again. ${P(w.pol[o])} calls it justice, and charges for entry`,
              ])
            : fresh(w, [
                `The soldiers of ${P(w.pol[o])} carry ${what(x)} from ${V(c)} to ${V(to)}. The place where it was stays empty`,
                `${what(x)} leaves ${V(c)} in a crate, under straw. ${P(w.pol[o])} has made room for it in ${V(to)}`,
                `An officer of ${P(w.pol[o])} signs a receipt for ${what(x)}, and takes it from ${V(c)} to ${V(to)}. ${V(c)} still has the receipt`,
                `${P(w.pol[o])} says that ${what(x)} will be safer in ${V(to)}. ${V(c)} had not known that it was in danger`,
                `In ${V(to)} people queue to see ${what(x)}. A sign says where it is from, ${V(c)}, and not how it came`,
                `${what(x)} is taken from ${V(c)} to ${V(to)} by ${P(w.pol[o])}. A painter in ${V(c)} makes a copy, from memory and in anger`,
              ]),
          to.cell,
        );
      }
      return;
    }
  }
  if (hit > 0.3 && chance(w, hit * (m.surface === 'statue' ? 0.25 : 0.6))) {
    return end(w, x, `destroyed in ${c.name} ${s![2]}`);
  }
  if (
    faceless(w, i) &&
    ['ruler', 'god', 'people', 'beast'].includes(x.topic) &&
    schoolOf(w, x.school).manner.body !== 'none'
  ) {
    const r = w.religions[w.rel[i]];
    if (chance(w, 0.05 * r.zeal)) {
      if (x.fame > 0.4) {
        ev(
          w,
          'faith',
          loud(),
          `The faithful of [[r${r.id}|${r.name}]] smash the face of ${what(x)} in ${V(c)}. The hands are left, and look surprised`,
          i,
        );
      }
      return end(w, x, `its face smashed by the faithful of ${r.name}`);
    }
  }
  const p = o ? w.pol[o] : null;
  if (x.metal && p && p.wars && p.gold < 0 && chance(w, 0.05)) {
    if (x.fame > 0.4) {
      ev(
        w,
        'war',
        loud(),
        `${P(p)} is out of money and melts ${what(x)} into spear heads. There is enough of it for ninety`,
        i,
      );
    }
    return end(w, x, `melted into ${metalName(w, x.metal)} for spear heads`);
  }
}
export function art(w: World) {
  const K = begin(w);
  for (const c of w.cities) {
    if (!c || c.dead || c.pop < 2 || !w.m.land[c.cell]) continue;
    const cul = w.cultures[w.cul[c.cell]];
    if (!cul) continue;
    if (chance(w, 0.011 * num(w, 'art.muse') * (0.25 + rich(c)) * (0.5 + cul.tr[4]))) make(w, c);
  }
  for (const x of K.pieces) if (!x.gone) wear(w, x);
  if (w.year % 5 === 0) schools(w);
  if (K.pieces.length > KEEP * 1.3) {
    // Museums are honest about it: most of what was made is not in them.
    const by = (x: Piece) => x.fame + (x.gone ? 0 : 0.12) + (w.year - x.y < 60 ? 0.5 : 0);
    K.pieces = [...K.pieces]
      .sort((a, b) => by(b) - by(a) || a.id - b.id)
      .slice(0, KEEP)
      .sort((a, b) => a.id - b.id);
  }
}
function schools(w: World) {
  for (const cul of w.cultures) {
    if (!cul || cul.died || !cul.school || cul.cells < 4) continue;
    const s = schoolOf(w, cul.school);
    const age = w.year - s.y;
    const stale = clamp((age - 60) / 400);
    if (s.pieces < 3 || !chance(w, 0.06 * stale * num(w, 'art.revolt') * (0.4 + cul.tr[2] + cul.tr[4]))) {
      continue;
    }
    const home = w.cities
      .filter(c => c && !c.dead && w.cul[c.cell] === cul.id)
      .sort((a, b) => b.pop - a.pop || a.id - b.id);
    if (!home.length) continue;
    // Either somebody at home has had enough, or somebody has been abroad.
    const abroad = w.routes
      .filter(r => home.slice(0, 5).some(c => c.id === r.a || c.id === r.b))
      .map(r => w.cultures[w.cul[w.cities[home.some(c => c.id === r.a) ? r.b : r.a].cell]])
      .find(c => c && c.id !== cul.id && c.school && c.school !== cul.school);
    if (abroad && chance(w, 0.4)) {
      const t = schoolOf(w, abroad.school!);
      cul.school = t.id;
      delete t.died;
      ev(
        w,
        'culture',
        0,
        `Everyone among the ${C(cul)} who can hold a brush now works after ${t.name}, which came from the ${C(abroad)}. Their grandmothers call it unfinished`,
        home[0].cell,
      );
    } else found(w, pick(w, home.slice(0, 4)), cul, s);
  }
  for (const s of w.canon!.schools) {
    if (!s.died && !w.cultures.some(c => c && !c.died && c.school === s.id)) s.died = w.year;
  }
}
