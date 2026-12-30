// Gods rob gods. An authority can be taken by force or by stealth, and a god with none left is unmade. Whoever took the
// last one may put on the dead god's face, and go on answering its prayers. Some of the faithful notice in the end.
import { F, ev, fresh, know } from '../core';
import { clamp } from '../dmath';
import { blame, bond, declare, feeling, forget, foeOf, seat } from '../heaven';
import { nearCity } from '../land';
import { chance, pick, wpick } from '../rng';
import { count, type God, type Pan, type Temper } from '../pantheon';
import { TK } from '../tech';
import type { World } from '../types';
import { authority, titleOf, type AuthKey } from './authority';
import { tell } from './cult';
import { matchup } from './matchup';
import { might } from './ranks';

export const THEFT = {
  cost: 10,
  /** How long a god is careful after someone tried. */ wary: 40,
  /** Chance in a year that a god with the means tries it. */ chance: 0.012,
  /** Chance in a year that a mask slips. */ slip: 0.008,
  most: 5,
};
const BOLD: Record<Temper, number> = { war: 1.3, harvest: 0.5, craft: 0.7, shadow: 2 };
export interface Mask {
  /** The god whose face it is. */ of: number;
  y: number;
}
const say = (w: World, i: number, s: string, c = -1) => ev(w, 'god', i, s, c);
const told = (g: God, y: number, s: string) =>
  tell((g.tale ??= []) && (g as { tale: NonNullable<God['tale']> }), y, s);

