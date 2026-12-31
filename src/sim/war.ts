// Laws of enmity: who grows to hate whom, when they fight, how fronts move and how peace is made.
import { num } from './rules';
import { drawnPeace, toppled, wonPeace } from './state-told';
import { appetite, because, strength, type Why } from './reasons';
import { bends, capitalFalls, lastTaken, lettingGo, holyReasons, paysNoMore } from './tellings';
import { skill } from './learning';
import { hooks } from './hooks';
import { edge } from './metals';
import { tonic } from './herbs';
import { clearLines, rations } from './food/lines';
import { clashOf } from './tactics';
import { gainOf } from './magic';
import { foul } from './after/poison';
import { holdAt, tried } from './forts';
import { worksAt } from './town';
import { ask, reckon } from './divine/omens';
import { eastOf } from './around';
import { madeFor } from './hosts';
import { champion } from './divine/field';
import { inHand, spoils } from './relics';
import { takeApart } from './capture';
import { abandon } from './soil';
import { shelter } from './heights';
import { L } from './laws';
import { topple } from './wonders';
import { clamp, dexp } from './dmath';
import { rnd, rint, chance, pick, wpick } from './rng';
import { NL, bank, RESOURCES } from './terrain';
import { TECHS, TK, has } from './tech';
import { know, addRel, index, F, P, V, cellsOf, ev, fresh, holder, nameOf, scar, the, woven } from './core';
import { langDist } from './language';
import { RACES, kindOf, paceOf, regard, tables } from './race';
import {
  GOV,
  end,
  foes,
  monarchic,
  newRuler,
  relOf,
  sailRange,
  take,
  styleOf,
  crown,
  houseFalls,
  newDyn,
  closeReign,
} from './realm';
import { nearCity } from './land';
import { aftermath, pretexts } from './pretexts';
import { aid } from './fiction/aid';
import type { Ev, Polity, War, World } from './types';

const cells = new Map<number, number[]>(); // attacker * 65536 + defender -> flat pairs of cells

