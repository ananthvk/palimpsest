// What a people has around it: how warm and wet its country is, what grows and grazes there, what it can dig up and what
// it knows. Clothes, food and houses are all worked out from this one record, so they can only be made of what is there.
import { know } from '../../sim/core';
import { B } from '../../sim/kinds';
import type { Beast, Plant } from '../../sim/life';
import { folkOf } from '../../sim/race';
import { hash } from '../../sim/rng';
import { TECHS, eraOf } from '../../sim/tech';
import type { Culture, World } from '../../sim/types';
import { beastsOf, plantsOf } from '../view';

export interface Lived {
  w: World;
  c: Culture;
  /** The province where most of them live. */ at: number;
  /** Means over all their land, weighted by people. */ warm: number;
  wet: number;
  trees: number;
  graze: number;
  high: number;
  mana: number;
  /** Shares of their people who live by the sea, and by a river. */ coast: number;
  river: number;
  /** Shares by kind of land. */ lands: number[];
  /** What grows and lives in the lands that matter to them, the commonest first. */ plants: Plant[];
  beasts: Beast[];
  goods: Set<number>;
  /** How much of their country something with these homes is found in. */ share: (
    biomes: number[],
  ) => number;
  era: number;
  knows: (key: string) => boolean;
  /** A number that belongs to this people alone. Always the same for the same `k`. */ own: (
    k: number,
  ) => number;
  folk: ReturnType<typeof folkOf>;
}
const TECH_ID = new Map(TECHS.map(t => [t.key, t.id]));

/** Everything about the country of a people, or null if it has none left. */
export function livedIn(w: World, id: number): Lived | null {
  const c = w.cultures[id];
  if (!c) return null;
  const m = w.m;
  const lands = new Array<number>(14).fill(0);
  const found = new Map<number, number>();
  const sum = { n: 0, warm: 0, wet: 0, trees: 0, graze: 0, high: 0, mana: 0, coast: 0, river: 0 };
  let at = c.home;
  let most = -1;
  let cells = 0;
  const visit = (i: number, k: number) => {
    sum.n += k;
    sum.warm += k * (m.temp[i] + w.warm);
    sum.wet += k * m.moist[i];
    sum.trees += k * m.trees[i];
    sum.graze += k * m.graze[i];
    sum.high += k * (m.biome[i] === B.Mountain ? 1 : 0);
    sum.mana += k * (m.mana?.[i] ?? 0);
    sum.coast += k * (m.coast[i] ? 1 : 0);
    sum.river += k * (m.flux[i] > 25 ? 1 : 0);
    lands[m.biome[i]] += k;
    if (w.res[i]) found.set(w.res[i], (found.get(w.res[i]) ?? 0) + 1);
    cells++;
  };
  for (const i of m.landCells) {
    if (w.cul[i] !== id) continue;
    const people = w.pop[i];
    visit(i, 0.05 + people);
    if (people > most) {
      most = people;
      at = i;
    }
  }
  if (!sum.n) visit(c.home, 1);
  const n = sum.n;
  for (let b = 0; b < 14; b++) lands[b] /= n;
  if (sum.coast / n > 0.15) lands[B.Shallows] = sum.coast / n / 2;
  const share = (bs: number[]) => bs.reduce((a, b) => a + (lands[b] > 0.06 ? lands[b] : 0), 0);
  const near = <T extends { biomes: number[]; id: number }>(all: T[]) =>
    all.filter(x => share(x.biomes) > 0.08).sort((a, b) => share(b.biomes) - share(a.biomes) || a.id - b.id);
  return {
    w,
    c,
    at,
    warm: sum.warm / n,
    wet: sum.wet / n,
    trees: sum.trees / n,
    graze: sum.graze / n,
    high: sum.high / n,
    mana: sum.mana / n,
    coast: sum.coast / n,
    river: sum.river / n,
    lands,
    plants: near(plantsOf(w)),
    beasts: near(beastsOf(w).filter(b => !b.died && !b.monster && b.folk === undefined)),
    // One seam at the edge of a great country is a curiosity. It takes more to change how people dress and eat.
    goods: new Set([...found].filter(([, k]) => k > cells * 0.012).map(x => x[0])),
    share,
    era: eraOf(w.k0[at], w.k1[at]),
    knows: key => {
      const t = TECH_ID.get(key);
      return t !== undefined && know(w, at, t);
    },
    own: k => (hash(w.cfg.seed, id * 131 + k, 6611) % 1000) / 1000,
    folk: folkOf(w, id),
  };
}
export const low = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
/** One of a list, by a people's own number. */
export const choose = <T>(l: Lived, k: number, a: T[]): T => a[Math.floor(l.own(k) * a.length)];
