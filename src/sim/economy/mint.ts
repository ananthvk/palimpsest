// Money that somebody makes. A ruler, a temple or a town of merchants stamps metal and promises what it is worth.
// Then come the temptations: less silver in each coin, paper instead of silver, and nothing instead of paper.
import { isStrange } from '../nature';
import { F, P, V, ev, fresh } from '../core';
import { clamp } from '../dmath';
import { chance, hash, hash01, rnd } from '../rng';
import { TK, has } from '../tech';
import type { Polity, World } from '../types';
import { G, NG, type Good } from './goods';
import type { Market } from './market';
import { NEED, anger, blank, fitness, issuer, madeOf, plural, strikeFace, take, tell, weight } from './money';
import { rulesOf } from './rules';
import type { Economy, Issuer, Mark, Money, Shape } from './types';

const knows = (p: { k0: number; k1: number }, t: string) => has(p.k0, p.k1, TK[t]);
export const coinOf = (e: Economy, p: Polity): Money | null => {
  const c = p.econ?.cur ? e.all[p.econ.cur] : null;
  return c && !c.died ? c : null;
};

/** What to strike it from: a metal or a glowing stone that can be had here and that people already want. */
function metals(w: World, e: Economy, k: Market, r: number): { main: number; small: number } | null {
  const list: { g: number; s: number }[] = [];
  k.goods.forEach((q, g) => {
    if (!q.metal && !q.glow) return;
    if (e.rel[r * NG + g] > 5.5) return;
    // A stamp makes every piece alike, so only the substance itself counts.
    const f = fitness(w, k, e, r, g);
    list.push({ g, s: f.keep * f.keep * f.carry * f.change * (0.25 + 0.75 * f.scarce) });
  });
  if (!list.length) return null;
  list.sort((a, b) => b.s - a.s || a.g - b.g);
  const main = list[0].g;
  const worth = (g: number) => k.goods[g].worth * e.rel[r * NG + g];
  const small = list.find(x => worth(x.g) < worth(main) * 0.35)?.g ?? -1;
  return { main, small };
}
/** The shape of a coin remembers what was money before it. */
function shapeAfter(w: World, k: Market, old: Money | undefined, q: Good, id: number): Shape {
  if (q.glow) return 'crystal';
  const was = old && old.good >= 0 ? k.goods[old.good] : null;
  const h = hash(w.cfg.seed, id, 41) % 100;
  if (old && (old.form === 'coin' || old.form === 'note') && h < 80) return old.shape;
  if (was && (was.shape === 'shell' || was.shape === 'string')) return h < 75 ? 'holed' : 'round';
  if (was?.key === 'iron' || was?.key === 'copper') return h < 45 ? 'knife' : h < 70 ? 'bar' : 'round';
  if (was && (was.shape === 'pelt' || was.shape === 'bolt')) return h < 45 ? 'square' : 'round';
  if (isStrange(w.m.nat?.kind)) return h < 55 ? 'sided' : h < 70 ? 'square' : 'round';
  return h < 88 ? 'round' : 'sided';
}
export const SHAPE_WHY: Partial<Record<Shape, string>> = {
  holed: 'It has a hole so that it can be carried on a string, as the money before it was',
  knife: 'It is cast in the shape of a blade, because bars and blades were money here before it',
  bar: 'It is a small bar, because metal was weighed out here before it was stamped',
  square: 'It is square, like the folded bundles that were money before it',
};
function open(
  w: World,
  e: Economy,
  k: Market,
  r: number,
  by: Issuer,
  who: number,
  name: string,
  cul: number,
  mark: Mark,
): Money | null {
  const pick = metals(w, e, k, r);
  if (!pick) return null;
  const old = e.all[e.use[r]];
  const c = blank(
    w,
    e,
    { cul, good: pick.main, form: 'coin', home: r, by, who, small: pick.small, mark, fine: 0.94 },
    k.goods[pick.main],
  );
  c.shape = shapeAfter(w, k, old, k.goods[pick.main], c.id);
  c.name = `${name} ${c.unit}`;
  strikeFace(w, c);
  take(w, e, k, r, c.id);
  return c;
}
/** News of a new coinage. The first one ever is history. */
function announce(w: World, e: Economy, k: Market, c: Money, who: string, why: string, cell: number) {
  const metal = madeOf(k, c);
  tell(c, w.year, `${who} strikes the first of them in ${metal}. ${why}`);
  if (!e.first.coin) {
    e.first.coin = w.year;
    ev(
      w,
      'trade',
      2,
      `${who} stamps a mark on pieces of ${metal} so that nobody has to weigh them again. The ${c.name} is the first coin in the world. ${why}`,
      cell,
    );
    return;
  }
  ev(
    w,
    'trade',
    k.places[c.home].pop > w.stats.pop * 0.03 ? 1 : 0,
    fresh(w, [
      `${who} strikes a coin of its own in ${metal}, the ${c.name}. ${why}`,
      `The ${c.name} is struck for the first time, in ${metal}, by ${who}. ${why}`,
      `A new mint opens. ${who} pays in the ${c.name} from now on, a coin of ${metal}. ${why}`,
    ]),
    cell,
  );
}
/** A ruler who has soldiers or clerks to pay, and people who already count in money, soon wants a mint. */
function royal(w: World, e: Economy, k: Market, p: Polity) {
  if (coinOf(e, p) || !knows(p, 'coinage')) return;
  const r = k.regions.of[p.cap];
  if (e.want[r] < NEED * 0.8 * rulesOf(w.cfg).patience || p.legit < 0.3 || p.gold <= 0 || !w.city[p.cap]) {
    return;
  }
  if (p.cells < 5 && k.places[r].trade < 3) return;
  if (!chance(e, p.over ? 0.03 : 0.16)) return;
  const old = e.all[e.use[r]];
  const mark = markOf(w, p);
  const c = open(w, e, k, r, 'realm', p.id, p.adj, p.cul, mark);
  if (!c) return;
  p.econ!.cur = c.id;
  p.gold += p.income * 1.5;
  const why = p.wars
    ? 'There are soldiers to pay'
    : old && old.by === 'realm' && old.who !== p.id
      ? `Until now people here paid with the ${old.name}, which bore the mark of someone else`
      : old && (old.form === 'goods' || old.form === 'weight')
        ? `Until now everything was paid in ${madeOf(k, old)}`
        : 'Taxes are easier to count this way';
  announce(w, e, k, c, P(p), why, p.cap);
}
function markOf(w: World, p: Polity): Mark {
  const r = w.religions[p.rel];
  const h = hash01(w.cfg.seed, p.id, 55);
  if (p.gov === 'theocracy') return 'god';
  if (['republic', 'nation', 'union', 'city-state'].includes(p.gov)) {
    return h < 0.4 ? 'arms' : h < 0.65 ? 'beast' : h < 0.85 ? 'plant' : 'god';
  }
  if (!r.folk && r.toler < 0.3 && r.zeal > 0.55) return 'letters';
  return h < 0.66 ? 'ruler' : h < 0.8 ? 'arms' : h < 0.92 ? 'beast' : 'god';
}
/** Where trade is thick and the crown is weak or slow, someone else fills the gap. */
function others(w: World, e: Economy, k: Market) {
  const rules = rulesOf(w.cfg);
  for (let r = 0; r < k.regions.n; r++) {
    const p = k.places[r];
    const now = e.all[e.use[r]];
    if (
      !knows(p, 'coinage') ||
      e.want[r] < NEED * 1.15 * rules.patience ||
      (now && now.form !== 'goods' && now.form !== 'weight')
    ) {
      continue;
    }
    if (!chance(e, 0.035)) continue;
    const owner = p.owner ? w.pol[p.owner] : null;
    if (owner && coinOf(e, owner) && owner.legit > 0.3) continue;
    const heart = k.regions.heart[r];
    const faith = w.religions[w.rel[heart]];
    if (rules.faiths && faith && !faith.folk && faith.hier > 0.45 && k.regions.of[faith.holy] === r) {
      const c = open(w, e, k, r, 'faith', faith.id, faith.name, w.cul[heart], 'god');
      if (c) {
        announce(
          w,
          e,
          k,
          c,
          `The temple of ${F(faith)}`,
          'Pilgrims bring every kind of money, and the priests are tired of weighing it',
          faith.holy,
        );
      }
      continue;
    }
    if (!rules.guilds) continue;
    const city = w.cities
      .filter(c => c && !c.dead && k.regions.of[c.cell] === r)
      .sort((a, b) => b.trade - a.trade || a.id - b.id)[0];
    if (!city || city.trade < 2) continue;
    const c = open(
      w,
      e,
      k,
      r,
      'guild',
      city.id,
      city.name,
      w.cul[city.cell],
      hash01(w.cfg.seed, city.id, 5) < 0.5 ? 'plant' : 'beast',
    );
    if (c) {
      announce(w, e, k, c, `A guild of merchants in ${V(city)}`, 'No ruler would do it for them', city.cell);
    }
  }
}
/** The oldest trick: collect a hundred coins, strike a hundred and ten. */
function debase(w: World, e: Economy, k: Market, c: Money, p: Polity) {
  const poor = p.gold < 0 || (p.wars > 0 && p.gold < p.income * 3);
  if (c.form === 'coin' && poor && chance(e, 0.16 + 0.4 * (1 - p.ruler.stew) * (p.ruler.mad ? 1.6 : 1))) {
    const cut = c.fine * (0.05 + 0.13 * rnd(e));
    const first = c.fine > 0.9;
    c.fine = Math.max(0.04, c.fine - cut);
    p.gold += p.income * (1 + cut * 14) * clamp(c.pop / (p.pop + 1), 0.2, 1.5);
    strikeFace(w, c);
    const pct = Math.round(c.fine * 100);
    if (first || (pct < 55 && pct + Math.round(cut * 100) >= 55)) {
      const s = `${p.ruler.name} needs money ${p.wars ? 'for the war' : 'and has none'}, so the mint puts less ${madeOf(k, c)} in the ${c.name}. ${pct} parts in a hundred are left`;
      tell(c, w.year, s);
      ev(w, 'trade', pct < 55 && weight(w, c) > 1 ? 1 : 0, s, p.cap);
    }
    return;
  }
  if (
    c.form === 'coin' &&
    c.fine < 0.72 &&
    !p.wars &&
    p.gold > p.income * 9 &&
    p.ruler.stew > 0.5 &&
    chance(e, 0.14)
  ) {
    c.fine = 0.95;
    p.gold *= 0.75;
    p.legit = clamp(p.legit + 0.04);
    strikeFace(w, c);
    const s = `${p.ruler.name} calls in the thin old coins and strikes the ${c.name} in good ${madeOf(k, c)} again`;
    tell(c, w.year, s);
    ev(w, 'trade', weight(w, c) ? 1 : 0, s, p.cap);
  }
}
/** Paper, then machines, then stored power. Each step needs its tools and its reason. */
function lighten(w: World, e: Economy, k: Market, c: Money, p: Polity) {
  const forms = rulesOf(w.cfg).forms;
  const say = (s: string, lv = 1) => {
    tell(c, w.year, s);
    ev(w, 'trade', Math.min(lv, Math.max(1, weight(w, c))), s, p.cap);
  };
  if (
    c.form === 'coin' &&
    forms.includes('note') &&
    knows(p, 'banking') &&
    knows(p, 'printing') &&
    chance(e, 0.1)
  ) {
    c.form = 'note';
    c.backed = true;
    c.fine = 1;
    const isFirst = !e.first.note;
    e.first.note ??= w.year;
    say(
      `${P(p)} prints the ${c.name} on paper. Each note can be changed for ${madeOf(k, c)} at a counter${isFirst ? '. Nobody anywhere has tried this before' : ''}`,
      isFirst ? 2 : 1,
    );
    return;
  }
  if (c.form !== 'note') {
    if (
      c.form === 'ledger' &&
      forms.includes('energy') &&
      (knows(p, 'fusion') || (w.m.nat?.mana && knows(p, 'gates'))) &&
      chance(e, 0.06)
    ) {
      c.form = 'energy';
      c.heat = 0;
      c.boom = 0;
      const mana = k.goods.find(q => q.glow);
      const s = `${P(p)} ties the ${c.name} to ${mana && w.m.nat?.mana ? `stored charge, held in ${mana.name}` : 'stored power'}. Whoever holds one can light a street with it`;
      const first = !e.first.energy;
      e.first.energy ??= w.year;
      say(s, first ? 2 : 1);
    }
    return;
  }
  const broke = p.gold < 0 || (p.wars > 0 && p.gold < p.income * 4);
  if (c.backed && (broke ? chance(e, 0.35) : knows(p, 'electric') && chance(e, 0.04))) {
    c.backed = false;
    say(
      broke
        ? `The counters close. ${P(p)} can no longer change the ${c.name} for ${madeOf(k, c)}, and says the notes are as good as ever`
        : `${P(p)} stops changing the ${c.name} for ${madeOf(k, c)}. Hardly anyone had asked for some time`,
    );
  }
  if (!c.backed && forms.includes('ledger') && knows(p, 'computers') && chance(e, 0.12)) {
    c.form = 'ledger';
    const first = !e.first.ledger;
    e.first.ledger ??= w.year;
    say(
      `The ${c.name} stops being a thing. It is now a number in a machine, and shops in ${P(p)} no longer keep change`,
      first ? 2 : 1,
    );
  }
}
/** How prices in a money move over five years. */
function reprice(w: World, e: Economy, k: Market, c: Money) {
  const p = c.by === 'realm' ? w.pol[c.who] : null;
  const force = rulesOf(w.cfg).inflation;
  const was = c.level;
  let worth = 0;
  let n = 0;
  for (let r = 0; r < k.regions.n; r++) {
    if (e.use[r] !== c.id) continue;
    const x = k.places[r].pop + 0.01;
    worth += (c.good >= 0 ? e.rel[r * NG + c.good] : 1) * x;
    n += x;
  }
  worth = n ? worth / n : c.was;
  if (k.goods[c.good]?.need === 'trust') worth = 1;
  const lead = c.peg ? e.all[c.peg] : null;
  if (lead && !lead.died) c.level *= 1 + 5 * lead.heat;
  else if (c.form === 'goods' || c.form === 'weight') {
    c.level += (c.was / Math.max(0.05, worth) - c.level) * 0.3;
  } else if (c.form === 'coin' || (c.form === 'note' && c.backed)) {
    // Thin coins pass at the old price for a while. Then the bakers find out.
    const aim = ((c.was * 0.94) / Math.max(0.05, worth * c.fine)) * (1 + 0.5 * c.boom * force);
    // Paper keeps the level it had when it was coin.
    if (c.level > aim * 3 && c.form === 'note') c.was *= 1.1;
    c.level += (aim - c.level) * Math.min(0.5, 0.22 * force);
  } else if (c.form === 'note' || c.form === 'ledger') {
    const poor = p && !p.died ? (p.gold < 0 ? 0.3 : p.wars ? 0.13 : 0) : 0.05;
    const panic = c.heat > 0.12 ? c.heat * 2.2 : 0;
    c.level *=
      1 + force * (0.03 + poor * (0.6 + rnd(e)) * (c.form === 'ledger' ? 0.6 : 1) + 0.12 * c.boom + panic);
  } else c.level *= 0.995;
  c.level = clamp(c.level, 0.02, 1e12);
  c.heat += ((c.level / was - 1) / 5 - c.heat) * 0.5;
  const l = c.hist[c.hist.length - 1];
  if (!l || w.year - l[0] >= 10 || Math.abs(c.level / l[1] - 1) > 0.25) {
    c.hist.push([
      w.year,
      Math.round(c.level * 1000) / 1000,
      Math.round(c.fine * 100) / 100,
      Math.round(c.pop),
    ]);
    if (c.hist.length > 90) c.hist = c.hist.filter((_, i) => i % 2 === 0 || i > 60);
  }
}
/** When a loaf costs a wheelbarrow, the old money is thrown away and a new one is promised. */
function runaway(w: World, e: Economy, k: Market, c: Money, p: Polity) {
  if (c.heat < 0.32 && c.fine > 0.13) return;
  const paper = c.form !== 'coin';
  const s = paper
    ? `Prices in ${P(p)} rise ${c.heat > 1 ? 'before the ink is dry' : 'faster than anyone can print'}. Wages are paid twice a day in the ${c.name}, and then nobody takes it at all`
    : `There is so little ${madeOf(k, c)} left in the ${c.name} that shops in ${P(p)} refuse it`;
  tell(c, w.year, s);
  ev(w, 'trade', c.pop > w.stats.pop * 0.05 ? 2 : 1, s, p.cap);
  anger(w, k, e, c, p.id, 0.14 * rulesOf(w.cfg).weight);
  p.legit = clamp(p.legit - 0.12);
  const n = blank(
    w,
    e,
    {
      cul: p.cul,
      good: c.good,
      form: c.form,
      home: c.home,
      by: 'realm',
      who: p.id,
      small: c.small,
      mark: markOf(w, p),
      shape: c.shape,
      fine: paper ? 1 : 0.9,
      worth: c.worth,
      after: c.id,
    },
    k.goods[c.good] ?? null,
  );
  n.name = `${n.unit === c.unit ? `new ${p.adj}` : p.adj} ${n.unit}`;
  p.econ!.cur = n.id;
  strikeFace(w, n);
  for (let r = 0; r < k.regions.n; r++) {
    if (e.use[r] === c.id && (k.places[r].owner === p.id || r === c.home)) take(w, e, k, r, n.id);
  }
  tell(
    n,
    w.year,
    `${P(p)} brings it out to replace the ${c.name}, which nobody would take any more. One new ${n.unit} is worth ${big(c.level)} of the old`,
  );
}
const big = (x: number) =>
  x > 5e8
    ? 'a billion'
    : x > 5e5
      ? 'a million'
      : x > 5e3
        ? 'ten thousand'
        : x > 500
          ? 'a thousand'
          : x > 50
            ? 'a hundred'
            : 'ten';