export function diplomacy(w: World) {
  const m = w.m;
  const T = tables(m);
  if (w.year % 4 === 0) {
    for (const id of w.alive) for (const r of w.pol[id].relto.values()) r.border = 0;
    for (const i of m.landCells) {
      const a = w.own[i];
      if (!a) continue;
      for (let d = 0; d < 4; d++) {
        const j = m.nb[i * 8 + d];
        if (j < 0) continue;
        const b = w.own[j];
        if (b && b !== a) {
          relOf(w.pol[a], b).border++;
          relOf(w.pol[b], a).border++;
        }
      }
      if (m.coast[i] && (i + w.year) % 3 === 0) {
        const q = i * NL + rint(w, NL);
        const j = m.link[q];
        if (j >= 0) {
          const b = w.own[j];
          if (b && b !== a && m.linkd[q] <= sailRange(w.pol[a].k0, w.pol[a].k1)) {
            relOf(w.pol[a], b).border += 0.5;
            relOf(w.pol[b], a).border += 0.5;
          }
        }
      }
    }
    for (const id of w.alive) {
      const p = w.pol[id];
      // Someone who will live six hundred years does not forget a war in forty.
      const keep = 1 - 0.035 / Math.max(1, paceOf(w, p.cul));
      for (const [q, r] of p.relto) {
        const o = w.pol[q];
        if (o.died) {
          p.relto.delete(q);
          continue;
        }
        r.gr *= T ? keep : 0.965;
        const same = p.rel === o.rel;
        const R0 = w.religions[p.rel];
        const R1 = w.religions[o.rel];
        let g =
          (same ? 0.22 : R0.folk && R1.folk ? 0 : -0.3 * (1.1 - R0.toler)) +
          0.25 * (0.5 - langDist(w.langs, w.cultures[p.cul].lang, w.cultures[o.cul].lang)) -
          Math.min(0.35, r.border * 0.012) -
          r.gr -
          dread(w, p, o) +
          (p.ruler.dipl - 0.5) * 0.4 +
          (r.tie ? 0.25 : 0) +
          (r.ally ? 0.2 : 0);
        if (T) g += RACES.taste * regard(w, T, kindOf(w, p.cul), kindOf(w, o.cul));
        for (const [x, rx] of p.relto) {
          if (rx.op < -0.4 && (o.relto.get(x)?.op ?? 0) < -0.4) {
            g += 0.22;
            break;
          }
        }
        r.op += (clamp(g, -1, 1) - r.op) * 0.14;
        if (r.border === 0 && Math.abs(r.op) < 0.05 && r.gr < 0.05 && !r.ally && !r.tie && !r.truce) {
          p.relto.delete(q);
        }
      }
    }
  }
  for (const id of [...w.alive]) {
    const p = w.pol[id];
    if (p.died || (w.year + id) % 3) continue;
    const near = [...p.relto].filter(([q]) => !w.pol[q].died);
    if (near.length && monarchic(p.gov) && chance(w, 0.05)) {
      const [q, r] = pick(w, near);
      const o = w.pol[q];
      if (r.op > 0.08 && !r.tie && monarchic(o.gov) && !p.over && !o.over) {
        r.tie = true;
        relOf(o, id).tie = true;
        if (p.cells + o.cells > 160) ev(w, 'ruler', 1, `A royal wedding binds ${P(p)} and ${P(o)}`, p.cap);
      }
    }
    if (near.length && chance(w, 0.06)) {
      const [q, r] = pick(w, near);
      const o = w.pol[q];
      if (r.op > 0.25 && !r.ally && !foes(w, id, q) && !p.over && !o.over && near.filter(x => x[1].ally).length < 2) {
        r.ally = true;
        relOf(o, id).ally = true;
        if (p.cells + o.cells > 160) ev(w, 'state', 1, `${P(p)} and ${P(o)} swear an alliance`, p.cap);
      } else if (r.ally && r.op < 0) {
        r.ally = false;
        relOf(o, id).ally = false;
      }
    }
    if (p.over) {
      vassal(w, p);
      continue;
    }
    const mine = power(w, p);
    const prey = near.reduce(
      (s, [q, r]) =>
        Math.min(s, r.border > 0.5 && r.truce < w.year && w.pol[q].over !== id ? w.pol[q].mil : 1e9),
      1e9,
    );
    const bold = clamp(mine / (prey + 1) - 1, 0, 4);
    if (
      p.wars > (p.ruler.great ? 2 : bold > 2 ? 1 : 0) ||
      p.exhaust > (p.ruler.great ? 0.8 : 0.25) ||
      p.cells < 4
    ) {
      continue;
    }
    const cu = w.cultures[p.cul];
    const hunger =
      (1 + bold * 0.6) *
      (0.25 + p.ruler.amb) *
      (0.45 + cu.tr[0]) *
      (p.gov === 'horde' ? 2 : 1) *
      (p.gold > 0 ? 1 : 0.5) *
      (p.unrest > 0.4 ? 0.6 : 1) *
      (p.ruler.mad ? 2 : 1) *
      (p.ruler.great ? 5 : 1);
    if (!chance(w, 0.26 * hunger * w.laws[L.war] * (w.late.council ? 0.22 : 1))) continue;
    const t = wpick(w, near, ([q, r]) => {
      const o = w.pol[q];
      if (
        r.ally ||
        (r.truce > w.year && !p.ruler.great) ||
        r.border < 0.5 ||
        o.over === id ||
        rankOver(w, q) === id
      ) {
        return 0;
      }
      const ratio = mine / (power(w, w.pol[rankOver(w, q)]) + 1);
      if (ratio < 0.75) return 0;
      const prize =
        0.3 + o.pop / (o.cells + 1) / 14 + (o.goods & ~p.goods ? 0.35 : 0) + (coreIn(w, id, q) ? 0.9 : 0);
      return Math.min(3, ratio) * prize * Math.max(0.04, 0.35 - r.op) * Math.min(1, 0.3 + r.border / 10);
    });
    if (!t) continue;
    const o = w.pol[t[0]];
    const r = t[1];
    const Rl = w.religions[p.rel];
    if (mine / (power(w, o) + 1) > 6 && o.cells < 34 && !o.over && chance(w, 0.4)) {
      o.over = id;
      o.bond = 'vassal';
      o.bondY = w.year;
      ev(w, 'state', 1, woven(w, ...bends(P(o), P(p))), o.cap);
      continue;
    }
    war(
      w,
      p,
      o,
      coreIn(w, id, o.id)
        ? 'reclaim'
        : p.rel !== o.rel && !Rl.folk && Rl.milit > 0.5 && rnd(w) < 0.55
          ? 'faith'
          : r.gr > 0.35
            ? 'revenge'
            : o.goods & ~p.goods && rnd(w) < 0.5
              ? 'riches'
              : 'land',
      appetite(w, p, o, r, coreIn(w, id, o.id), mine / (power(w, o) + 1)),
    );
  }
}
/** Nobody likes a neighbour who could swallow them. The more of the world it holds, the more of the world agrees. */
function dread(w: World, p: Polity, o: Polity): number {
  const share = o.cells / w.m.landCells.length;
  return share < 0.1 || o.cells < p.cells * 1.5 ? 0 : Math.min(0.5, (share - 0.1) * 2.2);
}
/** After so many years a crown is half as easy to do away with. */
const ROOTS = 160;
/** What is left of a realm this small has nothing to stand on. */
const CRUMBS = 5;
/**
 * How likely a beaten realm is to vanish whole. Strangers are harder to rule than cousins, and a crown that has been there
 * for as long as anybody remembers is easier to use than to break. Once people think of themselves as a nation,
 * foreigners cannot simply be added to the list.
 */
function digestible(w: World, X: Polity, L: Polity): number {
  const nation = has(L.k0, L.k1, TK.enlighten) && X.cul !== L.cul;
  const full = clamp(1.25 - (3 * X.cells) / w.m.landCells.length, 0.15, 1);
  const kin = X.cul === L.cul ? 1.15 : 0.8;
  const roots = 1 / (1 + (w.year - L.born) / ROOTS);
  return (X.ruler.great ? 0.95 : 0.8) * full * kin * roots * (nation ? 0.4 : 1) * num(w, 'diplomacy.swallow');
}
const rankOver = (w: World, q: number) => {
  const o = w.pol[q].over;
  return o && w.pol[q].bond === 'vassal' ? o : q;
};
function coreIn(w: World, a: number, b: number) {
  let n = 0;
  for (const i of cellsOf(b)) if (w.core[i] === a && ++n > 2) return true;
  return false;
}
export function power(w: World, p: Polity): number {
  let s = p.mil;
  for (const q of w.alive) {
    const o = w.pol[q];
    if (o.over === p.id) s += o.mil * 0.6;
  }
  for (const [q, r] of p.relto) if (r.ally && !w.pol[q].died) s += w.pol[q].mil * 0.4;
  return s;
}

