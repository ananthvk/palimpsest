// Things that cannot be true together. Each check looks at a world as it stands and names what is wrong with it.
import { holesOr } from '../setup';
import { raceOf } from '../../src/sim/race';
import type { Ev, World } from '../../src/sim/types';

/** A sentence with one of these was put together from something that was missing. */
const BROKEN = holesOr(String.raw`\bnull\b`, 'Infinity', String.raw`\{\w+\}`);

type Tell = (what: string, example: string) => void;
const CHECKS: ((w: World, tell: Tell) => void)[] = [
  function realms(w, tell) {
    for (const p of w.pol) {
      if (!p) continue;
      const it = `${p.name} (${p.id})`;
      if (p.died) continue;
      if (!w.alive.includes(p.id)) tell('a realm neither alive nor dead', it);
      if (p.cells <= 0) tell('a living realm without land', it);
      if (w.own[p.cap] !== p.id) tell('a capital in somebody else’s land', it);
      if (p.over === p.id) tell('a realm that is its own overlord', it);
      if (p.over && w.pol[p.over]?.died) tell('an overlord that is dead', it);
      if (p.bond && !p.over) tell('a vassal of nobody', it);
      const r = p.ruler;
      const folk = w.m.nat?.folk[w.cultures[r.cul]?.kind ?? 0].life ?? 1;
      const odd = r.beast !== undefined || r.mind !== undefined || !!raceOf(w, r.cul);
      if (!odd && w.year - r.born > 100 * Math.max(1, folk)) {
        tell('a ruler over a hundred years old', `${r.name} of ${it}, ${w.year - r.born}`);
      }
      if (r.mind === undefined && (r.from > w.year || r.born > r.from)) {
        tell(
          'a ruler crowned before birth or in the future',
          `${r.name} of ${it}, born ${r.born}, crowned ${r.from}`,
        );
      }
      if (r.dyn !== p.dyn && p.gov !== 'republic') {
        tell('a ruler of another house than the ruling one', `${r.name} of ${it}`);
      }
      if (w.dyn[p.dyn]?.to) tell('a ruling house that has ended', it);
      if (p.gold < -1e5 || !Number.isFinite(p.gold)) tell('a treasury out of all bounds', `${it}: ${p.gold}`);
    }
  },
  function ownership(w, tell) {
    for (const i of w.m.landCells) {
      const p = w.pol[w.own[i]];
      if (w.own[i] && (!p || p.died)) tell('land that belongs to a dead realm', `${p?.name}`);
      if (!(w.pop[i] >= 0)) tell('a province with less than nobody', `${i}: ${w.pop[i]}`);
      if (w.pop[i] > 0.5 && !w.cultures[w.cul[i]]) tell('people of no people', `${i}`);
      if (w.pop[i] > 0.5 && w.cultures[w.cul[i]]?.died) {
        tell('people of a people that is gone', w.cultures[w.cul[i]].name);
      }
      if (w.pop[i] > 0.5 && w.religions[w.rel[i]]?.died) {
        tell('believers in a faith that is gone', w.religions[w.rel[i]].name);
      }
    }
  },
  function wars(w, tell) {
    for (const x of w.active) {
      const W = w.wars[x];
      if (W.a.some(p => W.d.includes(p))) tell('a realm at war with itself', W.name);
      if (W.to) tell('a war that is over and goes on', W.name);
      if (![W.a, W.d].every(side => side.some(p => !w.pol[p].died))) tell('a war with one side dead', W.name);
      if (w.year - W.from > 60) tell('a war of more than sixty years', `${W.name}, ${w.year - W.from}`);
      const [a, d] = [w.pol[W.a[0]], w.pol[W.d[0]]];
      if (a.relto.get(d.id)?.ally) tell('allies at war with each other', W.name);
    }
  },
  function towns(w, tell) {
    const at = new Map<number, string>();
    for (const c of w.cities) {
      if (!c || c.dead) continue;
      if (!(c.pop > 0)) tell('a living town without people', c.name);
      if (c.pop > w.pop[c.cell] * 1.5 + 5) {
        tell(
          'a town with more people than its province',
          `${c.name}: ${c.pop.toFixed(0)} of ${w.pop[c.cell].toFixed(0)}`,
        );
      }
      if (!w.m.land[c.cell] && !c.high) tell('a town in the sea', c.name);
      if (c.high) continue;
      if (at.has(c.cell)) tell('two towns in one place', `${c.name} and ${at.get(c.cell)}`);
      at.set(c.cell, c.name);
    }
    for (const r of w.routes) {
      if (w.cities[r.a]?.dead || w.cities[r.b]?.dead) {
        tell('a route to a dead town', `${w.cities[r.a]?.name} to ${w.cities[r.b]?.name}`);
      }
    }
  },
];
/** Finds what is wrong now. */
export function contradictions(w: World, tell: Tell) {
  for (const check of CHECKS) check(w, tell);
}
/** Finds what the chronicle says that cannot be. It is asked about each event in the year it happens. */
export function badNews(w: World, e: Ev, tell: Tell) {
  if (BROKEN.test(e.s)) {
    tell('a sentence with a hole in it', e.s.slice(0, 160));
  }
  if (e.k !== 'war' && e.k !== 'state') return;
  const [, id] = /^\S*\[\[p(\d+)\|/.exec(e.s) ?? [];
  const p = id && w.pol[+id];
  if (p && p.died && w.year - p.died > 1) tell('a dead realm that acts', `${e.y}: ${e.s.slice(0, 160)}`);
}
/** The map, the settings, dice, crafts kept as bits, and records, which only copy an amount that is followed elsewhere. */
const SKIP = new Set(['m', 'cfg', 'rng', 'seed', 'k0', 'k1', 'k', 'chain', 'told', 'records']);
/** Follows every number in a world by the place where it is kept, so that one that feeds on itself is found wherever it is. */
export function sizes(
  x: unknown,
  path = 'w',
  out: Record<string, number> = {},
  depth = 0,
  seen = new Set<unknown>(),
): Record<string, number> {
  if (typeof x === 'number') {
    const v = Math.abs(x);
    if (!(out[path] >= v)) out[path] = v;
    return out;
  }
  if (!x || typeof x !== 'object' || depth > 7 || seen.has(x)) return out;
  seen.add(x);
  if (ArrayBuffer.isView(x)) {
    if (x instanceof Float32Array || x instanceof Float64Array) for (const v of x) sizes(v, path, out, 9);
    return out;
  }
  const inside: [string, unknown][] =
    x instanceof Map
      ? [...x].map(([, v]) => ['*', v])
      : Array.isArray(x)
        ? [...x].map(v => ['*', v])
        : Object.entries(x).map(([k, v]) => [/^-?\d+$/.test(k) ? '*' : k, v]);
  for (const [k, v] of inside) if (!SKIP.has(k)) sizes(v, `${path}.${k}`, out, depth + 1, seen);
  return out;
}
/** Numbers that at least multiplied by 2.5 in each of the last three stretches and are no longer small. Years, dates and seeds
 * do not. Where mankind itself multiplies, its bread, its smoke and its armies may grow as fast as it does. */
export function runaway(marks: Record<string, number>[]): string[] {
  if (marks.length < 4) return [];
  const last = marks.slice(-4);
  const heads = (m: Record<string, number>) => m['w.stats.pop'] || 1;
  const wild = (k: string) =>
    last.slice(1).every((now, i) => now[k] > 2.5 * last[i][k] * Math.max(1, heads(now) / heads(last[i])));
  return Object.keys(last[3])
    .filter(k => last[3][k] > 1000 && last[0][k] > 1 && wild(k))
    .map(k => `${k}: ${last.map(q => q[k].toPrecision(2)).join(' ')}`);
}
