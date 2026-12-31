// How towns build. A town takes the best material that lies near and that it can pay for. Every material wears out in its
// own time, and what burns, burns. Whenever a town has to be built again it may do it in another manner, and so styles are
// born, travel along roads, mix where two peoples meet, go out of fashion and die with the last roof.
import { V, ev, know, scar, woven } from '../core';
import { townBurns } from '../tellings';
import { clamp } from '../dmath';
import { isReal } from '../real';
import { chance, hash, pick, rint, rnd, wpick, type HasRng } from '../rng';
import { num } from '../rules';
import { TK, eraOf } from '../tech';
import type { City, Culture, World } from '../types';
import { PARTS, type Genes, type Part, type Place } from './shapes';
import { STUFF } from './stuff';

export interface Style {
  id: number;
  name: string;
  cul: number;
  y: number;
  city: number;
  genes: Genes;
  /** The colour it likes best. */ hue: number;
  /** The age of tools it was made for, 0 to 10. */ era: number;
  /** How much is put on the walls, 0 for nothing and 1 for everything. */ dress: number;
  /** Whether each new fashion adds to that, 1, or takes away, -1. */ turn: number;
  /** The name of the people or peoples in its own name. */ root: string;
  from?: number[];
  why: string;
  /** The last year anybody lived in it. */ died?: number;
  /** The most towns it ever had. */ most: number;
}
export interface Built {
  /** What most houses are made of, and since when these ones stand. */ stuff: string;
  style: number;
  y: number;
  /** year, style, material, for every time it was built again. */ log: [number, number, string][];
}
/** Taste has dice of its own, thrown for one town in one year, so that a new fashion does not move wars and harvests. */
type Dice = HasRng;
const diceFor = (w: World, c: City): Dice => ({ rng: hash(w.cfg.seed, w.year, c.id) | 0 });
const HUES = [
  0xb5473a, 0x2f6f8a, 0xd0a03a, 0x4f7f4a, 0x8a4f7a, 0xe6dcc4, 0x3a4a6a, 0xc9713f, 0x6f9a9a, 0x7a2f3a,
];
const last = (w: World, id: number) => w.styles![id - 1];
export const styleAt = (w: World, c: City): Style | null => (c.built?.style ? last(w, c.built.style) : null);
const keys = (p: Part) => Object.keys(PARTS[p]);

function placeOf(w: World, i: number, stuff: string): Place {
  const c = w.cultures[w.cul[i]];
  return {
    w,
    i,
    warm: clamp(w.m.temp[i] + w.warm),
    wet: clamp(w.m.moist[i]),
    high: clamp(w.m.rough[i] - 0.9),
    mana: clamp(w.m.mana?.[i] ?? 0),
    stuff,
    tr: c.tr,
    noimage: !!w.religions[w.rel[i]]?.teach?.includes('noimage'),
    era: eraOf(w.k0[i], w.k1[i]),
  };
}
const shape = (d: Dice, part: Part, p: Place) =>
  wpick(d, keys(part), k => {
    const f = (PARTS[part] as Record<string, { fits: (p: Place) => number }>)[k].fits(p);
    return f * f;
  })!;
