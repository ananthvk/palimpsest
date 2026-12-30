// Balance of power.
import { clamp } from './dmath';
import { chance } from './rng';
import { P, ev, fresh } from './core';
import { relOf } from './realm';
import { war } from './war';
import type { World } from './types';

/** When one realm outgrows all others, those who fear it stop fearing each other. */
export function leagues(w: World) {
  if (w.year % 4) return;
  const by = w.alive.map(i => w.pol[i]).sort((a, b) => b.cells - a.cells);
  const top = by[0];
  const next = by[1];
  if (!top || !next) return;
  const land = w.m.landCells.length;
  if (
    top.cells < land * 0.13 ||
    top.cells < next.cells * 1.6 ||
    top.over ||
    !chance(w, 0.1 + (0.5 * top.cells) / land)
  ) {
    return;
  }
  const afraid = [...top.relto]
    .filter(([, r]) => r.border > 0.5 && !r.ally && r.op < 0.1 && r.truce < w.year)
    .map(([q]) => w.pol[q])
    .filter(o => !o.died && !o.over && o.exhaust < 0.4 && o.wars < 2)
    .sort((a, b) => b.mil - a.mil)
    .slice(0, 6);
  if (afraid.length < 3 || afraid.reduce((s, o) => s + o.mil, 0) < top.mil * 0.55) return;
  const lead = afraid[0];
  const W = war(w, lead, top, 'league');
  if (!W) return;
  for (const o of afraid.slice(1)) {
    if (W.a.includes(o.id) || W.d.includes(o.id)) continue;
    W.a.push(o.id);
    o.wars++;
    for (const q of afraid) {
      if (q !== o) {
        const r = relOf(o, q.id);
        r.gr *= 0.4;
        r.op = clamp(r.op + 0.25, -1, 1);
        if (r.truce < w.year + 12) r.truce = w.year + 12;
      }
    }
  }
  const again = top.feared && w.year - top.feared < 150;
  top.feared = w.year;
  ev(
    w,
    'war',
    again ? 2 : 3,
    `${afraid.length} realms swear the League of ${lead.stem} against ${P(top)}. ${fresh(w, ['They agree on nothing else', `Alone, each of them is next`, `${lead.ruler.name} of ${P(lead)} signs first`, 'The treaty is one sentence long', 'They leave a seat empty for whoever is frightened next', `The ambassador of ${P(top)} is not invited, and hears every word`])}`,
    lead.cap,
  );
}
