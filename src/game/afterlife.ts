// The dead and the spirits, for their own tab, the pages of spirits and realms, and the marks on the map.
import { P, V } from '../sim/core';
import { TROOPS, hostOf, type TroopKey } from '../sim/hosts';
import { nearCity } from '../sim/land';
import { manner } from '../sim/nobles';
import { binders, type Binder } from '../sim/souls/binders';
import { HAUNTS, haunting, type Haunt } from '../sim/souls/haunts';
import { lookOf } from '../sim/souls/lands';
import { Z, spirits, type Spirit } from '../sim/spirits';
import { GIFTS, PRICES, SPIRITS, called } from '../sim/spirits/kinds';
import type { World } from '../sim/types';

type Log = [number, string][];
const F = (w: World, r: number) => `[[r${r}|${w.religions[r].name}]]`;
const many = (thousands: number) =>
  thousands >= 1000
    ? `${(thousands / 1000).toFixed(1)} million`
    : thousands >= 10
      ? `${Math.round(thousands)} thousand`
      : `${Math.max(1, Math.round(thousands * 10)) * 100}`;
const temper = (s: Spirit) =>
  s.heart > 0.6
    ? 'fond of people'
    : s.heart > 0.15
      ? 'kind, mostly'
      : s.heart > -0.15
        ? 'neither kind nor unkind'
        : s.heart > -0.6
          ? 'easily offended'
          : 'dangerous';