/** How much of a town can afford good walls. */
const rich = (c: City) => clamp(c.trade / (4 + c.pop * 0.06)) * 0.7 + clamp(c.pop / 260) * 0.35;
/** The best material that lies near and that the town can pay for. After a fire it looks harder at what does not burn. */
export function choose(w: World, c: City, afraid = false): string {
  const i = c.cell;
  const purse = rich(c) + (afraid ? 0.15 : 0);
  let best = 'mud';
  let most = 0;
  for (const [k, s] of Object.entries(STUFF)) {
    if (s.tech && !know(w, i, TK[s.tech])) continue;
    const near = s.here(w, i);
    // What does not lie near can be carried, at a price.
    const cost = s.cost + (1 - near) * 0.35;
    if (near < 0.05) continue;
    const v = s.worth * (0.35 + near) * (afraid ? 1.2 - s.burns : 1) - Math.max(0, cost - purse) * 1.6;
    if (v > most) {
      most = v;
      best = k;
    }
  }
  return best;
}
function add(w: World, s: Omit<Style, 'id' | 'most'>): Style {
  const all = (w.styles ??= []);
  const n = { ...s, id: all.length + 1, most: 1 };
  all.push(n);
  return n;
}
/** A style out of nothing but the place. */
function native(w: World, c: City, stuff: string, d: Dice): Style {
  const cul = w.cultures[w.cul[c.cell]];
  const p = placeOf(w, c.cell, stuff);
  const genes = Object.fromEntries((Object.keys(PARTS) as Part[]).map(k => [k, shape(d, k, p)])) as Genes;
  return add(w, {
    name: unused(w, [cul.adj, `${c.name} ${cul.adj}`]) || cul.adj,
    root: cul.adj,
    cul: cul.id,
    y: w.year,
    city: c.id,
    genes,
    hue: pick(d, HUES),
    era: p.era,
    dress: genes.trim === 'plain' ? 0.1 : 0.2 + 0.3 * rnd(d),
    turn: 1,
    why: `It came out of the country: ${STUFF[stuff].name}, the weather, and what the first builders thought was beautiful`,
  });
}
/** The first of these names that no style has had yet. */
function unused(w: World, names: string[]): string {
  const taken = new Set((w.styles ?? []).map(s => s.name));
  return names.find(n => !taken.has(n)) ?? '';
}
const adjOf = (genes: Genes, k: Part) => (PARTS[k] as Record<string, { adj: string }>)[genes[k]].adj;
/** Children put a little more on the walls than their parents did, until there is no room left. Then theirs take it off. */
function dressed(old: Style, d: Dice): Pick<Style, 'dress' | 'turn'> {
  const dress = old.dress + old.turn * (0.18 + 0.3 * rnd(d));
  if (dress > 1) return { dress: 1, turn: -1 };
  if (dress < 0) return { dress: 0, turn: 1 };
  // Some generations turn round before the end of the road.
  return { dress, turn: chance(d, 0.2) ? -old.turn : old.turn };
}
/** An architect with an idea: some parts are thought again. New tools make more of them worth thinking about. */
function fashion(w: World, c: City, old: Style, stuff: string, d: Dice): Style | null {
  const p = placeOf(w, c.cell, stuff);
  const genes = { ...old.genes };
  const parts = Object.keys(PARTS) as Part[];
  const first = pick(d, parts);
  for (let k = 0; k < 2 + Math.min(2, Math.max(0, p.era - old.era)); k++) {
    const part = k ? pick(d, parts) : first;
    genes[part] = shape(d, part, p) as never;
  }
  if (genes[first] === old.genes[first]) return null;
  const cul = w.cultures[w.cul[c.cell]];
  // Whoever takes up the manner of others and changes it calls it their own.
  const root = old.cul === cul.id || old.root.includes(cul.adj) ? old.root : cul.adj;
  const others = parts.filter(k => genes[k] !== old.genes[k]);
  const name = unused(w, [
    ...others.map(k => `${adjOf(genes, k)} ${root}`),
    `${c.name} ${root}`,
    ...others.map(k => `${adjOf(genes, k)} ${c.name} ${root}`),
  ]);
  if (!name) return null;
  const s = add(w, {
    name,
    root,
    cul: cul.id,
    y: w.year,
    city: c.id,
    genes,
    hue: chance(d, 0.5) ? pick(d, HUES) : old.hue,
    era: p.era,
    ...dressed(old, d),
    from: [old.id],
    why:
      p.era > old.era
        ? `They had new tools in ${V(c)}, and saw no more sense in ${says(old, first)}`
        : `Somebody in ${V(c)} was tired of ${says(old, first)}`,
  });
  ev(
    w,
    'culture',
    c.pop > 60 && w.year > 600 && chance(d, 0.12) ? 1 : 0,
    `They begin to build in a new way in ${V(c)}: ${says(s, first)}. It will be called ${name}. The old people call it something else`,
    c.cell,
  );
  return s;
}
/** Two ways of building in one town, until nobody can say which door came from where. */
function mixed(w: World, c: City, a: Style, b: Style, ruled: boolean, d: Dice): Style | null {
  const old = w.styles!.find(
    s => s.from?.length === 2 && s.from.includes(a.id) && s.from.includes(b.id) && w.year - s.y < 300,
  );
  if (old) return old;
  // The walls stay and the roof is new. Which one gave the rest is luck.
  const genes = { ...a.genes, roof: b.genes.roof };
  for (const k of ['tower', 'trim'] as const) if (chance(d, 0.5)) genes[k] = b.genes[k] as never;
  const both = `${a.root.split(' ')[0]} and ${b.root.split(' ').pop()}`;
  const name = unused(w, [both, `${adjOf(genes, 'roof')} ${both}`, `${c.name} ${both}`]);
  if (!name) return null;
  const s = add(w, {
    name,
    root: both,
    cul: w.cul[c.cell],
    y: w.year,
    city: c.id,
    genes,
    hue: a.hue,
    era: eraOf(w.k0[c.cell], w.k1[c.cell]),
    dress: (a.dress + b.dress) / 2,
    turn: b.turn,
    from: [a.id, b.id],
    why: ruled
      ? `${V(c)} was ruled by strangers, who wanted their own roofs over their heads. The walls stayed as they were`
      : `In ${V(c)} the two ways of building stood next to each other for so long that the houses married first`,
  });
  ev(
    w,
    'culture',
    c.pop > 40 && chance(d, 0.35) ? 1 : 0,
    `The builders of ${V(c)} put ${says(b, 'roof')} on ${a.name} walls, and it stays up. Others come to look, and then to copy`,
    c.cell,
  );
  return s;
}
const says = (s: Style, p: Part) => (PARTS[p] as Record<string, { says: string }>)[s.genes[p]].says;
export const saysPart = says;