function vassal(w: World, p: Polity) {
  const o = w.pol[p.over];
  if (!o || o.died) {
    p.over = 0;
    p.bond = '';
    return;
  }
  const yrs = w.year - p.bondY;
  const t = Math.max(0, p.income * 0.18);
  p.gold -= t;
  o.gold += t;
  if (p.bond === 'union' && w.year - p.ruler.from > 0 && o.ruler.name !== p.ruler.name) {
    // The shared crown passes with its house. It ends where the other realm has no crown left to share.
    const shared = monarchic(o.gov);
    if (shared) {
      p.ruler = { ...o.ruler, from: w.year, deeds: [] };
      if (p.dyn !== o.dyn) houseFalls(w, p.dyn, p.id);
      p.dyn = p.ruler.dyn;
    }
    if (!shared || chance(w, 0.16)) {
      p.over = 0;
      p.bond = '';
      const own = newRuler(w, p.cul, 0);
      own.dyn = newDyn(w, p.cul, p.id, own.name);
      houseFalls(w, p.dyn, p.id);
      crown(w, p, own);
      ev(w, 'ruler', 1, `The crowns part: ${P(p)} chooses its own ruler and leaves ${P(o)}`, p.cap);
      return;
    }
  }
  if (
    yrs > 30 &&
    p.cells < o.cells * 0.6 &&
    chance(w, 0.06 * (p.cul === o.cul ? 2.2 : 1) * o.legit * (p.bond === 'union' ? 2 : 1))
  ) {
    ev(
      w,
      'state',
      p.cells > 50 ? 2 : 1,
      fresh(w, [
        `${P(o)} absorbs ${P(p)} after ${yrs} years of ${p.bond === 'union' ? 'shared rule' : 'overlordship'}`,
        `The last office of ${P(p)} is closed after ${yrs} years beside ${P(o)}. The clerks are taken over, with their chairs`,
        `${P(p)} becomes a province of ${P(o)}. It had felt like one for ${yrs} years`,
        `The seal of ${P(p)} is sent to ${P(o)} in a box, ${yrs} years after the oath`,
        `After ${yrs} years under ${P(o)}, no one in ${P(p)} notices the day the border posts come down`,
        `A clerk crosses out ${P(p)} and writes ${P(o)}. It took ${yrs} years and no battle at all`,
      ]),
      p.cap,
    );
    for (const i of [...cellsOf(p.id)]) if (w.own[i] === p.id) take(w, o, i, undefined);
    end(w, p, `Absorbed into ${o.name}`);
    return;
  }
  if ((p.mil > o.mil * 0.55 && chance(w, 0.12)) || (o.exhaust > 0.5 && chance(w, 0.12)) || o.legit < 0.2) {
    p.over = 0;
    p.bond = '';
    if (o.wars || o.mil < p.mil * 0.8 || !chance(w, 0.7)) {
      ev(w, 'state', 1, woven(w, ...paysNoMore(P(p), P(o))), p.cap);
    } else war(w, p, o, 'independence');
  }
}

