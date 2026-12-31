// Which event to show next to somebody who only watches. It keeps to the same people for a while, so that one thing leads to
// another, and changes the subject before it gets dull.
import type { Ev } from '../sim/types';

/** Who was in the last scenes, and how fresh they are in mind, by link tag such as p12. */
export type Cast = Map<string, number>;
const SCENE = {
  /** Years after which news is too old to be shown. */ stale: 14,
  /** What a known face, a new kind of event and a year of waiting are worth, against one step of importance. */
  face: 0.9,
  change: 0.5,
  wait: 0.05,
  /** How much of a face is left after one more scene. */ fade: 0.6,
  /** The score at which nobody waits for something better. */ strong: 3,
};
const facesOf = (e: Ev) => [...new Set([...e.s.matchAll(/\[\[([a-z]\d+)\|/g)].map(m => m[1]))];

/** The best of what lies ready, or nothing if it is worth waiting. `patient` is false once the screen was empty for long. */
export function nextScene(ready: Ev[], cast: Cast, last: Ev | null, year: number, patient: boolean): Ev | null {
  let best: Ev | null = null;
  let top = patient ? SCENE.strong : 0;
  for (const e of ready) {
    if (year - e.y > SCENE.stale || e === last) continue;
    const known = Math.min(1.6, facesOf(e).reduce((n, f) => n + (cast.get(f) ?? 0), 0));
    const score = e.i + SCENE.face * known + (e.k !== last?.k ? SCENE.change : 0) - SCENE.wait * (year - e.y);
    if (score > top) [top, best] = [score, e];
  }
  return best;
}
/** Remembers who was in a scene. Those who were not fade. */
export function remember(cast: Cast, e: Ev) {
  for (const [f, n] of cast) {
    if (n < 0.1) cast.delete(f);
    else cast.set(f, n * SCENE.fade);
  }
  for (const f of facesOf(e)) cast.set(f, 1);
}
/** Milliseconds somebody needs to read it and look at the map. */
export const readingTime = (s: string) => Math.min(13000, 3200 + 48 * s.length);
