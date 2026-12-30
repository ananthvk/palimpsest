// The pictures that signs begin as, one for each idea a language has an old word for. A few strokes each, on a square of
// 0 to 10. "~" makes a stroke round, "o x,y,r" is a ring, "|" lifts the pen.
import { CONCEPTS, type Concept } from '../../sim/language';

export type Pt = [number, number];
/** One stroke: the points it passes, and whether it bends through them or turns sharply. */
export interface Stroke {
  p: Pt[];
  soft: boolean;
}
const DRAWN: Record<Concept, string> = {
  water: '~0,3 2,1 5,4 8,1 10,3|~0,8 2,6 5,9 8,6 10,8',
  river: '~3,0 1,3 4,6 2,10|~8,0 6,3 9,6 7,10',
  hill: '0,10 3,3 5,7 8,0 10,10',
  stone: '2,2 7,1 10,5 8,10 2,9 0,6 2,2|4,4 6,7',
  forest: '3,1 3,10|0,5 3,1 6,5|8,4 8,10',
  sea: '~0,2 2,0 5,3 8,0 10,2|0,6 10,6|2,10 8,10',
  sun: 'o5,5,5|4,5 6,5',
  moon: '~7,0 2,2 1,6 4,10 8,10|~7,0 5,4 8,10',
  fire: '~5,0 9,6 5,10 1,6 5,0|~5,5 6,8 4,8',
  mother: 'o5,2,2|5,4 1,10 9,10 5,4',
  king: '0,2 0,10 10,10 10,2|0,2 3,6 5,0 7,6 10,2',
  god: '5,0 5,10|0,2 10,2|~1,6 5,4 9,6',
  horse: '~1,3 4,0 6,3 6,6|6,5 10,5 10,10|4,6 4,10',
  iron: '5,3 5,10|1,0 9,0 9,3 1,3 1,0',
  gold: 'o5,3,3|5,6 5,10|2,8 8,8',
  war: '0,0 10,10|10,0 0,10|3,0 0,0 0,3',
  grain: '5,0 5,10|1,1 5,4 9,1|1,5 5,8 9,5',
  wolf: '1,4 1,0 4,3 8,3 10,6 5,7|5,7 4,10',
  star: '5,0 5,10|0,3 10,7|10,3 0,7',
  wind: '~0,3 6,4 9,2 7,0 5,1|~0,7 7,6 10,8 7,10',
  salt: '1,1 9,1 9,9 1,9 1,1|1,5 9,5',
  bridge: '~0,8 2,3 5,1 8,3 10,8|0,9 10,9',
  new: '5,3 5,10|~5,5 8,4 9,0 5,3',
  old: '~2,10 3,4 6,1 9,3|6,5 6,10',
  great: 'o5,1,1|5,2 5,6 1,10|5,6 9,10|0,2 5,4 10,2',
  white: '~5,0 9,5 8,9 5,10 2,9 1,5 5,0',
  red: '~5,0 8,6 5,10 2,6 5,0|3,3 7,3',
  black: 'o5,5,5|1,5 9,5|5,1 5,9',
  market: '5,0 5,9|0,2 10,2|0,2 0,6|10,2 10,6',
  fort: '0,10 0,1 3,1 3,4 7,4 7,1 10,1 10,10',
  temple: '0,4 5,0 10,4|2,4 2,10|8,4 8,10',
  valley: '0,0 4,9 6,9 10,0|~5,2 4,4 5,6',
  island: '~1,6 3,1 7,1 9,6|~0,8 3,7 6,9 10,8',
  winter: '5,0 5,10|0,5 10,5|2,2 8,8',
  oak: 'o5,3,3|5,6 5,10|5,8 9,6',
  eagle: '~0,2 3,2 5,6 7,2 10,2|5,6 5,10|3,10 7,10',
};
const RING: Pt[] = [
  [0, -1],
  [0.71, -0.71],
  [1, 0],
  [0.71, 0.71],
  [0, 1],
  [-0.71, 0.71],
  [-1, 0],
  [-0.71, -0.71],
  [0, -1],
];
export const ring = (x: number, y: number, r: number): Stroke => ({
  p: RING.map(([a, b]) => [x + a * r, y + b * r] as Pt),
  soft: true,
});
function read(s: string): Stroke[] {
  return s.split('|').map(q => {
    if (q[0] === 'o') {
      const [x, y, r] = q.slice(1).split(',').map(Number);
      return ring(x / 10, y / 10, r / 10);
    }
    const soft = q[0] === '~';
    const p = (soft ? q.slice(1) : q).split(' ').map(t => t.split(',').map(v => +v / 10) as Pt);
    return { p, soft };
  });
}
/** One picture for each of CONCEPTS, in the same order. */
export const PICTURES: Stroke[][] = CONCEPTS.map(c => read(DRAWN[c]));
/** What each picture shows, for use after "a picture of". */
export const SHOWS: Record<Concept, string> = {
  water: 'water',
  river: 'a river',
  hill: 'hills',
  stone: 'a stone',
  forest: 'trees',
  sea: 'the sea',
  sun: 'the sun',
  moon: 'the moon',
  fire: 'a fire',
  mother: 'a mother',
  king: 'a crown',
  god: 'a shrine',
  horse: 'a horse',
  iron: 'an iron hammer',
  gold: 'a piece of gold',
  war: 'crossed spears',
  grain: 'an ear of grain',
  wolf: 'a wolf',
  star: 'a star',
  wind: 'the wind',
  salt: 'a block of salt',
  bridge: 'a bridge',
  new: 'a new shoot',
  old: 'an old man with a stick',
  great: 'a tall man',
  white: 'an egg',
  red: 'a drop of blood',
  black: 'a hole',
  market: 'scales',
  fort: 'a wall with a gate',
  temple: 'a temple',
  valley: 'a valley',
  island: 'an island',
  winter: 'a snowflake',
  oak: 'an oak',
  eagle: 'an eagle',
};
