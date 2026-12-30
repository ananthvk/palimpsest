// How towns build. A town takes the best material that lies near and that it can pay for. Every material wears out in its
// own time, and what burns, burns. Whenever a town has to be built again it may do it in another manner, and so styles are
// born, travel along roads, mix where two peoples meet, go out of fashion and die with the last roof.
import { V, ev, know, scar } from '../core';
import { clamp } from '../dmath';
import { isReal } from '../real';
import { chance, pick, rint, wpick } from '../rng';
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
const shape = (w: World, part: Part, p: Place) =>
  wpick(w, keys(part), k => {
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
function native(w: World, c: City, stuff: string): Style {
  const cul = w.cultures[w.cul[c.cell]];
  const p = placeOf(w, c.cell, stuff);
  const genes = Object.fromEntries((Object.keys(PARTS) as Part[]).map(k => [k, shape(w, k, p)])) as Genes;
  return add(w, {
    name: cul.adj,
    cul: cul.id,
    y: w.year,
    city: c.id,
    genes,
    hue: pick(w, HUES),
    why: `It came out of the country: ${STUFF[stuff].name}, the weather, and what the first builders thought was beautiful`,
  });
}
const NEW: Record<string, string[]> = { early: ['Later', 'High', 'Tall'], late: ['New', 'Bright', 'Bare'] };
function named(w: World, base: string): string {
  const era = Math.max(...w.alive.map(p => eraOf(w.k0[w.pol[p].cap], w.k1[w.pol[p].cap])), 0);
  const words = NEW[era > 5 ? 'late' : 'early'];
  const bare = base.replace(/^(Later|High|Tall|New|Bright|Bare) /, '');
  const all = new Set(w.styles!.map(s => s.name));
  return [...words, 'Second', 'Third', 'Last'].map(x => `${x} ${bare}`).find(n => !all.has(n)) ?? '';
}
/** An architect with an idea: one or two parts are thought again. */
function fashion(w: World, c: City, old: Style, stuff: string): Style | null {
  const name = named(w, old.name);
  if (!name) return null;
  const p = placeOf(w, c.cell, stuff);
  const genes = { ...old.genes };
  const parts = Object.keys(PARTS) as Part[];
  const a = pick(w, parts);
  for (const k of [a, pick(w, parts)]) genes[k] = shape(w, k, p) as never;
  if (genes[a] === old.genes[a]) return null;
  const s = add(w, {
    name,
    cul: w.cul[c.cell],
    y: w.year,
    city: c.id,
    genes,
    hue: chance(w, 0.5) ? pick(w, HUES) : old.hue,
    from: [old.id],
    why: `Somebody in ${V(c)} was tired of ${says(old, a)}`,
  });
  ev(
    w,
    'culture',
    c.pop > 60 && w.year > 600 && chance(w, 0.25) ? 1 : 0,
    `They begin to build in a new way in ${V(c)}: ${says(s, a)}. It will be called ${name}. The old people call it something else`,
    c.cell,
  );
  return s;
}
/** Two ways of building in one town, until nobody can say which door came from where. */
function mixed(w: World, c: City, a: Style, b: Style): Style {
  const old = w.styles!.find(s => s.from?.length === 2 && s.from.includes(a.id) && s.from.includes(b.id));
  if (old) return old;
  const genes = { ...a.genes };
  for (const k of Object.keys(PARTS) as Part[]) if (chance(w, 0.5)) genes[k] = b.genes[k] as never;
  const bare = (s: Style) => s.name.split(' ').pop()!;
  const s = add(w, {
    name: `${bare(a)} and ${bare(b)}`,
    cul: w.cul[c.cell],
    y: w.year,
    city: c.id,
    genes,
    hue: chance(w, 0.5) ? a.hue : b.hue,
    from: [a.id, b.id],
    why: `In ${V(c)} two peoples built next to each other for so long that the houses married first`,
  });
  ev(
    w,
    'culture',
    c.pop > 40 && chance(w, 0.35) ? 1 : 0,
    `The builders of ${V(c)} put ${says(b, 'roof')} on ${a.name} walls, and it stays up. Others come to look, and then to copy`,
    c.cell,
  );
  return s;
}
const says = (s: Style, p: Part) => (PARTS[p] as Record<string, { says: string }>)[s.genes[p]].says;
export const saysPart = says;

/** Which manner a town takes when it is built again. */
function manner(w: World, c: City, stuff: string): Style {
  const cul = w.cultures[w.cul[c.cell]];
  const mine = styleAt(w, c);
  const home = cul.style ? last(w, cul.style) : null;
  if (!home) {
    const near = mine && !mine.died ? mine : null;
    const s = near ?? native(w, c, stuff);
    cul.style = s.id;
    return s;
  }
  if (isReal(w)) return home;
  const pull = new Map<Style, number>([[home, 2.2]]);
  const more = (s: Style | null, v: number) => s && pull.set(s, (pull.get(s) ?? 0) + v);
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
  const s = wpick(w, all, x => x[1])![0];
  const other = mine && mine !== s ? mine : home !== s ? home : null;
  const kin = (a: Style, b: Style) => a.from?.includes(b.id) || b.from?.includes(a.id);
  if (other && !kin(s, other) && chance(w, 0.16 * num(w, 'building.mix'))) return mixed(w, c, other, s);
  if (w.year - s.y > 180 && c.pop > 12 && chance(w, 0.1 + 0.3 * w.cultures[w.cul[c.cell]].tr[4])) {
    return fashion(w, c, s, stuff) ?? s;
  }
  return s;
}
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
    wise !== s
      ? `${V(c)} burns for ${2 + rint(w, 4)} days. It was built of ${STUFF[s].name}. From now on it is built of ${STUFF[wise].name}, by order`
      : `${V(c)} burns for ${2 + rint(w, 4)} days, and is built again of ${STUFF[s].name}, as it was`,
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
