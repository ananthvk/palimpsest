// Things that people cannot stop taking. A habit brings somebody gold and somebody else trouble. Rulers forbid it, which
// makes it dearer and moves it into the dark. And now and then a country goes to war for the right to sell it.
import { P, V, ev, fresh, woven, F } from '../core';
import { allowed } from '../state-told';
import { holyPlant } from '../small-told';
import { clamp } from '../dmath';
import { nearCity } from '../land';
import { apart } from '../around';
import { sailRange } from '../realm';
import { chance } from '../rng';
import { num } from '../rules';
import type { Polity, Religion, World } from '../types';
import { power, war } from '../war';
import { doseOf, herbName, strongest, type Herbs } from './index';
import { EFFECTS, plantOf, type Effect } from './parts';

/** What a realm cannot leave alone. */
export interface Habit {
  key: string;
  /** Part of the people who need it, 0 to 1. */ share: number;
  since: number;
  /** The realm that sells it, or 0 when it is made at home. */ from: number;
  /** The year it was forbidden, or 0. */ ban: number;
  /** A war about it, by id. */ war?: number;
}
export interface Ban {
  y: number;
  pol: number;
  key: string;
  /** The year it was allowed again, and why. */ to?: number;
  why?: string;
}
const EVERY = 4;
/** Whether it grows, or is made, in the country of a realm. */
function homemade(w: World, p: Polity, key: string): boolean {
  if (key[0] === 'm') return w.herbs!.mixes[+key.slice(1)].cul === p.cul;
  const b = plantOf(w.m, key).biomes;
  return (
    b.includes(w.m.biome[p.cap]) ||
    w.cities.some(c => c && !c.dead && w.own[c.cell] === p.id && b.includes(w.m.biome[c.cell]))
  );
}
function seller(w: World, p: Polity, key: string): number {
  if (homemade(w, p, key)) return 0;
  let best = 0;
  let rich = -1;
  for (const [q] of p.relto) {
    const o = w.pol[q];
    if (!o || o.died || !w.cultures[o.cul].herbs?.[key] || !homemade(w, o, key) || o.income <= rich) continue;
    best = q;
    rich = o.income;
  }
  return best || -1;
}
export function habits(w: World, h: Herbs) {
  for (const id of w.alive) {
    const p = w.pol[id];
    if ((id + w.year) % EVERY || p.cells < 5) continue;
    if (!p.habit) begin(w, p);
    else live(w, h, p, p.habit);
  }
  if (w.year % 9 === 4) for (const r of w.religions) if (r && !r.died) hallow(w, r);
}
function begin(w: World, p: Polity) {
  const known = w.cultures[p.cul].herbs;
  if (!known || !chance(w, 0.05 * num(w, 'herbs.craving'))) return;
  let key = '';
  let hook = 0.3;
  for (const k in known) {
    const d = doseOf(w, k);
    if (d && d.hook > hook && seller(w, p, k) >= 0) {
      hook = d.hook;
      key = k;
    }
  }
  if (!key) return;
  p.habit = { key, share: 0.01, since: w.year, from: seller(w, p, key), ban: 0 };
}
function live(w: World, h: Herbs, p: Polity, q: Habit) {
  const d = doseOf(w, q.key);
  if (!d) {
    p.habit = undefined;
    return;
  }
  q.from = seller(w, p, q.key);
  const o = q.from > 0 ? w.pol[q.from] : null;
  const pull = d.hook * (q.ban ? 0.45 : 1) * (q.from < 0 ? 0 : 1) * num(w, 'herbs.craving');
  q.share = clamp(q.share + q.share * (0.34 * pull * (1 - q.share * 2.2) - 0.09) + 0.0004, 0, 0.45);
  const share = q.share;
  p.gold -= p.income * share * (o ? 0.7 : 0.25) * EVERY * 0.3;
  if (o) o.gold += p.income * share * 0.5 * EVERY * 0.3;
  for (const c of w.cities) {
    if (!c || c.dead || w.own[c.cell] !== p.id) continue;
    w.dev[c.cell] *= 1 - 0.035 * share * EVERY;
    if (q.ban && c.civic) c.civic.crime = clamp(c.civic.crime + share * 0.35);
  }
  if (share < 0.004) {
    p.habit = undefined;
    return;
  }
  const name = herbName(w, q.key);
  if (q.war !== undefined) after(w, h, p, q, name);
  else if (!q.ban && share > 0.07) forbid(w, h, p, q, name);
  else if (q.ban) dark(w, h, p, q, name, o);
}
/** A careful ruler sees the empty workshops. A pious one sees something else. */
function forbid(w: World, h: Herbs, p: Polity, q: Habit, name: string) {
  const strict = 0.25 * p.ruler.stew + 0.35 * p.ruler.piety + 0.2 * (1 - p.ruler.dipl);
  if (!chance(w, strict * q.share * 0.9)) return;
  q.ban = w.year;
  h.bans.push({ y: w.year, pol: p.id, key: q.key });
  const r = w.religions[p.rel];
  const holy = r?.sacred?.key === q.key;
  if (holy) {
    p.legit = clamp(p.legit - 0.2);
    for (const i of w.m.landCells) {
      if (w.own[i] === p.id && w.rel[i] === r.id) w.unrest[i] = clamp(w.unrest[i] + 0.25);
    }
  }
  const one = Math.round(1 / q.share);
  ev(
    w,
    'state',
    p.cells > 60 ? 1 : 0,
    holy
      ? `${p.ruler.name} of ${P(p)} forbids ${name}, although the temples pray with it. Priests are arrested with their pockets full`
      : fresh(w, [
          `One in ${one} people of ${P(p)} cannot start a day without ${name}. ${p.ruler.name} forbids it. The price doubles by evening`,
          `${P(p)} burns every chest of ${name} it can find in public. People stand downwind`,
          `${p.ruler.name} counts the empty workshops of ${P(p)}, asks what everybody is doing instead, and forbids ${name}`,
          `It is against the law of ${P(p)} to own ${name} from tonight. This evening is very lively`,
          `One in ${one} people of ${P(p)} takes ${name}. ${p.ruler.name} forbids it, and one in ${one} people is a criminal by morning`,
          `${p.ruler.name} of ${P(p)} makes ${name} a crime, after finding the palace guard asleep`,
        ]),
    p.cap,
  );
}
/** One such war is remembered for a long time by those who paid for it. */
const foughtLately = (w: World, seller: Polity) =>
  w.wars.some(x => x?.good && x.a[0] === seller.id && w.year - x.from < 80);
