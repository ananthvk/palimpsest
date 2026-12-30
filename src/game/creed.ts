// What a faith believes about the beginning, which days it keeps, and what it thinks of its relatives. The story is
// grown from the land its founders looked at every morning. The holy days are things that happened.
import { mythFor } from './myth/tell';
import { hash } from '../sim/rng';
import { F, P, V } from '../sim/core';
import type { Religion, World } from '../sim/types';

export interface Creed {
  story: string;
  days: { n: string; s: string }[];
  split: string;
  kin: string[];
}
const of = <T>(a: readonly T[], r: Religion, k: number, add = 0): T =>
  a[(hash(r.id * 13 + 5, k, 21) + add) % a.length];
function days(w: World, r: Religion): Creed['days'] {
  const o: { n: string; s: string; v: number }[] = [];
  const t = w.city[r.holy] ? w.cities[w.city[r.holy]] : null;
  const hold = w.own[r.holy] ? w.pol[w.own[r.holy]] : null;
  if (r.founder) {
    o.push({
      n: `${r.founder}'s Morning`,
      s: `On this day in year ${r.born} ${r.founder} first spoke${t ? `, in ${V(t)}` : ''}. ${of(['Everyone is late to work', 'Doors are left open', 'Bread is given away until it runs out', 'No one may finish an argument'], r, 3)}`,
      v: 9,
    });
  }
  if (!r.died && hold && hold.rel !== r.id && !w.religions[hold.rel].folk) {
    o.push({
      n: 'The Empty Chair',
      s: `One place at every table stays empty while ${P(hold)}, which keeps ${F(w.religions[hold.rel])}, holds the holy ground`,
      v: 8,
    });
  }
  for (const p of w.pol) {
    if (p && p.rel === r.id) {
      for (const x of p.reigns) {
        if (/Great|Pious|Saint|Holy/.test(x.ep) && x.from >= r.born) {
          o.push({
            n: `The Feast of Saint ${x.name}`,
            s: `${x.name} ${x.ep} of ${P(p)}, ${/office|throne|overthrown/.test(x.how) ? `who ${x.how === 'overthrown' ? 'was overthrown' : x.how} in year ${x.to}` : `who died in year ${x.to} (${x.how})`}. ${of(['The hymns leave out the taxes', 'The bones are kept in three different cities', 'Children are given the day off and a small sword', 'Portraits have grown taller every century'], r, x.to)}`,
            v: 3 + Math.min(4, p.peak / 120),
          });
        }
      }
    }
  }
  for (const x of w.wars) {
    if (
      x?.holy &&
      x.to &&
      [...x.a, ...x.d].some(i => w.pol[i]?.rel === r.id) &&
      x.from > r.born &&
      x.dead > 0
    ) {
      o.push({
        n: `The ${of(['Red', 'Long', 'Bitter', 'Silent'], r, x.id)} Fast`,
        s: `Nothing is eaten until dark, for the dead of the ${x.name}, which ended in year ${x.to}`,
        v: 2 + Math.min(5, Math.sqrt(x.dead) / 12),
      });
    }
  }
  for (const c of w.cities) {
    if (c) {
      for (const q of c.wonders) {
        if (q.rel === r.id && q.kind === 'temple') {
          o.push(
            q.gone
              ? {
                  n: 'The Night of Ashes',
                  s: `Every lamp is put out, because the ${q.name} was ${q.fate} in year ${q.gone}`,
                  v: 7.5,
                }
              : {
                  n: 'The Night of Lamps',
                  s: `Crowds walk to the ${q.name}${c.dead ? '' : ` in ${V(c)}`}, raised in year ${q.y}`,
                  v: 5,
                },
          );
        }
      }
    }
  }
  const out: Creed['days'] = [];
  for (const x of o.sort((a, b) => b.v - a.v)) {
    const k = x.n.split(' ').slice(-1)[0];
    const key = /^The Feast/.test(x.n) ? 'Feast' : k;
    if (
      out.length < 4 &&
      !out.some(y => (/^The Feast/.test(y.n) ? 'Feast' : y.n.split(' ').slice(-1)[0]) === key)
    ) {
      out.push({ n: x.n, s: x.s });
    }
  }
  return out;
}
export function creed(w: World, r: Religion): Creed | null {
  if (r.folk) return null;
  const p = w.religions[r.parents[0]];
  const q2 = r.parents[1] ? w.religions[r.parents[1]] : null;
  const kids = w.religions
    .filter(k => k && !k.folk && k.parents.includes(r.id))
    .sort((a, b) => b.peak - a.peak);
  const kin: string[] = [];
  let split = '';
  if (p && !p.folk && !q2) {
    const k = r.tenets.findIndex((t, i) => t !== p.tenets[i]);
    split =
      k >= 0
        ? `They left ${F(p)} in year ${r.born}. The old faith taught: ${p.tenets[k].toLowerCase()}. They answered: ${r.tenets[k].toLowerCase()}`
        : `They left ${F(p)} in year ${r.born} and agree with every word of it, except about who should read it aloud`;
  }
  if (p && !p.folk) {
    kin.push(
      `Of ${F(p)} they say ${of(['that it stopped reading halfway', 'that it kept the building and lost the key', 'nothing, and leave the room', 'that a grandmother may be loved without being obeyed'], r, 6)}`,
    );
  }
  for (const [n, k] of kids.slice(0, 2).entries()) {
    kin.push(
      `Of ${F(k)} they say ${of(['that children will shout to be noticed', 'that it copied the prayers and misspelled them', 'that it will be back by winter, as they have said every winter', 'that anyone can start a faith and most should not'], r, 50, n)}${k.died ? `. It has been gone since year ${k.died}` : ''}`,
    );
  }
  return { story: mythFor(w, r.id)?.story.join(' ') ?? '', days: days(w, r), split, kin };
}
