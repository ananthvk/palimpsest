// What a realm says when it wants its neighbour's land. Everything here is read off the two realms: whose people live
// across the border, whose river it is, who raided whom, what happened to the harvest. If there is nothing to say, the
// realm says so. A new reason is one more line.
import { C, F, V, cellsOf, know } from './core';
import { isReal } from './real';
import { TK } from './tech';
import type { Polity, War, World } from './types';

const LEAST_KIN = 0.12;
/** What can be seen from the border between two realms. */
function border(w: World, a: Polity, d: Polity) {
  const { m } = w;
  let [length, river, coast, kin, theirs, unruly] = [0, 0, 0, 0, 0, 0];
  let near = -1;
  let far = Infinity;
  for (const i of cellsOf(d.id)) {
    theirs++;
    if (w.cul[i] === a.cul) kin++;
    let mine = false;
    for (let k = 0; k < 8; k++) {
      const j = m.nb[i * 8 + k];
      if (j >= 0 && w.own[j] === a.id) mine = true;
    }
    if (!mine) continue;
    length++;
    if (m.flux[i] > 14) river++;
    if (m.coast[i]) coast++;
    if (w.pop[i] < 1) unruly++;
    const dx = m.sx[i] - m.sx[a.cap];
    const dy = m.sy[i] - m.sy[a.cap];
    if (w.city[i] && dx * dx + dy * dy < far) {
      far = dx * dx + dy * dy;
      near = w.city[i];
    }
  }
  return { length, river, coast, kin: theirs ? kin / theirs : 0, unruly, near };
}
/** True reasons for wanting what the neighbour has, besides those that greed finds by itself. */
export function pretexts(w: World, a: Polity, d: Polity): string[] {
  const o: string[] = [];
  const b = border(w, a, d);
  const rel = a.relto.get(d.id);
  const [me, them] = [a.ruler.name, d.ruler.name];
  const town = b.near >= 0 ? V(w.cities[b.near]) : '';
  if (b.kin > LEAST_KIN && a.cul !== d.cul) {
    o.push(`too many ${C(w.cultures[a.cul])} live on the wrong side of the border`, `the ${C(w.cultures[a.cul])} over there have written for help, or so ${me} says`);
  }
  if (b.river > 1) o.push('the river between them has one mouth and two toll houses', 'both of them drink from the same river, and one of them drinks first');
  if (b.coast > 2 && a.gold < d.gold) o.push('the better harbours are on the other side');
  if (rel?.raids) o.push(rel.raids > 1 ? `its riders have come over the border ${rel.raids} times` : 'its riders came for cattle, once');
  const wrong = rel?.past?.[rel.past.length - 1];
  if (wrong && w.year - wrong.y > 2) o.push(`what happened in ${wrong.y} was never paid for`);
  if (w.boon[a.cap] < 0.8 && w.boon[d.cap] >= 0.9) o.push('its own harvest failed, and the other one did not', `there is no bread in ${w.cities[w.city[a.cap]]?.name ?? 'the capital'}, and there is some over there`);
  if (town) o.push(`${town} is a short ride from the border, and rich enough to look at`, `the road to ${town} is good, and ${me} has noticed`);
  if (b.unruly > 3) o.push('nobody lives in the land between them, so nobody can say whose it is');
  if (!isReal(w) && a.rel !== d.rel && w.religions[d.rel] && a.ruler.piety > 0.5) o.push(`${them} prays to the wrong one, and ${F(w.religions[a.rel])} has plenty of priests to say so`);
  if (d.cells > 12 && !d.relto.size) o.push('it has no friends');
  if (know(w, a.cap, TK.gunpowder) && !know(w, d.cap, TK.gunpowder)) o.push('it still builds its walls against arrows');
  else if (know(w, a.cap, TK.iron) && !know(w, d.cap, TK.iron)) o.push('it still fights with bronze');
  if (a.cells > d.cells * 4) o.push('it is small and it is next door', `on every map in ${me}’s rooms it is the piece that is missing`);
  return o;
}
/** What the new border means for those who live there. */
export function aftermath(w: World, W: War, X: Polity, L: Polity, got: number): string[] {
  const o: string[] = [];
  const [won, lost] = [w.cultures[X.cul], w.cultures[L.cul]];
  const years = w.year - W.from;
  const lives = Math.round(W.dead / got);
  if (X.cul === L.cul) o.push(`They are ${C(won)} on both sides, and need no interpreter to be told`, 'Cousins can visit each other again without a letter');
  else o.push(`The orders are in ${won.adj} now, and somebody is paid to read them out in ${lost.adj}`, `The ${C(lost)} there count their years from that day`);
  if (X.rel !== L.rel) o.push('The temples there are told for whom to pray');
  if (know(w, X.cap, TK.coinage)) o.push('The old coins are taken at half their weight');
  if (know(w, X.cap, TK.printing)) o.push('New maps are printed before the soldiers are home');
  if (lives > 1) o.push(`That is ${lives},000 dead for each province`);
  if (years > 12) o.push('Some of the soldiers who march home were not born when it began');
  if (years < 2) o.push('The harvest is still brought in on time');
  if (X.unrest > 0.35) o.push('At home nobody cheers. They ask about the price of bread');
  if (L.cells < 6) o.push(`${L.ruler.name} can now see all of what is left from one window`);
  if (X.cells > 150) o.push(`${X.ruler.name} has to be shown on the map where it is`);
  return o;
}