/** How much a style still says to people. What every grandfather lived in says less each year. */
function fresh(w: World, s: Style): number {
  const age = ((w.year - s.y) / 260) * num(w, 'building.fashion');
  return 1 / (1 + age * age);
}
/** What the young of a people build in: its newest way that has caught on in more than one town. */
function newest(w: World, cul: number): Style | null {
  const all = w.styles!;
  for (let k = all.length - 1; k >= 0; k--) {
    if (all[k].cul === cul && !all[k].died && all[k].most > 1) return all[k];
  }
  return null;
}
/** How likely it is that a town has had enough of a style. The seat of a ruler and rich towns can afford to. */
function restless(w: World, c: City, s: Style): number {
  const age = clamp((w.year - s.y - 60) / 300);
  const tools = clamp((eraOf(w.k0[c.cell], w.k1[c.cell]) - s.era) * 0.3);
  const p = w.own[c.cell] ? w.pol[w.own[c.cell]] : null;
  const leads = p?.cap === c.cell ? 1 : rich(c) * 0.3;
  const curious = 0.5 + w.cultures[w.cul[c.cell]].tr[4];
  return clamp((age + tools) * leads * curious * 0.5 * num(w, 'building.fashion'), 0, 0.8);
}
/** Which manner a town takes when it is built again. */
function manner(w: World, c: City, stuff: string): Style {
  const d = diceFor(w, c);
  const cul = w.cultures[w.cul[c.cell]];
  const mine = styleAt(w, c);
  const home = cul.style ? last(w, cul.style) : null;
  if (!home) {
    const near = mine && !mine.died ? mine : null;
    const s = near ?? native(w, c, stuff, d);
    cul.style = s.id;
    return s;
  }
  if (isReal(w)) return home;
  const pull = new Map<Style, number>();
  const more = (s: Style | null, v: number) => s && pull.set(s, (pull.get(s) ?? 0) + v * fresh(w, s));
  more(home, 2.2);
  more(newest(w, cul.id), 1);
  more(mine, 1.4);
  const p = w.own[c.cell] ? w.pol[w.own[c.cell]] : null;
  if (p && p.cap !== c.cell && w.city[p.cap]) more(styleAt(w, w.cities[w.city[p.cap]]), 0.4 + p.legit * 0.9);
  for (const r of w.routes) {
    const o = r.a === c.id ? r.b : r.b === c.id ? r.a : 0;
    if (o) {
      more(
        styleAt(w, w.cities[o]),
        0.22 * num(w, 'building.copy') * clamp(w.cities[o].pop / (10 + c.pop), 0.2, 2.5),
      );
    }
  }
  const all = [...pull].sort((a, b) => b[1] - a[1] || a[0].id - b[0].id);
  const s = wpick(d, all, x => x[1]) ?? all[0];
  const taken = s[0];
  // Where strangers rule, both ways of building stand in one street sooner than where they only trade.
  const ruled = !!p && w.cul[p.cap] !== w.cul[c.cell];
  const other = mine && mine !== taken ? mine : home !== taken ? home : null;
  const strange = other && other.cul !== taken.cul && !akin(other, taken);
  if (strange && chance(d, (ruled ? 0.3 : 0.16) * num(w, 'building.mix'))) {
    const both = mixed(w, c, other, taken, ruled, d);
    if (both) return both;
  }
  if (c.pop > 12 && chance(d, restless(w, c, taken))) return fashion(w, c, taken, stuff, d) ?? taken;
  return taken;
}
/** One came out of the other, or both already speak of the same people. */
const akin = (a: Style, b: Style) =>
  !!a.from?.includes(b.id) ||
  !!b.from?.includes(a.id) ||
  a.root.split(' and ').some(x => b.root.split(' and ').includes(x));
