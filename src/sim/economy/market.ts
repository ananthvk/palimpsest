// Give and take. Every region has things it lacks and things it has too much of. Prices follow from how much there is
// against how much is wanted, trade evens them out as far as the road is worth it, and where people cannot find
// someone who has what they need and wants what they have, a need for money builds up. Money itself is in money.ts.
import { clamp } from '../dmath';
import { foes, sailRange } from '../realm';
import { TK, has } from '../tech';
import type { World } from '../types';
import { G, NG, giftsOf, goodsOf, type Good } from './goods';
import { regionsOf, type Regions } from './regions';
import type { Economy } from './types';

/** What one region is like this year. Worked out anew each time and never stored. */
export interface Place {
  pop: number;
  cap: number;
  dev: number;
  town: number;
  trade: number;
  calm: number;
  owner: number;
  k0: number;
  k1: number;
}
export interface Market {
  regions: Regions;
  goods: Good[];
  places: Place[];
  /** Supply and demand of each good in each region, before trade. */ have: Float32Array;
  need: Float32Array;
  /** For each region, who it deals with and how easily: pairs of region and ease. */ near: number[][];
}
const knows = (p: { k0: number; k1: number }, t: string) => has(p.k0, p.k1, TK[t]);
const sum = (p: Place, a: Record<string, number>) => {
  let s = 0;
  for (const t in a) if (knows(p, t)) s += a[t];
  return s;
};
export function places(w: World, regions: Regions): Place[] {
  const m = w.m;
  const out: Place[] = regions.heart.map(() => ({
    pop: 0,
    cap: 0,
    dev: 0,
    town: 0,
    trade: 0,
    calm: 0,
    owner: 0,
    k0: 0,
    k1: 0,
  }));
  const top = new Float32Array(regions.n);
  const held = new Map<number, number>();
  for (const i of m.landCells) {
    const r = regions.of[i];
    const p = out[r];
    const n = w.pop[i];
    p.pop += n;
    p.cap += w.cap[i];
    p.dev += w.dev[i] * n;
    p.calm += (1 - w.unrest[i]) * n;
    if (n > top[r]) {
      top[r] = n;
      p.k0 = w.k0[i];
      p.k1 = w.k1[i];
    }
    if (w.own[i]) {
      const k = r * 65536 + w.own[i];
      held.set(k, (held.get(k) ?? 0) + n);
    }
  }
  const most = new Float32Array(regions.n);
  for (const [k, n] of held) {
    const r = Math.floor(k / 65536);
    if (n > most[r]) {
      most[r] = n;
      out[r].owner = k % 65536;
    }
  }
  for (const c of w.cities) {
    if (!c || c.dead) continue;
    // A town whose land went under this year has no market until people have moved.
    const p = out[regions.of[c.cell]];
    if (!p) continue;
    p.town += c.pop;
    p.trade += c.trade;
  }
  for (const p of out) {
    p.dev /= p.pop + 0.01;
    p.calm /= p.pop + 0.01;
  }
  return out;
}
/** How well each trade is done, from what people there know. */
const MINING = {
  bronze: 0.8,
  iron: 0.8,
  steel: 0.6,
  math: 0.3,
  gunpowder: 0.6,
  steam: 2.5,
  railways: 1.5,
  electric: 3,
};
const CRAFT = { pottery: 0.5, wheel: 0.4, masonry: 0.2, castles: 0.3, printing: 0.4, steam: 3, electric: 3 };
/** Each better ship brings back more shells, until there are far too many of them. */
const DIVING = { boats: 0.4, sailing: 0.5, compass: 1, ocean: 4, steam: 8 };
const GLASS = { pottery: 0.06, bronze: 0.2, iron: 0.3, math: 0.5, science: 3, steam: 6 };

