// The daily challenge: one world, one aim, the same for everyone. Whoever needs the fewest miracles did it best.
import type { Shape } from '../sim/terrain';
export const FROM = 400;
interface R { id: number; name: string; cells: number; pop: number; died: number; born: number }
/** The little that a goal needs to see. Both the live frame and the bare simulation can give it. */
export interface Sight { year: number; land: number; people: number; pols: R[]; rels: (R & { folk: boolean })[]; cities: { name: string; pop: number; dead: number }[] }
export interface Goal { key: string; name: string; need: number; /** Years allowed. */ years: number; /** `mark` is whoever was picked out in the first year. */ say: (mark: string) => string; pick?: (s: Sight) => number; at: (s: Sight, mark: number) => { v: number; now: string; who: string } }
const alive = <T extends { died: number }>(a: T[]) => a.filter(p => p && !p.died), best = <T>(a: T[], f: (t: T) => number) => a.reduce<T | null>((b, x) => (!b || f(x) > f(b) ? x : b), null);
const pc = (x: number) => (x > 0 && x < 0.01 ? 'under 1%' : `${Math.round(100 * x)}%`), the = (n: string) => (/ /.test(n) ? `the ${n}` : n);
export const GOALS: Goal[] = [
  { key: 'crown', name: 'One crown', need: 0.14, years: 400, say: () => 'Make one realm rule 14% of all land', at: s => { const p = best(alive(s.pols), q => q.cells), v = p ? p.cells / s.land : 0; return { v, now: p ? `${p.name} rules ${pc(v)}` : 'No one rules anything', who: p ? the(p.name) : '' }; } },
  { key: 'small', name: 'The underdog', need: 0.05, years: 400, say: m => `Raise ${the(m)}, one of the smallest realms in the world, until it rules 5% of all land`, pick: s => best(alive(s.pols).filter(q => q.cells >= 12), q => -q.cells * 1e5 - q.id)?.id ?? 0, at: (s, m) => { const p = s.pols.find(q => q.id === m), v = p && !p.died ? p.cells / s.land : 0; return { v, now: p ? (p.died ? `${p.name} is gone. Only a miracle can raise it now` : `${p.name} rules ${pc(v)}`) : '', who: p ? the(p.name) : '' }; } },
  { key: 'giant', name: 'The giant', need: 1, years: 70, say: m => `Wipe ${the(m)}, the greatest realm in the world, from the map`, pick: s => best(alive(s.pols), q => q.cells * 1e5 - q.id)?.id ?? 0, at: (s, m) => { const p = s.pols.find(q => q.id === m), v = !p ? 0 : p.died ? 1 : Math.max(0, 0.97 - p.cells / Math.max(60, s.land * 0.12)); return { v, now: p ? (p.died ? `${p.name} is gone` : `${p.name} still holds ${p.cells} provinces`) : '', who: p ? the(p.name) : '' }; } },
  { key: 'faith', name: 'A new voice', need: 0.18, years: 400, say: () => `Have a faith founded after year ${FROM} win 18% of all people`, at: s => { const r = best(alive(s.rels).filter(q => !q.folk && q.born > FROM), q => q.pop), v = r ? r.pop / (s.people + 1) : 0; return { v, now: r ? `${r.name} has ${pc(v)}` : 'No new faith has been founded yet', who: r ? the(r.name) : '' }; } },
  { key: 'city', name: 'A great city', need: 900, years: 400, say: () => 'Grow a city of 900,000 people', at: s => { const c = best(s.cities.filter(q => q && !q.dead), q => q.pop), v = c?.pop ?? 0; return { v, now: c ? `${c.name} has ${Math.round(v)},000 people` : 'There are no cities', who: c?.name ?? '' }; } },
  { key: 'shards', name: 'A thousand banners', need: 70, years: 400, say: () => 'Break the world until 70 realms stand at once', at: s => { const n = alive(s.pols).length; return { v: n, now: `${n} realms stand`, who: 'a broken world' }; } },
];
const SH: Shape[] = ['continents', 'pangaea', 'inland sea', 'archipelago', 'two worlds'];
export const today = () => Math.floor(Date.now() / 864e5);
export const trialOf = (day: number) => ({ goal: GOALS[(day * 5 + Math.floor(day / 6)) % GOALS.length], cfg: { seed: (day * 7919) >>> 0, shape: SH[day % 5], w: 176, h: 110, land: 0.38 } });

/** What is kept in the browser: the fewest miracles for each day it was done. */
const KEY = 'elsewhen-daily';
export const results = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; } };
export function keep(day: number, n: number) { const r = results(); if (r[day] === undefined || n < r[day]) { r[day] = n; try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* private window */ } } }
export function streak(day: number): number { const r = results(); let n = 0, d = r[day] === undefined ? day - 1 : day; while (r[d] !== undefined) { n++; d--; } return n; }
