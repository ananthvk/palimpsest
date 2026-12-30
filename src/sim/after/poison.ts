// Ground that kills slowly. It falls downwind of a great weapon or a broken power station, sinks into the rivers, keeps
// people away, changes what is born there, and takes longer to go than anyone who remembers why.
import { P, V, ev, fresh, know } from '../core';
import { clamp } from '../dmath';
import { chance, wpick } from '../rng';
import { disk, nearCity } from '../land';
import { bloodOf } from '../blood';
import { TK } from '../tech';
import type { World } from '../types';

export const POISON = {
  /** Share that is still there a year later: half of it is gone in about seventy years. */ stays: 0.99,
  /** Where people know how to scrape a field clean. */ cleaned: 0.94,
  /** Provinces that the wind carries it. */ blown: 7,
  /** Of what lies on a riverside field, the share that the next flood takes along. */ washed: 0.004,
  /** Deaths a year where it is at its worst. */ deaths: 0.035,
  /** Chance a year that a power station breaks, somewhere. */ breaks: 0.004,
};
export const poisonAt = (w: World, i: number) => w.taint?.[i] ?? 0;
/** What the ground still gives. */
export const spoiled = (t: number) => 1 - 0.9 * clamp(t * 1.4);

/** Poisons a place, and then whatever lies downwind of it. */
export function foul(w: World, at: number, reach: number, how: number) {
  const m = w.m;
  const t = (w.taint ??= new Float32Array(m.n));
  disk(w, at, reach, (j, f) => {
    t[j] = clamp(t[j] + how * f);
  });
  let i = at;
  for (let k = 1; k <= POISON.blown; k++) {
    const x = m.airs?.wx[i] ?? 0.5;
    const y = m.airs?.wy[i] ?? 0;
    let best = -1;
    let most = -9;
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j < 0) continue;
      let dx = m.sx[j] - m.sx[i];
      if (Math.abs(dx) > m.w / 2) dx -= Math.sign(dx) * m.w;
      const along = dx * x + (m.sy[j] - m.sy[i]) * y;
      if (along > most) {
        most = along;
        best = j;
      }
    }
    if (best < 0) return;
    i = best;
    if (!m.land[i]) continue;
    const left = how * 0.75 * (1 - k / (POISON.blown + 1));
    t[i] = clamp(t[i] + left);
    for (let d = 0; d < 8; d++) {
      const j = m.nb[i * 8 + d];
      if (j >= 0 && m.land[j]) t[j] = clamp(t[j] + left * 0.3);
    }
  }
}
/** A power station is a weapon that people live next to. Bad order and poor keepers break it. */
function breakdown(w: World) {
  if (!w.firsts.atom || !chance(w, POISON.breaks)) return;
  const t = wpick(
    w,
    w.cities.filter(
      c => c && !c.dead && c.pop > 30 && know(w, c.cell, TK.atom) && !know(w, c.cell, TK.fusion),
    ),
    c => 0.1 + w.unrest[c.cell] + (1 - w.ctl[c.cell]),
  );
  if (!t) return;
  foul(w, t.cell, 1.8, 0.55);
  const o = w.own[t.cell];
  w.unrest[t.cell] = clamp(w.unrest[t.cell] + 0.25);
  if (o) w.pol[o].legit = clamp(w.pol[o].legit - 0.1, 0.02, 1);
  ev(
    w,
    'nature',
    2,
    fresh(w, [
      `The power station at ${V(t)} burns for nine days. ${o ? `${P(w.pol[o])} says that nothing has happened, and closes the road` : 'Nobody says who is in charge of it'}`,
      `A valve sticks at the power station of ${V(t)}. The wind carries the rest of the story`,
    ]),
    t.cell,
  );
}
export function poison(w: World) {
  breakdown(w);
  const t = w.taint;
  if (!t) return;
  const m = w.m;
  let left = 0;
  let sick = -1;
  for (const i of m.landCells) {
    if (t[i] <= 0) continue;
    t[i] *= know(w, i, TK.genes) ? POISON.cleaned : POISON.stays;
    if (t[i] < 0.02) {
      t[i] = 0;
      continue;
    }
    left += t[i];
    if (m.flux[i] > 10) {
      const j = m.down?.[i] ?? -1;
      if (j >= 0 && m.land[j]) t[j] = clamp(t[j] + t[i] * POISON.washed);
    }
    const dead = w.pop[i] * POISON.deaths * t[i] * (1 - 0.9 * (bloodOf(w, w.cul[i]).tough ?? 0));
    w.pop[i] -= dead;
    w.stats.dead += dead;
    if (t[i] > 0.3 && w.pop[i] > 6 && (sick < 0 || w.pop[i] > w.pop[sick])) sick = i;
  }
  if (!left) {
    delete w.taint;
    ev(w, 'nature', 2, 'Grass grows on the last of the poisoned ground, and something eats it and is fine');
  } else if (sick >= 0 && chance(w, 0.012)) {
    ev(
      w,
      'nature',
      1,
      fresh(w, [
        `People still live on the bad ground near ${nearCity(w, sick)}, because it is theirs. They do not live long`,
        `The cattle near ${nearCity(w, sick)} have the wrong number of legs again. Traders buy them anyway, at a discount`,
        `A sign near ${nearCity(w, sick)} says not to dig. The letters are so old that people dig to find out what it says`,
      ]),
      sick,
    );
  }
}