function raise(w: World, c: City, stuff: string) {
  const s = manner(w, c, stuff);
  const b = (c.built ??= { stuff, style: s.id, y: w.year, log: [] });
  Object.assign(b, { stuff, style: s.id, y: w.year });
  const l = b.log[b.log.length - 1];
  if (!l || l[1] !== s.id || l[2] !== stuff) b.log.push([w.year, s.id, stuff]);
  if (b.log.length > 24) b.log.splice(1, 1);
}
/** Dry years, open fires, close walls. */
function fire(w: World, c: City, s: string) {
  const i = c.cell;
  const guard = c.civic?.built.firewatch ? 1 : 0;
  const p =
    0.0045 * STUFF[s].burns * clamp(c.pop / 14, 0, 2.2) * (0.5 + w.m.tinder[i]) * (1 - clamp(guard * 0.7));
  if (!chance(w, p * num(w, 'building.fire'))) return false;
  const bad = 0.25 + 0.5 * STUFF[s].burns * chanceOf(w);
  scar(w, c, bad, 'when it burned');
  c.pop *= 1 - bad * 0.07;
  c.trade *= 1 - bad * 0.4;
  c.fires = (c.fires ?? 0) + 1;
  const wise = choose(w, c, true);
  const big = c.pop > 70;
  ev(
    w,
    'city',
    big && chance(w, 0.6) ? 1 : 0,
    woven(w, ...townBurns(V(c), 2 + rint(w, 4), STUFF[s].name, STUFF[wise].name, c.fires)),
    c.cell,
  );
  raise(w, c, wise);
  return true;
}
const chanceOf = (w: World) => rint(w, 100) / 100;
export function building(w: World) {
  const used = new Map<number, number>();
  for (const c of w.cities) {
    if (!c || c.dead || !w.m.land[c.cell] || c.high) continue;
    if (!c.built) {
      raise(w, c, choose(w, c));
      continue;
    }
    const b = c.built;
    used.set(b.style, (used.get(b.style) ?? 0) + 1);
    if (fire(w, c, b.stuff)) continue;
    const age = w.year - b.y;
    const worn = age > STUFF[b.stuff].lasts * num(w, 'building.lasts') * (0.8 + ((c.id * 37) % 40) / 100);
    const wrecked = c.scars?.[c.scars.length - 1]?.[0] === w.year - 1 && c.scars[c.scars.length - 1][1] > 0.5;
    // A town that has grown fat pulls itself down out of pride.
    const proud = age > 60 && (w.year + c.id) % 20 === 0 && rich(c) > 0.5 && chance(w, 0.12);
    if (!worn && !wrecked && !proud) continue;
    const was = b.stuff;
    const s = choose(w, c);
    raise(w, c, s);
    if (s !== was) turn(w, c, s, was);
  }
  if (w.year % 10 || !w.styles) return;
  for (const s of w.styles) {
    const n = used.get(s.id) ?? 0;
    s.most = Math.max(s.most, n);
    if (s.died && n) delete s.died;
    else if (!s.died && !n && w.year - s.y > 30) gone(w, s);
  }
  for (const c of w.cultures) if (c && !c.died && c.style) settle(w, c);
}
function turn(w: World, c: City, s: string, was: string) {
  const first = !w.firsts[`build ${s}`];
  if (first) w.firsts[`build ${s}`] = w.year;
  const news = `build ${s} ${w.cul[c.cell]}`;
  if (w.firsts[news]) return;
  w.firsts[news] = w.year;
  ev(
    w,
    'city',
    first && w.year > 100 ? 1 : 0,
    `${V(c)} is built again, of ${STUFF[s].name} where it was ${STUFF[was].name}${first ? `. ${STUFF[s].says}` : ''}`,
    c.cell,
  );
}
function gone(w: World, s: Style) {
  s.died = w.year;
  if (s.most < 3 || isReal(w)) return;
  ev(
    w,
    'culture',
    s.most > 12 && chance(w, 0.3) ? 1 : 0,
    `The last house in the ${s.name} style comes down. Once ${s.most} towns looked like that. Nobody remembers how the ${s.genes.roof === 'flat' ? 'walls' : 'roof'} stayed up`,
    w.cultures[s.cul].home,
  );
}
/** A people takes for its own whatever most of its towns are built in. */
function settle(w: World, c: Culture) {
  const n = new Map<number, number>();
  for (const t of w.cities) {
    if (t && !t.dead && t.built && w.cul[t.cell] === c.id) {
      n.set(t.built.style, (n.get(t.built.style) ?? 0) + Math.sqrt(t.pop));
    }
  }
  let best = 0;
  let most = 0;
  for (const [s, v] of n) {
    if (v > most * (s === c.style ? 0.8 : 1)) {
      most = v;
      best = s;
    }
  }
  if (best) c.style = best;
}
