// What a realm has to choose from when it wants power, how much of each there is, and what each costs it. A realm takes the
// cheap ones first, and never leans on one thing alone if it can help it. To add a source, add a row, and a colour and a
// name for it in game/energy.ts and ui/Energy.tsx.
import { clamp } from '../dmath';
import { R } from '../kinds';
import { hash } from '../rng';
import { hasMana } from '../nature';
import { num } from '../rules';
import { TK, has } from '../tech';
import type { Polity, World } from '../types';

export const SOURCES = ['wood', 'streams', 'coal', 'oil', 'sun', 'atoms', 'mana', 'waste'] as const;
export type Source = (typeof SOURCES)[number];
/** What was counted in the provinces of a realm. */
export interface Book {
  /** What its people still need after wood and streams. */ need: number;
  /** Need weighed by how clear and warm the sky is, by wind, and by how well things are built. */ sun: number;
  dev: number;
  /** Fields that can be dug, by what is in them. */ mines: Partial<Record<R, number[]>>;
  /** What the hum of the ground could give in a year if somebody asked all of it. */ hum: number;
  /** Provinces that hum enough to be worth a line. */ wells: number[];
}
/** How much heat there is in the heart of matter, 0 to 1. Where the unmaking of things is a word, it is only a word. */
export function matter(w: World): number {
  const k = w.cfg.nature;
  if (k === 'magic' || k === 'fantasy') return 0;
  if (k === 'wild' || k === 'creatures') return [0, 0.5, 1][hash(w.cfg.seed, 4711) % 3];
  return 1;
}
/** Years in which people still think of the last power station that burned. */
const FEAR = 60;
export const fearOf = (w: World, p: Polity) => {
  const c = w.energy?.burned;
  if (!c) return 0;
  return clamp(1 - (w.year - c.y) / FEAR) * (w.own[c.cell] === p.id ? 1 : 0.4);
};
export interface Offer {
  /** The most it can give. */ most: number;
  /** What a unit costs, where coal from a full field is 1. */ price: number;
}
/** How empty the fields of one kind are. The easy half is always dug first, so the rest is dearer. */
const deep = (w: World, cells: number[]) =>
  cells.length ? 1 - cells.reduce((s, i) => s + w.energy!.left[i], 0) / cells.length : 1;
/** Most that one field gives in a year. A field that is half empty gives less, and slower. */
const PUMP: Partial<Record<R, number>> = { [R.Coal]: 4200, [R.Oil]: 5200, [R.Heavy]: 5200 };
export const pumped = (w: World, i: number) =>
  (PUMP[w.res[i] as R] ?? 0) * (0.4 + w.dev[i]) * (0.25 + 0.75 * w.energy!.left[i]);
const dug = (w: World, cells: number[] | undefined, price: number, steeper: number): Offer => ({
  most: (cells ?? []).reduce((s, i) => s + pumped(w, i), 0),
  price: price + steeper * deep(w, cells ?? []),
});
const knows = (p: Polity, t: number) => has(p.k0, p.k1, t);
export const OFFERS: Partial<Record<Source, (w: World, p: Polity, b: Book) => Offer | null>> = {
  coal: (w, p, b) => (knows(p, TK.steam) ? dug(w, b.mines[R.Coal], 1, 2) : null),
  oil: (w, p, b) => (knows(p, TK.electric) ? dug(w, b.mines[R.Oil], 1.1, 1.6) : null),
  // Somebody has to be rid of it anyway. See waste/ways.ts.
  waste: (_, p) => (p.refuse ? { most: p.refuse, price: 0.8 } : null),
  // The sun is free. Catching it is not, and it is not there at night.
  sun: (w, p, b) =>
    knows(p, TK.computers) || (knows(p, TK.electric) && num(w, 'energy.sun') >= 2)
      ? {
          most: b.sun * (knows(p, TK.orbit) ? 1 : 0.55) * num(w, 'energy.sun'),
          price: knows(p, TK.orbit) ? 1.1 : 1.6,
        }
      : null,
  atoms: (w, p, b) => {
    const heat = matter(w) * num(w, 'energy.atoms');
    if (!knows(p, TK.atom)) return null;
    const ore = dug(w, b.mines[R.Heavy], 1.3, 1);
    // A small sun in a bottle needs no ore, and more care than most countries have.
    const bottle = knows(p, TK.fusion) ? b.need * 0.45 * b.dev * num(w, 'energy.atoms') : 0;
    return { most: ore.most * heat + bottle, price: (bottle ? 1.5 : ore.price) + 2.5 * fearOf(w, p) };
  },
  mana: (w, p, b) => {
    if (!b.hum || !w.magic) return null;
    // Where engines are made for it, it is what they run on.
    const made = hasMana(w.cfg.nature) ? 2 : 1;
    const known = Object.values(w.magic.skill[p.cul] ?? {}).reduce((a, v) => Math.max(a, v), 0);
    // First a warm stone by the bed. Then engines, then lines that carry it to where people live.
    const reach = knows(p, TK.computers) ? 1 : knows(p, TK.electric) ? 0.6 : knows(p, TK.steam) ? 0.25 : 0.05;
    return { most: b.hum * made * reach * (0.25 + 0.75 * known), price: 1.25 - 0.6 * known };
  },
};
/** No careful realm wants more than this much of its fire from one place. It will if it must. */
const LEAN = 0.42;
/** What a realm takes of each, the cheap ones first. */
export function choose(w: World, p: Polity, b: Book): Partial<Record<Source, number>> {
  const offers = (Object.keys(OFFERS) as Source[])
    .map(k => ({ k, o: OFFERS[k]!(w, p, b) }))
    .filter((x): x is { k: Source; o: Offer } => !!x.o && x.o.most > 0)
    .sort((x, y) => x.o.price - y.o.price);
  const got: Partial<Record<Source, number>> = {};
  let need = b.need;
  for (const lean of [LEAN, 1]) {
    for (const { k, o } of offers) {
      const x = Math.min(need, o.most - (got[k] ?? 0), Math.max(0, b.need * lean - (got[k] ?? 0)));
      if (x <= 0) continue;
      got[k] = (got[k] ?? 0) + x;
      need -= x;
    }
  }
  return got;
}
