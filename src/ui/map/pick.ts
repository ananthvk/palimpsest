// The one moving or standing thing the player has pressed. Its card reads from here, and the camera may follow it.
import type { Told } from '../../game/shapes';
import { useSyncExternalStore } from 'react';
import { E } from '../engine';
import type { Thing } from '../layers';

export interface Picked {
  id: string;
  thing: Thing;
  told: Told | null;
  /** The camera goes where it goes. */ follow: boolean;
  /** When it was last drawn. */ seen: number;
  lost: boolean;
}
let picked: Picked | null = null;
let ver = 0;
const subs = new Set<() => void>();
const bump = () => {
  ver++;
  for (const f of subs) f();
};
export const idOf = (t: Thing) => t.id ?? t.name;
/** Asked while drawing: things that crowding would hide are drawn anyway while their card is open. */
export const isPicked = (id: string) => picked?.id === id;
export const current = () => picked;
export const usePicked = (): Picked | null => {
  useSyncExternalStore(
    f => {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    () => ver,
  );
  return picked;
};
export function pick(t: Thing | null) {
  if (!t && !picked) return;
  picked = t && { id: idOf(t), thing: t, told: null, follow: false, seen: performance.now(), lost: false };
  bump();
  if (!t) return;
  // What was pressed comes to the middle, without zooming, so that the eye does not lose it behind the card.
  if (t.at) E.fly = { x: t.at[0], y: t.at[1], t: performance.now() };
  refresh();
}
export function setFollow(on: boolean) {
  if (!picked || picked.follow === on) return;
  picked.follow = on;
  bump();
}
/** Asks the simulation again. Called when the card opens and when a year has passed. */
export function refresh() {
  const p = picked;
  const q = p?.thing.ask;
  if (!p || !q) return;
  void E.ask<Told>(q[0], q[1]).then(d => {
    if (picked !== p) return;
    // A route that has just closed has nothing more to tell. What was known stays on the card.
    if (d) p.told = d;
    bump();
  });
}
const GONE = 2500;
/** After each drawing: where the picked thing is now, if it is still there. */
export function track(all: Thing[], now: number) {
  if (!picked) return;
  const t = all.find(q => idOf(q) === picked!.id);
  if (t) {
    const changed = picked.lost || t.name !== picked.thing.name;
    picked.thing = t;
    picked.seen = now;
    picked.lost = false;
    if (changed) bump();
  } else if (!picked.lost && now - picked.seen > GONE) {
    picked.lost = true;
    picked.follow = false;
    bump();
  }
}
/** The thing under a point, if any. Fingers are given more room than a mouse. */
export function find(all: Thing[], x: number, y: number, finger: boolean): Thing | null {
  let best: Thing | null = null;
  let near = 1;
  for (const t of all) {
    const d = Math.hypot(t.x - x, t.y - y) / Math.max(t.r, finger ? 17 : 8);
    if (d < near) {
      near = d;
      best = t;
    }
  }
  return best;
}