/** Banks lend more than they hold while times are good. Then one day everyone comes at once. */
function credit(w: World, e: Economy, k: Market, c: Money, p: Polity) {
  if (c.form === 'coin' || c.form === 'energy' || !knows(p, 'banking')) return;
  const good = !p.wars && p.unrest < 0.35 && p.gold > 0;
  c.boom = clamp(c.boom + (good ? 0.022 + 0.03 * rnd(e) : -0.05));
  if (c.boom < 0.3 || !chance(e, 0.16 * (c.boom - 0.25) * (good ? 1 : 3))) return;
  const s = fresh(w, [
    `Everyone in ${P(p)} asks for their ${c.name} back on the same morning. The banks had lent it to each other`,
    `A bank in ${P(p)} fails, and then the ones that had lent to it. The boom in the ${c.name} is over`,
    `The price of land in ${P(p)} stops rising, and it turns out that this was all anyone had been relying on. The banks close their doors`,
  ]);
  const hard = c.boom * rulesOf(w.cfg).weight;
  tell(c, w.year, s);
  ev(w, 'trade', c.pop > w.stats.pop * 0.12 ? 2 : 1, s, p.cap);
  p.gold -= p.income * 5 * hard;
  anger(w, k, e, c, p.id, 0.1 * hard);
  for (const q of w.cities) if (q && !q.dead && w.own[q.cell] === p.id) q.trade *= 1 - 0.3 * hard;
  c.boom = 0;
  if (c.form !== 'ledger') c.level *= 0.94;
}
/** Small neighbours tie their money to a big one, and friends sometimes share one. */
function ties(w: World, e: Economy, k: Market, c: Money, p: Polity) {
  if (c.peg) {
    const o = e.all[c.peg];
    const gone = o.died || p.gold < -p.income;
    if (gone) {
      const s = o.died
        ? `The ${o.name} is gone, and the ${c.name} that was tied to it has to stand alone`
        : `${P(p)} has nothing left to defend the ${c.name} with and cuts it loose from the ${o.name}`;
      c.peg = 0;
      if (!o.died) {
        c.level *= 1.3;
        anger(w, k, e, c, p.id, 0.05);
      }
      tell(c, w.year, s);
      ev(w, 'trade', weight(w, c) ? 1 : 0, s, p.cap);
    }
    return;
  }
  if (c.form === 'coin' || p.wars || !chance(e, 0.03)) return;
  let best: Polity | null = null;
  for (const [q, rel] of p.relto) {
    const o = w.pol[q];
    if (o.died || rel.op < 0.05 || !coinOf(e, o) || o.pop < p.pop * 3) continue;
    if (!best || o.pop > best.pop) best = o;
  }
  const lead = best && coinOf(e, best);
  if (!lead || lead.peg || lead.heat > 0.05) return;
  c.peg = lead.id;
  c.heat *= 0.3;
  tell(
    c,
    w.year,
    `${P(p)} fixes its price to the ${lead.name}, because its merchants deal mostly with ${P(best!)}`,
  );
}
function unions(w: World, e: Economy, k: Market) {
  if (!chance(e, 0.12)) return;
  for (const id of w.alive) {
    const p = w.pol[id];
    const c = coinOf(e, p);
    if (
      !c ||
      c.by !== 'realm' ||
      !knows(p, 'telegraph') ||
      p.wars ||
      (c.form !== 'note' && c.form !== 'ledger')
    ) {
      continue;
    }
    const friends = [...p.relto]
      .filter(([q, r]) => r.ally && !w.pol[q].died && !w.pol[q].wars)
      .map(([q]) => w.pol[q])
      .filter(o => {
        const x = coinOf(e, o);
        return x && x.by === 'realm' && (x.form === 'note' || x.form === 'ledger');
      });
    if (!friends.length || !chance(e, 0.12 * friends.length)) continue;
    const all = [p, ...friends];
    const r = k.regions.of[p.cap];
    const n = blank(
      w,
      e,
      {
        cul: p.cul,
        good: c.good,
        form: c.form,
        home: r,
        by: 'union',
        who: p.id,
        mark: 'letters',
        shape: 'round',
        with: all.map(o => o.id),
      },
      null,
    );
    n.name = `common ${n.unit}`;
    const names = all.map(P);
    const s = `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} give up their own money and share one, the ${n.name}`;
    tell(n, w.year, s);
    ev(w, 'trade', 2, s, p.cap);
    for (const o of all) o.econ!.cur = n.id;
    for (let x = 0; x < k.regions.n; x++) {
      if (all.some(o => o.id === k.places[x].owner)) take(w, e, k, x, n.id);
    }
    return;
  }
}
function leaveUnion(w: World, e: Economy, k: Market, c: Money, p: Polity) {
  const enemy = c.with.some(
    q =>
      q !== p.id &&
      w.active.some(x => {
        const W = w.wars[x];
        return (W.a.includes(p.id) && W.d.includes(q)) || (W.d.includes(p.id) && W.a.includes(q));
      }),
  );
  if (!enemy && !(p.gold < -p.income * 2 && chance(e, 0.3))) return false;
  c.with = c.with.filter(q => q !== p.id);
  const n = blank(
    w,
    e,
    {
      cul: p.cul,
      good: c.good,
      form: c.form,
      home: k.regions.of[p.cap],
      by: 'realm',
      who: p.id,
      mark: markOf(w, p),
      shape: 'round',
      after: c.id,
    },
    null,
  );
  n.name = `${p.adj} ${n.unit}`;
  p.econ!.cur = n.id;
  strikeFace(w, n);
  const s = `${P(p)} leaves the ${c.name} ${enemy ? 'because it is at war with people who share it' : 'because it cannot pay its debts in it'}, and prints its own again`;
  tell(c, w.year, s);
  tell(n, w.year, s);
  ev(w, 'trade', 1, s, p.cap);
  for (let r = 0; r < k.regions.n; r++) {
    if (k.places[r].owner === p.id && e.use[r] === c.id) take(w, e, k, r, n.id);
  }
  return true;
}
/** Good copies of a handy coin, once enough people know how to work metal. */
function forgers(w: World, e: Economy, k: Market, c: Money) {
  if (c.n < 4 || !chance(e, c.form === 'note' ? 0.02 : 0.012)) return;
  const p = k.places[c.home];
  if (!knows(p, c.form === 'note' ? 'printing' : 'iron')) return;
  if (c.form === 'note') c.level *= 1.04;
  else c.fine = Math.max(0.05, c.fine * 0.92);
  const s = `So many false copies of the ${c.name} go round that ${c.form === 'note' ? 'clerks hold every note up to the light' : 'every trader bites it first'}`;
  tell(c, w.year, s);
  ev(w, 'trade', 0, s, k.regions.heart[c.home]);
}
/** A new vein changes the worth of every coin struck from the metal. */
export function veins(w: World, e: Economy, k: Market) {
  if (!chance(e, 0.03)) return;
  const g = chance(e, 0.5) ? G.silver : G.gold;
  const at: number[] = [];
  for (let r = 0; r < k.regions.n; r++) if (k.have[r * NG + g] > 4 && k.places[r].pop > 40) at.push(r);
  if (!at.length) return;
  const r = at[Math.floor(rnd(e) * at.length)];
  const q = k.goods[g];
  for (const [r2, by] of [[r, 0.35] as const, ...pairs(k.near[r]).map(x => [x[0], 0.7] as const)]) {
    e.rel[r2 * NG + g] *= by;
  }
  const c = e.all[e.use[r]];
  const s = `Miners near ${near(w, k, r)} follow a thin line of ${plural(q)} into the rock, and it opens into a wall of it`;
  ev(w, 'trade', 1, s, k.regions.heart[r]);
  if (c && c.good === g) tell(c, w.year, `${s}. The ${c.name} buys less every year after that`);
}
const pairs = (l: number[]) => Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2], l[i * 2 + 1]]);
const near = (w: World, k: Market, r: number) => {
  const c = w.cities.find(x => x && !x.dead && k.regions.of[x.cell] === r);
  return c ? V(c) : `the ${w.cultures[w.cul[k.regions.heart[r]]].adj} country`;
};
export function mint(w: World, e: Economy, k: Market) {
  const rules = rulesOf(w.cfg);
  if (rules.forms.includes('coin')) {
    if (rules.states) for (const id of w.alive) royal(w, e, k, w.pol[id]);
    others(w, e, k);
  }
  unions(w, e, k);
  veins(w, e, k);
  for (const c of e.all.slice(1)) {
    if (c.died) continue;
    reprice(w, e, k, c);
    if (c.form === 'coin' || c.form === 'note') forgers(w, e, k, c);
  }
  for (const id of w.alive) {
    const p = w.pol[id];
    const c = coinOf(e, p);
    if (!c) continue;
    if (c.by === 'union') {
      if (leaveUnion(w, e, k, c, p) || c.with[0] !== id) continue;
    } else {
      debase(w, e, k, c, p);
      strikeFace(w, c);
      ties(w, e, k, c, p);
    }
    lighten(w, e, k, c, p);
    credit(w, e, k, c, p);
    if (c.by === 'realm') runaway(w, e, k, c, p);
  }
}
export { issuer };
