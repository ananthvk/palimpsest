// How a people sees. A manner is a handful of choices about line, body and space. A school keeps one until a pupil has
// had enough of it.
import type { HasRng } from '../rng';
import { pick, rnd } from '../rng';

export const LINES = {
  hard: 'straight lines and corners',
  soft: 'long soft lines',
  dots: 'nothing but dots',
  blocks: 'blocks, as if cut with one knife',
  brush: 'one stroke of the brush for each thing',
} as const;
export const BODIES = {
  stiff: 'people stand straight and look at you',
  life: 'people look like people, warts and all',
  long: 'people are twice as long as they should be, and sad about it',
  round: 'everybody is round and content',
  broken: 'faces are taken apart and put back in another order',
  none: 'nobody is shown at all, because that is forbidden',
} as const;
export const SPACES = {
  flat: 'against one plain colour',
  rows: 'in rows, one above the other, to be read like a page',
  deep: 'in a country that goes back for miles',
  gold: 'against a bright ground, as if there were no weather there',
  crowd: 'with no corner left empty',
} as const;
export interface Manner {
  line: keyof typeof LINES;
  body: keyof typeof BODIES;
  space: keyof typeof SPACES;
  /** Its colours, as they come out of the ground and the plants there. The first is the background. */ hues: number[];
}
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[];
export const freshManner = (g: HasRng, hues: number[], faceless: boolean, era: number): Manner => ({
  line: pick(g, keys(LINES)),
  body: faceless
    ? 'none'
    : era < 3 && rnd(g) < 0.6
      ? 'stiff'
      : pick(
          g,
          keys(BODIES).filter(k => k !== 'none'),
        ),
  space: pick(
    g,
    keys(SPACES).filter(k => k !== 'deep' || era > 2),
  ),
  hues,
});
