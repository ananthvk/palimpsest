// Towns under the sea. When the ground goes down with a town on it, the town is still there, a few fathoms lower. Those who
// got out settle elsewhere and tell their children. Nets catch on roofs, somebody hears bells, and in time scholars doubt
// that there ever was such a place, until somebody has a machine to go and look. What people say depends on how long ago it
// was, who is left to remember it and what they are able to do about it.
import { C, F, P, V, ev, fresh, know, learn } from './core';
import { clamp } from './dmath';
import { runFrom } from './flight';
import { thrive } from './realm';
import { I, lostAt, raise } from './relics';
import { chance, pick, rint } from './rng';
import { buried } from './ruins';
import { isOn } from './rules';
import { remember } from './tales';
import { TECHS, TK, has } from './tech';
import { WORKERS, a, look, open } from './trades';
import { record } from './calamity/log';
import type { City, World } from './types';

/** What is known about a town that went under. */
export interface Drowned {
  /** When it went under, and how many thousands went with it. */ y: number;
  dead: number;
  /** The last year its bells were heard, or something came up in a net. */ heard?: number;
  /** When scholars stopped believing in it. */ doubt?: number;
  /** When somebody went down and looked, and from where. */ seen?: number;
  by?: number;
}
const LAW = {
  /** Chances in a year. */ row: 0.03,
  net: 0.004,
  bell: 0.005,
  doubt: 0.01,
  dive: 0.012,
  /** Years in which there is somebody alive who lived there. */ alive: 70,
  /** Years before anybody would think that it is only a story. */ story: 220,
  /** How far from it people still care, in steps over water. */ near: 7,
};
/** The living town that looks out over a place in the sea. */
function lookout(w: World, cell: number): City | null {
  const seen = new Set([cell]);
  let ring = [cell];
  for (let k = 0; k < LAW.near; k++) {
    const next: number[] = [];
    let best: City | null = null;
    for (const i of ring) {
      for (let d = 0; d < 8; d++) {
        const j = w.m.nb[i * 8 + d];
        if (j < 0 || seen.has(j)) continue;
        seen.add(j);
        next.push(j);
        const t = w.m.land[j] && w.city[j] ? w.cities[w.city[j]] : null;
        if (t && !t.dead && (!best || t.pop > best.pop)) best = t;
      }
    }
    if (best) return best;
    ring = next;
  }
  return null;
}
/** The quarter where people from a lost town live, if there still is one. */
const kinOf = (w: World, c: City) => (w.flight?.all ?? []).filter(q => !q.end && q.from === c.id).sort((a, b) => b.n - a.n)[0];

