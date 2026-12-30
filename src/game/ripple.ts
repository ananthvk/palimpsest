import type { StaticMap } from '../sim/terrain';
import { thaw, type Frozen } from '../sim/snapshot';
import { step } from '../sim/step';
import { hash } from '../sim/rng';
import { F, P } from '../sim/core';
import { disk } from '../sim/land';
import type { World } from '../sim/types';
import type { PowerKey } from '../sim/powers';
/** What came of a power: the world as it went, set beside worlds that began the same and were left alone. */
export const AFTER = 50, WORLDS_RUN = 8;
export interface Glimpse { alive: boolean; cells: number; end: string; owner: number; near: number; rel: number; all: number; wars: number }
export interface Ripple { id: number; y: number; k: PowerKey; c: number; pol: number; what: string; place: string; pols: number; rels: number; without?: Glimpse[]; now?: Glimpse }
export function glimpse(w: World, c: number, pol: number): Glimpse {
  const p = w.pol[pol]; let near = 0; const f = new Map<number, number>(); disk(w, c, 7, j => { near += w.pop[j]; f.set(w.rel[j], (f.get(w.rel[j]) ?? 0) + w.pop[j]); });
  return { alive: !!p && !p.died, cells: p && !p.died ? p.cells : 0, end: p?.end ?? '', owner: w.own[c], near, rel: [...f].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0, all: w.stats.pop, wars: p ? p.wars : 0 };
}
export function shade(f: Frozen, m: StaticMap, r: Ripple, k: number): Glimpse { const w = thaw(f, m); w.rng = hash(w.rng, r.y * 31 + k) | 0; while (w.year < r.y + AFTER) { step(w); w.out.length = 0; } return glimpse(w, r.c, r.pol); }
const mid = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };
const N = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
/** Says only what sets this world clearly apart from the others. If nothing does, says that. */
export function verdict(w: World, r: Ripple): { s: string; big: boolean } {
  const a = r.without!, g = r.now!, n = a.length, p = w.pol[r.pol], out: { v: number; s: string }[] = []; const there = r.what.includes(r.place) ? 'there' : `around ${r.place}`; const of = (k: number) => (k === n ? `all ${N[n]}` : `${N[k]} of ${N[n]}`);
  if (p) {
    const live = a.filter(x => x.alive).length, nm = r.what.includes(`[[p${p.id}|`) ? 'that realm' : P(p);
    if (!g.alive && live >= n - 2) out.push({ v: 5 + live / n, s: `${nm} is gone. In ${of(live)} worlds where you held back, it still stands` });
    if (g.alive && live <= 2) out.push({ v: 5 + 1 - live / n, s: `${nm} still stands. In ${of(n - live)} worlds where you held back, it is gone` });
    if (g.alive && live > 2) { const c = a.filter(x => x.alive).map(x => x.cells), q = mid(c), t = g.cells / Math.max(1, q); if (t > 1.35 && g.cells - q > 12 && g.cells > Math.max(...c) * 0.98) out.push({ v: 2 + Math.min(3, t), s: `${nm} rules ${g.cells} provinces. Without you it would have had about ${Math.round(q)}` }); if (t < 0.7 && q - g.cells > 12 && g.cells < Math.min(...c) * 1.02) out.push({ v: 2 + Math.min(3, 1 / Math.max(0.2, t)), s: `${nm} rules ${g.cells} provinces. Without you it would have had about ${Math.round(q)}` }); }
  }
  { const same = a.filter(x => x.rel === g.rel).length, z = w.religions[g.rel]; if (same <= 1 && z && !z.folk) out.push({ v: 4 - same, s: `most people ${there} follow ${F(z)}. ${g.rel >= r.rels ? 'Without you that faith would never have been preached' : `In ${of(n - same)} worlds where you held back, they do not`}` }); }
  { const q = mid(a.map(x => x.near)), t = g.near / Math.max(1, q), lo = Math.min(...a.map(x => x.near)), hi = Math.max(...a.map(x => x.near)); if (t > 1.2 && g.near > hi) out.push({ v: 1 + Math.min(3, t), s: `the lands ${there} hold ${Math.round(t * 100 - 100)}% more people than they would have without you` }); if (t < 0.8 && g.near < lo) out.push({ v: 1 + Math.min(3, 1 / Math.max(0.2, t)), s: `the lands ${there} hold ${Math.round(100 - t * 100)}% fewer people than they would have without you` }); }
  { const q = mid(a.map(x => x.all)), t = g.all / Math.max(1, q), lo = Math.min(...a.map(x => x.all)), hi = Math.max(...a.map(x => x.all)); if ((t < 0.93 && g.all < lo) || (t > 1.07 && g.all > hi)) out.push({ v: 1.5 + Math.abs(t - 1) * 8, s: `the whole world holds ${Math.round(Math.abs(t - 1) * 100)}% ${t < 1 ? 'fewer' : 'more'} people than it would have without you` }); }
  const o = w.pol[g.owner], ruled = a.filter(x => x.owner === g.owner).length; if (g.owner !== r.pol && ruled <= 1 && o) out.push({ v: 2.2, s: `${P(o)} now rules ${there === 'there' ? 'there' : r.place}. In ${of(n - ruled)} worlds where you held back, it does not` });
  out.sort((x, y) => y.v - x.v); const head = `Fifty years since ${r.what}`;
  const flat = ['and the world is much as it would have been without you', 'and history went where it was going anyway', 'and no one living could say what it changed', 'and the years have closed over it'];
  return out.length ? { s: `${head}, ${out[0].s}`, big: true } : { s: `${head}, ${flat[r.id % flat.length]}`, big: false };
}
/** @ is the place and % the realm. */
export const WHAT: Partial<Record<PowerKey, string>> = {bless: 'you blessed the harvest at @', drought: 'you withheld the rain from @', quake: 'you shook the ground at @', volcano: 'you woke the mountain near @', meteor: 'you dropped a star on @', plague: 'you sent the plague to @', heal: 'you healed @', inspire: 'you gave a genius to @', prophet: 'you sent a prophet to @', convert: 'you turned hearts at @', shrine: 'you raised a temple near @', settle: 'you sent the people of @ wandering', calm: 'you calmed @', discord: 'you sowed discord at @', smite: 'you struck down the ruler of %', anoint: 'you anointed the ruler of %', madden: 'you sent madness to the ruler of %', heir: 'you granted heirs to %', marry: 'you arranged a marriage for %', hatred: 'you sent % to war', holywar: 'you called a holy war on %', peace: 'you imposed peace on %', gold: 'you rained gold on %', revolt: 'you raised a revolt at @', schism: 'you split %', crown: 'you founded a realm at @', grant: 'you redrew the borders of %'};
