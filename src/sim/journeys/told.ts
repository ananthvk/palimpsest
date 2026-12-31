// The news about people who go to see what is there, in parts for `woven`, and what they note on the way.
import { B } from '../kinds';
type Parts = string[][];

export type Purse = 'king' | 'house' | 'faith' | 'self' | 'search';
/** Who pays, and what for. `aim` is "what lies in the east" or the like. */
export const setsOut = (who: string, town: string, aim: string, purse: Purse, payer: string): Parts => {
  const first = [
    `${who} leaves ${town} to see ${aim}`,
    `${who} of ${town} has asked everybody ${aim}, and goes to look`,
    `On a wet morning ${who} walks out of ${town}. The question is ${aim}`,
    `Nobody in ${town} can say ${aim}. ${who} packs`,
  ];
  if (purse === 'king') {
    return [
      first,
      [
        `. ${payer} pays, and wants to know how many soldiers live there`,
        `. ${payer} pays for it, and has the empty part of the map painted blue in the meantime`,
        `. ${payer} gives money, a letter in a language that may be spoken there, and a list of things to bring back`,
      ],
    ];
  }
  if (purse === 'house') {
    return [
      first,
      [
        `. ${payer} pays, and asks for prices rather than views`,
        `. ${payer} pays for the shoes and would like to see a receipt`,
        `. ${payer} pays half now. The other half waits in a sealed box`,
      ],
    ];
  }
  if (purse === 'faith') {
    return [
      first,
      [
        `. ${payer} pays, in case there is anybody there who has not been told`,
        `. The temples of ${payer} collected for it. The youngest priest comes along, and is seasick before the sea`,
      ],
    ];
  }
  return [
    first,
    [
      '. Nobody pays, and nobody is asked',
      '. A field has been sold for it. The family is not speaking about it',
      '. The neighbours say it will be over by the first hill',
      '. The baggage is a blanket, a knife and a good opinion of strangers',
    ],
  ];
};
export const goesSearching = (who: string, town: string, lost: string, years: number): Parts => [
  [
    `${who} leaves ${town} to look for ${lost}, who has been gone for ${years} years`,
    `${lost} has not been heard of for ${years} years. ${who} of ${town} has waited long enough, and goes`,
    `In ${town} they have stopped laying a place for ${lost}. ${who} has not, and sets out along the same road`,
  ],
  ['', '. Everybody advises against it, and then everybody brings something to eat', '. There is one letter to go by', '. It is the same road, only with older signs'],
];
/** Home again. `book` is its name, or nothing where nobody writes. */
export const comesHome = (who: string, town: string, years: number, book: string | null): Parts => [
  [
    `${who} is back in ${town} after ${years} years`,
    `A stranger walks into ${town} and knows everybody by name. It is ${who}, after ${years} years`,
    `The dog does not know ${who}, who left ${town} ${years} years ago. The dog is a different dog`,
    `After ${years} years ${who} knocks at a door in ${town} and is asked what it is about`,
  ],
  book
    ? [`. What there was to see is in ${book}`, `. The book is called ${book}, and is copied before it is finished`, `. ${book} is read aloud at the inn, one evening for each country`]
    : ['. The story takes eleven evenings, and children learn it by heart', '. There is a different ending every time it is told', '. Nobody can write it down, so everybody has to listen'],
];
export const cameToNothing = (who: string, town: string): string[] => [
  `${who} comes back to ${town}, and there is no ${town}. The one who saw the most of the world has nobody to tell`,
  `${who} finds the way home after all those years. Of ${town} there are walls, and a fox`,
];
export const lostTo = (who: string, town: string): string[] => [
  `The last letter of ${who} reaches ${town}. It is about the weather, and says that the rest will follow`,
  `In ${town} they begin to say “was” when they speak of ${who}`,
  `Nobody has seen ${who} since spring. In ${town} a candle is put in the window, for practical reasons at first`,
];
export const foundDead = (who: string, lost: string, near: string): Parts => [
  [
    `Near ${near} ${who} finds a camp that was not broken up, and the boots of ${lost}`,
    `Near ${near} an old man shows ${who} a grave. They had not known the name of ${lost}, so they had carved the hat`,
    `${who} has found ${lost}, near ${near}, under stones that somebody took trouble with`,
  ],
  ['', '. The notes are dry', '. The last page is a drawing of a bird'],
];
export const foundAlive = (who: string, lost: string, near: string): Parts => [
  [
    `In ${near} ${who} finds ${lost}, alive, and fatter`,
    `${who} asks in ${near} about ${lost}, and the baker takes off the apron and says: here`,
  ],
  ['. There are children, and there is no wish to go home', '. They talk all night. In the morning one of them goes back', '. It had always been the plan to write'],
];
export const learned = (town: string, what: string): string[] => [
  `. Among the luggage is ${what}, which ${town} had never seen`,
  `. The most useful part is ${what}, on page ninety`,
  `. ${town} tries ${what} the same week`,
];

