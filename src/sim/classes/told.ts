// The news about those who work and those they work for, in parts for `woven`.
import { beginningOf } from '../words/phrases';
type Parts = string[][];
/** What was asked for, once it has been given: “gloves”, but “the promise that nobody works at night”. */
export const given = (ask: string) => (/^(that|to|not to) /.test(ask) ? `the promise ${ask}` : ask);
export const banded = (band: string, they: string, head: string, town: string): Parts => [
  [
    `The ${they} of ${town} meet in a cellar and count each other`,
    `${head} pays for the burial of one of the ${they} of ${town}, and asks the others for a coin each. It comes to more than a burial costs`,
    `In ${town} the ${they} put a box on a table. Whoever is ill may take from it`,
    `${head} finds out what the ${they} at the other end of ${town} are paid, and tells everybody`,
    `The ${they} of ${town} take an oath with their hats off. It is not a long one`,
  ],
  [beginningOf(band), `. They call themselves ${band}`, `. ${band} have a name, a song and ${head}`, `. The masters have never heard of ${band}, and would like to keep it that way`],
];
export const stopped = (band: string, they: string, town: string, ask: string, still: string, head: string): Parts => [
  [
    `The ${they} of ${town} put down their tools. They want ${ask}`,
    `${band} have asked politely for ${given(ask)}. This morning they do not ask`,
    `${head} says one word, and no ${they} go to work in ${town}. It is about ${given(ask)}`,
    `They want ${ask}. Until then the ${they} of ${town} sit on the steps of the town hall`,
  ],
  [`. ${still}`],
];
export const shot = (band: string, town: string, realm: string, head: string, dies: boolean): string[] => [
  `Soldiers of ${realm} are drawn up before the workers of ${town}. Nobody can say later who gave the order. ${dies ? `${head} is among the dead` : `${head} gets away over the roofs`}`,
  `${realm} sends riders into the crowd in ${town}. ${band} carry ${dies ? `${head} home on a door` : 'the dead home on doors'}`,
  `The steps of the town hall in ${town} are washed twice. ${realm} speaks of order. ${band} read out names, ${dies ? 'and the first one is ' + head : 'and it takes a while'}`,
];
export const spread = (realm: string, towns: string, ask: string): string[] => [
  `It began in one town. Now nothing moves in ${towns} either. ${realm} stands still, and at the top of the list is ${given(ask)}`,
  `${realm} wakes up to silence. In ${towns} they have put down their tools as well. They want ${ask}`,
];
export const yields = (realm: string, ruler: string): string[] => [
  `${ruler} of ${realm} receives eleven people in working clothes, and gives them chairs. The list is signed before supper`,
  `${ruler} looks out of the window for a long time and then signs. All over ${realm} the bells are rung by those who usually only hear them`,
];
export const holds = (realm: string, ruler: string): string[] => [
  `${ruler} of ${realm} waits. In the ninth week it is the others who have children to feed. The towns go back to work and do not forget it`,
  `${ruler} calls out the army of ${realm} against the towns of ${realm}. It is quiet afterwards, and nobody mistakes it for peace`,
];
export const ENDS = {
  old: ['Nobody comes to the meeting any more, and the box is shared out', 'The trade is gone, and with it those who had sworn to it', 'It becomes a club with a very good dinner once a year'],
};
