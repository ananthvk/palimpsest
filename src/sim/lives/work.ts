// Which callings are open in a place, and how somebody comes to one.
import { wpick } from '../rng';
import { OPEN } from '../ground';
import { has, TECHS } from '../tech';
import { skillsOf } from '../magic';
import type { World } from '../types';
import { CALLINGS } from './callings';
import type { Scene } from './scene';

/** Callings that exist here now, and the tools that are known. */
export function openCallings(w: World, cell: number, toolsOnly = false) {
  const tools = new Set(TECHS.filter(t => !t.off && has(w.k0[cell], w.k1[cell], t.id)).map(t => t.key));
  if (toolsOnly) return { tools, open: [] as string[] };
  const art = skillsOf(w, w.cul[cell]).some(s => s.v > 0.15 && !s.a.lost);
  const town = w.city[cell] > 0 && !w.cities[w.city[cell]].dead;
  const open = Object.keys(CALLINGS).filter(k => {
    const c = CALLINGS[k];
    if (c.where === 'history') return false;
    if (!c.needs.every(t => tools.has(t)) || c.until?.some(t => tools.has(t))) return false;
    if (c.where === 'coast') return w.m.coast[cell] > 0;
    if (c.where === 'open') return w.m.graze[cell] > OPEN;
    if (c.where === 'city') return town;
    return c.where !== 'magic' || art;
  });
  return { tools, open };
}
/** The person takes up a calling: the one that was hoped for if it can be had, or one that suits. */
export function takeUp(x: Scene, wish = '') {
  const { w, l } = x;
  const { open } = openCallings(w, l.cell);
  const [bold, warm, curious, steady, sly] = l.nature;
  const suits: Record<string, number> = {
    soldier: bold * 2,
    sailor: bold * 2,
    hunter: bold * 1.5,
    healer: warm * 2,
    doctor: warm * 2,
    priest: warm * 1.6,
    scribe: curious * 1.6,
    scholar: curious * 2,
    engineer: curious * 2,
    coder: curious * 1.6,
    mage: curious * 2,
    farmer: steady * 1.6,
    mason: steady * 1.6,
    clerk: steady * 1.6,
    thief: sly * 2.4,
    trader: sly * 1.8,
  };
  const left = open.filter(k => k !== l.calling);
  l.calling = open.includes(wish)
    ? wish
    : (wpick(l, left, k => CALLINGS[k].many * (suits[k] ?? 0.9)) ?? 'hunter');
  l.since = w.year;
  l.art = 0;
  if (CALLINGS[l.calling].where === 'magic') {
    const arts = skillsOf(w, l.cul).filter(s => !s.a.lost);
    l.art = (wpick(l, arts, s => s.v) ?? arts[0])?.a.id ?? 0;
  }
}
