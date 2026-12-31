// What a press on the land means: a power, a city, a realm, a people or the ground itself.
import { NO } from '../../sim/words/answers';
import { waterOf } from './waters';
import { E, CLOSE } from '../engine';
import { PW } from '../../sim/powers';
import { cam } from './camera';
import { AT_SEA } from './here';
import { shows } from './signs';

function castPower(c: number, own: number) {
  const p = PW[E.power!];
  if (E.view !== null) {
    E.note('You are looking at the past. Return to the present to use powers.', 'bad');
    return;
  }
  if (p.key === 'reveal') E.cast(p.key, c, E.hint);
  else if (p.target === 'cell') E.cast(p.key, c);
  else if (p.target === 'realm') E.cast(p.key, c, own || undefined);
  else if (p.target === 'pair') pickPair(c, own);
}
function pickPair(c: number, own: number) {
  if (!own) E.note(NO.noRealm, 'bad');
  else if (!E.first) {
    E.first = own;
    E.bump();
  } else if (E.first === own) E.note('Pick a different realm for the second one.', 'bad');
  else {
    E.cast(E.power!, c, E.first, own);
    E.first = null;
    E.bump();
  }
}
/**
 * The town a press on a province means: a living one from near, or the latest of the dead ones from nearer still. Only on
 * the map of everything. The other maps tell of the land under the finger, and their towns are pressed on their own sign.
 */
export function townAt(c: number): number {
  if (E.mode !== 'live') return 0;
  const live = E.f!.cities.find(q => q.cell === c && !q.dead);
  if (live) return cam.z > 11 && (shows('towns') || shows('names')) ? live.id : 0;
  if (cam.z <= 9 || !shows('ruins')) return 0;
  let id = 0;
  let when = 0;
  for (const x of E.cities.values()) {
    if (x.cell === c && x.dead > when) {
      id = x.id;
      when = x.dead;
    }
  }
  return id;
}
export function pressLand(c: number) {
  const l = E.layers();
  if (c < 0 || !E.m || !l) return;
  const own = l.own[c];
  if (E.power) {
    castPower(c, own);
    return;
  }
  if (!E.m.land[c]) {
    // A drowned town lies in the water, and is pressed like any other ruin.
    const lost = townAt(c);
    if (lost) {
      E.select({ kind: 'city', id: lost });
      return;
    }
    if (AT_SEA.includes(E.mode)) {
      E.select({ kind: 'cell', id: c });
      return;
    }
    const water = waterOf(c);
    E.select(water === undefined ? null : { kind: 'water', id: water });
    return;
  }
  const town = townAt(c);
  if (town) {
    E.select({ kind: 'city', id: town });
    E.go(c, CLOSE.town);
  } else if (E.mode === 'cultures') E.select({ kind: 'culture', id: l.cul[c] });
  else if (E.mode === 'faiths') E.select({ kind: 'religion', id: l.rel[c] });
  else if ((E.mode === 'realms' || E.mode === 'live') && own) E.select({ kind: 'polity', id: own });
  else E.select({ kind: 'cell', id: c });
}
