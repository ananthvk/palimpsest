// What worshippers ask of the player's god. Every prayer starts from something that is really happening to them.
import { SIGN } from './words/signs';
import { soon } from './bends';
import { apart } from './around';
import { chance, rint, wpick } from './rng';
import { C, F, P, V, addRel, cellsOf, ev, fresh, upper } from './core';
import { disk, nearCity } from './land';
import { monarchic } from './realm';
import { PW, act, type PowerKey } from './powers';
import { foiled, spring } from './plots';
import { friends, mine, self } from './pacts';
import { forbidden, spared } from './heaven';
import type { Pan } from './pantheon';
import type { World } from './types';

export interface Prayer {
  id: number;
  kind: string;
  c: number;
  pol: number;
  y: number;
  until: number;
  s: string;
  want: PowerKey[];
  gift: number;
  /** The rival behind a plot. */ by?: number;
}
export const PRAYER_YEARS = 40;
export const PATIENCE = 24;
const near2 = (w: World, a: number, b: number) => apart(w.m, a, b);

/** Does this trouble still hold? A prayer that time has answered is quietly dropped. */
function stands(w: World, q: Prayer): boolean {
  const p = w.pol[q.pol];
  if (q.pol && (!p || p.died)) return false;
  switch (q.kind) {
    case 'plague': {
      let n = 0;
      disk(w, q.c, 7, j => {
        if (w.plag[j] > 0) n++;
      });
      return n > 0;
    }
    case 'war':
      return p.wars > 0;
    case 'soil':
      return (w.soil?.[q.c] ?? 0) >= 2 && w.city[q.c] > 0;
    case 'lair':
      return !!w.lairs?.some(l => !l.gone && l.cell === q.c);
    case 'mad':
      return p.ruler.mad;
    case 'still':
      return !!w.cultures[w.cul[q.c]]?.still;
    case 'heir':
      return p.ruler.kids === 0;
    default:
      return true;
  }
}
function find(w: World, pan: Pan): Omit<Prayer, 'id' | 'y' | 'until'> | null {
  const me = self(pan);
  const ours = (i: number) => pan.of[w.rel[i]] === me;
  const o: [number, Omit<Prayer, 'id' | 'y' | 'until'>][] = [];
  const open = new Set(pan.prayers!.map(q => q.kind));
  const add = (
    g: number,
    kind: string,
    c: number,
    pol: number,
    want: PowerKey[],
    gift: number,
    s: string,
  ) => {
    if (!open.has(kind)) {
      o.push([kind === pan.lastKind ? g * 0.25 : g, { kind, c, pol, want, gift, s: upper(s) }]);
    }
  };
  for (const t of w.cities) {
    if (!t || t.dead || !ours(t.cell)) continue;
    const i = t.cell;
    const p = w.own[i] ? w.pol[w.own[i]] : null;
    const big = Math.sqrt(t.pop);
    if (w.plag[i] > 0) {
      add(6 * big, 'plague', i, 0, ['heal'], 5, `${V(t)} is burying its children. Make the sickness stop`);
    } else if (w.soil && w.soil[i] >= 2) {
      add(
        3.4 * big,
        'soil',
        i,
        0,
        ['bless'],
        6,
        `The fields of ${V(t)} are dead, and we are packing the carts. Give the ground back to us and we will stay`,
      );
    } else if (w.pop[i] > w.cap[i] * 1.12 || w.boon[i] < 0.75) {
      add(2.4 * big, 'hunger', i, 0, ['bless'], 5, `The storehouses of ${V(t)} are empty. Send us a harvest`);
    }
    if (p && pan.of[p.rel] !== me && w.unrest[i] > 0.35 && p.cap !== i) {
      let kin = 0;
      disk(w, i, 5, j => {
        if (w.own[j] === p.id && w.cul[j] === w.cul[i]) kin++;
      });
      add(
        1.6 * big,
        'yoke',
        i,
        p.id,
        kin > 24 ? ['revolt', 'calm'] : ['calm'],
        kin > 24 ? 9 : 5,
        `${P(p)} rules ${V(t)} and spits on our altars. ${kin > 24 ? 'Set us free, or give us patience' : 'Give us patience'}`,
      );
    }
    if (
      p &&
      p.cap === i &&
      pan.of[p.rel] === me &&
      t.pop > 25 &&
      !t.wonders.some(q => !q.gone && q.kind === 'temple')
    ) {
      add(
        0.6 * big,
        'temple',
        i,
        p.id,
        ['shrine'],
        13,
        `${V(t)} is a great city now, and it still prays in a barn. Let us build you a house`,
      );
    }
  }
  for (const id of w.alive) {
    const p = w.pol[id];
    if (pan.of[p.rel] !== me || p.cells < 12) continue;
    const big = Math.sqrt(p.cells);
    let lost = 0;
    if (p.wars) for (const i of cellsOf(id)) if (w.occ[i]) lost++;
    if (p.wars && (lost > p.cells * 0.12 || p.exhaust > 0.5)) {
      add(
        3 * big,
        'war',
        p.cap,
        id,
        ['peace', 'anoint'],
        8,
        `Enemy soldiers eat at our tables. Give ${P(p)} peace, or give us a hero`,
      );
    }
    if (p.ruler.mad) {
      add(
        2.5 * big,
        'mad',
        p.cap,
        id,
        ['smite'],
        7,
        `${p.ruler.name} of ${P(p)} has made a general of a goat. Take ${p.ruler.fem ? 'her' : 'him'} from us, gently or otherwise`,
      );
    }
    if (monarchic(p.gov) && !p.ruler.kids && w.year - p.ruler.born > 42) {
      add(
        1.4 * big,
        'heir',
        p.cap,
        id,
        ['heir'],
        4,
        `${p.ruler.name} of ${P(p)} grows old without a child. When the throne is empty, the knives come out`,
      );
    }
  }
  for (const l of w.lairs ?? []) {
    if (!l.gone && l.raids > 1) {
      let best = 0;
      let n = 0;
      disk(w, l.cell, 8, j => {
        if (ours(j) && w.own[j]) {
          n++;
          best = w.own[j];
        }
      });
      if (n > 8 && pan.of[w.pol[best].rel] === me) {
        add(
          5 * Math.sqrt(l.raids),
          'lair',
          l.cell,
          best,
          ['anoint'],
          9,
          `${l.name} has come down ${l.raids} times now. ${P(w.pol[best])} needs a hero, and we do not mind which one`,
        );
      }
    }
  }
  for (const c of w.cultures) {
    if (c && !c.died && c.still && w.year - c.still > 40 && c.pop > 400 && ours(c.home)) {
      add(
        1.2 * Math.sqrt(c.cells),
        'still',
        c.home,
        0,
        ['inspire'],
        6,
        `We are ${C(c)}, and we have done everything the same way for ${w.year - c.still} years. Some of the young would like to know if there is anything else`,
      );
    }
  }
  // Even a god without cities or crowns has someone. The smaller the flock, the more often they call.
  let at = -1;
  const lc = w.m.landCells;
  for (let k = 0; k < 300; k++) {
    const i = lc[rint(w, lc.length)];
    if (
      w.rel2[i] &&
      pan.of[w.rel2[i]] === me &&
      !ours(i) &&
      w.rmix[i] > 0.12 &&
      (at < 0 || w.pop[i] > w.pop[at])
    ) {
      at = i;
    }
  }
  if (at < 0) for (const i of lc) if (ours(i) && (at < 0 || w.pop[i] > w.pop[at])) at = i;
  if (at >= 0) {
    add(
      mine(pan).share < 0.1 ? 12 : 4,
      'flock',
      at,
      0,
      ['convert'],
      4,
      `Around ${nearCity(w, at)} our neighbours half believe us. Speak to them too, just once`,
    );
  }
  return wpick(w, o, x => x[0])?.[1] ?? null;
}
/** The gods of the league act together: the greatest realm of their target breaks, and another name is heard in its temples. */
function strike(w: World, pan: Pan, id: number) {
  const p = w.pol[id];
  const t = pan.league!.g;
  const o =
    pan.gods
      .filter(
        g =>
          !g.fell &&
          g.id !== t &&
          (pan.pacts?.[g.id] ?? 0) <= (t === self(pan) ? w.year : -1) &&
          g.id !== self(pan),
      )
      .sort((a, b) => b.share - a.share)[0] ??
    pan.gods.find(g => !g.fell && g.id !== t && g.id !== self(pan));
  if (!o || spared(w, pan, id) || forbidden(pan, 'schism')) return;
  const c = p.cap;
  act(w, { y: w.year, k: 'schism', c, a: id });
  disk(w, c, 9, (j, f) => addRel(w, j, o.rel, 0.15 + 0.3 * f));
  ev(
    w,
    'god',
    3,
    `${SIGN.strike}. ${P(p)} breaks, and in ${nearCity(w, c)} people begin to whisper of ${F(w.religions[o.rel])}`,
    c,
  );
}
/** While the league holds it gathers its strength every few decades. If the player is the target, their people see it coming. */
export function menace(w: World, pan: Pan) {
  if (!pan.league) {
    pan.nextStrike = undefined;
    return;
  }
  pan.nextStrike ??= w.year + 25 + rint(w, 15);
  if (w.year < pan.nextStrike) return;
  pan.nextStrike = w.year + 60 + rint(w, 30);
  const t = pan.league.g;
  const p = w.alive
    .map(i => w.pol[i])
    .filter(q => pan.of[q.rel] === t && q.cells > 30)
    .sort((a, b) => b.pop - a.pop)[0];
  if (!p) return;
  if (t !== self(pan)) {
    strike(w, pan, p.id);
    return;
  }
  const s = `The league of heaven gathers over ${P(p)}. Give us a hero to stand behind, or gold enough to keep every lord loyal. Otherwise the realm will break`;
  pan.prayers!.push({
    kind: 'omen',
    c: p.cap,
    pol: p.id,
    want: ['anoint', 'gold'],
    gift: 3,
    s,
    id: ++pan.prayerId!,
    y: w.year,
    until: w.year + 25,
  });
  ev(w, 'god', 2, `${SIGN.darkens} over ${P(p)}. The other gods mean to strike there within 25 years`, p.cap);
}
/** Once a year: drop what has passed, mourn what was ignored, listen for something new. */
export function listen(w: World, pan: Pan) {
  const qs = (pan.prayers ??= []);
  pan.answered ??= 0;
  pan.nextPrayer ??= w.year + 12;
  for (const q of [...qs]) {
    const gone = !stands(w, q) || (q.kind === 'omen' && pan.league?.g !== self(pan));
    if (!gone && w.year < q.until) continue;
    qs.splice(qs.indexOf(q), 1);
    if (gone) continue;
    if (q.kind === 'omen') {
      strike(w, pan, q.pol);
      continue;
    }
    if (q.kind === 'plot') {
      spring(w, pan, q);
      continue;
    }
    disk(w, q.c, 4, (j, f) => {
      if (pan.of[w.rel[j]] === self(pan) && w.rel2[j]) addRel(w, j, w.rel2[j], 0.12 * f);
    });
    ev(
      w,
      'faith',
      1,
      `The people of ${nearCity(w, q.c)} waited ${w.year - q.y} years for a sign. Some have stopped praying`,
      q.c,
    );
  }
  if (pan.wise) poach(w, pan);
  if (w.year < pan.nextPrayer || qs.filter(q => q.kind !== 'omen' && q.kind !== 'plot').length >= 2) return;
  const x = find(w, pan);
  if (!x) {
    pan.nextPrayer = w.year + 4;
    return;
  }
  pan.nextPrayer = w.year + soon(w, 22 + rint(w, 22));
  pan.lastKind = x.kind;
  qs.push({ ...x, id: ++pan.prayerId!, y: w.year, until: w.year + PRAYER_YEARS });
  ev(w, 'god', 1, `${SIGN.prayer} ${mine(pan).name}: ${x.s}`, x.c);
}
/** Clever gods listen at the player's doors. A prayer left hanging long enough may be answered by someone else. */
function poach(w: World, pan: Pan) {
  const q = pan.prayers!.find(x => x.kind !== 'plot' && x.kind !== 'omen' && w.year - x.y >= PATIENCE);
  if (!q || !chance(w, 0.08)) return;
  const k = q.want[0];
  const g = pan.gods
    .filter(x => x.id !== self(pan) && !x.fell && x.power >= PW[k].cost && !friends(w, pan, x.id))
    .sort((a, b) => b.power - a.power)[0];
  if (!g || spared(w, pan, q.pol || w.own[q.c]) || forbidden(pan, k)) return;
  const at = nearCity(w, q.c);
  pan.by = g.id;
  const e = act(w, { y: w.year, k, c: q.c, a: PW[k].target === 'realm' ? q.pol : undefined });
  pan.by = 0;
  if (e) return;
  pan.prayers!.splice(pan.prayers!.indexOf(q), 1);
  g.power -= PW[k].cost;
  g.deeds++;
  g.last = PW[k].name;
  g.lastY = w.year;
  disk(w, q.c, 7, (j, f) => addRel(w, j, g.rel, 0.05 + 0.22 * f));
  ev(
    w,
    'god',
    3,
    fresh(w, [
      `The people of ${at} prayed to ${mine(pan).name} for ${w.year - q.y} years. ${g.name} answered. Some of them have started to pray to ${F(w.religions[g.rel])}`,
      `${at} asked ${mine(pan).name} for help ${w.year - q.y} years ago. Help came, from ${g.name}. People noticed the difference`,
      `${g.name} hears a prayer from ${at} that was meant for ${mine(pan).name}, and answers it before anyone can object`,
    ]),
    q.c,
  );
}
/** The prayer this miracle would answer, if any. */
export function asked(w: World, pan: Pan, k: PowerKey, c: number, a?: number): Prayer | undefined {
  const r = PW[k].r ?? 6;
  return pan.prayers?.find(
    x =>
      x.want.includes(k) &&
      (PW[k].target === 'realm'
        ? (a || w.own[c]) === x.pol
        : near2(w, x.c, c) <= r * r || (k === 'revolt' && w.own[c] !== x.pol && near2(w, x.c, c) < 60)),
  );
}
/** After a miracle of the player's: was it what someone asked for? Pays back its cost and more, and word gets around. */
export function answered(w: World, pan: Pan, k: PowerKey, c: number, a?: number) {
  const qs = pan.prayers;
  if (!qs) return;
  const q = asked(w, pan, k, c, a);
  if (!q) return;
  qs.splice(qs.indexOf(q), 1);
  pan.answered = (pan.answered ?? 0) + 1;
  const me = mine(pan);
  me.power = Math.min(40, me.power + PW[k].cost + q.gift);
  disk(w, q.c, 8, (j, f) => addRel(w, j, me.rel, 0.05 + 0.22 * f));
  w.religions[me.rel].zeal = Math.min(1, w.religions[me.rel].zeal + 0.02);
  if (q.kind === 'plot') {
    foiled(w, pan, q);
    return;
  }
  ev(
    w,
    'god',
    2,
    `${fresh(w, ['The prayer is heard', 'They asked, and it was done', 'Someone was listening after all'])}. Word of ${me.name} spreads from ${nearCity(w, q.c)}`,
    q.c,
  );
}
