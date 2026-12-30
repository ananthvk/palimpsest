// The same thing happens many times in a long history. Here are the ways of telling the things that happen most, so that
// a chronicle does not read like a form. Every line may only say what is true whenever that thing happens.
import type { World } from './types';

/** A capital falls. */
export const capitalFalls = (city: string, d: string, a: string, w: World, since: number) => {
  const years = w.year - since;
  return [
    `${city}, seat of ${d}, falls to ${a}`,
    `${a} takes ${city}. The court of ${d} leaves by one gate as the army comes in by another`,
    `Somebody opens a small door in the wall of ${city}, and by noon the seat of ${d} belongs to ${a}`,
    `${city} is taken. Clerks of ${a} sit down at the desks of ${d} and ask where the ink is kept`,
    ...(years > 40
      ? [`After ${years} years as the seat of ${d}, ${city} hears the drums of ${a} inside the walls`]
      : []),
    `The bells of ${city} ring until somebody from ${a} climbs up and asks them to stop. ${d} has lost its capital`,
  ];
};
export const lastTaken = (x: string, l: string) => [
  `${x} swallows the last of ${l}`,
  `The last province of ${l} goes to ${x}, along with a chest of flags`,
  `${l} was down to one valley. Now the valley belongs to ${x}`,
  `A clerk of ${x} crosses out ${l} on the map, and blows on the ink`,
];
export const bends = (o: string, p: string) => [
  `${o} bends the knee to ${p} without a battle`,
  `The council of ${o} counts the soldiers of ${p}, counts its own, and sends gifts`,
  `${o} will pay tribute to ${p}. The word they use at home for it is friendship`,
  `Envoys of ${p} arrive in ${o} with a treaty and an army, and only need the treaty`,
];
export const paysNoMore = (p: string, o: string) => [
  `${p} stops paying tribute to ${o}, and no army comes`,
  `The cart with the tribute of ${p} does not arrive in ${o}. ${o} writes a letter about it`,
  `${p} sends ${o} an empty chest, very well packed. Nothing happens`,
];
/** Why a war of faith is fought. `theirs` is the other side's faith, when it has another. */
export const holyReasons = (ours: string, theirs: string | null) => [
  `priests of ${ours} promise paradise`,
  `the sermon has been the same for a year, and people have begun to saddle horses during it`,
  `${ours} has always said that this would have to happen`,
  ...(theirs
    ? [
        `${ours} has found a line about ${theirs} in an old book`,
        `nobody who follows ${ours} can sleep while ${theirs} rings its bells across the border`,
        `it follows ${theirs}, and has been told to stop`,
        `${theirs} and ${ours} agree on nearly everything, and have for years talked only about the rest`,
      ]
    : [`it prays to the same gods, and does it wrong`]),
];
/** A town burns down and is built again. `times` counts this fire too. */
export const townBurns = (town: string, days: number, was: string, will: string, times: number) => [
  [
    `${town} burns for ${days} days`,
    `A fire in ${town} starts in one street and is in all of them by night. It lasts ${days} days`,
    `For ${days} days the road out of ${town} is full of people carrying doors`,
    `Smoke stands over ${town} for ${days} days`,
    ...(times > 1 ? [`${town} burns again. ${days} days, and it is fire number ${times}`] : []),
    ...(times > 3 ? [`${town} knows how to burn by now. This time it takes ${days} days`] : []),
  ],
  was !== will
    ? [
        `. It was built of ${was}. From now on it is built of ${will}, by order`,
        `. A town of ${was} was there before. A town of ${will} is there after`,
        `. Nobody will hear of ${was} again. The new houses are of ${will}`,
      ]
    : [
        `. It is built again of ${was}, as it was`,
        `. People put it back as they remember it, in ${was}`,
        `. Within a few years there are houses of ${was} again, and people who say the old ones were better`,
      ],
];
export const lettingGo = (l: string, x: string) => [
  `${l} recognises the independence of ${x}`,
  `${l} signs a paper that says what ${x} has been saying all along`,
  `The last soldiers of ${l} march out of ${x}. Nobody throws anything, which is noticed`,
  `${x} is free of ${l}, and discovers that it now has to collect its own taxes`,
  `On the maps of ${l}, ${x} becomes a different colour`,
];
/** A realm is ruled from another town. `lost` names who holds the old seat now. */
export const newSeat = (p: string, town: string, old: string | null, lost: string | null) =>
  old && lost
    ? [
        `With ${old} in the hands of ${lost}, ${p} is ruled from ${town}`,
        `${p} unpacks what it saved of its archives in ${town}. ${old} belongs to ${lost} now`,
        `The court of ${p} arrives in ${town} at night. ${lost} sleeps in ${old}`,
        `${town} is the seat of ${p} from today. In letters they still write ${old}`,
      ]
    : [
        `${p} moves its seat to ${town}`,
        `The court of ${p} packs, and unpacks in ${town}. Rents there double`,
        `${town} wakes up as the seat of ${p}, and needs more stables`,
      ];