const ORD = ['', 'Second ', 'Third ', 'Fourth ', 'Fifth ', 'Sixth ', 'Seventh ', 'Eighth ', 'Ninth '];
/** The reason given for a war of conquest, taken from how things actually stand. */
/** Pick a line that has not been heard lately. */
/** The last line of a realm's story. Old, brief and once great realms go differently. */
function ending(w: World, X: Polity, L: Polity): string {
  const age = w.year - L.born;
  const gods = w.religions.filter(r => r && !r.folk && !r.died);
  const x = X.ruler.name;
  const l = L.ruler.name;
  const h = fresh(w, [
    `${P(X)} conquers ${P(L)}`,
    `${P(L)} falls to ${P(X)}`,
    `${P(X)} takes all of ${P(L)}`,
    `${P(L)} is beaten, and belongs to ${P(X)}`,
    `${P(L)} loses its last army to ${P(X)}`,
  ]);
  const o =
    age < 25
      ? [
          `It lasted ${Math.max(age, 1)} year${age > 1 ? 's' : ''}`,
          ...(know(w, L.cap, TK.coinage) ? [`Its first coins are still shiny`] : []),
          `Few had learned to spell it`,
          L.reigns.length
            ? `It went through ${L.reigns.length + 1} rulers in ${Math.max(age, 1)} years`
            : `${l} was its only ruler`,
          `The oldest of its laws is ${Math.max(age, 1)}`,
          `Most of its people remember what came before it, and expect to remember this`,
          `The paint on its frontier posts is not dry in places`,
          `Maps that left it out turn out to have been early`,
        ]
      : age > 250
        ? [
            `After ${age} years, no one alive can imagine the map without it`,
            ...(know(w, L.cap, TK.writing)
              ? [
                  `${age} years of records are carted away to ${w.cities[w.city[X.cap]] ? V(w.cities[w.city[X.cap]]) : 'the capital'}`,
                ]
              : []),
            ...(gods.length > 2 && gods.filter(r => r.born > L.born).length > gods.length / 2
              ? [`At ${age} years, it was older than most of the faiths in the world`]
              : []),
            `${l} is the last name on a list ${age} years long`,
            `The bells ring once for each of its ${age} years, and it takes all night`,
          ]
        : [
            `It stood for ${age} years`,
            `${x} now rules its people`,
            `${l} is given a small house and a guard`,
            `${l} is never seen again`,
            `The clerks keep their desks and learn a new seal`,
            `Its banner hangs in the hall of ${x}, upside down`,
            `The tax is the same, but it goes to ${x} now`,
            `Children in school learn a new list of kings, and the old one keeps coming out`,
            `Some of its soldiers walk home, and some change their coats and stay`,
            `${l} signs, and asks for the pen back`,
            `The last order of ${l} is to feed the horses`,
            `A good many streets are given new names, and go on being called by the old ones`,
          ];
  if (L.peak > X.cells) o.push(`Once it was the larger of the two`);
  return `${h}. ${fresh(w, o)}`;
}
function riches(w: World, a: Polity, d: Polity): string {
  const g: number[] = [];
  for (let i = 1; i < RESOURCES.length; i++) if ((d.goods >> i) & 1 && !((a.goods >> i) & 1)) g.push(i);
  if (!g.length) {
    return fresh(w, [
      'the merchants have been asking for years',
      'it has the goods and will not name a price',
    ]);
  }
  const n = pick(w, g);
  const x = n === 15 ? 'fishing grounds' : (w.m.nat?.goods ?? RESOURCES)[n].toLowerCase();
  return fresh(w, [
    `it has ${x}, which cannot be found in ${P(a)}`,
    ...([1, 2, 3, 4, 6, 10, 13, 14].includes(n) ? [`there is ${x} under those hills`] : []),
    `it will not name a price for its ${x}`,
    `the merchants want ${x} and have stopped asking politely`,
    `whoever holds ${x} writes the rules`,
    `${a.ruler.name} is tired of paying for ${x}`,
  ]);
}
function greed(w: World, a: Polity, d: Polity): string {
  const me = a.ruler.name;
  const o: string[] = [];
  const ci = w.cities.filter(c => c && !c.dead && w.own[c.cell] === d.id);
  const big = ci.reduce((x, c) => (!x || c.pop > x.pop ? c : x), ci[0]);
  const prize = ci.flatMap(c => c.wonders.filter(q => !q.gone))[0];
  if (a.ruler.mad) o.push(`voices have told ${me} to`, `${me} says the hills asked for it`);
  if (a.ruler.great) {
    o.push(`${me} has run out of nearer places to conquer`, `${me} does not know how to stop`);
  }
  if (d.wars > 1) o.push('its armies are busy elsewhere', 'it already has one war too many');
  if (d.unrest > 0.3) o.push('its own people will not fight for it', 'it is coming apart anyway');
  if (w.year - d.ruler.from < 4) {
    o.push(`${d.ruler.name} is new to the throne`, `no one is afraid of ${d.ruler.name} yet`);
  }
  if (d.golden) o.push('peace has made it rich and slow');
  if (d.gold < 0) o.push('it can no longer pay its soldiers');
  if (prize) o.push(`${me} wants to stand in the ${prize.name}`);
  if (big && big.pop > 25) {
    o.push(`${me} has seen the markets of ${V(big)}`, `whoever holds ${V(big)} never goes hungry`);
  }
  o.push(...pretexts(w, a, d));
  if (a.cells < d.cells * 0.7) {
    o.push(`${me} would rather die than stay small`, `${me} has been called a petty king once too often`);
  }
  if (w.year - a.ruler.from < 4) o.push(`${me} is new and has something to prove`);
  if (a.legit < 0.4) o.push(`${me} needs a victory more than a reason`);
  return o.length && !chance(w, 0.12)
    ? fresh(w, o)
    : fresh(w, [
        `${me} wants more`,
        `${me} dreamed of it`,
        ...(w.boon[a.cap] > 1.05 ? ['the harvest was good and the young men are bored'] : []),
      ]);
}
/** The part of a province's people that dies when an army fights over it for a year. */
const LOSS = 0.018;
export function war(w: World, a: Polity, d: Polity, why: string, causes?: Why): War | null {
  if (a.died || d.died || foes(w, a.id, d.id) || a.id === d.id) return null;
  if (d.over === a.id) {
    d.over = 0;
    d.bond = '';
  }
  if (a.over === d.id) {
    a.over = 0;
    a.bond = '';
  }
  const r = relOf(a, d.id);
  const r2 = relOf(d, a.id);
  r.ally = r2.ally = false;
  r.gr = clamp(r.gr + 0.1);
  r2.gr = clamp(r2.gr + 0.3);
  const base =
    why === 'league'
      ? `War of the League of ${a.stem}`
      : why === 'independence'
        ? `War of ${a.stem} Independence`
        : why === 'succession'
          ? `War of the ${d.adj} Succession`
          : why === 'faith'
            ? `${a.adj} Holy War against ${d.stem}`
            : a.adj === d.adj
              ? `War for the Name of ${a.stem}`
              : `${a.adj}-${d.adj} War`;
  const n = w.wars.filter(x => x && (x.name === base || x.name.endsWith(` ${base}`))).length;
  const W: War = {
    id: w.wars.length,
    name: (ORD[Math.min(8, n)] ?? '') + base,
    a: [a.id],
    d: [d.id],
    from: w.year,
    to: 0,
    cause: why,
    exA: 0,
    exD: 0,
    takenA: 0,
    takenD: 0,
    result: '',
    dead: 0,
    holy: why === 'faith',
  };
  w.wars.push(W);
  w.active.push(W.id);
  a.wars++;
  d.wars++;
  const join = (s: number[], lead: Polity, other: Polity) => {
    for (const q of w.alive) {
      const o = w.pol[q];
      if (q === other.id || q === lead.id || W.a.includes(q) || W.d.includes(q)) continue;
      const x = lead.relto.get(q);
      if (
        o.over === lead.id ||
        (x?.ally && chance(w, 0.6) && !foes(w, q, lead.id) && !o.relto.get(other.id)?.ally)
      ) {
        s.push(q);
        o.wars++;
        // Nobody stays an ally of the one they march against.
        for (const foe of s === W.a ? W.d : W.a) relOf(o, foe).ally = relOf(w.pol[foe], q).ally = false;
      }
    }
  };
  if (why !== 'succession') {
    join(W.a, a, d);
  }
  join(W.d, d, a);
  if (
    d.over &&
    d.bond === 'vassal' &&
    !W.a.includes(d.over) &&
    !W.d.includes(d.over) &&
    why !== 'independence'
  ) {
    W.d.push(d.over);
    w.pol[d.over].wars++;
  }
  const big = a.cells + d.cells > 380 || W.a.length + W.d.length > 4;
  if (why !== 'independence' && why !== 'succession' && why !== 'league' && why !== 'goods') {
    const told = ev(
      w,
      'war',
      big ? 2 : 1,
      `${fresh(w, [`${P(a)} marches on ${P(d)}`, `It is war between ${P(a)} and ${P(d)}`, `${P(a)} attacks ${P(d)}`, `The army of ${P(a)} crosses into ${P(d)}`, `${P(a)} declares war on ${P(d)}`])}: ${{ reclaim: fresh(w, ['it wants lost land back', 'the old maps still show it larger', 'its people across the border are waiting', 'its grandmothers still name the lost villages', 'the lost province still sends letters', 'a border drawn by the other side is not a border', 'schoolchildren there draw the country with a piece missing', 'somebody is still paying rent for a farm on the wrong side']), faith: fresh(w, holyReasons(F(w.religions[a.rel]), a.rel !== d.rel ? F(w.religions[d.rel]) : null)), revenge: fresh(w, ['old wounds have not healed', 'every child there knows what was done', 'the last peace was only a rest', 'there are too many empty chairs from last time', 'the list of the dead is read out every spring', 'nobody has forgotten who burned what', 'the veterans have sons now', 'it signed the last peace with its teeth shut']), riches: riches(w, a, d), land: greed(w, a, d), curse: 'heaven has put hatred in their hearts', omen: 'the sky has promised it' }[why] ?? 'no one remembers why'}`,
      d.cap,
    );
    because(told, causes);
  }
  ask(w, W, a, d);
  return W;
}
hooks.war = war;

