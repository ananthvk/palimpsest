// What can be given and taken in this world, and how each thing behaves as money: whether it keeps, whether it can be
// divided, whether one piece is as good as another, what a load of it is worth. On other worlds the numbers come from
// the matter and the beasts found there.
import { isStrange } from '../nature';
import { clamp } from '../dmath';
import { hash01 } from '../rng';
import { B, R } from '../kinds';
import { EARTH_MATTER, type Beast, type Matter } from '../life';
import type { StaticMap } from '../terrain';
import type { Shape } from './types';

export type Need = 'food' | 'salt' | 'metal' | 'cloth' | 'fuel' | 'luxury' | 'mount' | 'trust';
export interface Good {
  key: string;
  /** In a sentence: "salt", "cowrie shells". */ name: string;
  /** One of it, as money: "a bar of salt". */ piece: string;
  need: Need;
  /** Days of work in one load, when supply meets demand. */ worth: number;
  /** Does it last, can it be divided, is each piece like the next. 0 to 1. */ keep: number;
  split: number;
  same: number;
  /** It walks, or never needs to move, so weight does not matter. */ walks?: boolean;
  /** Could it be money at all, and struck into coin. */ money: boolean;
  metal?: boolean;
  /** Holds magic, so that working spends it. */ glow?: boolean;
  /** How much each thousand people want of it. */ want: number;
  shape: Shape;
  color: number;
}
type Row = Omit<Good, 'name' | 'color'> & { name?: string; color?: number };
const T = (
  key: string,
  need: Need,
  worth: number,
  want: number,
  keep: number,
  split: number,
  same: number,
  shape: Shape,
  piece: string,
  more: Partial<Row> = {},
): Row => ({ key, need, worth, want, keep, split, same, shape, piece, money: keep > 0, ...more });

/** The order is fixed, because prices are stored by it. Numbers: worth, want, keep, split, same. */
const ROWS: Row[] = [
  T('grain', 'food', 0.35, 1, 0.36, 1, 0.8, 'sack', 'a measure of %', { color: 0xd9b45a }),
  T('herd', 'food', 6, 0.5, 0.5, 0.3, 0.55, 'head', 'a head of %', { walks: true, color: 0x9a6a48 }),
  T('fish', 'food', 0.4, 0.25, 0, 1, 0.5, 'block', 'a basket of %', { color: 0x8fb0b8 }),
  T('salt', 'salt', 2.2, 1, 0.72, 0.9, 0.8, 'block', 'a bar of %', { color: 0xf0ece4 }),
  T('copper', 'metal', 5, 0.7, 0.95, 0.7, 0.6, 'bar', 'an ingot of %', { metal: true }),
  T('iron', 'metal', 3, 1, 0.74, 0.7, 0.6, 'bar', 'a bar of %', { metal: true }),
  T('gold', 'luxury', 260, 0.5, 1, 0.9, 0.75, 'bar', 'a pinch of %', { metal: true }),
  T('silver', 'luxury', 45, 0.7, 0.97, 0.9, 0.75, 'bar', 'a piece of %', { metal: true }),
  T('gems', 'luxury', 200, 0.4, 1, 0.12, 0.2, 'crystal', 'a %'),
  T('cloth', 'cloth', 5, 1, 0.6, 0.62, 0.62, 'bolt', 'a bolt of %', { name: 'cloth', color: 0xb98a9a }),
  T('furs', 'cloth', 6, 0.6, 0.56, 0.35, 0.6, 'pelt', 'a bundle of %', { color: 0x7a5a42 }),
  T('spice', 'luxury', 13, 0.5, 0.6, 0.95, 0.72, 'sack', 'a pouch of %', { color: 0xa8542a }),
  T('dyes', 'luxury', 10, 0.5, 0.72, 0.9, 0.5, 'sack', 'a cake of %', { color: 0x4a4a9a }),
  T('wine', 'luxury', 1.6, 0.6, 0, 0.9, 0.5, 'block', 'a jar of %', { color: 0x7a2a42 }),
  T('timber', 'fuel', 0.12, 1, 0, 0.6, 0.4, 'block', 'a load of %', { color: 0x8a6a44 }),
  T('coal', 'fuel', 0.2, 1, 0, 1, 0.6, 'block', 'a sack of %'),
  T('oil', 'fuel', 0.5, 1, 0, 1, 0.8, 'block', 'a barrel of %'),
  T('shells', 'luxury', 3.2, 0.45, 0.95, 0.92, 0.92, 'shell', 'a string of %', { color: 0xf3e2c8 }),
  T('beads', 'luxury', 4, 0.45, 0.95, 0.9, 0.72, 'string', 'a string of %', {
    name: 'glass beads',
    color: 0x3a8a9a,
  }),
  T('seeds', 'luxury', 2.6, 0.35, 0.58, 1, 0.95, 'sack', 'a handful of %', { color: 0x7a4a2a }),
  T('stone', 'luxury', 1.2, 0.3, 1, 0.08, 0.25, 'disc', 'a great disc of %'),
  T('plume', 'luxury', 9, 0.4, 0.52, 0.85, 0.66, 'plume', 'a bunch of %', { color: 0x3a9a6a }),
  T('horses', 'mount', 45, 0.4, 0.55, 0.08, 0.4, 'head', 'one of the %', { walks: true, color: 0x8b5a3a }),
  T('trust', 'trust', 4, 0, 0.55, 1, 0.42, 'tally', 'a %', { walks: true, color: 0xc8a878 }),
];
export const NG = ROWS.length;
export const G = Object.fromEntries(ROWS.map((r, i) => [r.key, i])) as Record<string, number>;
/** Which deposit each good is dug, caught or picked from. */
export const DEPOSIT: Record<string, R> = {
  fish: R.Fish,
  salt: R.Salt,
  copper: R.Copper,
  iron: R.Iron,
  gold: R.Gold,
  silver: R.Silver,
  gems: R.Gems,
  furs: R.Furs,
  spice: R.Spice,
  dyes: R.Dyes,
  wine: R.Wine,
  coal: R.Coal,
  oil: R.Oil,
  stone: R.Marble,
  horses: R.Horses,
};
const EARTH_NAMES: Record<string, string> = {
  grain: 'grain',
  herd: 'cattle',
  fish: 'dried fish',
  gems: 'gems',
  timber: 'firewood',
  shells: 'sea shells',
  seeds: 'forest beans',
  plume: 'bright feathers',
  trust: 'notched tally',
};
const kept = new WeakMap<StaticMap, Good[]>();