const spiritCard = (w: World, s: Spirit) => ({
  id: s.id,
  name: s.name,
  gone: s.gone,
  says: s.gone
    ? `It was ${called(s.kind)}, from ${s.y} to ${s.gone}. ${s.how}`
    : `${called(s.kind)}, near ${nearCity(w, s.cell)}, ${temper(s)}${s.pact ? `. It has a contract with ${P(w.pol[s.pact.pol])}` : ''}`,
});
const hauntCard = (w: World, h: Haunt) => ({
  id: h.id,
  name: h.name || HAUNTS[h.kind].name,
  says: `${h.kind === 'ruin' ? 'Where a town was' : `Near ${nearCity(w, h.cell)}`}, since year ${h.y}${h.in ? `. It is wearing ${h.in.name} of ${P(w.pol[h.in.pol])}, and has been since year ${h.in.y}` : ''}`,
  now: h.gone ? `Over since ${h.gone}` : HAUNTS[h.kind].now,
  rest: HAUNTS[h.kind].rest,
  log: h.log as Log,
});
const binderCard = (w: World, b: Binder) => ({
  id: b.id,
  name: b.who.name,
  gone: b.gone,
  says: b.gone
    ? `${b.y} to ${b.gone}, ${b.how}`
    : `${w.year - b.who.born} years old, ${manner(b.who)}, near ${nearCity(w, b.cell)}, with ${many(b.host)} of the dead at work`,
  hidden: b.vessel
    ? `A piece of the soul is hidden in ${b.vessel.thing}, in ${V(w.cities[b.vessel.city])}. Nobody there knows`
    : '',
  log: b.log as Log,
});
export function deadBook(w: World) {
  const s = w.souls;
  if (!s) return null;
  const there = s.lands.reduce((n, l) => n + l.souls, 0);
  const held = haunting(w).reduce((n, h) => n + h.souls, 0) + binders(w).reduce((n, b) => n + b.host, 0);
  return {
    all: many(s.all),
    count: [
      ['Alive', w.stats.pop],
      ['Waiting to be born', s.quiet],
      ['In a land that a god keeps for them', there],
      ['On the road, with nobody to ask', s.loose],
      ['Haunting something, or made to work', held],
      ['Eaten', s.eaten],
    ].map(([name, n]) => ({
      name: name as string,
      n: many(n as number),
      v: Math.min(1, (n as number) / s.all),
    })),
    lands: s.lands
      .filter(l => !l.fell && w.religions[l.rel].pop > 0)
      .sort((a, b) => w.religions[b.rel].pop - w.religions[a.rel].pop)
      .slice(0, 14)
      .map(l => ({
        name: F(w, l.rel),
        real: !!l.by,
        says: lookOf(w, l),
        souls: l.by
          ? `${many(l.souls)} of the dead are there`
          : 'It is only believed in. No god has answered, so nobody has built it, and the dead of this faith stay on the road',
      })),
    fell: s.lands
      .filter(l => l.fell && l.by)
      .slice(-6)
      .map(l => `${F(w, l.rel)}, in ${l.fell}`),
    haunts: haunting(w).map(h => hauntCard(w, h)),
    rested: s.haunts
      .filter(h => h.gone)
      .slice(-12)
      .reverse()
      .map(h => hauntCard(w, h)),
    binders: binders(w).map(b => binderCard(w, b)),
    past: s.binders
      .filter(b => b.gone)
      .slice(-12)
      .reverse()
      .map(b => binderCard(w, b)),
    spirits: spirits(w)
      .sort((a, b) => b.might - a.might)
      .map(q => spiritCard(w, q)),
    asleep: (w.spirits?.all ?? [])
      .filter(q => q.gone)
      .slice(-10)
      .map(q => spiritCard(w, q)),
  };
}
export type DeadBook = NonNullable<ReturnType<typeof deadBook>>;
export function spiritPage(w: World, id: number) {
  const s = w.spirits?.all.find(q => q.id === id);
  if (!s) return null;
  const k = SPIRITS[s.kind];
  const x = s.pact;
  return {
    ...spiritCard(w, s),
    seen: k.seen,
    might: s.might,
    heart: (s.heart + 1) / 2,
    gives: k.gives.map(g => GIFTS[g].says),
    pact: x
      ? `${x.by} of ${P(w.pol[x.pol])} signed in year ${x.y}. It promised: ${GIFTS[x.gift].says}. The price is ${PRICES[x.price].says}`
      : '',
    signed: s.signed,
    log: [...s.log].reverse() as Log,
  };
}
export type SpiritD = NonNullable<ReturnType<typeof spiritPage>>;
/** For the page of a ruler, `pol * 4096 + nth`: who they were before, and who they became afterwards. */
export function returnedOf(w: World, ref: number) {
  const [pol, nth] = [Math.floor(ref / 4096), ref % 4096];
  const p = w.pol[pol];
  const box = w.souls?.back ?? [];
  if (!p || !box.length) return null;
  const name = p.reigns[nth]?.name ?? p.ruler.name;
  const from = p.reigns[nth]?.from ?? p.ruler.from;
  const before = box.find(b => b.pol === pol && b.now === name && b.y === from);
  const after = box.find(b => b.was.pol === pol && b.was.nth === nth);
  if (!before && !after) return null;
  return {
    before: before && {
      id: before.was.pol * 4096 + before.was.nth,
      name: before.was.name,
      says: `ruled ${P(w.pol[before.was.pol])} from ${before.was.from} to ${before.was.to}`,
      log: before.log as Log,
    },
    after: after && { name: after.now, says: `came to rule ${P(w.pol[after.pol])} in ${after.y}` },
  };
}
export type ReturnedD = NonNullable<ReturnType<typeof returnedOf>>;
/** What the army of a realm is made of, and what each part is good against. */
export function hostPage(w: World, pol: number) {
  const p = w.pol[pol];
  if (!p || p.died) return null;
  const h = hostOf(w, p);
  const parts = (Object.keys(h) as TroopKey[]).sort((a, b) => h[b]! - h[a]!);
  return {
    plain: parts.length < 2,
    parts: parts.map(k => ({
      name: TROOPS[k].name,
      v: h[k]!,
      beats: Object.keys(TROOPS[k].beats).map(q => TROOPS[q as TroopKey].name),
    })),
    pacts: spirits(w)
      .filter(s => s.pact?.pol === pol)
      .map(s => `${Z(s)}, ${called(s.kind)}: ${GIFTS[s.pact!.gift].says}, since year ${s.pact!.y}`),
  };
}
export type HostD = NonNullable<ReturnType<typeof hostPage>>;
