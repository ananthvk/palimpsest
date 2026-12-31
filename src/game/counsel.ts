// What the priests of a new god advise, for its first few miracles. Read off the real map: where people already half listen,
// where most of them live, and who rules them. After three miracles a god is expected to know its own mind.
import { P } from '../sim/core';
import { nearCity } from '../sim/land';
import { panCost } from '../sim/pantheon';
import { PW, type PowerKey } from '../sim/powers';
import type { World } from '../sim/types';

export interface CounselD {
  k: PowerKey;
  name: string;
  c: number;
  a?: number;
  cost: number;
  /** What they advise and why. */ s: string;
}
const TEACHES = 3;
const souls = (n: number) => (n < 1 ? 'A few hundred people' : `About ${Math.round(n)} thousand people`);

/** The next first step for the player's god, or nothing when it has taken enough of them. */
export function counsel(w: World): CounselD | null {
  const pan = w.pan;
  const me = pan?.gods[0];
  if (!pan || !me || pan.free || pan.phase !== 'live' || me.fell || me.deeds >= TEACHES) return null;
  let front = -1;
  let heart = -1;
  for (const i of w.m.landCells) {
    if (pan.of[w.rel[i]] === me.id) {
      if (heart < 0 || w.pop[i] > w.pop[heart]) heart = i;
    } else if (w.rel2[i] && pan.of[w.rel2[i]] === me.id && (front < 0 || w.pop[i] > w.pop[front])) front = i;
  }
  const give = (k: PowerKey, c: number, s: string, a?: number): CounselD => ({
    k,
    name: PW[k].name,
    c,
    a,
    cost: panCost(w, me.id, k, c, a),
    s,
  });
  const king = w.alive
    .map(id => w.pol[id])
    .filter(p => pan.of[p.rel] === me.id)
    .sort((a, b) => b.pop - a.pop || a.id - b.id)[0];
  const steps = [
    front < 0
      ? null
      : give(
          'convert',
          front,
          `${souls(w.pop[front])} near ${nearCity(w, front)} already pray to ${me.name} now and then, and to somebody else the rest of the time. One sign would settle it. More people who pray is more power every year`,
        ),
    heart < 0
      ? null
      : give(
          'bless',
          heart,
          `Most of those who pray to ${me.name} live near ${nearCity(w, heart)}. Good harvests mean more of them, and children pray to whoever fed their parents`,
        ),
    king
      ? give(
          'anoint',
          king.cap,
          `${king.ruler.name} rules ${P(king)} and prays to ${me.name}. A strong ruler of the right faith takes land, and the faith goes along with it`,
          king.id,
        )
      : null,
  ].filter(x => x !== null);
  return steps.length ? steps[me.deeds % steps.length] : null;
}
