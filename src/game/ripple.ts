import type { StaticMap } from '../sim/terrain';
import { thaw, type Frozen } from '../sim/snapshot';
import { step } from '../sim/step';
import { hash } from '../sim/rng';
import { F, P } from '../sim/core';
import { disk } from '../sim/land';
import type { World } from '../sim/types';
import { perform } from '../sim/pantheon';
import type { Act, PowerKey } from '../sim/powers';
/** What came of a power: the world as it went, set beside worlds that began the same and were left alone. */
export const AFTER = 25;
export const WORLDS_RUN = 8;
export interface Glimpse {
  alive: boolean;
  cells: number;
  end: string;
  owner: number;
  near: number;
  rel: number;
  all: number;
  wars: number;
}
export interface Ripple {
  id: number;
  y: number;
  k: PowerKey;
  c: number;
  pol: number;
  what: string;
  place: string;
  pols: number;
  rels: number;
  /** The deed itself, so it can be done again in other worlds. */ x?: Act;
  without?: Glimpse[];
  with?: Glimpse[];
  now?: Glimpse;
}
export function glimpse(w: World, c: number, pol: number): Glimpse {
  const p = w.pol[pol];
  let near = 0;
  const f = new Map<number, number>();
  disk(w, c, 7, j => {
    near += w.pop[j];
    f.set(w.rel[j], (f.get(w.rel[j]) ?? 0) + w.pop[j]);
  });
  return {
    alive: !!p && !p.died,
    cells: p && !p.died ? p.cells : 0,
    end: p?.end ?? '',
    owner: w.own[c],
    near,
    rel: [...f].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0,
    all: w.stats.pop,
    wars: p ? p.wars : 0,
  };
}
export function shade(f: Frozen, m: StaticMap, r: Ripple, k: number, deed = false): Glimpse {
  const w = thaw(f, m);
  w.rng = hash(w.rng, r.y * 31 + k) | 0;
  if (deed && r.x) {
    perform(w, r.x);
    w.out.length = 0;
  }
  while (w.year < r.y + AFTER) {
    step(w);
    w.out.length = 0;
  }
  return glimpse(w, r.c, r.pol);
}
const mid = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
};
const N = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
/** How often a value from `a` beats one from `b`: 0.5 when the deed makes no difference, near 0 or 1 when it always does. */
const beats = (a: number[], b: number[]) => {
  let n = 0;
  for (const x of a) for (const y of b) n += x > y ? 1 : x === y ? 0.5 : 0;
  return n / (a.length * b.length || 1);
};
const SURE = 0.82;
const MOST = 5;
/** Compares worlds with the deed to worlds without it, and only claims what clearly differs between the two and also happened here. */
export function verdict(w: World, r: Ripple): { s: string; big: boolean } {
  const a = r.without!;
  const b = r.with!;
  const g = r.now!;
  const n = a.length;
  const p = w.pol[r.pol];
  const out: { v: number; s: string }[] = [];
  const of = (k: number) => (k === n ? `all ${N[n]}` : `${N[k]} of ${N[n]}`);
  const there = r.what.includes(r.place) ? 'there' : `around ${r.place}`;
  /** Above 1 when the deed raised this, below 1 when it lowered it, 0 when no one can tell. */
  const moved = (f: (x: Glimpse) => number, least: number) => {
    const A = a.map(f);
    const B = b.map(f);
    const q = beats(B, A);
    const base = mid(A);
    const t = f(g) / Math.max(1, base);
    return (q >= SURE && t > 1 + least) || (q <= 1 - SURE && t < 1 - least) ? t : 0;
  };
  if (p) {
    const live = a.filter(x => x.alive).length;
    const kept = b.filter(x => x.alive).length;
    const nm = r.what.includes(`[[p${p.id}|`) ? 'that realm' : P(p);
    if (live - kept >= MOST) {
      out.push(
        g.alive
          ? {
              v: 4,
              s: `${nm} still stands, against the odds. The same deed ends it in ${of(n - kept)} other worlds`,
            }
          : { v: 6, s: `${nm} is gone. In ${of(live)} worlds where you held back, it still stands` },
      );
    } else if (kept - live >= MOST) {
      out.push(
        g.alive
          ? { v: 6, s: `${nm} still stands. In ${of(n - live)} worlds where you held back, it is gone` }
          : {
              v: 4,
              s: `${nm} is gone all the same. The same deed saves it in ${of(kept)} other worlds, but not in this one`,
            },
      );
    } else if (g.alive) {
      const t = moved(x => x.cells, 0.18);
      if (t) {
        out.push({
          v: 2 + Math.min(3, Math.max(t, 1 / t)),
          s: `${nm} rules ${g.cells} provinces. Without you it would have had about ${Math.round(mid(a.map(x => x.cells)))}`,
        });
      }
    }
  }
  {
    const z = w.religions[g.rel];
    const fresh = g.rel >= r.rels;
    const was = a.filter(x => x.rel === g.rel).length;
    const now = b.filter(x => (fresh ? x.rel >= r.rels : x.rel === g.rel)).length;
    const base = fresh ? a.filter(x => x.rel >= r.rels).length : was;
    if (z && !z.folk && now - base >= MOST) {
      out.push({
        v: 5,
        s: `most people ${there} follow ${F(z)}. ${fresh ? 'Without you that faith would never have been preached' : `In ${of(n - was)} worlds where you held back, they do not`}`,
      });
    }
  }
  {
    const t = moved(x => x.near, 0.08);
    if (t) {
      out.push({
        v: 1 + Math.min(3, Math.max(t, 1 / t)),
        s: `the lands ${there} hold ${Math.round(Math.abs(t - 1) * 100)}% ${t > 1 ? 'more' : 'fewer'} people than they would have without you`,
      });
    }
  }
  {
    const t = moved(x => x.all, 0.04);
    if (t) {
      out.push({
        v: 1.5 + Math.abs(t - 1) * 8,
        s: `the whole world holds ${Math.round(Math.abs(t - 1) * 100)}% ${t < 1 ? 'fewer' : 'more'} people than it would have without you`,
      });
    }
  }
  {
    const o = w.pol[g.owner];
    const was = a.filter(x => x.owner === g.owner).length;
    const now = b.filter(x => x.owner === g.owner).length;
    if (o && g.owner !== r.pol && g.owner < r.pols && now - was >= MOST) {
      out.push({
        v: 2.2,
        s: `${P(o)} rules ${there === 'there' ? 'there' : r.place}. In ${of(n - was)} worlds where you held back, it does not`,
      });
    }
  }
  out.sort((x, y) => y.v - x.v);
  const head = `A generation since ${r.what}`;
  const flat = [
    'and the world is much as it would have been without you',
    'and history went where it was going anyway',
    'and no one living could say what it changed',
    'and the years have closed over it',
  ];
  return out.length
    ? { s: `${head}, ${out[0].s}`, big: true }
    : { s: `${head}, ${flat[r.id % flat.length]}`, big: false };
}
/** @ is the place and % the realm. */
export const WHAT: Partial<Record<PowerKey, string>> = {
  rouse: 'you woke the thing near @',
  unearth: 'you opened the ruins near @',
  bless: 'you blessed the harvest at @',
  drought: 'you withheld the rain from @',
  quake: 'you shook the ground at @',
  volcano: 'you woke the mountain near @',
  meteor: 'you dropped a star on @',
  plague: 'you sent the plague to @',
  heal: 'you healed @',
  inspire: 'you gave a genius to @',
  prophet: 'you sent a prophet to @',
  convert: 'you turned hearts at @',
  shrine: 'you raised a temple near @',
  settle: 'you sent the people of @ wandering',
  calm: 'you calmed @',
  discord: 'you sowed discord at @',
  smite: 'you struck down the ruler of %',
  anoint: 'you anointed the ruler of %',
  madden: 'you sent madness to the ruler of %',
  heir: 'you granted heirs to %',
  marry: 'you arranged a marriage for %',
  hatred: 'you sent % to war',
  holywar: 'you called a holy war on %',
  peace: 'you imposed peace on %',
  gold: 'you rained gold on %',
  revolt: 'you raised a revolt at @',
  schism: 'you split %',
  crown: 'you founded a realm at @',
  grant: 'you redrew the borders of %',
};