/** The part of a beast people would pass from hand to hand. */
const token = (b: Beast) =>
  b.body.wings ? 'feathers' : b.body.horns ? 'horns' : b.body.hide === 'plates' ? 'plates' : 'teeth';

function otherNames(m: StaticMap): Record<string, string> {
  const n = m.nat!;
  const low = (s: string) => s.toLowerCase();
  const alive = n.beasts.filter(b => !b.died && !b.monster && b.folk === undefined);
  const best = (a: Beast[], f: (b: Beast) => number) =>
    a.reduce<Beast | undefined>((x, b) => (f(b) > (x ? f(x) : 0) ? b : x), undefined);
  const out: Record<string, string> = {};
  const herd = best(alive, b => (b.sea || b.diet === 'meat' ? 0 : b.tame * b.herd));
  if (herd) out.herd = `${low(herd.name)}s`;
  const sea = best(alive, b => (b.sea ? b.herd + (b.body.hide === 'plates' ? 1 : 0) : 0));
  if (sea) out.shells = `${low(sea.name)} ${sea.body.hide === 'plates' ? 'shells' : 'teeth'}`;
  const rare = best(alive, b =>
    b.sea ? 0 : b.body.crest + (b.body.wings ? 1 : 0) + b.body.horns * 0.2 + b.temper,
  );
  if (rare) out.plume = `${low(rare.name)} ${token(rare)}`;
  const seed = n.plants.find(p => p.use === 'mana') ?? n.plants.find(p => p.use === 'fruit') ?? n.plants[0];
  out.seeds = seed.use === 'mana' ? `glowing ${low(seed.name)} seeds` : `${low(seed.name)} seeds`;
  const grain = n.plants.find(p => p.use === 'grain');
  out.grain = grain ? low(grain.name) : 'dried roots';
  out.trust = 'favour owed';
  return out;
}
/** Metals and stones behave as their hardness, their melting and their glow say. */
function bend(g: Good, q: Matter) {
  if (q.kind === 'metal') g.keep = clamp(0.55 + q.hard * 0.07 + q.shine * 0.15, 0.4, 1);
  if (q.heat > 1500 && g.metal) g.split *= 0.8;
}
export function goodsOf(m: StaticMap): Good[] {
  let a = kept.get(m);
  if (a) return a;
  const n = m.nat;
  const matter = n?.matter ?? EARTH_MATTER;
  const wild = isStrange(n?.kind);
  const names = wild ? { ...EARTH_NAMES, ...otherNames(m) } : EARTH_NAMES;
  a = ROWS.map((r, i) => {
    const role = DEPOSIT[r.key];
    const q = matter.find(x => x.role === role);
    const called =
      r.name ?? names[r.key] ?? (n && role ? n.goods[role].toLowerCase() : (q?.name ?? r.key).toLowerCase());
    const g: Good = {
      ...r,
      name: r.key === 'spice' && !wild ? 'pepper' : called,
      color: r.color ?? q?.color ?? 0x888888,
    };
    if (r.key === 'horses' && !wild) g.name = 'horses';
    if (wild) {
      const j = (k: number, by: number) => 1 - by + 2 * by * hash01(m.cfg.seed, i, k);
      g.keep = clamp(g.keep * j(1, 0.3));
      g.split = clamp(g.split * j(2, 0.25));
      g.same = clamp(g.same * j(3, 0.3));
      g.worth *= 0.35 + 1.9 * hash01(m.cfg.seed, i, 4);
      if (q) g.color = q.color;
      if (q) bend(g, q);
      if (r.key === 'seeds' && n!.mana) g.keep = 0.9;
    }
    // Magic stones can be drawn on a little at a time, which makes them good change. They fade, which does not.
    if (q?.glow) Object.assign(g, { glow: true, split: 0.85, same: 0.72, keep: 0.86, worth: 34, want: 0.8 });
    g.piece = g.piece.replace('%', g.name);
    if (r.key === 'gems') {
      g.piece = g.glow ? `a charge of ${g.name}` : g.name === 'gems' ? 'a gem' : `a ${g.name}`;
    }
    if (r.key === 'horses' && !wild) g.piece = 'a horse';
    return g;
  });
  kept.set(m, a);
  return a;
}
/** What the ground of each region can give of each good, before anyone works it. In thousands of people served. */
const lands = new WeakMap<StaticMap, Float32Array>();
const PASTURE = [0, 0, 0, 0.1, 0.1, 0.15, 0.7, 0.9, 0.1, 0.6, 0.05, 0.15, 0.1, 0.35];
const WOOD = [0, 0, 0, 0.1, 1, 1, 0.2, 0.05, 0, 0.3, 1.1, 0.3, 0.3, 0.4];
const PELTS = [0, 0, 0, 0.5, 0.8, 0.25, 0.05, 0.1, 0, 0.05, 0.1, 0.3, 0.1, 0];
/** People served by one deposit, by good. */
const DEEP: Record<string, number> = {
  fish: 60,
  salt: 170,
  copper: 190,
  iron: 190,
  gold: 90,
  silver: 130,
  gems: 90,
  furs: 60,
  spice: 80,
  dyes: 80,
  wine: 90,
  coal: 300,
  oil: 300,
  stone: 60,
  horses: 60,
};
export function giftsOf(m: StaticMap, of: Uint16Array, nr: number): Float32Array {
  let a = lands.get(m);
  if (a) return a;
  a = new Float32Array(nr * NG);
  const byRes: number[] = [];
  for (const k of Object.keys(DEPOSIT)) byRes[DEPOSIT[k]] = G[k];
  const herds = m.nat?.herd ?? 1;
  for (const i of m.landCells) {
    const o = of[i] * NG;
    const b = m.biome[i];
    const warm = m.temp[i];
    const g = byRes[m.res[i]];
    if (g !== undefined) a[o + g] += DEEP[ROWS[g].key];
    a[o + G.herd] += PASTURE[b] * herds;
    a[o + G.horses] += b === B.Steppe || b === B.Grass ? 0.12 * herds : 0;
    a[o + G.timber] += WOOD[b] * 9;
    a[o + G.furs] += PELTS[b] * 5;
    if (b === B.Jungle || (b === B.Forest && warm > 0.62)) a[o + G.seeds] += 7;
    if (b === B.Jungle || b === B.Marsh || b === B.Savanna) a[o + G.plume] += 5;
    if (!m.coast[i]) continue;
    a[o + G.fish] += 3;
    // Shells worth stringing come from warm water, and the sun makes salt where the shore is hot and dry.
    if (warm > 0.55) a[o + G.shells] += 14 * (warm - 0.45);
    if (warm > 0.5 && m.moist[i] < 0.45) a[o + G.salt] += 16;
  }
  lands.set(m, a);
  return a;
}