/** Each of these is a list of parts for `woven`: how it begins, and how it ends. */
export const raidLost = (p: string, place: string, n: string) => [
  [
    `Raiders from ${p} find the people of ${place} awake and waiting`,
    `A raid from ${p} gets lost near ${place}`,
    `Dogs bark near ${place} as riders from ${p} come over the hill, and then everybody is up`,
    `Riders from ${p} take a bridge near ${place} that had been sawn through that morning`,
    `The herds that raiders from ${p} meant to steal near ${place} run the wrong way, over them`,
    `The people of ${place} have moved the road signs, and a raid from ${p} ends in a marsh`,
    `Somebody has told ${place} which night the riders from ${p} would come`,
    `Raiders from ${p} reach ${place} on the evening of a wedding, when the whole valley is there`,
    `Riders from ${p} find the barns near ${place} empty and the ditch behind them deeper than before`,
  ],
  [
    `. ${n} do not come home`,
    `. ${n} are found in spring`,
    `. ${n} are buried outside the fence`,
    `. It costs ${n}, and not one cow changes hands`,
    `. ${n} die, and the others say they were never there`,
    `. ${n} are missing at the next count`,
  ],
];
/** A town eats what it put by. `low` when hardly anything is left of it. */
export const lastYearsBread = (city: string, low: boolean) => [
  [
    `The harvest fails round ${city}`,
    `The fields round ${city} give back little more than the seed`,
    `Round ${city} the harvest is in by noon, which is a bad sign`,
    `${city} weighs its harvest twice, hoping`,
    `It is a thin year round ${city}`,
    `The mills of ${city} stand still in the month when they should be busiest`,
  ],
  [
    ', and the granary doors are opened',
    '. There is still old grain, and it is handed out by the bowl',
    '. The town eats what it put by in better years',
    '. What was stored against such a year is carried out again',
  ],
  low
    ? [
        '. By spring the broom goes over the floor of the store',
        '. It is just enough. Another such year would not be',
        '. The last sacks are counted by three people at once',
      ]
    : [
        '. Nobody has to leave',
        '. Everybody complains about the bread, and everybody eats it',
        '. For a month people bow to the keeper of the store',
        '. The old, who had insisted on it, say so',
        '. The bread is grey and there is enough of it',
      ],
];
/** Somebody shows that a cure is none. `worse` when it did harm. */
export const cureUndone = (place: string, people: string, cure: string, worse: boolean) => [
  [
    `Somebody near ${place} counts the dead of twenty years`,
    `A doctor near ${place} keeps two lists for ten years, of those who had it done and those who had not`,
    `Two villages near ${place} compare their graveyards`,
    `Near ${place} a widow asks a question that nobody can answer, and a doctor goes to find out`,
  ],
  worse
    ? [`: ${cure} has killed more than it saved`, `. After ${cure} the sick died sooner`]
    : [`: ${cure} did nothing`, `. With or without ${cure}, as many were buried`],
  [
    `. The ${people} stop, except for the old doctors`,
    `. The ${people} are angry, mostly at the one who counted`,
    `. The ${people} give it up, and miss it a little`,
    `. The ${people} do it once more, to be sure, and then not again`,
  ],
];
/** The wagons behind an army are taken. */
export const breadCut = (a: string, d: string) => [
  [
    `Riders of ${d} burn the wagons that feed the army of ${a}`,
    `${d} does not meet the army of ${a} in the field. It meets the bakers behind it, at night`,
    `Three hundred carts of flour never reach the army of ${a}`,
    `${d} lets the army of ${a} march by, and stops everything that follows it`,
    `The road behind the army of ${a} belongs to ${d} now`,
  ],
  [
    '. By the end of the week the soldiers are eating their belts',
    `. ${d} has fresh bread that month`,
    '. The orders still come through, and there is nothing to eat in them',
    '. The horses are thinner every morning, and then fewer',
    '. A general offers his silver spoons for something to use them on',
  ],
];
export const learntByDefeat = (p: string, way: string, what: string) => [
  [
    `${p} has been beaten by ${way} often enough to learn it. ${what}`,
    `Enough soldiers of ${p} have died of ${way}. Now ${p} does the same. ${what}`,
    `An old captain of ${p} draws in the sand how they lost. It was ${way}. ${what}`,
    `${p} takes up ${way} from those who won with it. ${what}`,
  ],
];
export const hungryArmy = (a: string, d: string, place: string) => [
  `The army of ${a} has marched further than its bread can. Near ${place} it begins to eat its horses`,
  `The flour that reaches the army of ${a} near ${place} is green. More soldiers fall to it than to ${d}`,
  `Near ${place} a loaf costs a sword in the camp of ${a}, and then two`,
  `The soldiers of ${a} have eaten everything near ${place}, and the people who lived there have nothing left to sell them or to steal`,
  `The generals of ${a} plan the next battle near ${place}. The cooks ask to say a word first, and it is a short one`,
];
export const RIOTS = {
  start: {
    'the price of bread': [
      'A baker in CITY puts up the price in the middle of the queue',
      'A woman in CITY holds up a loaf the size of a fist, and the whole market follows her',
    ],
    'who gets the water': [
      'Somebody puts a lock on a well in CITY',
      'In CITY the fountain in front of the rich houses is still running',
    ],
    'the war': [
      'A list of the dead is read out in CITY, and takes an hour',
      'The recruiters come to CITY a third time, for the younger brothers',
    ],
    'who the town belongs to': [
      'A song is sung in the wrong language in an inn in CITY',
      'Two funerals meet in one street in CITY, and neither gives way',
    ],
    'a sermon': [
      'A priest in CITY asks from the steps who has sinned most, and people begin to point',
      'Somebody in CITY laughs during a prayer',
    ],
    'the taxes': [
      'The tax man of CITY counts the windows, and then the doors',
      'A cobbler in CITY pays his tax in nails, one by one, and is hit for it',
    ],
  } as Record<string, string[]>,
  /** With a palace in the town, and without. */
  end: {
    court: [
      'After DAYS days the palace has new windows to pay for',
      'It takes DAYS days. The guards are found at home, with their families, with the door barred',
      'For DAYS days the ruler stays away from the balcony',
    ],
    town: [
      'After DAYS days the tax house is ash, and nobody saw who did it',
      'It takes DAYS days, and in the end nobody can remember who threw the first thing',
      'After DAYS days people come out with brooms, and do not look at each other',
      'It ends after DAYS days, when it rains',
    ],
  },
};
/** Why a house comes apart. */
export const SPLITS = [
  'divided the silver badly',
  'could not agree on who sits where at a funeral',
  'have not agreed since on what the grandfather said last',
  'both kept the portrait, and one of the portraits is a copy',
  'fell out over a horse, which has died',
  'married against each other’s advice',
  'both still use the good name',
];
