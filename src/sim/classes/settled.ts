// How a strike ends, told in two halves: what came of it, and what decided it. The second half is only ever something that is so:
// how hungry the town is, how rich, who won the last time, how long it took.
import { given } from './told';

export interface Strike {
  band: string;
  town: string;
  /** Who leads them. */ head: string;
  ask: string;
  weeks: number;
  /** How often they won and lost before this one. */ won: number;
  lost: number;
  /** Whether soldiers have fired on them before. */ shotAt: boolean;
  hungry: boolean;
  /** Much is sold here, so that every still day costs the masters dearly. */ rich: boolean;
  /** Most of those who could join have. */ strong: boolean;
}
type Parts = string[][];
const often = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const only = (...all: [boolean, ...string[]][]): string[] => all.flatMap(([so, ...lines]) => (so ? lines : []));

export function wins(s: Strike): Parts {
  const { band, town, weeks, head } = s;
  const what = given(s.ask);
  return [
    [
      `The masters of ${town} give in, and ${band} get ${what}`,
      `${band} have won ${what} in ${town}`,
      `On a paper in ${town} stands ${what}, and under it the names of the masters`,
      `${head} comes out of the town hall of ${town} with ${what}`,
    ],
    only(
      [weeks < 6, `. It took only ${weeks} weeks, and both sides had expected more`],
      [weeks >= 6, `. It took ${weeks} weeks`, `. After ${weeks} weeks nobody remembers who first said no`],
      [s.rich, '. Every still day had cost the masters more than the whole list', '. The buyers had begun to ask in other towns'],
      [s.strong, '. There was nobody left in town to hire instead', '. Hardly anybody had stayed at work'],
      [s.hungry, '. They had been hungry before it began, and that made it easier'],
      [s.won === 0 && s.lost === 0, '. It is the first time, and people walk past the paper to look at it'],
      [s.lost > 0, `. They had lost ${often(s.lost)} before`],
      [s.won > 1, `. They have won ${often(s.won)} before, and the masters are learning to count`],
      [s.shotAt, '. The names of their dead are read out first'],
    ),
  ];
}
export function halves(s: Strike): Parts {
  const { band, town, weeks, head } = s;
  const what = given(s.ask);
  return [
    [
      `${town} works again, and ${band} have got half of it`,
      `${band} go back to work in ${town} for a little more than before, and without ${what}`,
      `In ${town} nobody has won, which both sides announce as a victory`,
      `${head} and the masters of ${town} meet in the middle`,
      `${band} wanted ${what}. ${town} offers something smaller, and they take it`,
    ],
    only(
      [weeks < 6, `. It is over after ${weeks} weeks`],
      [weeks >= 6, `. After ${weeks} weeks each side tells its children which half was the better one`],
      [s.rich, '. The masters had orders to fill'],
      [s.hungry, '. The bread would not have lasted another week'],
      [!s.strong, '. Too many had never stopped working'],
      [s.strong, `. ${band} keep the box on the table`],
      [s.won > 0, `. It went better the last time they won, says ${head}`],
      [s.lost > s.won, '. After the other times it feels like a feast'],
      [s.shotAt, '. No soldiers came this time, and some count that as well'],
    ),
  ];
}
export function losses(s: Strike): Parts {
  const { band, town, weeks, head } = s;
  const what = given(s.ask);
  return [
    [
      `${band} go back to work in ${town} for less than before`,
      `It is over for ${band} in ${town}`,
      `${band} do not get ${what}. In ${town} the gates open at the usual hour, and they go in`,
      `${head} tells ${band} to go home and sleep, since there is work in ${town} in the morning`,
    ],
    only(
      [weeks < 6, `. They held out for ${weeks} weeks`],
      [weeks >= 6, `. After ${weeks} weeks the soup is finished`, `. They held out for ${weeks} weeks, and the pawnshop has all the wedding rings`],
      [s.hungry, '. Nobody can refuse work in a year with so little bread', '. The masters had only to wait, with the granaries as they are'],
      [!s.strong, '. There were too few of them', '. For each one who stopped there were others who did not'],
      [!s.rich, '. The masters had little to sell, and could wait'],
      [s.lost > 1, `. It is not the first time, but the ${s.lost + 1}th`.replace(/\b2th/, '2nd').replace(/\b3th/, '3rd')],
      [s.won > 0, '. They won once, and it had made them sure'],
      [s.lost === 0, `. ${head} keeps the list, for another time`],
    ),
  ];
}