/** The day itself: who runs where, and what everybody around makes of it. `ran` and `dead` are in thousands. */
export function goesUnder(w: World, c: City, shore: number, ran: number, dead: number) {
  c.sunk = { y: w.year, dead };
  (c.scars ??= []).push([w.year, 1, 'when the ground sank and the sea came in']);
  record(w, { y: w.year, k: 'sunk', c: shore >= 0 ? shore : c.cell, dead, at: c.name });
  if (shore < 0) return;
  remember(w, 'sunk', shore, 0, c.id);
  if (isOn(w, 'flight')) {
    const to = runFrom(w, c, shore, ran, fresh(w, ['on the night the sea came up the stairs', 'when the ground went down and the water did not', 'with wet feet, and whatever they had in their hands']));
    if (to) ev(w, 'city', ran > 20 ? 2 : 1, `Those who got out of ${V(c)} reach ${V(w.cities[to])}, wet and quiet. They are given a street to live in, and ask for one that goes uphill`, w.cities[to].cell);
  }
  blame(w, c, shore);
}
/** Every faith has an explanation. It is stricter with its people for a while, and some of them stop listening. */
function blame(w: World, c: City, shore: number) {
  const r = w.religions[w.rel[shore]];
  if (!r) return;
  const p = w.own[shore] ? w.pol[w.own[shore]] : null;
  r.toler = clamp(r.toler - 0.05);
  if (p) p.legit = clamp(p.legit - 0.12);
  const old = `${c.name} had stood for ${w.year - c.founded} years`;
  ev(
    w,
    'faith',
    1,
    fresh(w, [
      `The priests of ${F(r)} explain what the people of ${V(c)} did to deserve it. ${old}, so the list is long`,
      `For three days nobody who follows ${F(r)} speaks above a whisper, for ${V(c)}. On the fourth, somebody asks whether the ground here is any better`,
      p
        ? `${old}, and then it did not. In ${P(p)} people look at ${p.ruler.name} as if a ruler should have seen it coming`
        : `${old}, and then it did not. Along the shore people sleep in their shoes`,
    ]),
    shore,
  );
}
/** Sea lanes and roads that ended in it. */
export function tradeLost(w: World, ends: [City, City][]) {
  const [from, to] = ends.sort((x, y) => y[0].trade + y[1].trade - x[0].trade - x[1].trade)[0];
  const more = ends.length - 1;
  ev(
    w,
    'trade',
    ends.length > 3 ? 2 : 1,
    fresh(w, [
      `The way from ${V(from)} to ${V(to)} is gone${more ? `, and ${more} other ${more === 1 ? 'route' : 'routes'} with it` : ''}. Merchants stand at the end of it with full carts and look at maps`,
      `Goods for ${V(to)} pile up in ${V(from)}. There used to be a way between them${more ? `. There used to be ${more} more` : ''}`,
    ]),
    from.cell,
  );
}
/** The sea gives a town back. Somebody may be left who has the key. */
export function comesBack(w: World, c: City) {
  const was = c.sunk;
  if (!was) return;
  c.sunk = undefined;
  remember(w, 'risen', c.cell, 0, c.id);
  const q = kinOf(w, c);
  if (!q) return;
  const years = w.year - was.y;
  const t = w.cities[q.to];
  ev(
    w,
    'culture',
    2,
    years < LAW.alive
      ? `Old people from ${V(t)} walk through ${V(c)} and show their grandchildren which door was theirs. It takes a while, because everything is the colour of mud`
      : `In ${V(t)} there are still families from ${V(c)}, ${years} years after. They come to look at the houses in the songs, and find them smaller`,
    c.cell,
  );
}
const under = (w: World, c: City) => !!c.sunk && !w.m.land[c.cell];
/** The law: a drowned town goes on happening to the people near it. */
export function drowned(w: World) {
  if (!w.dug) return;
  for (const c of w.cities) {
    if (!c || !under(w, c)) continue;
    const t = lookout(w, c.cell);
    if (t) nearIt(w, c, c.sunk!, t);
  }
}
function nearIt(w: World, c: City, s: Drowned, t: City) {
  const years = w.year - s.y;
  const i = t.cell;
  if (s.doubt === undefined && !s.seen && years < LAW.alive && years > 1 && chance(w, LAW.row)) return row(w, c, t, years);
  if (s.seen) return;
  if (know(w, i, TK.steam) && c.peak > 2 && chance(w, LAW.dive * (know(w, i, TK.electric) ? 3 : 1))) return dive(w, c, s, t, years);
  if (chance(w, LAW.net)) return net(w, c, s, t);
  if (years > 15 && s.doubt === undefined && chance(w, LAW.bell)) return bell(w, c, s, t, years);
  if (years > LAW.story && s.doubt === undefined && know(w, i, TK.philosophy) && chance(w, LAW.doubt)) {
    s.doubt = w.year;
    ev(w, 'culture', 1, fresh(w, [
      `A scholar in ${V(t)} proves that there never was a ${V(c)}. The fishermen are not invited to the lecture`,
      `In ${V(t)} it is now thought that ${V(c)} was a way of telling children not to be proud. It went under ${years} years ago, and had ${Math.max(1, Math.round(c.peak))} thousand people in it`,
    ]), i);
  }
}
/** Boats go out on the day, as long as there is anybody who lived there. */
function row(w: World, c: City, t: City, years: number) {
  const q = kinOf(w, c);
  ev(w, 'culture', q && q.n > 5 ? 1 : 0, fresh(w, [
    `On the day ${V(c)} went under, boats row out from ${V(t)} and stop above it. Nobody says anything, and then everybody rows back. It is ${years} years now`,
    `Bread is thrown into the sea off ${V(t)}, over where the market of ${V(c)} was`,
    `The survivors of ${V(c)} meet in ${V(t)} and go through the streets by name, house by house, so that none is left out`,
  ]), t.cell);
}
const STATE = ['with a name scratched into it', 'as good as new', 'with a crab living in it', 'worn smooth on one side by a thumb', 'mended twice, by somebody careful', 'that somebody had hidden under a floor'];
/** Something out of a drowned town: a piece of what it was proud of, or the tool of a trade that was at home there. */
function catchOf(w: World, c: City): string {
  if (c.wonders.length && chance(w, 0.3)) return `a stone hand from ${pick(w, c.wonders).name}`;
  // What they could do and make is read off the town as it was, not off the shore above it.
  const at = { ...look(w, c), sea: true, can: (t: number) => has(c.k0 ?? 0, c.k1 ?? 0, t) };
  const [one] = pick(w, open(WORKERS, at));
  const thing = one === 'baker' ? 'a bread stamp' : one === 'midwife' ? 'a birthing stool' : `the tools of ${a(one)}`;
  return `${thing}, ${pick(w, STATE)}`;
}
function net(w: World, c: City, s: Drowned, t: City) {
  s.heard = w.year;
  const found = lostAt(w, c.cell)[0];
  if (found && chance(w, 0.35)) {
    raise(w, found, t.id, `Came up in a net off ${V(t)}, from above ${V(c)}`);
    ev(w, 'culture', 2, `A net off ${V(t)} comes up heavy. In it, among the fish, is ${I(found)}, which went down with ${V(c)}`, t.cell);
    return;
  }
  thrive(t, 0.01);
  const thing = catchOf(w, c);
  ev(w, 'culture', 0, fresh(w, [
    `Fishermen from ${V(t)} bring up ${thing}. It is from ${V(c)}, and nobody wants it in the house`,
    `The best fishing off ${V(t)} is over the roofs of ${V(c)}. A net comes back with ${thing}`,
  ]), t.cell);
}
function bell(w: World, c: City, s: Drowned, t: City, years: number) {
  s.heard = w.year;
  const faith = c.rel ? w.religions[c.rel] : null;
  ev(w, 'culture', 0, fresh(w, [
    `On a still evening ${V(t)} hears bells from the sea. ${V(c)} has been down there for ${years} years`,
    faith && !faith.folk
      ? `Sailors from ${V(t)} say that in ${V(c)} they still hold the services of ${F(faith)}, only slower`
      : `Sailors from ${V(t)} pour a cup over the side above ${V(c)}, for the neighbours`,
    `Children in ${V(t)} are told that whoever leans too far out of the boat will see somebody in ${V(c)} looking up`,
  ]), t.cell);
}
/** With a pump, a helmet and a long rope somebody goes down. What it finds is what is there. */
function dive(w: World, c: City, s: Drowned, t: City, years: number) {
  s.seen = w.year;
  s.by = t.id;
  const p = w.own[t.cell] ? w.pol[w.own[t.cell]] : null;
  const found = lostAt(w, c.cell)[0];
  if (found) raise(w, found, t.id, `Brought up from ${V(c)} by divers from ${V(t)}`);
  const new_ = buried(w, { ...c, cell: t.cell })[0];
  if (new_ !== undefined) learn(w, t.cell, new_);
  thrive(t, 0.05);
  const who = c.cul ? `The ${C(w.cultures[c.cul])} who lived there had left the tables laid` : 'The tables were still laid';
  ev(w, 'culture', c.peak > 15 || s.doubt ? 2 : 1, [
    s.doubt
      ? `A diver from ${V(t)} walks down the main street of ${V(c)}, which scholars had not believed in since ${s.doubt}.`
      : `A diver from ${V(t)} walks down the main street of ${V(c)}, ${years} years after the last person who did.`,
    `${who}.`,
    found ? `${I(found)} comes up on a rope.` : c.wonders.length ? `${c.wonders[0].name} is still standing, with eels in it.` : `The lamp lasts for ${3 + rint(w, 6)} streets.`,
    new_ !== undefined ? `From what is carved there, ${V(t)} learns ${TECHS[new_].name.toLowerCase()}` : p ? `${P(p)} claims it, with some difficulty about where to put the flag` : `${V(t)} sells tickets for the boat`,
  ].join(' '), t.cell);
}
