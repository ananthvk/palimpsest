// Seats the gods of a pack in the sky of the simulation, each with a faith and the people who already keep it. From then
// on they are gods like any others: they live on belief, quarrel, make pacts, rise, and can fall.
import { index } from '../core';
import type { AuthKey } from '../divine/authority';
import { authority } from '../divine/authority';
import { openHeaven } from '../divine';
import { HEAVEN, skyOf } from '../heaven';
import { foundFaith } from '../land';
import { PAN_SPAN, count, type God } from '../pantheon';
import { hash01 } from '../rng';
import type { World } from '../types';
import { packOf } from '.';
import type { Pack, PackFaith } from './pack';

/** People who keep one faith live next to each other, in patches of this many provinces across. */
const PATCH = 3;
/** Gods of a pack are older than its first year. */
const OLD = -1000;

/** How many gods there is room for. */
export const mostGods = (w: World): number => packOf(w.cfg)?.sky ?? HEAVEN.most;

function seat(w: World, f: PackFaith, home: number): God {
  const pan = w.pan!;
  const id = pan.gods.length + 1;
  pan.by = id;
  pan.dye = f.color;
  const r = foundFaith(w, home, [w.religions[w.rel[home]]], 'prophet', true);
  delete pan.dye;
  pan.by = 0;
  r.name = f.name;
  r.god = f.god;
  r.kind = f.kind;
  r.color = f.color;
  r.founder = f.god;
  r.how = f.how;
  r.born = OLD;
  const g: God = {
    id,
    name: f.god,
    temper: authority(f.auth[0] as AuthKey).temper,
    color: f.color,
    power: 12,
    income: 0,
    souls: 0,
    share: 0,
    cells: 0,
    realms: 0,
    best: 0,
    fell: 0,
    cul: w.cul[home],
    rel: r.id,
    deeds: 0,
    last: '',
    lastY: 0,
    next: w.year + 6 + id * 3,
    root: home,
    born: OLD,
    rank: f.rank,
    auth: f.auth.map(k => ({ k: k as AuthKey, y: OLD, how: 'From before the first day' })),
    tale: [{ y: 0, s: f.how }],
  };
  if (f.title) g.what = f.title;
  pan.gods.push(g);
  return g;
}
/** Which faith the people of a province keep, by the shares of the realm it belongs to. Nothing means the old rites. */
function kept(w: World, pack: Pack, i: number, stem: string): number {
  const x = Math.floor((i % w.m.w) / PATCH);
  const y = Math.floor(Math.floor(i / w.m.w) / PATCH);
  let roll = hash01(w.cfg.seed, x * 7919 + y, 404);
  for (let k = 0; k < pack.faiths!.length; k++) {
    roll -= pack.faiths![k].kept[stem] ?? 0;
    if (roll < 0) return k;
  }
  return -1;
}
/** Opens the sky of a pack that has gods. Runs once, after its realms stand. */
export function seatGods(w: World, pack: Pack, cellOf: (f: PackFaith) => number) {
  if (!pack.faiths) return;
  const pan = openHeaven(w, 0.8, false, false);
  pan.end = w.year + PAN_SPAN;
  const gods = pack.faiths.map(f => seat(w, f, cellOf(f)));
  for (const i of w.m.landCells) {
    const stem = w.own[i] ? w.pol[w.own[i]].stem : '';
    const k = kept(w, pack, i, stem);
    if (k >= 0) w.rel[i] = gods[k].rel;
  }
  for (const id of w.alive) {
    const p = w.pol[id];
    const main = Object.entries(pack.faiths.map(f => f.kept[p.stem] ?? 0)).sort((a, b) => b[1] - a[1])[0];
    if (main[1] > 0.1) p.rel = w.rel[p.cap] = gods[+main[0]].rel;
  }
  skyOf(w, pan).want = gods.length;
  index(w);
  count(w);
  for (const g of gods) g.best = g.share;
}
