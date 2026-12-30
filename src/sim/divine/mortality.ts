// Gods die. A god that was a river dies with the river, a god that loses a war badly enough does not get up, and a god
// that nobody remembers was never there. What it was god of lies about until somebody picks it up.
import { ev, fresh } from '../core';
import { clamp } from '../dmath';
import { forget, seat } from '../heaven';
import { nearCity } from '../land';
import { remains } from '../metals';
import { chance, wpick } from '../rng';
import { num } from '../rules';
import { count, type God, type Pan } from '../pantheon';
import type { World } from '../types';
import { AUTHORITIES, titleOf } from './authority';
import { cultOf, tell, type Cult, type Told } from './cult';
import { might } from './ranks';

/** What is left of one that was prayed to does not go all at once. Somebody goes on sweeping the shrine. */
export function linger(w: World, was: Pick<Cult, 'name' | 'cell' | 'auth'>, how: string) {
  if (!chance(w, 0.6)) return;
  cultOf(
    w,
    { was: 'echo', ref: w.year, name: was.name, cell: was.cell, auth: was.auth },
    `${was.name} was ${how}. Something of it still stands near ${nearCity(w, was.cell)} in the evening, and does not know that it is over`,
    11,
  );
}
export function killGod(w: World, pan: Pan, g: God, how: string, line: string) {
  const at = Math.max(0, seat(w, pan, g.id));
  g.fell = w.year;
  g.end = how.charAt(0).toUpperCase() + how.slice(1);
  tell((g.tale ??= []) && (g as { tale: Told[] }), w.year, `Died, ${how}`);
  const auth = (g.auth ?? []).map(h => h.k);
  for (const k of auth) (w.divine!.loose ??= []).push({ k, of: g.name, y: w.year });
  // Its people have lost more than a name.
  for (const i of w.m.landCells) {
    if (pan.of[w.rel[i]] === g.id) w.unrest[i] = clamp(w.unrest[i] + 0.12);
  }
  ev(w, 'god', 3, `${line} There is no ${titleOf(g.auth)} now`, at);
  remains(w, at, g.name);
  forget(w, pan, g);
  linger(w, { name: g.name, cell: at, auth: auth.length ? auth : ['memory'] }, how);
  count(w);
}
/** Does the thing it was still exist? */
function rooted(w: World, g: God): string {
  const i = g.root;
  if (i === undefined) return '';
  const m = w.m;
  if (g.was === 'river' && (!m.land[i] || m.flux[i] < 14)) return 'when its river was gone';
  if (g.was === 'grove' && (!m.land[i] || m.trees[i] * (1 - 0.8 * w.dev[i]) < 0.12)) {
    return 'when the last of its wood was cut';
  }
  if (g.was === 'mountain' && (!m.land[i] || m.elev[i] < 0.35)) return 'when its mountain was levelled';
  if ((g.was === 'plant' || g.was === 'city') && !m.land[i]) return 'when the sea came over its place';
  if (g.was === 'sea' && m.land[i] && !m.coast[i]) return 'when its sea dried up';
  return '';
}
export function mortality(w: World, pan: Pan) {
  if (!num(w, 'godhood.die')) return;
  for (const g of pan.gods) {
    if (g.fell || g.id === pan.you) continue;
    // A high god has stopped needing the place it came from.
    const how = (g.rank ?? 0) < 2 ? rooted(w, g) : '';
    if (how && chance(w, 0.05 * num(w, 'godhood.die'))) {
      killGod(
        w,
        pan,
        g,
        how,
        `${g.name} died ${how}. It had been a god for ${w.year - (g.born ?? w.year)} years, and a ${g.was} for much longer.`,
      );
      return;
    }
  }
}
/** After a war in heaven: does the loser get up? */
export function lastBlow(w: World, pan: Pan, win: God, lose: God): boolean {
  if (!pan.free || lose.id === pan.you) return false;
  const weak = might(win) / might(lose) - 0.6 + (lose.power < 6 ? 0.35 : 0) - 1.2 * lose.share;
  if (!chance(w, 0.22 * clamp(weak, 0, 2) * num(w, 'godhood.die'))) return false;
  killGod(
    w,
    pan,
    lose,
    `killed by ${win.name}`,
    fresh(w, [
      `${win.name} has killed ${lose.name}. For one night there is one star less, and then nobody can agree on where it was.`,
      `It rains ash and feathers for a day. ${lose.name} has lost the war against ${win.name}, and everything else.`,
      `${lose.name} falls out of the sky, slowly, like something large in deep water. ${win.name} does not look.`,
    ]),
  );
  return true;
}
/** An authority with no owner is picked up by whoever is nearest to being fit for it. */
export function gather(w: World, pan: Pan) {
  const d = w.divine!;
  if (!d.loose?.length || !chance(w, 0.03)) return;
  const x = d.loose[0];
  const g = wpick(
    w,
    pan.gods.filter(q => !q.fell && (q.auth?.length ?? 0) < 4 && !q.auth?.some(h => h.k === x.k)),
    q => (AUTHORITIES[x.k].temper === q.temper ? 3 : 1) * might(q),
  );
  if (!g) return;
  d.loose.shift();
  (g.auth ??= []).push({ k: x.k, y: w.year, how: `Picked up after ${x.of} died` });
  tell(
    (g.tale ??= []) && (g as { tale: Told[] }),
    w.year,
    `Picked up ${AUTHORITIES[x.k].name}, which had belonged to ${x.of}`,
  );
  ev(
    w,
    'god',
    1,
    `Since ${x.of} died nobody has looked after ${AUTHORITIES[x.k].name}. ${g.name} is seen trying it on, and keeps it`,
    seat(w, pan, g.id),
  );
}