/** Fevers do an army's killing for the locals. Soldiers who grew up with them fare better, and so do those with doctors. */
const fevers = (w: World, a: Polity, at: number) => {
  const strange = Math.max(0, w.m.sick[at] - w.m.sick[a.cap]);
  return 1 - 0.4 * strange * (has(a.k0, a.k1, TK.medicine) ? 0.15 : 1);
};
export function campaigns(w: World) {
  w.battles.length = 0;
  clearLines(w);
  w.clash.length = 0;
  w.stats.wars = w.active.length;
  const m = w.m;
  cells.clear();
  const T = tables(m);
  const enemy = new Map<number, War>();
  const fronts = new Map<number, number>();
  for (const x of w.active) {
    const W = w.wars[x];
    for (const a of W.a) {
      for (const d of W.d) {
        enemy.set(a * 65536 + d, W);
        enemy.set(d * 65536 + a, W);
      }
    }
    for (const q of [...W.a, ...W.d]) fronts.set(q, (fronts.get(q) ?? 0) + 1);
  }
  // An army goes home when its realm is gone or its war is over, even if no treaty said so.
  for (const i of m.landCells) if (w.occ[i] && !enemy.has(w.occ[i] * 65536 + w.own[i])) w.occ[i] = 0;
  if (!w.active.length) return;
  const add = (h: number, g: number, i: number, j: number) => {
    const k = h * 65536 + g;
    if (!enemy.has(k)) return;
    let l = cells.get(k);
    if (!l) cells.set(k, (l = []));
    l.push(i, j);
  };
  for (const i of m.landCells) {
    const h = w.occ[i] || w.own[i];
    if (!h || !fronts.has(h)) continue;
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j < 0) continue;
      if (m.land[j]) {
        const g = w.occ[j] || w.own[j];
        if (g && g !== h) add(h, g, i, j);
      }
    }
    if (m.coast[i]) {
      const q = i * NL + ((i + w.year) % NL);
      const j = m.link[q];
      if (j >= 0 && m.linkd[q] <= sailRange(w.pol[h].k0, w.pol[h].k1)) {
        const g = w.occ[j] || w.own[j];
        if (g && g !== h) add(h, g, i, j);
      }
    }
  }
  for (const [k, l] of cells) {
    const a = w.pol[Math.floor(k / 65536)];
    const d = w.pol[k % 65536];
    const W = enemy.get(k)!;
    if (a.died || d.died) continue;
    const sideA = W.a.includes(a.id);
    const pairs = l.length / 2;
    const n =
      1 +
      Math.floor(
        Math.sqrt(pairs) *
          0.95 *
          (a.ruler.great ? 2.6 : 1) *
          (has(a.k0, a.k1, TK.riding) ? 1.25 : 1) *
          (has(a.k0, a.k1, TK.railways) ? 1.6 : 1),
      );
    let df = 1;
    for (const t of TECHS) if (t.def && has(d.k0, d.k1, t.id)) df += t.def;
    if (has(a.k0, a.k1, TK.gunpowder)) df = 1 + (df - 1) * 0.35;
    const bread = rations(w, a, d, W, l[(w.year % pairs) * 2 + 1]);
    // What two armies are to each other is the same in every battle of the year.
    const drinks = 1 + tonic(w, a.cul, 'war');
    const steel = edge(w, a.cul) / edge(w, d.cul);
    const famous = (1 + (inHand(w, a)?.good ?? 0) * 0.5) / (1 + (inHand(w, d)?.good ?? 0) * 0.5);
    const heroes = (1 + champion(w, a)) / (1 + champion(w, d));
    const helped = (1 + aid(w, a)) / (1 + aid(w, d));
    const hosts = madeFor(w, a, d);
    const trained = 1 + 0.14 * (hands(w, a.cul) - hands(w, d.cul));
    for (let q = 0; q < n; q++) {
      const s = rint(w, pairs) * 2;
      const i = l[s];
      const j = l[s + 1];
      if ((w.occ[i] || w.own[i]) !== a.id || (w.occ[j] || w.own[j]) !== d.id) continue;
      const far = Math.abs(eastOf(m, i, j)) + Math.abs(m.sy[i] - m.sy[j]) > 3.2;
      const pa =
        (a.mil / fronts.get(a.id)!) *
        reachAt(w, a, i) *
        (far ? 0.35 + 0.4 * w.cultures[a.cul].tr[5] : 1) *
        fevers(w, a, j) *
        clashOf(w, a, d, j) *
        bread *
        drinks *
        steel *
        famous *
        heroes *
        helped *
        hosts *
        trained;
      const pd =
        (d.mil / fronts.get(d.id)!) *
          reachAt(w, d, j) *
          (0.62 + 0.4 * m.rough[j]) *
          bank(m, i, j) *
          (w.city[j] ? 1.25 * df * shelter(w, j) : 1 + (df - 1) * 0.35) *
          (w.own[j] === d.id ? 1.1 : 0.85) *
          holdAt(w, j, has(a.k0, a.k1, TK.gunpowder)) *
          (1 + 0.3 * worksAt(w, j, 'hold') + gainOf(w, d.cul, 'hold')) +
        0.05;
      const r = T ? pa / (pd * T.guard[kindOf(w, d.cul)]) : pa / pd;
      const p = (r * r) / (r * r + 1.3);
      w.battles.push(j);
      w.clash.push(a.id, d.id, j);
      const loss = LOSS * (1 + 0.5 * (has(a.k0, a.k1, TK.gunpowder) ? 1 : 0));
      W.dead += w.pop[j] * loss;
      w.stats.dead += w.pop[j] * loss;
      w.pop[j] *= 1 - loss;
      w.dev[j] *= 0.93;
      w.unrest[j] = clamp(w.unrest[j] + 0.03);
      w.asab[j] = clamp(w.asab[j] + 0.012, 0, 0.95);
      const falls = rnd(w) < p * 0.62;
      tried(w, j, falls, a);
      if (falls) {
        w.occ[j] =
          w.own[j] === a.id || (W.a.includes(w.own[j]) && sideA) || (W.d.includes(w.own[j]) && !sideA)
            ? 0
            : a.id;
        if (sideA) W.exD += 0.011;
        else W.exA += 0.011;
        if (W.holy && w.occ[j] && a.rel !== d.rel && !w.religions[a.rel].folk) {
          addRel(w, j, a.rel, 0.22 + 0.3 * w.religions[a.rel].zeal);
        }
        if (j === d.cap && w.occ[j]) {
          if (sideA) W.exD += 0.3;
          else W.exA += 0.3;
          d.legit = clamp(d.legit - 0.12);
          if (d.cells > 20) {
            ev(
              w,
              'war',
              d.cells > 170 ? 2 : 1,
              woven(w, ...capitalFalls(V(w.cities[w.city[j]] ?? w.cities[1]), P(d), P(a), w, d.capY ?? w.year)),
              j,
            );
          }
          if (w.city[j]) {
            const c = w.cities[w.city[j]];
            c.pop *= 0.7;
            scar(w, c, 0.3, `when ${the(a.name)} took the city`);
            if (c.wonders.length) topple(w, c, pick(w, ['burned', 'looted and burned', 'thrown down']), 0.05);
            if (chance(w, 0.12) && a.gov === 'horde') {
              scar(w, c, 0.85, `when ${the(a.name)} burned the city`);
              c.pop *= 0.2;
              w.pop[j] *= 0.4;
              w.dev[j] *= 0.2;
              ev(w, 'city', 2, `${P(a)} burns ${V(c)}. Its libraries are lost`, j);
              if (d.cap !== j && a.cap !== j && chance(w, 0.6)) {
                abandon(w, c, `No one comes back to ${V(c)}. Goats sleep in the council hall`);
              }
            }
          }
        }
      } else if (sideA) W.exA += 0.007;
      else W.exD += 0.007;
    }
    if (has(a.k0, a.k1, TK.atom) && has(d.k0, d.k1, TK.atom) && W.exA + W.exD > 0.7 && chance(w, 0.03)) {
      atomic(w, a, d);
    } else if (has(a.k0, a.k1, TK.atom) && (sideA ? W.exA : W.exD) > 0.55 && chance(w, 0.01)) atomic(w, a, d);
  }
  for (const x of [...w.active]) settleWar(w, w.wars[x]);
}
function atomic(w: World, a: Polity, d: Polity) {
  // Those who have seen it once are slow to do it again.
  if (w.firsts.nuke && !chance(w, w.year - w.firsts.nuke < 12 ? 0.35 : 0.05)) return;
  w.firsts.nuke ||= w.year;
  const t = wpick(
    w,
    w.cities.filter(c => c && !c.dead && w.own[c.cell] === d.id),
    c => c.pop,
  );
  if (!t) return;
  const i = t.cell;
  w.stats.dead += w.pop[i] * 0.7;
  w.pop[i] *= 0.3;
  w.dev[i] = 0;
  t.pop *= 0.15;
  w.boon[i] = 0.3;
  w.ruin[i] = 1;
  foul(w, i, 2.5, 0.8);
  const W = w.active
    .map(x => w.wars[x])
    .find(W => (W.a.includes(a.id) && W.d.includes(d.id)) || (W.d.includes(a.id) && W.a.includes(d.id)));
  if (W) {
    if (W.a.includes(d.id)) W.exA += 0.45;
    else W.exD += 0.45;
  }
  ev(w, 'war', 3, `${P(a)} destroys ${V(t)} with a single weapon`, i);
}
const reachAt = (w: World, p: Polity, i: number) =>
  w.own[i] === p.id ? 0.25 + 0.75 * dexp(-w.dist[i] / (1.6 * p.reach)) : 0.55;