/** Chance that `g` gets away with something of `v`'s. */
export function odds(g: God, v: God, w: World): number {
  const wary = w.year < (v.wary ?? 0) ? 0.55 : 1;
  const strong =
    (g.power + 6 * (g.auth?.length ?? 0)) /
    (g.power + v.power + 6 * ((g.auth?.length ?? 0) + (v.auth?.length ?? 0)) + 1);
  const guile = g.auth?.some(h => h.k === 'void' || h.k === 'dream' || h.k === 'hoard') ? 1.25 : 1;
  return clamp(
    (0.12 + 0.75 * strong) * wary * guile * (might(g) / might(v)) * (1 + 0.45 * matchup(w, g, v)),
    0.02,
    0.85,
  );
}
export function steal(w: World, pan: Pan, g: God, v: God, k: AuthKey): string {
  const held = v.auth?.find(h => h.k === k);
  if (!held) return `${v.name} does not have that.`;
  if ((g.auth?.length ?? 0) >= THEFT.most) return 'No god can hold more than that.';
  if (g.power < THEFT.cost) return `That costs ${THEFT.cost} divine points. You have ${Math.floor(g.power)}.`;
  const p = odds(g, v, w);
  g.power -= THEFT.cost;
  g.deeds++;
  g.last = 'Theft';
  g.lastY = w.year;
  v.wary = w.year + THEFT.wary;
  const thing = authority(k).name;
  const at = seat(w, pan, v.id);
  if (!chance(w, p)) {
    told(g, w.year, `Tried to take ${thing} from ${v.name}, and was seen`);
    told(v, w.year, `${g.name} came for ${thing}, and left without it`);
    say(
      w,
      2,
      fresh(w, [
        `${g.name} reaches for ${thing} while ${v.name} sleeps. ${v.name} was not asleep`,
        `A thief in heaven: ${g.name} is caught with both hands on ${thing}, which belongs to ${v.name}`,
      ]),
      at,
    );
    blame(w, pan, g.id, v.id, 0.5);
    if (bond(pan, g.id, v.id)?.state !== 'war' && !foeOf(pan, v.id)) declare(w, pan, g.id, v.id);
    return '';
  }
  v.auth = v.auth!.filter(h => h !== held);
  if (!g.auth?.some(h => h.k === k)) {
    (g.auth ??= []).push({ k, y: w.year, from: v.id, how: `Taken from ${v.name}` });
  }
  told(g, w.year, `Took ${thing} from ${v.name}`);
  told(v, w.year, `Lost ${thing} to ${g.name}`);
  blame(w, pan, g.id, v.id, 0.55);
  if (v.auth.length) {
    say(
      w,
      3,
      fresh(w, [
        `${g.name} takes ${thing} from ${v.name}. Priests of ${v.name} find that some of the old prayers have stopped working`,
        `${v.name} wakes up and is no longer a god of ${thing}. ${g.name} is`,
      ]),
      at,
    );
    if (v.power > 8 && !foeOf(pan, v.id) && !foeOf(pan, g.id)) declare(w, pan, g.id, v.id);
    return '';
  }
  unmake(w, pan, g, v, at);
  return '';
}
/** The last authority is gone, and the god with it. Nobody down below is told. */
function unmake(w: World, pan: Pan, g: God, v: God, at: number) {
  const faiths = pan.of.map((x, r) => (x === v.id ? r : 0)).filter(r => r);
  const souls = v.share;
  v.fell = w.year;
  v.end = `Unmade by ${g.name}`;
  told(v, w.year, `Lost the last of what it was. ${g.name} was there`);
  forget(w, pan, v);
  if (souls > 0.004) {
    for (const r of faiths) pan.of[r] = g.id;
    (g.masks ??= []).push({ of: v.id, y: w.year });
    told(g, w.year, `Put on the face of ${v.name}, and answered when its people prayed`);
    say(
      w,
      3,
      `${v.name} is gone from the sky. In its temples near ${nearCity(w, at)} the prayers are answered as before, and only the gods know by whom`,
      at,
    );
  } else say(w, 3, `${v.name} is gone from the sky. Hardly anyone below had been looking`, at);
  count(w);
}
/** The faithful find out who has been listening. */
export function unmask(w: World, pan: Pan, g: God, k: Mask, why: string) {
  const v = pan.gods[k.of - 1];
  g.masks = g.masks?.filter(x => x !== k);
  const mine = w.religions.filter(
    r => r && !r.died && pan.of[r.id] === g.id && (r.god === v.name || r.id === v.rel),
  );
  let at = -1;
  for (const r of mine) {
    r.zeal = clamp(r.zeal * 0.6);
    if (!chance(w, 0.75)) continue;
    pan.of[r.id] = 0;
    for (const i of w.m.landCells) {
      if (w.rel[i] !== r.id) continue;
      w.unrest[i] = clamp(w.unrest[i] + 0.2);
      if (at < 0 || w.pop[i] > w.pop[at]) at = i;
    }
  }
  for (const x of pan.gods) if (!x.fell && x !== g) blame(w, pan, g.id, x.id, 0.18);
  told(g, w.year, `Was found out. The people of ${v.name} learned who had been answering them`);
  const faith = mine[0] ? F(mine[0]) : `the faith of ${v.name}`;
  say(
    w,
    3,
    `${why}. The god they have prayed to since ${k.y} is not ${v.name} but ${g.name}, and ${faith} has been praying to a mask`,
    at >= 0 ? at : seat(w, pan, g.id),
  );
  count(w);
}
const SLIPS = [
  'A priest compares the old answers with the new ones, and closes the book',
  'A prayer that only the dead god would have refused is granted',
  'The face in the temple smoke smiles, and it never used to',
];
export function thieves(w: World, pan: Pan, you: number) {
  for (const g of pan.gods) {
    if (g.fell) continue;
    for (const k of [...(g.masks ?? [])]) {
      const literate = know(w, Math.max(0, seat(w, pan, g.id)), TK.printing) ? 2 : 1;
      if (w.year - k.y > 30 && chance(w, THEFT.slip * literate)) unmask(w, pan, g, k, pick(w, SLIPS));
    }
    if (g.id === you || g.power < THEFT.cost + 4 || (g.auth?.length ?? 9) >= THEFT.most) continue;
    if (!chance(w, THEFT.chance * BOLD[g.temper] * pan.hard)) continue;
    const prey = wpick(
      w,
      pan.gods.filter(v => !v.fell && v !== g && v.auth?.length && bond(pan, g.id, v.id)?.state !== 'pact'),
      v =>
        odds(g, v, w) *
        (1.1 - feeling(bond(pan, g.id, v.id))) *
        (g.auth?.some(h => h.k === 'void') ? 1.5 : 1),
    );
    if (!prey || odds(g, prey, w) < 0.3) continue;
    steal(w, pan, g, prey, pick(w, prey.auth!).k);
  }
}
/** A war in heaven that ends in a clear loss can cost more than power. */
export function spoils(w: World, pan: Pan, win: God, lose: God) {
  if (!lose.auth || lose.auth.length < 2 || (win.auth?.length ?? 0) >= THEFT.most || !chance(w, 0.4)) return;
  const h = pick(w, lose.auth);
  lose.auth = lose.auth.filter(x => x !== h);
  if (!win.auth?.some(x => x.k === h.k)) {
    (win.auth ??= []).push({ k: h.k, y: w.year, from: lose.id, how: `Won from ${lose.name} in a war` });
  }
  told(win, w.year, `Won ${authority(h.k).name} from ${lose.name} in a war`);
  told(lose, w.year, `Gave up ${authority(h.k).name} to ${win.name} to end a war`);
  say(
    w,
    2,
    `The price of peace in heaven is ${authority(h.k).name}. ${lose.name} hands it over, and is now a ${titleOf(lose.auth)}`,
    seat(w, pan, lose.id),
  );
}
