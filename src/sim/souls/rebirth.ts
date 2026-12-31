// Those who come back. A soul that has rested is born again, and now and then something was not rinsed off. A ruler who
// remembers being a ruler goes and looks at the old house. Off unless somebody switches it on.
import { P, V, ev, fresh } from '../core';
import { clamp } from '../dmath';
import { hooks } from '../hooks';
import { chance, rint, wpick } from '../rng';
import { isOn, num } from '../rules';
import type { Polity, Reign, World } from '../types';

export interface Returned {
  y: number;
  pol: number;
  now: string;
  /** Who it was: the realm, the place in its line, and the name. */ was: {
    pol: number;
    nth: number;
    name: string;
    from: number;
    to: number;
  };
  /** Set once the old house has been asked for back. */ asked?: boolean;
  log: [number, string][];
}
/** How long a soul is away at least, in years, and what share of the new ruler is the old one. */
const AWAY = 25;
const SAME = 0.45;
const mortal = (p: Polity) => p.ruler.beast === undefined && !p.ruler.mind;
export const returned = (w: World, pol: number): Returned | undefined =>
  w.souls?.back?.find(r => r.pol === pol && !w.pol[pol].died && w.pol[pol].ruler.name === r.now);

export function rebirth(w: World) {
  const s = w.souls;
  if (!s || !isOn(w, 'rebirth')) return;
  const box = (s.back ??= []);
  for (const id of w.alive) {
    const p = w.pol[id];
    if (!mortal(p)) continue;
    if (p.ruler.from === w.year && chance(w, 0.05 * num(w, 'rebirth.often'))) remember(w, p, box);
  }
  for (const r of box) if (returned(w, r.pol) === r) want(w, w.pol[r.pol], r);
  if (box.length > 60) box.splice(0, box.length - 60);
}
/** Finds somebody who died before this one was born, and is somebody that people would remember being. */
function remember(w: World, p: Polity, box: Returned[]) {
  const pool: { q: Polity; nth: number; r: Reign }[] = [];
  for (const q of w.pol) {
    if (!q) continue;
    q.reigns.forEach((r, nth) => {
      if (r.to <= p.ruler.born - AWAY && r.to > p.ruler.born - 900 && !taken(box, q.id, nth)) {
        pool.push({ q, nth, r });
      }
    });
  }
  // Whoever died in bed has less to come back for.
  const from = wpick(
    w,
    pool,
    ({ r }) =>
      0.3 + (r.ep ? 1.5 : 0) + (/murder|poison|battle|stabbed/.test(r.how) ? 1.5 : 0) + 0.05 * r.deeds.length,
  );
  if (!from) return;
  const r = p.ruler;
  const old = from.r;
  [r.mart, r.stew, r.dipl, r.piety, r.amb] = [r.mart, r.stew, r.dipl, r.piety, r.amb].map((v, k) =>
    clamp(v + ((old.tr[k] ?? v) - v) * SAME),
  );
  const home = w.pol[from.q.id];
  const same = home.id === p.id;
  const believed = w.religions[p.rel]?.toler ?? 0.5;
  p.legit = clamp(p.legit + (same ? 0.12 : 0.05) * (believed - 0.2), 0.02, 1);
  const line = fresh(w, [
    `${r.name}, who rules ${P(p)}, asks for a door that was walled up in the time of ${old.name}, and is standing in front of it when the masons arrive`,
    `${r.name} of ${P(p)} finishes a letter that ${old.name} of ${P(home)} had begun in ${old.to}. The hand is the same`,
    `At the coronation in ${P(p)} the new ruler, ${r.name}, answers to the wrong name. It is the name of ${old.name}, who died in ${old.to}`,
    `${r.name} of ${P(p)} has been afraid of ${fear(old.how)} since the cradle, and now says why: that is how it ended the last time, as ${old.name} of ${P(home)}`,
  ]);
  const back: Returned = {
    y: w.year,
    pol: p.id,
    now: r.name,
    was: { pol: home.id, nth: from.nth, name: old.name, from: old.from, to: old.to },
    log: [[w.year, line]],
  };
  box.push(back);
  ev(w, 'ruler', p.cells > 60 ? 2 : 1, line, p.cap);
}
const taken = (box: Returned[], pol: number, nth: number) =>
  box.some(b => b.was.pol === pol && b.was.nth === nth);
const fear = (how: string) =>
  /poison|mushroom/.test(how)
    ? 'soup'
    : /battle/.test(how)
      ? 'trumpets'
      : /drown|boat|ship|ice/.test(how)
        ? 'rivers'
        : /horse|mount|thrown|kicked/.test(how)
          ? 'horses'
          : /feast/.test(how)
            ? 'fish bones'
            : 'the dark';
/** What they do about it. The seat they had before may be in somebody else's hands. */
function want(w: World, p: Polity, r: Returned) {
  if (r.asked || p.wars || !chance(w, 0.06 + 0.1 * p.ruler.amb)) return;
  const old = w.pol[r.was.pol];
  const o = w.own[old.cap];
  const town = w.city[old.cap] ? V(w.cities[w.city[old.cap]]) : 'the old seat';
  r.asked = true;
  let line: string;
  if (o === p.id) {
    line = fresh(w, [
      `${r.now} opens the grave of ${r.was.name} at ${town}, looks in for a long time, and has it closed again with flowers`,
      `${r.now} visits the tomb of ${r.was.name} at ${town}, and corrects the date on it`,
    ]);
  } else if (o) {
    const q = w.pol[o];
    const near = p.relto.get(o);
    if (near && chance(w, 0.35 + 0.5 * p.ruler.mart)) {
      line = `${r.now} of ${P(p)} describes the cellars of ${town} to an envoy of ${P(q)}, who has them checked. Everything is where ${r.now} said it was. Then ${r.now} asks for the town back`;
      hooks.war(w, p, q, 'reclaim');
    } else {
      line = `${r.now} of ${P(p)} travels to ${town} in plain clothes, sits for ${2 + rint(w, 5)} days across from the house where ${r.was.name} lived, and goes home again`;
    }
  } else return;
  r.log.push([w.year, line]);
  ev(w, 'ruler', 1, line, p.cap);
}