/** A realm can end late in the year, by a revolt or a wedding. Its wars end with it and not a year later. */
export function widowed(w: World) {
  for (const x of [...w.active]) {
    const W = w.wars[x];
    if (w.pol[W.a[0]].died || w.pol[W.d[0]].died) settleWar(w, W);
  }
}
function settleWar(w: World, W: War) {
  const a = w.pol[W.a[0]];
  const d = w.pol[W.d[0]];
  let ta = 0;
  let td = 0;
  const yrs = w.year - W.from;
  if (yrs > 1) {
    W.exA += 0.012;
    W.exD += 0.012;
  }
  if (a.died || d.died) {
    return peace(
      w,
      W,
      a.died ? 'd' : 'a',
      a.died && d.died ? 'Both sides ceased to exist' : `${(a.died ? a : d).name} no longer exists`,
    );
  }
  for (const q of W.d) for (const i of cellsOf(q)) if (w.occ[i] && W.a.includes(w.occ[i])) ta++;
  for (const q of W.a) for (const i of cellsOf(q)) if (w.occ[i] && W.d.includes(w.occ[i])) td++;
  W.takenA = ta;
  W.takenD = td;
  const dl = cellsOf(d.id).length;
  const al = cellsOf(a.id).length;
  if (ta >= dl * 0.7) W.exD += 0.15;
  if (td >= al * 0.7) W.exA += 0.15;
  const x = Math.max(W.exA, W.exD);
  a.exhaust = Math.max(a.exhaust, Math.min(1, W.exA));
  d.exhaust = Math.max(d.exhaust, Math.min(1, W.exD));
  if (x >= 1 || (yrs > 2 && chance(w, x * x * 0.28)) || yrs > 40) {
    peace(w, W, ta > td * 1.2 && ta > 0 ? 'a' : td > ta * 1.2 ? 'd' : '', '');
  }
}
export function peace(w: World, W: War, win: 'a' | 'd' | '', note: string) {
  index(w);
  W.to = w.year;
  w.active = w.active.filter(x => x !== W.id);
  const all = [...W.a, ...W.d];
  for (const q of all) {
    const p = w.pol[q];
    p.wars = w.active.filter(x => w.wars[x].a.includes(q) || w.wars[x].d.includes(q)).length;
  }
  const A = w.pol[W.a[0]];
  const D = w.pol[W.d[0]];
  const [ws, ls] = win === 'd' ? [W.d, W.a] : [W.a, W.d];
  const X = w.pol[ws[0]];
  const L = w.pol[ls[0]];
  let got = 0;
  const total = L.died ? 0 : cellsOf(L.id).length;
  const fell = !L.died && ws.includes(w.occ[L.cap]);
  for (const q of all) {
    for (const i of [...cellsOf(q)]) {
      const o = w.occ[i];
      if (!o || !all.includes(o)) continue;
      const winner = win && ws.includes(o) && !w.pol[o].died;
      if (winner && w.own[i] === q && ls.includes(q)) {
        const to = w.pol[o];
        let from: number | undefined;
        for (let e = 0; e < 8; e++) {
          const j = w.m.nb[i * 8 + e];
          if (j >= 0 && w.own[j] === to.id) from = j;
        }
        take(w, to, i, from);
        w.unrest[i] = clamp(w.unrest[i] + 0.1);
        got++;
      } else w.occ[i] = 0;
    }
  }
  for (const x of W.a) {
    for (const y of W.d) {
      const p = w.pol[x];
      const q = w.pol[y];
      if (p.died || q.died) continue;
      const r = relOf(p, y);
      const s = relOf(q, x);
      const t = w.year + 9 + rint(w, 14);
      r.truce = s.truce = t;
      r.gr = clamp(r.gr + 0.12 + (win === 'd' ? 0.3 : 0));
      s.gr = clamp(s.gr + 0.12 + (win === 'a' ? 0.3 : 0));
    }
  }
  if (win && !A.died && !D.died) {
    takeApart(w, L, X, false);
    takeApart(w, X, L, true);
  }
  let res = note || 'White peace';
  const decided = win ? strength(w, X, L, ws, ls) : undefined;
  let told: Ev | null = null;
  const known = `the ${nameOf(W)}`.replace(/^the (\[\[w\d+\|)the /i, 'the $1');
  const seen = A.peak + D.peak > 60;
  if (win && !L.died && !X.died) {
    X.ruler.won++;
    L.ruler.lost++;
    X.warsWon++;
    X.exhaust *= 0.35;
    X.legit = clamp(X.legit + 0.08);
    L.legit = clamp(L.legit - 0.14);
    spoils(w, X, L, known);
    const left = [...cellsOf(L.id)].filter(i => w.own[i] === L.id);
    if (
      left.length &&
      (left.length < CRUMBS ||
        ((left.length < 11 ||
          (left.length < X.cells * 0.9 && (got > total * 0.55 || (fell && X.mil > L.mil * 1.5)))) &&
          chance(w, digestible(w, X, L))))
    ) {
      for (const i of left) take(w, X, i);
      res = `${X.name} conquers ${L.name}`;
      told = ev(
        w,
        'war',
        L.peak > 150 && w.year - L.born > 24 ? 3 : L.peak > 70 ? 2 : 1,
        ending(w, X, L),
        L.cap,
      );
      end(w, L, `Conquered by ${X.name}`);
    } else if (!left.length) {
      res = `${X.name} conquers ${L.name}`;
      told = ev(w, 'war', L.peak > 150 ? 3 : L.peak > 70 ? 2 : 1, woven(w, ...lastTaken(P(X), P(L))), L.cap);
      end(w, L, `Conquered by ${X.name}`);
    } else if (W.cause === 'independence' && win === 'a') {
      res = `${X.name} wins its independence`;
      told = ev(w, 'war', 1, fresh(w, lettingGo(P(L), P(X))), X.cap);
    } else if (
      (got > total * 0.35 || X.mil > L.mil * 3) &&
      L.cells < X.cells &&
      !L.over &&
      !X.over &&
      chance(w, 0.55)
    ) {
      L.over = X.id;
      L.bond = 'vassal';
      L.bondY = w.year;
      for (const q of w.alive) if (w.pol[q].over === L.id) w.pol[q].over = X.id;
      res = `${L.name} becomes a vassal of ${X.name}`;
      told = ev(
        w,
        'war',
        L.cells > 80 ? 2 : 1,
        fresh(w, [
          `${L.ruler.name} kneels: ${P(L)} becomes a vassal of ${P(X)}`,
          `${P(L)} may keep its flag, one step lower than that of ${P(X)}. ${L.ruler.name} has the step built`,
          `${L.ruler.name} swears an oath to ${P(X)} with one hand, and holds on to a pillar with the other. ${P(L)} is a vassal now`,
          `An envoy of ${P(X)} moves into the palace of ${L.ruler.name}, and into the better rooms. ${P(L)} answers to him from today`,
          `The crown of ${P(L)} is carried to ${P(X)} on a cushion and carried back. ${L.ruler.name} wears it on loan`,
          `${L.ruler.name} keeps the crown and loses the last word. ${P(L)} becomes a vassal of ${P(X)}`,
          `${L.ruler.name} sends salt, earth and a daughter to ${P(X)}. From now on ${P(L)} pays for its peace`,
          `The treaty is read aloud twice so ${L.ruler.name} can hear it. ${P(L)} becomes a vassal of ${P(X)}`,
      `${P(L)} will pay every autumn, and ${P(X)} will call it a gift. ${L.ruler.name} is allowed to stay`,
      `${L.ruler.name} is received by ${P(X)} on a lower chair. ${P(L)} is a vassal, and has a lower chair made for its own visitors`,
      `The seal of ${P(L)} is still used. It is kept in a drawer of ${P(X)}`,
      `${P(L)} may have no wars of its own any more. ${P(X)} will let ${L.ruler.name} know which ones to join`,
      `A son of ${L.ruler.name} goes to live at the court of ${P(X)}, for his education. ${P(L)} understands, and does as it is told`,
        ]),
        L.cap,
      );
    } else {
      res = `${X.name} wins${got ? ' land' : ''}`;
      const took = !got ? 'tribute' : got === 1 ? 'one province' : `${got} provinces`;
      if (seen || got > 12) {
        told = ev(
          w,
          'war',
          got > 55 ? 2 : 1,
          woven(w, ...wonPeace(known, P(X), P(L), took, w.year - W.from, got ? aftermath(w, W, X, L, got) : [])),
          L.cap,
        );
      }
      L.gold = Math.min(L.gold, 0);
      X.gold += L.income * 4;
    }
    because(told, decided);
    if (L.legit < 0.15 && !L.died && chance(w, 0.4)) {
      const old = L.ruler;
      closeReign(w, L, 'deposed after defeat');
      const n = newRuler(w, L.cul, L.dyn, 30, old);
      crown(w, L, n);
      L.legit = 0.3;
      ev(
        w,
        'ruler',
        1,
        woven(w, ...toppled(old.name, P(L), n.name, styleOf(L))),
        L.cap,
      );
    }
  } else if (seen && !note) {
    ev(w, 'war', 1, woven(w, ...drawnPeace(known, P(A), P(D), w.year - W.from)), D.cap);
  }
  W.result = res;
  reckon(w, W, win);
}
export { nearCity, GOV, holder };
/** What masters of arms and smiths are worth to an army. */
const hands = (w: World, cul: number) => skill(w, cul, 'fighter') + 0.7 * skill(w, cul, 'smith');
