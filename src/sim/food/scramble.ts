// Wars over things. A good that is dear at home and lies in the ground of somebody else is a reason to be friends with them,
// until it is dear enough to be a reason for something else. Nobody needs to share a border: a harbour will do.
import { P, ev, fresh, know } from '../core';
import { clamp } from '../dmath';
import { DEPOSIT, NG, goodsOf, type Good } from '../economy/goods';
import { regionsOf } from '../economy/regions';
import { USE, goodName } from '../seams';
import type { R } from '../kinds';
import { sailRange } from '../realm';
import { chance } from '../rng';
import { num } from '../rules';
import type { Polity, World } from '../types';
import { power, war } from '../war';
import { L } from '../laws';

interface Prize {
  r: R;
  name: string;
  /** One lot of it, at the start of a sentence. */ piece: string;
  /** How badly it is missed, 0 to about 1. */ thirst: number;
  owner: number;
  cell: number;
}
const EVERY = 5;
const lot = (g: Good) => {
  const s = g.piece.replace('%', g.name);
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export function scramble(w: World) {
  if (w.year % EVERY !== 1 || !w.econ) return;
  // Who holds which deposit, and how much of it there is in the whole world.
  const held = new Map<number, Map<number, number[]>>();
  for (const i of w.m.landCells) {
    const r = w.res[i];
    const o = w.own[i];
    if (!r || !o) continue;
    let q = held.get(r);
    if (!q) held.set(r, (q = new Map()));
    const l = q.get(o);
    if (l) l.push(i);
    else q.set(o, [i]);
  }
  const of = regionsOf(w.m).of;
  const goods = goodsOf(w.m);
  for (const id of [...w.alive]) {
    const p = w.pol[id];
    if (p.died || p.over || p.wars > 1 || p.cells < 8 || p.exhaust > 0.3) continue;
    const best = wish(w, p, held, of, goods);
    if (!best) continue;
    p.craves = { good: best.r, from: best.owner, thirst: best.thirst };
    const o = w.pol[best.owner];
    const rel = p.relto.get(o.id);
    if (rel?.ally || (rel?.truce ?? 0) > w.year) continue;
    const might = power(w, p) / (power(w, o) + 1);
    if (might < 1.1) continue;
    const will =
      0.05 *
      best.thirst *
      (0.3 + p.ruler.amb) *
      Math.min(2, might) *
      w.laws[L.war] *
      num(w, 'scramble.will') *
      (w.late.council ? 0.3 : 1);
    if (!chance(w, will)) continue;
    const W = war(w, p, o, 'goods');
    if (!W) continue;
    W.good = best.name;
    const base = `War for the ${best.name.replace(/(^|\s)\S/g, s => s.toUpperCase())} of ${o.stem}`;
    const again = w.wars.filter(x => x && x !== W && x.name.endsWith(base)).length;
    W.name = `${['', 'Second ', 'Third ', 'Fourth '][again] ?? 'Latest '}${base}`;
    const sea = !rel || rel.border < 1;
    ev(
      w,
      'war',
      p.cells + o.cells > 160 ? 2 : 1,
      sea
        ? fresh(w, [
            `Ships of ${P(p)} appear off the coast of ${P(o)}. They have come for the ${best.name}, and have brought soldiers in case it is not for sale`,
            `${P(p)} has no quarrel with ${P(o)}. It has a map of where the ${best.name} is`,
          ])
        : fresh(w, [
            `${best.piece} costs more than a house in ${P(p)}. ${P(o)} has plenty. The army is told to bring carts`,
            `The price of ${best.name} is all that ${P(p)} talks about. In spring it marches on ${P(o)}, where the price is lower`,
            `${P(o)} doubles the price of ${best.name} once too often. ${P(p)} comes to discuss it, in very large numbers`,
          ]),
      o.cap,
    );
  }
}
/** What a realm misses most, and who has it within reach. */
function wish(
  w: World,
  p: Polity,
  held: Map<number, Map<number, number[]>>,
  of: Uint16Array,
  goods: ReturnType<typeof goodsOf>,
): Prize | null {
  const at = of[p.cap];
  let best: Prize | null = null;
  const reach = sailRange(p.k0, p.k1);
  for (const [key, r] of Object.entries(DEPOSIT)) {
    if ((p.goods >> r) & 1) continue;
    if (USE[r] !== undefined && !know(w, p.cap, USE[r])) continue;
    const g = goods.findIndex(q => q.key === key);
    if (g < 0) continue;
    const dear = w.econ!.rel[at * NG + g];
    const few = held.get(r);
    if (!few) continue;
    let thirst = clamp((dear - 1.3) / 3) * (1 + 1 / few.size);
    if ((key === 'coal' || key === 'oil') && p.hearth) thirst += p.hearth.short + p.hearth.bought * 0.4;
    if (thirst < 0.15 || (best && thirst <= best.thirst)) continue;
    let near = 1e9;
    let who = 0;
    let where = -1;
    for (const [o, cells] of few) {
      if (o === p.id || w.pol[o].over === p.id) continue;
      const border = (p.relto.get(o)?.border ?? 0) > 0.5;
      for (const i of cells) {
        const d = Math.abs(w.m.sx[i] - w.m.sx[p.cap]) + Math.abs(w.m.sy[i] - w.m.sy[p.cap]);
        if (d < near && (border || (w.m.coast[i] && d < reach * 2.5))) {
          near = d;
          who = o;
          where = i;
        }
      }
    }
    if (who) best = { r, name: goodName(w, r), piece: lot(goods[g]), thirst, owner: who, cell: where };
  }
  return best;
}
