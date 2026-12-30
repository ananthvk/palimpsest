// Why the letters of a people look as they do, in words. Each line is about something the surface or the tool really did
// to the strokes in bend.ts and ink.ts.
import type { Step } from '../../sim/letters';
import type { Rules, Surface } from '../../sim/surfaces';

/** What the material did to the letters. */
export function because(s: Surface, r: Rules, earlier: Surface[]): string {
  switch (r.tool) {
    case 'press':
      return 'Clay takes a dent better than a line, so every stroke is a wedge and nothing is round';
    case 'blade':
      return s.kind === 'wood'
        ? 'A cut along the grain closes up again, so no stroke lies level, and a knife does not do circles'
        : 'It cracks if it is pushed, so the strokes are few, thin and straight';
    case 'chisel':
      return 'The mason ends each stroke with a small cross cut so that the edge does not crumble. Those are the feet on the letters';
    case 'pen':
      return 'A pen cut flat is broad one way and thin the other, and so is every stroke. It runs on easily, so strokes began to join';
    case 'brush':
      return 'A brush lands fat and lifts off thin, and you can see it do both in every stroke';
    case 'quill':
      return 'A feather holds enough ink to run on, so strokes join, and it opens when pressed, so they swell';
    case 'knot':
      return 'Nobody can draw on a string. Each stroke became a knot, as high up as the stroke had been';
    case 'type':
      return r.serif
        ? earlier.some(q => q.tool === 'chisel')
          ? 'The first type was cut to look like the old stone letters, feet and all'
          : 'The type cutters gave the letters feet, which keep the eye on its line'
        : 'Type is cast once and used ten thousand times, so it was made plain and even';
    case 'dots':
      return 'Everything is made of squares, because the light is';
    case 'light':
      return 'Light leaves a line with no width to speak of, and a bright point where it starts and stops';
    case 'trail':
      return 'A smell cannot be sharp, so every stroke is a row of dabs. It is read with the nose, slowly, and is hard to forget';
    default:
      if (r.level === 'bend') {
        return 'A level scratch would split the leaf from end to end, so everything curls, and a dot became a ring';
      }
      if (s.kind === 'wax') {
        return 'Wax drags at the point and is smoothed over by evening, so they wrote fast and joined what they could';
      }
      if (s.kind === 'metal') {
        return 'Every line is pushed into the metal by hand, so all are thin and all are the same';
      }
      return 'The point catches on the grain, so some curves came out stiff';
  }
}
/** How a step came about, to follow the year. */
export function came(q: Step, on: Surface, name: (c: number) => string, same: boolean): string {
  const by = q.by ? name(q.by) : '';
  const it = on.name;
  switch (q.why) {
    case 'made':
      return `The ${name(q.c)} make up signs for ${it}, written with ${on.by}`;
    case 'taught':
      return same
        ? `The ${name(q.c)} learn them from the ${by}, not quite right`
        : `The ${name(q.c)} learn them from the ${by}, and write on ${it} with ${on.by}`;
    case 'rule':
      return `The ${by} rule the ${name(q.c)} and want it on ${it}`;
    case 'trade':
      return `The ${name(q.c)} buy ${it} from the ${by}`;
    case 'land':
      return `The ${name(q.c)} go over to ${it}, which they have at home`;
    case 'paper':
      return `Paper reaches the ${name(q.c)}`;
    case 'print':
      return `The ${name(q.c)} begin to print`;
    case 'screen':
      return `The ${name(q.c)} read from ${it}`;
  }
}
