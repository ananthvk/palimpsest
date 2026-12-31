// How a surplus reaches the people at the top: as gifts, as labour, as a share of the harvest, as a horseman owed for
// a farm, or as money. It follows from how much money is about, how far away the palace is, and who is needed for war.
import { PHRASE } from '../words/phrases';
import { P, ev, fresh } from '../core';
import { clamp } from '../dmath';
import { TK, has } from '../tech';
import type { Polity, World } from '../types';
import { G, NG } from './goods';
import type { Market } from './market';
import { rulesOf } from './rules';
import type { DueKey, Economy, RealmEconomy } from './types';

/** Who owns the land, who works it, and what is owed. For panels, and for anything that thinks about governments. */
export interface Way {
  key: DueKey;
  name: string;
  note: string;
  land: 'kin' | 'chiefs' | 'crown' | 'farmers' | 'lords' | 'owners' | 'companies' | 'state' | 'machines';
  work: 'kin' | 'tribute' | 'forced' | 'tenants' | 'bound' | 'free' | 'hired' | 'assigned' | 'idle';
  /** Small, on purpose: income, soldiers, towns, tempers. */ tax: number;
  levy: number;
  town: number;
  fret: number;
}
const W = (
  key: DueKey,
  name: string,
  land: Way['land'],
  work: Way['work'],
  tax: number,
  levy: number,
  town: number,
  fret: number,
  note: string,
): Way => ({ key, name, land, work, tax, levy, town, fret, note });
export const WAYS: Record<DueKey, Way> = {
  gifts: W(
    'gifts',
    'Gifts',
    'kin',
    'kin',
    0.92,
    1.05,
    0.98,
    -0.015,
    'Whoever has much gives a feast, and is owed for it. The chief is the one who is owed the most.',
  ),
  tribute: W(
    'tribute',
    'Tribute',
    'chiefs',
    'tribute',
    1,
    1.02,
    0.98,
    0.012,
    'Each district sends what it is told to send, once a year, and is otherwise left alone.',
  ),
  labour: W(
    'labour',
    'Labour days',
    'crown',
    'forced',
    1.05,
    1,
    1.02,
    0.012,
    'Every household owes days of work on ditches, roads and walls. The stores feed them while they do it.',
  ),
  share: W(
    'share',
    'A share of the harvest',
    'farmers',
    'tenants',
    1,
    1,
    1,
    0,
    'A clerk measures the threshing floor and takes his part. In bad years he takes it all the same.',
  ),
  service: W(
    'service',
    'Land for service',
    'lords',
    'bound',
    0.93,
    1.07,
    0.98,
    0.006,
    'The ruler has land and no money, and needs soldiers. So lords hold the land, farmers belong to it, and riders come when called.',
  ),
  coin: W(
    'coin',
    'Taxes in money',
    'owners',
    'free',
    1.05,
    1,
    1.03,
    0,
    'Dues are counted in money. To get it, everyone has to sell something, which is how markets reach the last village.',
  ),
  wages: W(
    'wages',
    'Wages',
    'owners',
    'hired',
    1.05,
    1,
    1.04,
    0.01,
    'Most people own nothing but their time and sell it by the day. The state takes a part of every payment.',
  ),
  companies: W(
    'companies',
    'Companies',
    'companies',
    'hired',
    1.07,
    0.98,
    1.05,
    0.015,
    'Most work is done for companies, and the companies belong to people who may never have seen them.',
  ),
  plan: W(
    'plan',
    'A state plan',
    'state',
    'assigned',
    1.03,
    1.05,
    1,
    0.008,
    'An office decides what is made, who makes it and what it costs. There are queues for the things it forgot.',
  ),
  machines: W(
    'machines',
    'Shares in the machines',
    'machines',
    'idle',
    1.04,
    0.98,
    1.03,
    -0.02,
    'Machines do nearly all the work, and everyone draws a share of what they make.',
  ),
};
interface Case {
  money: number;
  hold: number;
  fields: number;
  river: number;
  town: number;
  war: number;
}
function look(w: World, e: Economy, k: Market, p: Polity): Case {
  let n = 0.01;
  let money = 0;
  let hold = 0;
  let river = 0;
  let town = 0;
  let fields = 0;
  for (let r = 0; r < k.regions.n; r++) {
    const q = k.places[r];
    if (q.owner !== p.id) continue;
    const heart = k.regions.heart[r];
    n += q.pop;
    const c = e.all[e.use[r]];
    money += c ? q.pop * (c.form === 'goods' ? 0.45 : c.form === 'weight' ? 0.7 : 1) : 0;
    hold += w.ctl[heart] * q.pop;
    if (w.m.flux[heart] > 14 && has(q.k0, q.k1, TK.irrigation)) river += q.pop;
    town += Math.min(q.town * 1.5, q.pop);
    fields += (k.have[r * NG + G.grain] / (k.have[r * NG + G.grain] + k.have[r * NG + G.herd] + 1)) * q.pop;
  }
  return {
    money: money / n,
    hold: hold / n,
    fields: fields / n,
    river: river / n,
    town: town / n,
    war: clamp(p.wars * 0.35 + p.exhaust),
  };
}
/** How well each way fits, with the reason it would be chosen for. */
function weigh(w: World, p: Polity, c: Case): Record<DueKey, [number, string]> {
  const k = (t: string) => has(p.k0, p.k1, TK[t]);
  const order = w.cultures[p.cul].tr[3];
  const small = p.cells < 14;
  const never = -9;
  return {
    gifts: [
      p.gov === 'tribe' ? 0.95 - p.cells / 40 - c.money * 0.4 : 0.3 - p.cells / 30 - c.money * 0.3,
      PHRASE.allKnown,
    ],
    tribute: [
      0.44 +
        (small ? 0 : 0.12) +
        (p.gov === 'horde' ? 0.4 : 0) +
        (1 - c.hold) * 0.3 -
        (k('writing') ? 0.12 : 0) -
        c.money * 0.35,
      c.hold < 0.5
        ? 'most districts are too far away to be watched'
        : 'there are no clerks to count anything finer',
    ],
    labour: [
      k('writing') || k('masonry')
        ? 0.2 + 0.75 * c.river + 0.3 * c.hold + 0.12 * order - c.money * 0.45
        : never,
      c.river > 0.3
        ? 'the rivers need ditches, and ditches need hands'
        : 'there are walls to build and little money to pay for them',
    ],
    share: [
      k('writing') && k('farming') ? 0.4 + 0.3 * c.fields + 0.12 * c.hold - c.money * 0.35 : never,
      'grain is what there is, and there are clerks to measure it',
    ],
    service: [
      !small && k('riding')
        ? 0.26 +
          (k('stirrup') ? 0.34 : 0.05) +
          0.45 * (1 - c.hold) +
          0.25 * c.war -
          c.money * 0.5 -
          (k('gunpowder') ? 0.35 : 0)
        : small || !k('iron')
          ? never
          : 0.22 + 0.45 * (1 - c.hold) + 0.25 * c.war - c.money * 0.5,
      c.war > 0.3
        ? 'soldiers are needed and there is no money to pay them'
        : 'the palace is far away and money is scarce',
    ],
    coin: [
      0.05 + c.money * 0.85 + (k('coinage') ? 0.12 : 0) - (k('steam') ? 0.2 : 0),
      'there is enough money about to ask for it',
    ],
    wages: [
      k('banking') || k('steam')
        ? 0.05 + 0.5 * c.money + 0.35 * c.town + (k('steam') ? 0.42 : 0) + (k('enlighten') ? 0.08 : 0)
        : never,
      'the towns are full of people who own nothing but their time',
    ],
    companies: [
      k('steam') && k('banking')
        ? 0.3 +
          0.35 * c.money +
          0.25 * c.town +
          (k('railways') ? 0.25 : 0) +
          (k('electric') ? 0.2 : 0) -
          order * 0.25
        : never,
      'no single purse can pay for the works any more',
    ],
    plan: [
      k('steam')
        ? 0.3 +
          0.55 * order +
          0.6 * p.unrest +
          0.4 * c.war +
          (k('computers') ? 0.12 : 0) +
          (p.legit < 0.4 ? 0.12 : 0)
        : never,
      p.unrest > 0.35
        ? 'the streets have had enough of owners'
        : c.war > 0.3
          ? 'the war has to be supplied first'
          : 'people here like things decided',
    ],
    machines: [
      k('fusion') || k('minds') ? 0.75 + (k('minds') ? 0.35 : 0) + 0.2 * c.money : never,
      'there is little work left for hands',
    ],
  };
}
const fits = (p: Polity, key: DueKey, x: number, now: DueKey) =>
  (key === now ? x + 0.16 : x) - (p.wars && key !== now && key !== 'service' && key !== 'plan' ? 0.05 : 0);
