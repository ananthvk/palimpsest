// What a picture of somebody or something great is called: a ruler, a god, a battle, a beast. The title comes from what the
// painter could know, so a king who lost three wars is not painted on a white horse, and a faith that bears arms has a god
// who does too.
import { chance, pick, wpick } from '../rng';
import { WORKERS, look, open } from '../trades';
import type { City, Polity, Religion, War, World } from '../types';
import { hour, place } from './titles';

type Fit = [title: string, weight: number];
const choose = (w: World, all: Fit[]) => wpick(w, all, q => q[1])![0];
/** Somebody who works in this town, as one says it: a tanner. */
const worker = (w: World, c: City) => pick(w, open(WORKERS, look(w, c)))[0];

/** A ruler, as those who pay for the picture want to be seen, or as they are. */
export function rulerTitle(w: World, c: City, p: Polity): string {
  const r = p.ruler;
  const years = w.year - r.from;
  const age = w.year - r.born;
  return choose(w, [
    [r.name, 0.6],
    [`${r.name} at the age of ${age}`, 0.6],
    [`${r.name} ${hour(w, c)}`, 0.7],
    [`${r.name} in the first year`, years < 2 ? 2 : 0],
    [`${r.name}, ${years} years later`, years > 20 ? 1.2 : 0],
    [`${r.name} as a child, painted from memory`, age < 14 ? 0 : 0.2],
    [`${r.name} with a map`, r.amb],
    [`${r.name} in armour`, r.mart * 1.2],
    [`${r.name} at prayer`, r.piety],
    [`${r.name} counting`, r.stew * 0.7],
    [`${r.name} listening to an envoy`, r.dipl * 0.8],
    [`${r.name} and the children`, r.kids > 1 ? 0.8 : 0],
    [`${r.name}, who won`, r.won > r.lost ? 1.2 : 0],
    [`${r.name} looking away`, r.lost > r.won ? 1.2 : 0],
    [`${r.name} and the ${worker(w, c)}`, p.unrest < 0.2 ? 0.4 : 0],
    [`${r.name}, hung in an attic since`, p.unrest > 0.5 ? 0.5 : 0],
  ]);
}
/** A god, in the temper of those who kneel. */
export function godTitle(w: World, c: City, r: Religion): string {
  return choose(w, [
    [r.god, 0.5],
    [`${r.god}, listening`, 0.4 + r.toler * 0.6],
    [`${r.god} giving the law`, r.hier * 1.2],
    [`${r.god} with a drawn sword`, r.milit > 0.45 ? r.milit * 1.2 : 0],
    [`${r.god} before the first morning`, 0.5],
    [`${r.god} opening a door`, r.toler],
    [`${r.god} counting the faithful`, r.zeal * 0.6],
    [`${place(w, c)}, with ${r.god}`, r.folk ? 1.2 : 0.5],
    [`${r.god} and the ${worker(w, c)}`, 0.7],
    [`${r.founder} hears ${r.god}`, r.folk || !r.founder ? 0 : 0.8],
  ]);
}
/** A battle, from the side that paid for the paint. `ours` is whether the painter's realm began the war. */
export function battleTitle(w: World, c: City, x: War, ours: boolean): string {
  const [took, lost] = ours ? [x.takenA, x.takenD] : [x.takenD, x.takenA];
  return choose(w, [
    [`The ${x.name}`, 0.4],
    [`The last day of the ${x.name}`, 0.6],
    [`Those who did not come back from the ${x.name}`, x.dead > 5 ? 1 : 0.2],
    [`After the ${x.name}, ${hour(w, c)}`, 0.8],
    [`The ${worker(w, c)} comes home from the ${x.name}`, 0.7],
    [`The keys of a town, ${x.to}`, took > lost ? 1 : 0],
    [`The road back, ${x.to}`, lost > took ? 1.2 : 0],
    [`Soup, in the ${x.name}`, x.hungry ? 1.3 : 0],
    [`Both armies at prayer before the ${x.name}`, x.holy ? 1 : 0],
    [`The ${x.to - x.from}th winter of the ${x.name}`, x.to - x.from > 13 && x.to - x.from < 21 ? 1 : 0],
  ]);
}
/** A bad year. */
export function plagueTitle(w: World, c: City): string {
  const one = worker(w, c);
  return choose(w, [
    ['The empty street', 0.6],
    [`Death and the ${one}`, 1],
    [`The ${one} who stayed`, 0.8],
    [`The bad year in ${c.name}`, 0.6],
    [`${place(w, c)}, and nobody there`, 0.8],
  ]);
}
/** A plant or a beast, looked at by somebody with time. */
export const plantTitle = (w: World, c: City, name: string): string =>
  choose(w, [
    [name, 0.6],
    [`${name} in a bowl`, 0.5],
    [`Study of ${name.toLowerCase()}`, 0.5],
    [`${name} ${hour(w, c)}`, 0.8],
    [`The ${worker(w, c)}’s ${name.toLowerCase()}`, 0.5],
  ]);
export const beastTitle = (w: World, c: City, name: string, monster: boolean): string =>
  choose(w, [
    [name, 0.4],
    [`Hunting the ${name}`, monster ? 1 : 0.5],
    [`The ${name} at rest`, monster ? 0.3 : 0.7],
    [`The ${name} ${hour(w, c)}`, 0.7],
    [`The ${name}, drawn by somebody who ran`, monster && chance(w, 0.5) ? 1.2 : 0],
  ]);
