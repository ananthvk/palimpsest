// Families that carry something. It begins with something that really happened to one person: they killed an old beast
// and drank from the wound, or made a friend of one, or were born where the ground hums, or are the grandchild of somebody
// who became a god. It thins with every generation unless two such families marry. Now and then a child has all of it.
// Other families only say so.
import { P, V, ev } from '../core';
import { clamp } from '../dmath';
import { personName } from '../language';
import { nearCity } from '../land';
import { chance, pick, rnd, wpick } from '../rng';
import { num } from '../rules';
import { monarchic, newDyn } from '../realm';
import type { Beast } from '../life';
import type { Lair } from '../beastmind';
import type { Polity, World } from '../types';
import { GIFTS, lend, type Gift, type GiftKey } from './gifts';

export type Source = 'drank' | 'friend' | 'mana' | 'god' | 'claim';
export interface Heir {
  y: number;
  name: string;
  /** How much of the gift this one has, 0 to 1. */ v: number;
  /** The realm they rule, or 0. */ pol: number;
}
export interface Line {
  id: number;
  house: string;
  y: number;
  source: Source;
  /** What it goes back to, as a link where there is a page for it. */ of: string;
  first: string;
  gifts: GiftKey[];
  strong: number;
  heirs: Heir[];
  /** The ruling house it is, if it rules anywhere. */ dyn?: number;
  /** Where it lives when it does not. */ city: number;
  /** Lines that married into it. */ met: number[];
  died?: number;
}
export const begin = (w: World) => (w.bloods ??= []);
export const L = (x: Line) => `[[h${x.id}|${x.house}]]`;
const alive = (w: World) => begin(w).filter(x => !x.died);
const plain = (s: string) => s.split(',')[0].split(' ')[0];

function giftsFor(w: World, f: (g: Gift) => number, n: number): GiftKey[] {
  const all = Object.keys(GIFTS) as GiftKey[];
  const o: GiftKey[] = [];
  for (let k = 0; k < n; k++) {
    const g = wpick(
      w,
      all.filter(x => !o.includes(x)),
      x => f(GIFTS[x]),
    );
    if (g) o.push(g);
  }
  return o;
}
function start(w: World, x: Omit<Line, 'id' | 'heirs' | 'met' | 'y'>, pol: number): Line {
  const line: Line = {
    ...x,
    id: begin(w).length + 1,
    y: w.year,
    met: [],
    heirs: [{ y: w.year, name: x.first, v: x.strong, pol }],
  };
  begin(w).push(line);
  return line;
}
const capital = (w: World, p: Polity) =>
  w.city[p.cap] || w.cities.find(c => c && !c.dead && w.own[c.cell] === p.id)?.id || 0;
const tellGift = (g: GiftKey[]) => g.map(k => GIFTS[k].says).join(', and ');