function supply(o: Float32Array, k: number, p: Place, gift: Float32Array, size: number, goods: Good[]) {
  const hands = p.pop / (p.pop + size * 2 + 1);
  const mining = 1 + sum(p, MINING);
  const farmed = p.cap * (knows(p, 'farming') ? 0.92 : 0.25);
  for (let g = 0; g < NG; g++) {
    const q = goods[g];
    const base = gift[k + g] * hands;
    o[k + g] =
      q.need === 'metal' || q.need === 'fuel' || g === G.salt || g === G.stone ? base * mining : base;
  }
  o[k + G.grain] = farmed;
  o[k + G.herd] = knows(p, 'herding') ? gift[k + G.herd] * hands * 9 : 0;
  o[k + G.horses] = knows(p, 'riding') ? gift[k + G.horses] * hands : 0;
  o[k + G.timber] = gift[k + G.timber] * hands;
  o[k + G.cloth] = p.pop * (0.35 + 0.35 * sum(p, CRAFT)) * (0.6 + p.dev);
  o[k + G.beads] = p.pop * sum(p, GLASS) * (0.4 + p.dev) * 0.35;
  o[k + G.shells] = gift[k + G.shells] * hands * (0.3 + sum(p, DIVING));
  for (const g of [G.gold, G.silver, G.gems]) o[k + g] = gift[k + g] * hands * (0.5 + 0.5 * mining);
  if (!knows(p, 'bronze')) {
    o[k + G.copper] *= 0.3;
    o[k + G.silver] *= 0.25;
  }
  if (!knows(p, 'iron')) o[k + G.iron] = 0;
  if (!knows(p, 'steam')) o[k + G.oil] = 0;
}
/** How much more a people wants of a thing for each tool that uses it. */
const USES: Record<string, Record<string, number>> = {
  copper: { bronze: 1, electric: 3 },
  iron: { iron: 1, steel: 0.6, steam: 2, railways: 3 },
  coal: { iron: 0.15, steam: 3 },
  oil: { flight: 2, rifles: 0.3 },
  horses: { riding: 1, stirrup: 0.6 },
  stone: { masonry: 0.6, castles: 0.4 },
};
const MAGIC = { sight: 0.4, wards: 0.6, charms: 0.8, battle: 1.2, golem: 1.5, steam: 3 };
function demand(o: Float32Array, k: number, p: Place, goods: Good[]) {
  for (let g = 0; g < NG; g++) {
    const q = goods[g];
    const taste = q.need === 'luxury' ? 0.25 + 1.6 * p.dev : 1;
    const uses = USES[q.key] ? sum(p, USES[q.key]) : 1;
    o[k + g] = p.pop * q.want * taste * (q.glow ? 0.5 + sum(p, MAGIC) : uses) * SCALE[g];
  }
}
/** Brings each good to a common scale, so that at a middling age the world has about what it wants. */
const SCALE = new Array(NG).fill(1);
for (const [k, v] of Object.entries({
  fish: 0.12,
  salt: 0.24,
  copper: 0.6,
  iron: 0.6,
  gold: 0.4,
  silver: 0.22,
  gems: 0.25,
  furs: 0.08,
  spice: 0.09,
  dyes: 0.12,
  wine: 0.1,
  timber: 0.22,
  coal: 0.5,
  oil: 0.4,
  shells: 0.03,
  beads: 0.55,
  seeds: 0.16,
  stone: 0.4,
  plume: 0.28,
  horses: 0.17,
  herd: 0.33,
  cloth: 0.7,
})) {
  SCALE[G[k]] = v;
}

