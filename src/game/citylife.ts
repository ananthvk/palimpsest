// What the people in the streets of a city plan need to know: what year by year was true there. Everything is read off
// the world and its town records (sim/annals.ts), so a cart in year 600 is a cart that year 600 had.
import { livingPeoples } from './living';
import { isReal } from '../sim/real';
import type { NatureKind } from '../sim/nature';
import { holder, know, the } from '../sim/core';
import { disk } from '../sim/land';
import { CONCEPTS, cap, personName, wordFor, type Concept } from '../sim/language';
import { hash } from '../sim/rng';
import { TECHS, eraOf, has } from '../sim/tech';
import { RESOURCES as RES } from '../sim/kinds';
import { title } from '../sim/realm';
import { local } from '../sim/nature';
import type { Plant } from '../sim/life';
import type { City, World } from '../sim/types';
import { lore, type Tale } from './citylore';
import type { PlanIn } from './plan';
import { beastsOf, planIn, plantsOf } from './view';

export type Span = [from: number, to: number];
export interface CityLife {
  id: number;
  year: number;
  name: string;
  gloss: string;
  pop: number;
  nature: '' | NatureKind;
  biome: number;
  /** Tools known today, and the first year each was known. */ now: string[];
  since: Record<string, number>;
  /** What this world calls them. */ called: Record<string, string>;
  era: number;
  siege: boolean;
  /** 0 poor, 1 rich. */ rich: number;
  ruler: string;
  owners: { y: number; name: string }[];
  faiths: { y: number; name: string; god: string; color: number; folk: boolean }[];
  seat: Span[];
  sick: Span[];
  wars: { from: number; to: number; name: string; foes: string }[];
  /** Goods that lie within a day's walk, and of those the ones worth a cart. */ goods: string[];
  plants: Pick<Plant, 'name' | 'form' | 'leaf' | 'bloom' | 'fruit' | 'height' | 'use'>[];
  mount: string;
  herd: string;
  pet: string;
  skins: number[];
  stone: number;
  words: Record<string, string>;
  /** The Earth with its real names: nothing here gets a made-up name in a real tongue. */ real: boolean;
  /** What each concept means here: on other worlds a wolf is something else. */ means: Record<
    string,
    string
  >;
  people: string[];
}
export interface CityNow {
  plan: PlanIn;
  life: CityLife;
  tales: Tale[];
}
/** Pairs of numbers from the records, as spans. */
const spans = (l: number[] = []): Span[] => {
  const o: Span[] = [];
  for (let i = 0; i < l.length; i += 2) o.push([l[i], l[i + 1]]);
  return o;
};
const low = (s: string) => s.toLowerCase();