/** Somebody came back from a lair. */
function fromBeasts(w: World) {
  for (const q of w.lairs ?? []) {
    const f = q.foes[q.foes.length - 1];
    if (!f || f.y !== w.year || (f.end !== 'slew' && f.end !== 'friend') || !f.pol) continue;
    const p = w.pol[f.pol];
    const b = w.m.nat?.beasts.find(x => x.id === q.beast);
    if (!b || p.died || !chance(w, 0.8 * num(w, 'bloodlines.often'))) continue;
    taste(w, q, b, p, f.who, f.end as 'slew' | 'friend');
  }
}
function taste(w: World, q: Lair, b: Beast, p: Polity, who: string, end: 'slew' | 'friend') {
  const royal = plain(who) === plain(p.ruler.name) && !who.includes(',');
  const name = plain(who);
  const city = capital(w, p);
  if (!city) return;
  const gifts = giftsFor(w, g => g.beast?.(b) ?? 0, chance(w, 0.25) ? 2 : 1);
  if (!gifts.length) return;
  const beast = `[[b${q.id}|${q.name}]]`;
  const x = start(
    w,
    {
      house: royal ? w.dyn[p.dyn].name : `House of ${name}`,
      source: end === 'slew' ? 'drank' : 'friend',
      of: beast,
      first: name,
      gifts,
      strong: 0.7 + 0.3 * rnd(w),
      dyn: royal ? p.dyn : undefined,
      city,
    },
    royal ? p.id : 0,
  );
  if (royal) lend(p.ruler, gifts, x.strong);
  ev(
    w,
    'ruler',
    2,
    end === 'slew'
      ? `${name} was thirsty after ${beast} fell, and drank what there was. Since then ${tellGift(gifts)
          .replace(/\bthey\b/g, 'the hero')
          .replace(/\bthem\b/g, 'the hero')
          .replace(/\btheir\b/g, 'the hero’s')
          .replace('hero see ', 'hero sees ')
          .replace('hero hear ', 'hero hears ')
          .replace('hero lift ', 'hero lifts ')
          .replace('hero dream ', 'hero dreams ')}. ${L(x)} begins here`
      : `${beast} gives ${name} a cup of its own blood, as one gives a friend a key. ${L(x)} begins here`,
    q.cell,
  );
}
/** A ruler born where the ground hums, or the grandchild of a god. */
function fromHeaven(w: World, p: Polity) {
  const r = p.ruler;
  const m = w.m.mana?.[p.cap] ?? 0;
  if (m > 0.6 && chance(w, 0.06 * num(w, 'bloodlines.often'))) {
    const gifts = giftsFor(w, g => g.mana ?? 0, 1);
    const x = start(
      w,
      {
        house: w.dyn[p.dyn].name,
        source: 'mana',
        of: `the ground at ${nearCity(w, p.cap)}`,
        first: r.name,
        gifts,
        strong: 0.5 + 0.4 * rnd(w),
        dyn: p.dyn,
        city: capital(w, p),
      },
      p.id,
    );
    lend(r, gifts, x.strong);
    ev(
      w,
      'ruler',
      1,
      `${r.name} of ${P(p)} was born where the ground hums, and it shows: ${GIFTS[gifts[0]].mark}. People begin to speak of the blood of ${L(x)}`,
      p.cap,
    );
    return;
  }
  const c = w.divine?.cults.find(q => q.was === 'mortal' && q.rose && q.ref === p.id && w.year - q.rose < 90);
  if (c && !begin(w).some(q => q.source === 'god' && q.of === c.name) && chance(w, 0.4)) {
    const gifts = giftsFor(w, g => g.god ?? 0, chance(w, 0.4) ? 2 : 1);
    const x = start(
      w,
      {
        house: w.dyn[p.dyn].name,
        source: 'god',
        of: c.name,
        first: r.name,
        gifts,
        strong: 0.9,
        dyn: p.dyn,
        city: capital(w, p),
      },
      p.id,
    );
    lend(r, gifts, x.strong);
    ev(
      w,
      'ruler',
      2,
      `${r.name} of ${P(p)} comes from the family of ${c.name}, who is a god now. ${GIFTS[gifts[0]].mark[0].toUpperCase()}${GIFTS[gifts[0]].mark.slice(1)}. ${L(x)} will not let anybody forget it`,
      p.cap,
    );
    return;
  }
  // A weak crown looks for an ancestor.
  const dead = (w.lairs ?? []).filter(q => q.gone && w.year - q.gone > 120);
  if (p.legit < 0.45 && dead.length && chance(w, 0.03 * num(w, 'bloodlines.lies'))) {
    const q = pick(w, dead);
    const x = start(
      w,
      {
        house: w.dyn[p.dyn].name,
        source: 'claim',
        of: `[[b${q.id}|${q.name}]]`,
        first: r.name,
        gifts: [],
        strong: 0,
        dyn: p.dyn,
        city: capital(w, p),
      },
      p.id,
    );
    p.legit = clamp(p.legit + 0.08);
    ev(
      w,
      'ruler',
      1,
      `${L(x)} of ${P(p)} finds proof that an ancestor drank the blood of ${x.of}. The proof is very old, and the ink on it is still wet`,
      p.cap,
    );
  }
}
const THIN = [0.55, 0.85];
/** A child: some of what the parent had, and what the other parent brought. */
function child(w: World, x: Line, name: string, pol: number, other?: Line) {
  let v = x.strong * (THIN[0] + (THIN[1] - THIN[0]) * rnd(w)) * num(w, 'bloodlines.keeps');
  if (other) {
    v = Math.max(v, other.strong * 0.7) + 0.4 * Math.min(v, other.strong);
    for (const g of other.gifts) if (!x.gifts.includes(g)) x.gifts.push(g);
    if (!x.met.includes(other.id)) x.met.push(other.id);
  }
  const back = x.gifts.length > 0 && !other && v < 0.4 && chance(w, 0.07);
  if (back) v = 0.75 + 0.25 * rnd(w);
  x.strong = clamp(v);
  x.heirs.push({ y: w.year, name, v: x.strong, pol });
  if (x.heirs.length > 60) x.heirs.splice(1, 1);
  return back;
}
/** A new head on the throne. */
function succession(w: World, p: Polity) {
  const r = p.ruler;
  r.bred = true;
  let x = alive(w).find(q => q.dyn === p.dyn);
  const wed = [...p.relto].find(([, rel]) => rel.tie)?.[0];
  const other =
    wed && w.pol[wed] && !w.pol[wed].died
      ? alive(w).find(q => q.dyn === w.pol[wed].dyn && q !== x && q.gifts.length)
      : undefined;
  if (!x) {
    if (other && chance(w, 0.25)) {
      x = start(
        w,
        {
          house: w.dyn[p.dyn].name,
          source: other.source,
          of: other.of,
          first: r.name,
          gifts: [...other.gifts],
          strong: other.strong * 0.6,
          dyn: p.dyn,
          city: capital(w, p),
        },
        p.id,
      );
      x.met.push(other.id);
      lend(r, x.gifts, x.strong);
      ev(
        w,
        'ruler',
        0,
        `${r.name} of ${P(p)} has it from the mother's side: ${GIFTS[x.gifts[0]].mark}. The blood of ${L(other)} has married well`,
        p.cap,
      );
      return;
    }
    fromHeaven(w, p);
    return;
  }
  const mix = other && chance(w, 0.3) ? other : undefined;
  const back = child(w, x, r.name, p.id, mix);
  lend(r, x.gifts, x.strong);
  if (mix) {
    ev(
      w,
      'ruler',
      1,
      `Two old bloods meet in ${r.name} of ${P(p)}: ${L(x)} and ${L(mix)}. ${upper(tellGift(x.gifts))}. The nurses ask for more money`,
      p.cap,
    );
  } else if (back) {
    ev(
      w,
      'ruler',
      2,
      `Nobody had thought about the blood of ${L(x)} for a long time. Then ${r.name} of ${P(p)} grows up, and ${GIFTS[x.gifts[0]].mark}`,
      p.cap,
    );
  }
}
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Those who carry it and rule nothing: they live, marry, and sometimes marry up. */
function private_(w: World, x: Line) {
  const last = x.heirs[x.heirs.length - 1];
  if (w.year - last.y < 24 || !chance(w, 0.12)) return;
  const c = w.cities[x.city];
  if (!c || c.dead || chance(w, 0.05)) {
    x.died = w.year;
    return;
  }
  const cul = w.cultures[w.cul[c.cell]];
  const name = personName(w, w.langs, cul.lang, chance(w, 0.5));
  const p = w.own[c.cell] ? w.pol[w.own[c.cell]] : null;
  if (
    p &&
    monarchic(p.gov) &&
    p.ruler.beast === undefined &&
    x.strong > 0.12 &&
    chance(w, 0.12 + 0.15 * x.strong)
  ) {
    const host = alive(w).find(q => q.dyn === p.dyn);
    if (host) {
      child(w, host, p.ruler.name, p.id, x);
      x.died = w.year;
      return;
    }
    x.dyn = p.dyn;
    child(w, x, name, 0);
    ev(
      w,
      'ruler',
      1,
      `${name} of ${L(x)} marries into the palace of ${P(p)}. Nobody at the wedding mentions that ${tellGift(x.gifts)}`,
      p.cap,
    );
    x.house = w.dyn[p.dyn].name;
    return;
  }
  // People follow somebody like that, when the crown is not worth following.
  if (p && x.strong > 0.5 && p.legit < 0.3 && p.unrest > 0.4 && monarchic(p.gov) && chance(w, 0.25)) {
    x.dyn = newDyn(w, w.cul[c.cell], p.id, x.first);
    x.house = w.dyn[x.dyn].name;
    w.dyn[p.dyn].to = w.year;
    p.dyn = x.dyn;
    p.ruler.dyn = x.dyn;
    child(w, x, name, 0);
    p.legit = clamp(p.legit + 0.2);
    ev(
      w,
      'ruler',
      2,
      `${P(p)} is tired of its crown and takes ${L(x)} of ${V(c)} into it, because ${tellGift(x.gifts)}`,
      p.cap,
    );
    return;
  }
  child(w, x, name, 0);
}
export function bloodlines(w: World) {
  fromBeasts(w);
  for (const id of w.alive) {
    const p = w.pol[id];
    if (
      p.died ||
      p.ruler.bred ||
      p.ruler.beast !== undefined ||
      p.ruler.mind !== undefined ||
      !monarchic(p.gov)
    ) {
      continue;
    }
    succession(w, p);
  }
  for (const x of begin(w)) {
    if (x.died) continue;
    if (x.dyn !== undefined) {
      const seat = w.alive.map(k => w.pol[k]).find(p => p.dyn === x.dyn && monarchic(p.gov));
      if (!seat) {
        // The house has lost its throne. The blood has not gone anywhere.
        const last = x.heirs[x.heirs.length - 1];
        x.dyn = undefined;
        const p = last.pol ? w.pol[last.pol] : null;
        const c = p && w.city[p.cap] ? w.cities[w.city[p.cap]] : w.cities[x.city];
        if (c && !c.dead) x.city = c.id;
        if (x.source === 'claim') x.died = w.year;
      } else x.city = capital(w, seat) || x.city;
    } else private_(w, x);
    if (!x.died && x.gifts.length && x.strong < 0.02 && x.heirs.length > 14) x.died = w.year;
  }
}
/** Somebody of the blood who lives among a people and has enough of it to be of use against a beast. */
export function champion(w: World, cul: number): { who: string; good: number } | null {
  const x = alive(w).find(
    q => q.dyn === undefined && q.strong > 0.3 && q.gifts.length && w.cul[w.cities[q.city]?.cell] === cul,
  );
  if (!x) return null;
  const fight = Math.max(...x.gifts.map(g => GIFTS[g].fight));
  return { who: `${x.heirs[x.heirs.length - 1].name}, of the ${L(x)}`, good: 0.4 * fight * x.strong };
}
