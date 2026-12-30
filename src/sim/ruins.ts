// What is left when a town empties, and what the next people make of it. Old stones are good building stone, so towns are
// founded where towns stood. Under the floors lies what the old ones knew. Craft can be copied by looking at it.
// Ideas have to be read, so who still knows the letters decides what comes back.
import { C, F, P, addRel, V, ev, fresh, know, learn } from './core';
import { clamp, sq } from './dmath';
import { disk } from './land';
import { chance, pick } from './rng';
import { TECHS, TK, canLearn, eraOf, has } from './tech';
import type { City, World } from './types';

/** Knowledge that lives in books and not in things. */
const BOOK = new Set([
  'law',
  'math',
  'philosophy',
  'medicine',
  'science',
  'banking',
  'universities',
  'enlighten',
  'physics',
  'relativity',
  'sight',
  'wards',
  'charms',
]);
/** The largest dead town at a place, or 0. */
export function under(w: World, i: number): number {
  let b = 0;
  if (w.ruin[i]) {
    for (let k = 1; k < w.cities.length; k++) {
      const c = w.cities[k];
      if (c.dead && !c.high?.shut && c.cell === i && c.peak > 3 && (!b || c.dead > w.cities[b].dead)) b = k;
    }
  }
  return b;
}
/** Can the people of culture `a` read what culture `b` wrote? Only if their letters come from the same place and have not drifted far. */
export function reads(w: World, a: number, b: number): boolean {
  const x = w.cultures[a]?.scr;
  const y = w.cultures[b]?.scr;
  if (!x || !y || x.lost || x.seed !== y.seed) return false;
  let k = 0;
  while (k < x.chain.length && x.chain[k] === y.chain[k]) k++;
  return x.chain.length + y.chain.length - 2 * k <= 3 || !!w.cultures[b].scr!.read;
}
/** What a dead town knew that the people living on it do not. */
export function buried(w: World, c: City): number[] {
  const o: number[] = [];
  const i = c.cell;
  if (c.k0 !== undefined) {
    for (const t of TECHS) {
      if (!t.off && has(c.k0 >>> 0, c.k1! >>> 0, t.id) && !know(w, i, t.id)) o.push(t.id);
    }
  }
  return o;
}
export function settleOver(w: World, c: City, old: City) {
  c.over = old.id;
  const i = c.cell;
  const gap = w.year - old.dead;
  w.dev[i] = clamp(w.dev[i] + 0.08);
  if (old.peak < 5) return;
  ev(
    w,
    'city',
    old.peak > 25 ? 2 : 1,
    fresh(w, [
      `${V(c)} goes up where ${V(old)} stood, ${gap} years empty. The walls are already there, lying down`,
      `Builders of ${V(c)} find that every stone they need has been cut before. ${V(old)} had been empty for ${gap} years`,
      `A new town, ${V(c)}, is laid over the streets of ${V(old)}. Nobody asks why it was left ${gap} years ago`,
      `They dig a well for ${V(c)} and hit a paved floor. This was ${V(old)}, abandoned ${gap} years before`,
    ]),
    i,
  );
}
/** Someone puts a spade through a roof. Returns false when there was nothing to find. */
export function dig(w: World, c: City, sure = false): boolean {
  const i = c.cell;
  const cu = w.cultures[w.cul[i]];
  const old = w.cultures[c.cul ?? w.cul[i]];
  const gap = w.year - c.dead;
  const lost = buried(w, c).filter(t => canLearn(w.k0[i], w.k1[i], t));
  const read = old.id === cu.id || reads(w, cu.id, old.id);
  const crafts = lost.filter(t => !BOOK.has(TECHS[t].key));
  const books = lost.filter(t => BOOK.has(TECHS[t].key));
  const who = `the ${C(cu)}`;
  const name = V(c);
  const lv = sure ? 3 : 2;
  const k = sure ? 'god' : 'city';
  const got = read ? [...books, ...crafts].slice(0, 3) : crafts.slice(0, 1);
  c.dug = w.year;
  if (got.length) {
    disk(w, i, 3, j => {
      for (const t of got) if (!know(w, j, t) && canLearn(w.k0[j], w.k1[j], t)) learn(w, j, t);
    });
    const list = got
      .map(t => TECHS[t].name.toLowerCase())
      .join(', ')
      .replace(/, ([^,]*)$/, ' and $1');
    const book = got.some(t => BOOK.has(TECHS[t].key));
    ev(
      w,
      k,
      lv,
      book
        ? fresh(w, [
            `A shepherd falls through the roof of a library in ${name}. The letters can still be read, and ${who} have ${list} again`,
            `Under ${name}, ${gap} years empty, ${who} find shelves of clay and enough old letters to read them. They have ${list} again`,
          ])
        : fresh(w, [
            `Children playing in ${name} find out how the old ones did it. ${who} copy it, and have ${list}`,
            `${who} take apart a wall in ${name} to see why it still stands after ${gap} years, and learn ${list}`,
            `Something in the cellars of ${name} still works. ${who} stare at it for a year and then have ${list}`,
          ]),
      i,
    );
    return true;
  }
  if (books.length && old.scr && !read) {
    ev(
      w,
      k,
      lv,
      fresh(w, [
        `${who} find a room full of writing in ${name}, and nobody alive who can read it. It is put back`,
        `Diggers in ${name} bring up a wall of letters. ${who} agree that it is probably a list of kings`,
      ]),
      i,
    );
    return true;
  }
  const r = c.rel && c.rel !== w.rel[i] ? w.religions[c.rel] : null;
  if (r && !r.folk && (sure || chance(w, 0.5))) {
    const back = r.died;
    disk(w, i, 3, (j, f) => addRel(w, j, r.id, 0.25 + 0.45 * f));
    r.died = 0;
    ev(
      w,
      k,
      back ? 3 : lv,
      back
        ? fresh(w, [
            `${who} dig out a temple in ${name}, and read the walls aloud for a joke. By winter some of them mean it. ${F(r)} is back after ${w.year - back} years`,
            `An old god is found under ${name} with the paint still on. ${F(r)}, dead for ${w.year - back} years, has believers again`,
          ])
        : fresh(w, [
            `${who} find a temple of ${F(r)} under ${name}, with the lamps still set out. Some of them light one`,
            `A field in ${name} turns out to be the roof of a temple. ${who} begin leaving flowers for the god of ${F(r)}`,
          ]),
      i,
    );
    return true;
  }
  const p = w.own[i] ? w.pol[w.own[i]] : null;
  if (p && c.peak > 20 && (sure || chance(w, 0.35))) {
    const g = 10 + Math.sqrt(c.peak) * 3;
    p.gold += g;
    ev(
      w,
      k,
      sure ? 2 : 1,
      fresh(
        w,
        [
          `A plough turns up a pot of old coins in ${name}. ${P(p)} explains that all pots belong to the crown`,
          `Grave robbers in ${name} live well for a month. Then ${P(p)} hears about it, and lives well for a year`,
          `Tax collectors dig in ${name} and find gold ${gap} years old. ${P(p)} thanks the dead`,
        ].filter(s => has(p.k0, p.k1, TK.coinage) || !/coins/.test(s)),
      ),
      i,
    );
    return true;
  }
  return false;
}
export function ruins(w: World) {
  for (let k = 1; k < w.cities.length; k++) {
    const c = w.cities[k];
    const i = c.cell;
    if (!c.dead) {
      c.k0 = ((c.k0 ?? 0) | w.k0[i]) >>> 0;
      c.k1 = ((c.k1 ?? 0) | w.k1[i]) >>> 0;
      c.cul = w.cul[i];
      const g = (c.rings ??= []);
      if (!g.length || c.pop > g[g.length - 1][1] * 1.4) {
        g.push([w.year, Math.round(c.pop * 100) / 100, eraOf(w.k0[i], w.k1[i]), +know(w, i, TK.masonry)]);
      }
      if (c.pop > c.peak * 0.4) c.rel = w.rel[i];
      continue;
    }
    if (
      c.high?.shut ||
      c.peak < 6 ||
      w.year - c.dead < 40 ||
      w.pop[i] < 1.5 ||
      (c.dug && w.year - c.dug < 220)
    ) {
      continue;
    }
    const cu = w.cultures[w.cul[i]];
    if (cu.still) continue;
    if (chance(w, 0.0016 * (0.4 + cu.tr[4]) * (know(w, i, TK.science) ? 3 : 1))) dig(w, c);
  }
  // Scholars like a puzzle. A dead script gives way to a people who have science and time.
  if (w.year % 10 === 3) {
    for (const o of w.cultures) {
      if (o?.scr && !o.scr.read && o.died && w.year - o.died > 60) {
        if (w.cultures.some(q => q && !q.died && q.scr && reads(w, q.id, o.id))) continue;
        const t = w.cities.filter(c => c && c.cul === o.id && c.dead && c.peak > 6);
        const s = w.cities.filter(c => c && !c.dead && c.pop > 60 && know(w, c.cell, TK.science));
        if (!t.length || !s.length || !chance(w, 0.03)) continue;
        const a = pick(w, t);
        const b = s.reduce(
          (x, y) =>
            sq(w.m.sx[y.cell] - w.m.sx[a.cell]) + sq(w.m.sy[y.cell] - w.m.sy[a.cell]) <
            sq(w.m.sx[x.cell] - w.m.sx[a.cell]) + sq(w.m.sy[x.cell] - w.m.sy[a.cell])
              ? y
              : x,
          s[0],
        );
        o.scr.read = w.year;
        ev(
          w,
          'culture',
          2,
          fresh(w, [
            `Scholars of ${V(b)} read the letters of the ${C(o)}, a people ${w.year - o.died} years gone`,
            `In ${V(b)}, someone who should have been asleep works out the letters of the ${C(o)}. No one had read them for ${w.year - o.died} years`,
            `The stones of ${V(a)} speak at last. ${V(b)} has read the letters of the lost ${C(o)}`,
          ]),
          b.cell,
        );
      }
    }
  }
}