export function cityLife(w: World, c: City): CityLife {
  const i = c.cell;
  const a = c.annals;
  const nat = w.m.nat;
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  const known = TECHS.filter(t => !t.off && know(w, i, t.id));
  const since: Record<string, number> = {};
  for (const [y, t] of spans(a?.tech)) if (TECHS[t]) since[TECHS[t].key] ??= y;
  const wars: CityLife['wars'] = [];
  const l = a?.war ?? [];
  for (let k = 0; k < l.length; k += 3) {
    const x = w.wars[l[k + 2]];
    if (!x) continue;
    const mine = spans(a?.own).filter(o => o[0] <= l[k + 1]);
    const me = mine.length ? mine[mine.length - 1][1] : 0;
    const foes = (x.a.includes(me) ? x.d : x.a).filter(q => q !== me).map(q => w.pol[q]?.name);
    wars.push({
      from: l[k],
      to: l[k + 1],
      name: x.name,
      foes: foes.filter(Boolean).slice(0, 2).join(' and '),
    });
  }
  let foes = 0;
  const goods = new Set<number>();
  disk(w, i, 5, j => {
    if (w.res[j]) goods.add(w.res[j]);
    if (p && w.own[j] === p.id && holder(w, j) !== p.id) foes++;
  });
  const biome = w.m.biome[i];
  const beasts = beastsOf(w).filter(b => !b.died && !b.sea && !b.monster && b.folk === undefined);
  const best = (f: (b: (typeof beasts)[0]) => number) =>
    beasts.reduce<(typeof beasts)[0] | null>((x, b) => (f(b) > (x ? f(x) : 0.01) ? b : x), null);
  const here = (b: (typeof beasts)[0]) => (b.biomes.includes(biome) ? 1 : 0.3);
  const mount = nat ? nat.mount : best(b => (b.ride ? 1 : 0));
  const herd = best(b => (b === mount || b.size > 2.6 || b.size < 0.4 ? 0 : b.tame * b.herd * here(b)));
  const pet = best(b =>
    b === mount || b === herd || b.size > 1.6 || b.size < 0.3
      ? 0
      : b.tame * b.wits * b.wits * (b.diet === 'meat' ? 2 : 1) * here(b),
  );
  const g = { rng: hash(w.cfg.seed, c.id, 505) | 0 };
  const kind = w.cultures[w.cul[i]]?.kind ?? 0;
  const lang = c.lang;
  const words: Record<string, string> = {};
  const means: Record<string, string> = {};
  for (const q of CONCEPTS) {
    words[q] = cap(wordFor(w.langs, lang, q as Concept));
    means[q] = local(w.m, q);
  }
  const grows = plantsOf(w).filter(x => x.biomes.includes(biome));
  return {
    id: c.id,
    year: c.dead || w.year,
    name: c.name,
    gloss: c.gloss,
    pop: c.pop,
    nature: w.cfg.nature ?? '',
    real: isReal(w),
    biome,
    now: c.dead
      ? TECHS.filter(t => !t.off && has(c.k0 ?? 0, c.k1 ?? 0, t.id)).map(t => t.key)
      : known.map(t => t.key),
    since,
    called: Object.fromEntries(TECHS.map(t => [t.key, low(t.name)])),
    era: eraOf(w.k0[i], w.k1[i]),
    siege: foes > 2,
    rich: Math.min(1, w.dev[i] * 0.7 + Math.min(0.5, c.trade * 0.04)),
    ruler: p ? `${title(p.gov, p.ruler.fem)} ${p.ruler.name}` : '',
    owners: spans(a?.own).map(([y, o]) => ({ y, name: o ? the(w.pol[o].name) : '' })),
    faiths: spans(a?.rel).map(([y, r]) => {
      const f = w.religions[r];
      return { y, name: f?.name ?? '', god: f?.god ?? '', color: f?.color ?? 0, folk: !!f?.folk };
    }),
    seat: spans(a?.seat),
    sick: spans(a?.sick),
    wars: wars.slice(-40),
    goods: [...goods].map(r => low(nat?.goods[r] ?? RES[r])).slice(0, 5),
    plants: grows.map(({ name, form, leaf, bloom, fruit, height, use }) => ({
      name: low(name),
      form,
      leaf,
      bloom,
      fruit,
      height,
      use,
    })),
    mount: low(mount?.name ?? ''),
    herd: low(herd?.name ?? ''),
    pet: low(pet?.name ?? ''),
    skins: nat?.folk[kind]?.skin ?? [0xf0cfae, 0xd9a878, 0xa9744a, 0x6b452c],
    stone: nat?.matter.find(q => q.kind === 'stone')?.color ?? 0xb9b3a0,
    words,
    means,
    people: Array.from({ length: 48 }, (_, k) => personName(g, w.langs, lang, k % 2 === 0)),
  };
}
/** One answer for the city window, asked again every year while time runs. */
export function cityNow(w: World, ref: number): CityNow | null {
  const c = w.cities[ref];
  if (!c) return null;
  // Tales are made up about the people who live there, so a town with a real name tells none.
  return { plan: planIn(w, c), life: cityLife(w, c), tales: livingPeoples(w) ? [] : lore(w, c) };
}
