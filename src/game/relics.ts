// What the pages about legendary things need: what they are, who made them, what the words on them say, and their road.
import { C, P, V } from '../sim/core';
import { L as lineLink } from '../sim/bloodline';
import { nearCity } from '../sim/land';
import { masterOf } from '../sim/learning';
import { metalName, metalOf } from '../sim/metals';
import { heldBy, type Keep, type Relic } from '../sim/relics';
import { FORMS, type FormKey } from '../sim/relics/forms';
import { FORCES, read, type Read } from '../sim/relics/runes';
import type { Script } from '../sim/letters';
import type { Culture, World } from '../sim/types';

/** Everything a painter must know to draw it. */
export interface RelicShown {
  id: number;
  form: FormKey;
  metal: number;
  shine: number;
  gem: boolean;
  seed: number;
  colors: number[];
}
export interface RelicCard {
  id: number;
  name: string;
  what: string;
  y: number;
  where: string;
  shown: RelicShown;
}
export interface RelicD extends RelicCard {
  gloss: string;
  maker: string;
  /** The master before, when there was one. */ taught?: string;
  made: string;
  metal: string;
  from: string;
  gem?: string;
  good: number;
  force: number;
  fame: number;
  runes: Read & { does?: string };
  /** The letters it is written in, if its people had any. */ script?: Script;
  people: string;
  told: [number, string][];
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const WHERE: Record<Keep['in'], (w: World, id: number) => string> = {
  realm: (w, id) => `with ${w.pol[id].ruler.name} of ${P(w.pol[id])}`,
  town: (w, id) => `in ${V(w.cities[id])}`,
  line: (w, id) => `in the family of ${lineLink(w.bloods![id - 1])}`,
  lair: (w, id) => {
    const q = (w.lairs ?? []).find(l => l.id === id);
    return q ? `under [[b${q.id}|${q.name}]]` : 'in an empty lair';
  },
  lost: () => 'lost',
};
/** Peoples write with their own letters, or with none. */
const scriptOf = (c: Culture | undefined) => c?.scr;
const shown = (w: World, x: Relic): RelicShown => {
  const m = metalOf(w, x.metal);
  const c = w.cultures[x.cul];
  return {
    id: x.id,
    form: x.form,
    metal: m.color,
    shine: m.shine,
    gem: x.gem !== undefined,
    seed: x.seed,
    colors: [c?.color ?? 0x8a6a4a],
  };
};
const card = (w: World, x: Relic): RelicCard => ({
  id: x.id,
  name: x.name,
  what: `${cap(FORMS[x.form].name)} of ${metalName(w, x.metal)}`,
  y: x.y,
  where: WHERE[x.keep.in](w, x.keep.id),
  shown: shown(w, x),
});
export function relicPage(w: World, id: number): RelicD | null {
  const x = w.relics?.all.find(q => q.id === id);
  if (!x) return null;
  const m = masterOf(w, x.by);
  const of = m?.of ? masterOf(w, m.of) : undefined;
  const r = read(w, x.lang, x.runes);
  const made = w.metals?.made[x.metal - 64];
  const alloy = made?.of ? `, which is ${metalName(w, made.of[0])} and ${metalName(w, made.of[1])}` : '';
  const from = x.metal >= 64 && made?.how === 'fell' ? 'It fell from the sky' : 'It was first won';
  return {
    ...card(w, x),
    gloss: x.gloss,
    maker: m ? `[[m${m.id}|${m.name}]]` : x.maker,
    taught: of ? `[[m${of.id}|${of.name}]]` : undefined,
    made: V(w.cities[x.city]),
    metal: `${metalName(w, x.metal)}${alloy}`,
    from: `${from} near ${nearCity(w, x.from)}`,
    gem: x.gem === undefined ? undefined : `The stone in it comes from near ${nearCity(w, x.gem)}`,
    good: x.good,
    force: x.force,
    fame: x.fame,
    runes: { ...r, does: r.force && x.force > 0.05 ? FORCES[r.force] : undefined },
    script: scriptOf(w.cultures[x.cul]),
    people: C(w.cultures[x.cul]),
    told: x.told,
  };
}
export interface RelicBook {
  all: RelicCard[];
  lost: RelicCard[];
  made: number;
  words: boolean;
}
export function relicBook(w: World): RelicBook | null {
  const H = w.relics;
  if (!H) return null;
  const by = [...H.all].sort((a, b) => b.fame - a.fame || a.id - b.id);
  return {
    all: by.filter(x => x.keep.in !== 'lost').map(x => card(w, x)),
    lost: by.filter(x => x.keep.in === 'lost').map(x => card(w, x)),
    made: H.n,
    words: !!w.m.nat?.mana,
  };
}
const PLACES: Keep['in'][] = ['realm', 'town', 'line', 'lair'];
/** What is kept in one place: ten times the number of the realm, town, family or beast, plus which of these it is. */
export const relicsIn = (w: World, ref: number) =>
  heldBy(w, PLACES[ref % 10], Math.floor(ref / 10))
    .sort((a, b) => b.fame - a.fame || a.id - b.id)
    .map(x => card(w, x));
