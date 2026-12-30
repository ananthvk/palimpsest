// The hand that moves the ground. Holding it still keeps pushing, dragging it leaves a trail, and the ground settles a moment
// after it stops or is lifted.
import { apart } from '../../sim/around';
import { E } from '../engine';

/** Milliseconds between pushes while the hand is still, and the longest a stroke goes unseen. */
const BEAT = 170;
const LOOK = 1100;
let at = -1;
let pushed = -1;
let owed = 0;
let beat = 0;

function push(c: number) {
  E.dig(c);
  pushed = c;
  owed ||= performance.now();
  if (performance.now() - owed > LOOK) settle();
}
function settle() {
  if (!owed) return;
  owed = 0;
  E.lay();
}
export function start(c: number) {
  if (c < 0) return;
  at = c;
  push(c);
  clearInterval(beat);
  beat = window.setInterval(() => push(at), BEAT);
}
export function move(c: number) {
  if (at < 0 || c < 0 || c === at) return;
  at = c;
  const step = E.spade!.wide / 3;
  if (apart(E.m!, c, pushed) >= step * step) push(c);
}
export function lift() {
  clearInterval(beat);
  if (at < 0) return;
  at = -1;
  settle();
}
