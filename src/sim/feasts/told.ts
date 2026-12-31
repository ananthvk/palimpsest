// How feasts are talked about in the chronicle, in parts for `woven`.
export const begun = (people: string, near: string, feast: string, why: string, past: boolean): string[][] => [
  past
    ? [
        `The ${people} will not forget it: from now on they keep ${feast}`,
        `Near ${near} the ${people} meet on the same day as last year, and the year before. They call it ${feast}`,
        `Nobody works among the ${people} on the day of ${feast}`,
      ]
    : [
        `The ${people} begin to keep ${feast}`,
        `Near ${near} the ${people} put down their tools for ${feast}`,
        `Every year at the same time there is a noise near ${near}. The ${people} call it ${feast}`,
      ],
  [`, because ${why}`],
];
export const passedOn = (people: string, from: string, old: string, now: string): string[][] => [
  [
    `The ${people} have been guests of the ${from} at ${old} too often to go without one`,
    `The ${people} take over ${old} from the ${from}`,
    `Children of the ${people} ask why only the ${from} have ${old}`,
  ],
  [`, and call theirs ${now}`, `. Theirs is ${now}`],
  ['. What it is for was not asked', '. The food came first and the reason will follow', '. The day is the same and the songs are not'],
];
export const forgotten = (people: string, feast: string, belief: string): string[][] => [
  [
    `Nobody among the ${people} remembers what ${feast} is for`,
    `The last of the ${people} who knew why they keep ${feast} is dead`,
    `A child of the ${people} asks what ${feast} is about, and four people answer at once`,
  ],
  [`. It is agreed that ${belief}`, `. The best answer wins: ${belief}`, `. By now it is held that ${belief}`],
];
export const taken = (priests: string, feast: string, founder: string): string[][] => [
  [
    `The priests of ${priests} find in their books that ${founder} first preached on the very day of ${feast}`,
    `The priests of ${priests} cannot stop the people from keeping ${feast}, so they explain it: it was always the day of ${founder}`,
    `${priests} takes ${feast} as its own, and gives it to ${founder}`,
  ],
  ['. The food stays the same', '. Nobody minds, as long as there is a day off', '. The old songs get new words, and the old words are sung after dark'],
];
/** A ruler forbids a feast. `why` comes after "the day on which". */
export const banned = (ruler: string, people: string, feast: string, why: string, town: string): string[][] => [
  [
    `${ruler} forbids the ${people} to keep ${feast}, the day on which ${why}`,
    `${feast} is a working day from now on, by order of ${ruler}. The ${people} keep it because it is the day on which ${why}`,
    `${ruler} asks what the ${people} are celebrating, and is told: the day on which ${why}. That was the last ${feast}, officially`,
    `There is no ${feast} in the calendar that ${ruler} hands to the ${people}. The day on which ${why} is missing altogether`,
  ],
  [
    `. In ${town} every shop happens to be closed that day, for repairs`,
    `. In ${town} everybody is ill that day, and well again the next`,
    `. The bakers of ${town} make the same cakes as every year, and sell them without a word`,
    `. In ${town} a great many people go for a walk that day, in their best clothes, for no reason`,
    `. The children of ${town} are told to sing quietly, and do not`,
  ],
];
