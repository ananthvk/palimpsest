// Tries the daily challenges: with no help, and with a simple helper. Usage: tsx scripts/trial.ts <firstDay> <days>
import { buildMap } from '../src/sim/terrain';
import { createWorld } from '../src/sim/create';
import { step } from '../src/sim/step';
import { index } from '../src/sim/core';
import { act, type PowerKey } from '../src/sim/powers';
import { freeze, thaw } from '../src/sim/snapshot';
import { FROM, GOALS, trialOf, type Sight } from '../src/game/trial';
import type { World } from '../src/sim/types';
const see = (w: World): Sight => ({
  year: w.year,
  land: w.m.landCells.length,
  people: w.stats.pop,
  pols: w.pol.filter(Boolean),
  rels: w.religions.filter(Boolean),
  cities: w.cities.filter(Boolean),
});
const top = <T>(a: T[], f: (t: T) => number) =>
  a.reduce<T | null>((b, x) => (!b || f(x) > f(b) ? x : b), null);
function help(w: World, k: string, mark: number, n: number): string {
  index(w);
  const L = w.alive.map(i => w.pol[i]);
  const do_ = (p: PowerKey, c: number, a?: number, b?: number) => act(w, { y: w.year, k: p, c, a, b });
  if (k === 'crown' || k === 'small') {
    const p = k === 'small' ? w.pol[mark] : top(L, q => q.cells)!;
    if (p.died) return do_('crown', p.cap);
    if (n % 3 === 0) return do_('anoint', p.cap, p.id);
    const q = top(
      [...p.relto].filter(([q, r]) => r.border > 1 && !w.pol[q].died).map(([q]) => w.pol[q]),
      q => (q.mil < p.mil ? q.cells : -q.mil),
    );
    if (n % 3 === 1 && q) return do_('hatred', p.cap, p.id, q.id);
    return p.unrest > 0.25 ? do_('calm', p.cap) : do_('gold', p.cap, p.id);
  }
  if (k === 'giant') {
    const p = w.pol[mark];
    return do_(
      (['schism', 'hatred', 'madden', 'holywar'] as const)[n % 4],
      n % 4 === 1
        ? (top(
            L.filter(q => q.id !== p.id && q.relto.has(p.id)),
            q => q.mil,
          )?.cap ?? p.cap)
        : p.cap,
      n % 4 === 1
        ? top(
            L.filter(q => q.id !== p.id && q.relto.has(p.id)),
            q => q.mil,
          )?.id
        : p.id,
      p.id,
    );
  }
  const c = top(
    w.cities.filter(c => c && !c.dead),
    c => c.pop,
  )!;
  if (k === 'faith') {
    const r = top(
      w.religions.filter(r => r && !r.died && !r.folk && r.born > FROM),
      r => r.pop,
    );
    if (!r) return do_('prophet', c.cell);
    let at = r.holy;
    let b = 0;
    for (const i of w.m.landCells) {
      if (w.rel2[i] === r.id && w.pop[i] > b) {
        b = w.pop[i];
        at = i;
      }
    }
    return do_('convert', at);
  }
  if (k === 'city') {
    return do_((['bless', 'heal', 'settle', 'shrine'] as const)[n % 3], c.cell, w.own[c.cell]);
  }
  return do_('schism', top(L, q => q.cells)!.cap, top(L, q => q.cells)!.id);
}
const [a, n] = process.argv.slice(2).map(Number);
for (let d = a; d < a + n; d++) {
  const { cfg } = trialOf(d);
  const m = buildMap(cfg);
  const w0 = createWorld(cfg, m);
  while (w0.year < FROM) {
    step(w0);
    w0.out.length = 0;
  }
  const f = freeze(w0);
  const out: string[] = [];
  for (const g of GOALS) {
    for (const bot of [0, 1]) {
      const w = thaw(f, m);
      const mark = g.pick?.(see(w)) ?? 0;
      let y = 0;
      let used = 0;
      let v = 0;
      while (w.year < FROM + g.years) {
        if (bot && w.year % 8 === 0 && !help(w, g.key, mark, used)) used++;
        step(w);
        w.out.length = 0;
        if (w.year % 5 === 0) {
          v = Math.max(v, g.at(see(w), mark).v);
          if (v >= g.need) {
            y = w.year;
            break;
          }
        }
      }
      if (bot) out.push(`${y ? `${used}m@${y}` : `FAIL ${v > 5 ? Math.round(v) : v.toFixed(2)}`}`);
      else out.push(`${g.key}${y ? ' natural@' + y : ''}`);
    }
  }
  console.log(d, cfg.shape.padEnd(11), out.join(' '));
}