export function dues(w: World, e: Economy, k: Market) {
  const force = rulesOf(w.cfg).weight;
  for (const id of w.alive) {
    const p = w.pol[id];
    const q: RealmEconomy = (p.econ ??= newRealm(w, p));
    if ((w.year + id * 5) % 10 < 5 || q.since === w.year) {
      const c = look(w, e, k, p);
      const s = weigh(w, p, c);
      let best = q.due;
      let top = fits(p, q.due, s[q.due][0], q.due);
      for (const key of Object.keys(s) as DueKey[]) {
        const x = fits(p, key, s[key][0], q.due);
        if (x > top + 1e-9) {
          top = x;
          best = key;
        }
      }
      if (!q.why) q.why = s[best][1];
      if (best !== q.due) change(w, e, p, q, best, s[best][1]);
    }
    const way = WAYS[q.due];
    const c = q.cur ? e.all[q.cur] : null;
    const pain = c && !c.died ? clamp((c.heat - 0.03) * 2.2) : 0;
    q.tax = 1 + (way.tax - 1 - 0.18 * pain) * force;
    q.levy = 1 + (way.levy - 1) * force;
    q.town = 1 + (way.town - 1 - 0.08 * pain) * force;
    q.fret = (way.fret + 0.07 * pain) * force;
  }
}
/** A new realm begins with the dues its people already know. */
function newRealm(w: World, p: Polity): RealmEconomy {
  const par = p.parent ? w.pol[p.parent]?.econ : undefined;
  return {
    cur: 0,
    due: par?.due ?? 'gifts',
    since: w.year,
    why: par ? '' : PHRASE.allKnown,
    past: [],
    tax: 1,
    levy: 1,
    town: 1,
    fret: 0,
  };
}
function change(w: World, e: Economy, p: Polity, q: RealmEconomy, to: DueKey, why: string) {
  // The first settling of a new realm is not news.
  const quiet = w.year - p.born < 15 || p.cells < 30;
  q.past.push([q.since, q.due, q.why]);
  if (q.past.length > 12) q.past.shift();
  q.due = to;
  q.since = w.year;
  q.why = why;
  const first = !e.first[`due-${to}`];
  if (first) e.first[`due-${to}`] = w.year;
  if (quiet && !first) return;
  const lines: Record<DueKey, string[]> = {
    gifts: [`${P(p)} has no more tax collectors. Its chiefs live on gifts again, because ${why}`],
    tribute: [`${P(p)} tells each district what to send every year, and leaves it at that, because ${why}`],
    labour: [`Every household in ${P(p)} now owes the crown days of work, because ${why}`],
    share: [`${P(p)} takes its dues as a share of the harvest, because ${why}`],
    service: [
      `${P(p)} hands out land to lords in return for riders, because ${why}. The farmers come with the land`,
      `Lords in ${P(p)} now hold their land in return for service, because ${why}`,
    ],
    coin: [
      `${P(p)} wants its dues in money from now on, because ${why}`,
      `The tax collectors of ${P(p)} stop taking grain and ask for money, because ${why}`,
    ],
    wages: [`Most people in ${P(p)} now work for wages, because ${why}`],
    companies: [`More and more of ${P(p)} belongs to companies, because ${why}`],
    plan: [
      `${P(p)} puts mills, mines and shops under one office, because ${why}. The first plan has a mistake on page two`,
      `An office in ${P(p)} will decide what is made and what it costs, because ${why}`,
    ],
    machines: [`Everyone in ${P(p)} draws a share of what the machines make, because ${why}`],
  };
  ev(
    w,
    'state',
    first && to !== 'gifts' && to !== 'tribute' ? 1 : p.cells > 90 ? 1 : 0,
    fresh(w, lines[to]),
    p.cap,
  );
}
export const wayOf = (p: Polity): Way => WAYS[p.econ?.due ?? 'gifts'];