/** What the country looks like to somebody on foot. True in every such country. */
export const COUNTRY: Partial<Record<B, string[]>> = {
  [B.Ice]: ['Ice as far as one can see, and one can see very far', 'Nothing here is older than last night’s snow, or younger than the ice under it', 'The compass, the dogs and I each have a different opinion about the way', 'We burned the chairs today'],
  [B.Tundra]: ['A country without trees. One is seen a whole day before one arrives', 'Moss, stones, and birds that have never been told to be afraid', 'Berries, for one week, and everything that can walk has come for them', 'The ground is frozen a hand below the flowers'],
  [B.Taiga]: ['A forest that takes a month, and every day of it is the same day', 'Dark trees. They close behind one like a door', 'Somebody has cut a face into a tree here. It looks the way we came', 'Mosquitoes. I will not write more about the mosquitoes'],
  [B.Forest]: ['Good trees and deer. Somebody could live here', 'A forest with paths in it that nobody admits to having made', 'Charcoal burners, who did not ask anything, which was kind', 'Mushrooms. The mule and I ate the ones that the pigs ate'],
  [B.Grass]: ['Grass up to the belt. The wind can be seen coming', 'A country as flat as a promise', 'Larks all day. One cannot see one of them', 'We slept in a haystack and were woken by its owner, who had bread'],
  [B.Steppe]: ['Nothing between here and the sky. At night that is a comfort, by day it is not', 'Hoof marks, a cold fire, and nobody', 'A child on a horse rode beside us for an hour and said nothing', 'The horses here have more names than the people'],
  [B.Desert]: ['Sand. The guide says that it moves, and that one should not ask where to', 'Eleven days between two wells, and the second one was a matter of opinion', 'I have seen a lake with palm trees. So did the mule. There was no lake', 'At night the sand gives back the day'],
  [B.Savanna]: ['Yellow grass, and in the grass something that looks back', 'One tree, and in its shade everything that lives here, on terms of peace until evening', 'Rain is coming. It has been coming for five days', 'The dry season here is a person, and has moods'],
  [B.Jungle]: ['Everything here grows, also on the boots', 'It rains upwards. I have checked', 'Somebody laughs every evening at the same hour. The guide says that it is a bird', 'The path of yesterday is no longer there'],
  [B.Mountain]: ['A pass, between two mountains that are not on speaking terms', 'The air is thin, and the soup does not get hot', 'A shepherd carried my bag over the pass, and then went back for his sheep', 'Every village here says that the next valley is full of thieves'],
  [B.Marsh]: ['Water that has not made up its mind', 'We carried the mules. They seemed to expect it', 'Lights over the water at night. The guide looked the other way', 'The road here is a rumour with planks'],
  [B.Mediterranean]: ['Stony hills, thyme, goats. I could stay', 'A warm coast where people sit down to think and are still there in the evening', 'Olives, dust, and an argument about olives', 'Everything is uphill, and at the top there is always a bench'],
};
/** What a liar makes of a note. */
export const BIGGER = [
  'They have two heads there, and the heads do not agree',
  'I was offered the crown, and declined',
  'The people there live to be three hundred, and complain about it',
  'There is a fish in that country which owns a house',
  'The king of that place walked me to the border himself, in tears',
  'Gold lies in the street, and is swept up on market days',
  'The women there are generals, the men are bishops, and the children vote',
  'At noon one can hear the sun',
];
