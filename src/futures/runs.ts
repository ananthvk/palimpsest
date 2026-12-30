// One possible future of a world. Each run depends only on its number, so it does not matter which processor does it or when.
import type { StaticMap } from '../sim/terrain';
import type { Frozen } from '../sim/snapshot';
import { rollout, type Prophecy } from '../game/prophecy';
import { WORLDS_RUN, shade, type Glimpse, type Ripple } from '../game/ripple';

export type Job =
  /** Which of these prophecies come true. */
  | { kind: 'cast'; f: Frozen; ps: Prophecy[]; salt: number }
  /** What becomes of a place without a deed, and then with it. */
  | { kind: 'shade'; f: Frozen; r: Ripple };
export type Seen = number[] | Glimpse;

/** Runs future number `k` of a job. */
export function runOne(job: Job, k: number, m: StaticMap): Seen {
  if (job.kind === 'cast') return rollout(job.f, m, job.ps, job.salt + k * 7919);
  return shade(job.f, m, job.r, k, k >= WORLDS_RUN);
}
/** How many futures a question about a deed takes: a set without it and, when there was a deed, a set with it. */
export const shadesOf = (r: Ripple) => WORLDS_RUN * (r.x ? 2 : 1);