/** What a ban does: some stop, some hide, and whoever sold it has an opinion. */
function dark(w: World, h: Herbs, p: Polity, q: Habit, name: string, o: Polity | null) {
  if (o && q.share > 0.03 && !p.relto.get(o.id)?.ally && w.year - q.ban < 40) {
    const might = power(w, o) / (power(w, p) + 1);
    const near =
      (p.relto.get(o.id)?.border ?? 0) > 0.5 ||
      apart(w.m, o.cap, p.cap) < sailRange(o.k0, o.k1) * sailRange(o.k0, o.k1) * 6;
    if (near && might > 1.15 && !foughtLately(w, o) && chance(w, 0.15 * q.share * 5 * (0.3 + o.ruler.amb))) {
      const W = war(w, o, p, 'goods');
      if (W) {
        W.good = name;
        W.name = `War for the Right to Sell ${name.charAt(0).toUpperCase()}${name.slice(1)}`;
        q.war = W.id;
        ev(
          w,
          'war',
          2,
          fresh(w, [
            `${P(p)} will not buy ${name} any more. ${P(o)} lived well from that, and sends ${(p.relto.get(o.id)?.border ?? 0) > 0.5 ? 'an army' : 'its fleet'} to explain free trade`,
            `${P(p)} forbade ${name} in ${q.ban}, and ${P(o)} has counted every year what that costs. ${o.ruler.name} counts soldiers now`,
            `${o.ruler.name} of ${P(o)} says that people in ${P(p)} should be free to buy ${name}. The soldiers who bring the news are many`,
            `The merchants of ${P(o)} have warehouses full of ${name} and nobody who may buy it. ${P(o)} marches on ${P(p)} to have the law changed`,
          ]),
          p.cap,
        );
        return;
      }
    }
  }
  if (chance(w, 0.05) && q.share > 0.05) {
    const town = w.cities
      .filter(c => c && !c.dead && w.own[c.cell] === p.id)
      .sort((a, b) => b.pop - a.pop)[0];
    if (town) {
      ev(
        w,
        'city',
        0,
        fresh(w, [
          `In ${V(town)} there is a bakery that never bakes. It sells ${name}, and the watch has a key to the back door`,
          `Two families in ${V(town)} divide the streets between them, for the sale of ${name}. There are funerals about corners`,
          `A judge in ${V(town)} sends forty people to prison for ${name}, and goes home to have some`,
          `The watch of ${V(town)} finds ${name} in a coffin, a cheese and a priest’s hat, and wonders what it did not find`,
          `Everybody in ${V(town)} knows the house where ${name} is sold, except for the watch, which is there twice a week`,
          `A boy in ${V(town)} earns more by whistling when the watch turns the corner than his father does by working. The house he stands in front of sells ${name}`,
          `In ${V(town)} the price of ${name} is written on no wall and known to every child`,
        ]),
        town.cell,
      );
    }
  }
  if (w.year - q.ban > 40 && chance(w, 0.04)) {
    allow(
      w,
      h,
      p,
      q,
      woven(w, ...allowed(`${p.ruler.name} of ${P(p)}`, name)),
    );
  }
}
function after(w: World, h: Herbs, p: Polity, q: Habit, name: string) {
  const W = w.wars[q.war!];
  if (!W.to) return;
  q.war = undefined;
  if (W.exA >= W.exD || !q.ban) return;
  allow(
    w,
    h,
    p,
    q,
    `${P(p)} has lost, and signs that anybody may sell ${name} in its harbours. The ships were already loaded`,
    2,
  );
}
function allow(w: World, h: Herbs, p: Polity, q: Habit, s: string, level = 1) {
  q.ban = 0;
  const b = h.bans.findLast(x => x.pol === p.id && x.key === q.key);
  if (b) {
    b.to = w.year;
    b.why = level === 2 ? 'forced by a lost war' : 'taxed instead';
  }
  ev(w, 'state', level, s, p.cap);
}
/** What shows people things that are not there ends up in the hands of those who are paid to see such things. */
function hallow(w: World, r: Religion) {
  if (r.sacred || r.real || r.pop < 5 || !chance(w, 0.05)) return;
  const i = r.holy;
  const c = w.cultures[w.cul[i]];
  if (!c?.herbs) return;
  let key = '';
  let force = 0.35;
  for (const k in c.herbs) {
    if (k[0] === 'm') continue;
    const does = doseOf(w, k)?.does ?? {};
    const v =
      (does.visions ?? 0) +
      (does.glows ?? 0) * 0.6 +
      (does.mana ?? 0) * 0.8 +
      (does.heals ?? 0) * 0.4 +
      (does.sleep ?? 0) * 0.3;
    if (v > force) {
      force = v;
      key = k;
    }
  }
  if (!key) return;
  r.sacred = { key, y: w.year };
  r.zeal = clamp(r.zeal + 0.06);
  const what = herbName(w, key);
  // Going back to an old habit is not news.
  const mark = `holy ${r.id} ${key}`;
  if (w.firsts[mark]) return;
  w.firsts[mark] = w.year;
  ev(
    w,
    'faith',
    r.pop > 400 ? 1 : 0,
    r.folk
      ? `Those who speak with spirits near ${nearCity(w, i)} take ${what} before they do. It ${EFFECTS[strongest(w, key)].says}, and they come back with answers`
      : woven(w, ...holyPlant(F(r), what, EFFECTS[strongest(w, key)].says)),
    i,
  );
}
export const isMind = (does: Partial<Record<Effect, number>>) =>
  (Object.keys(does) as Effect[]).some(e => EFFECTS[e].mind);