function contacts(w: World, regions: Regions, ps: Place[]): number[][] {
  const near: number[][] = regions.heart.map(() => []);
  const join = (a: number, b: number, c: number) => {
    if (c < 0.01 || a === b) return;
    if (foes(w, ps[a].owner, ps[b].owner)) c *= 0.2;
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      const l = near[x];
      const at = l.indexOf(y);
      if (at >= 0 && at % 2 === 0) l[at + 1] = Math.min(1.5, l[at + 1] + c);
      else l.push(y, c);
    }
  };
  for (const l of regions.links) {
    const a = ps[l.a];
    const b = ps[l.b];
    const roads = 0.5 + 0.25 * (+knows(a, 'wheel') + +knows(a, 'roads')) + (knows(a, 'railways') ? 0.6 : 0);
    const people = Math.sqrt((a.pop / (a.pop + 40)) * (b.pop / (b.pop + 40)));
    const sail = Math.max(sailRange(a.k0, a.k1), sailRange(b.k0, b.k1));
    const sea = l.far <= sail ? l.sea * (0.6 + sail * 0.05) : 0;
    join(l.a, l.b, (l.land * roads + sea) * people);
  }
  for (const r of w.routes) {
    const a = w.cities[r.a];
    const b = w.cities[r.b];
    join(regions.of[a.cell], regions.of[b.cell], r.v * 0.12);
  }
  return near;
}
/** Moves prices toward what supply and demand say, then lets merchants carry goods from cheap places to dear ones. */
function prices(e: Economy, k: Market, firstTime: boolean) {
  const { regions, goods, have, need, near } = k;
  const rel = e.rel;
  for (let i = 0; i < rel.length; i++) {
    const d = need[i];
    const s = have[i];
    const aim = d < 0.01 ? (s > 0.01 ? 0.25 : 1) : clamp(Math.sqrt((d + 0.01) / (s + 0.01)), 0.12, 9);
    rel[i] = firstTime ? aim : rel[i] + (aim - rel[i]) * 0.3;
  }
  // What it costs to carry a load, against what the load is worth. Grain hardly travels, silver goes anywhere.
  const toll = goods.map(q => (q.walks ? 0.25 : 1.1 / (1 + q.worth)) + 0.08);
  for (let a = 0; a < regions.n; a++) {
    const l = near[a];
    for (let x = 0; x < l.length; x += 2) {
      const b = l[x];
      const ease = l[x + 1];
      const pull = Math.min(0.45, ease * 0.5);
      for (let g = 0; g < NG; g++) {
        const hi = rel[a * NG + g];
        const lo = rel[b * NG + g] * (1 + toll[g] / (0.4 + ease));
        if (hi <= lo) continue;
        const move = (hi - lo) * pull;
        rel[a * NG + g] -= move;
        rel[b * NG + g] = Math.min(9, rel[b * NG + g] + move * 0.15);
      }
    }
  }
}
/** Barter works while you need little and know everyone. Many goods and many strangers are what break it. */
function strain(k: Market, r: number, rel: Float32Array): number {
  const p = k.places[r];
  const o = r * NG;
  let lacks = 0;
  let spare = 0;
  for (let g = 0; g < NG; g++) {
    const s = k.have[o + g] / (k.need[o + g] + 0.01);
    if (k.need[o + g] > 0.02 && s < 0.6 && rel[o + g] < 4.5) lacks++;
    if (k.have[o + g] > 0.05 && s > 1.5) spare++;
  }
  // The chance that the one who has what I lack also wants what I can spare.
  const match = 1 / (1 + (lacks * Math.min(lacks, spare + 1)) / 14);
  const size = k.regions.size[r];
  let met = 0;
  for (let x = 1; x < k.near[r].length; x += 2) met += k.near[r][x];
  const busy =
    0.5 * (p.pop / (p.pop + size * 5)) +
    0.9 * Math.min(1, p.town / (size * 1.6 + 4)) +
    0.3 * Math.min(1, met / 2);
  return busy * (1 - match);
}
export function survey(w: World): Market {
  const regions = regionsOf(w.m);
  const goods = goodsOf(w.m);
  const ps = places(w, regions);
  const have = new Float32Array(regions.n * NG);
  const need = new Float32Array(regions.n * NG);
  const gift = giftsOf(w.m, regions.of, regions.n);
  for (let r = 0; r < regions.n; r++) {
    supply(have, r * NG, ps[r], gift, regions.size[r], goods);
    demand(need, r * NG, ps[r], goods);
  }
  return { regions, goods, places: ps, have, need, near: contacts(w, regions, ps) };
}
export function trade(e: Economy, k: Market, firstTime: boolean) {
  // Money is wanted for itself, so whatever serves as money costs more than its use alone would explain.
  for (let r = 0; r < k.regions.n; r++) {
    const c = e.all[e.use[r]];
    if (!c || c.good < 0 || c.form === 'ledger' || (c.form === 'note' && !c.backed)) continue;
    const g = r * NG + c.good;
    k.need[g] +=
      k.places[r].pop * SCALE[c.good] * Math.min(1, e.want[r]) * (c.form === 'note' ? 0.25 : 0.7) * c.fine;
  }
  prices(e, k, firstTime);
  for (let r = 0; r < k.regions.n; r++) {
    e.want[r] += (strain(k, r, e.rel) - e.want[r]) * (firstTime ? 1 : 0.15);
  }
}
/** A god of floods changes the harvest: this year's food against an ordinary one, for the price of bread. */
export const breadIn = (e: Economy, r: number) => e.rel[r * NG + G.grain];
export { knows };
