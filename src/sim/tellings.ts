// The same thing happens many times in a long history. Here are the ways of telling the things that happen most, so that
// a chronicle does not read like a form. Every line may only say what is true whenever that thing happens.
import { PHRASE } from './words/phrases';
import type { World } from './types';

/** A capital falls. */
export const capitalFalls = (city: string, d: string, a: string, w: World, since: number) => {
  const years = w.year - since;
  return [
    [
      `${city}, seat of ${d}, falls to ${a}`,
      `${a} takes ${city}, the seat of ${d}`,
      `Somebody opens a small door in the wall of ${city}, and by noon the seat of ${d} belongs to ${a}`,
      `The ladders of ${a} are long enough this time. ${d} has lost ${city}, its capital`,
      `${city} gives up on a quiet morning, and ${a} walks into the seat of ${d}`,
      `By morning ${a} is inside ${city}, and ${d} has no capital`,
      ...(years > 40
        ? [
            `After ${years} years as the seat of ${d}, ${city} hears the drums of ${a} inside the walls`,
            `${city} has been the seat of ${d} for ${years} years. ${a} ends that in an afternoon`,
          ]
        : []),
    ],
    [
      '',
      '. The court leaves by one gate as the army comes in by another',
      '. New clerks sit down at the old desks and ask where the ink is kept',
      '. The bells ring until somebody climbs up and asks them to stop',
      '. The cooks of the palace are told that dinner is still at eight',
      '. In the archive people are burning paper as fast as it will burn',
      '. A child sells the soldiers water, and is paid',
      '. The keys are handed over on a cushion, and the cushion is stolen',
      '. By evening every house has found that it always admired the winners',
      '. The statues are left standing until somebody reads the names on them',
    ],
  ];
};
export const lastTaken = (x: string, l: string) => [
  [
    `${x} swallows the last of ${l}`,
    `The last province of ${l} goes to ${x}`,
    `${l} was down to one valley. Now the valley belongs to ${x}`,
    `${x} looks for the border with ${l}, and there is only the one behind it`,
    `${l} ends, and the end has a date and a signature from ${x}`,
    `The last garrison of ${l} opens its gate to ${x}`,
  ],
  [
    '',
    ', along with a chest of flags',
    '. A clerk draws a line through the name on the map, and blows on the ink',
    '. The coins stay in use for another generation, because a coin is a coin',
    '. People go on giving it as their address',
    '. The last to hear of it are its ambassadors',
    '. Its laws are read through once, for anything useful',
    '. Some of its officers are offered work, and take it',
    '. The border posts are pulled up and make good firewood',
  ],
];
export const bends = (o: string, p: string) => [
  [
    `${o} bends the knee to ${p} without a battle`,
    `The council of ${o} counts the soldiers of ${p}, and then its own`,
    `${o} will pay tribute to ${p}`,
    `Envoys of ${p} arrive in ${o} with a treaty and an army, and only need the treaty`,
    `${o} and ${p} sign a paper that only one of them has read out loud`,
    `The army of ${p} camps in sight of ${o} for a week, singing, until ${o} agrees to pay`,
  ],
  [
    '',
    '. At home the word for it is friendship',
    '. The first payment is counted twice, by both sides',
    '. The poets of the smaller court are asked to leave this one out',
    '. A carpet is added to the silver, out of politeness',
    '. It is cheaper than a wall, says the treasurer, and nobody thanks him',
    '. For the farmers there is now one more tax with a foreign name',
    '. Everybody calls it wise, and nobody looks at anybody',
  ],
];
export const paysNoMore = (p: string, o: string) => [
  [
    `${p} stops paying tribute to ${o}`,
    `The cart with the tribute of ${p} does not arrive in ${o}`,
    `${p} sends ${o} an empty chest, very well packed`,
    `This year ${p} forgets the tribute to ${o}, and does not look forgetful`,
    `${p} keeps its silver at home, and tells ${o} that the roads are bad`,
  ],
  [
    ', and no army comes',
    '. A stern letter is written about it, and then another',
    '. Nothing happens, and the whole region takes note',
    '. The man who used to count it is given other work',
    '. There is dancing about it in the smaller of the two countries',
    '. It turns out that nobody at the larger court wants to be the one to march',
  ],
];
/** People leave the realm they were in. `who` lives round `town`, `from` loses them, `now` is what they call themselves. */
export const breaksAway = (who: string, town: string, from: string, now: string) => [
  `${who} of ${town} revolt against ${from} and proclaim ${now}`,
  `In ${town} ${who.replace(/^The /, 'the ')} lock the governor in his own cellar. ${from} has lost them to ${now}`,
  `Someone rings the wrong bell in ${town}, and by evening ${from} is one country smaller, and there is ${now}`,
  `${who} of ${town} stop paying ${from}, then stop answering. They are ${now} now`,
  `A tax collector of ${from} is sent home from ${town} on foot and without his trousers. ${who} there call themselves ${now}`,
  `In ${town} the soldiers of ${from} are asked to choose, and most of them were born there. So begins ${now}`,
  `The letter that makes ${now} is read from a cart in ${town}. The reader’s voice shakes, and then ${from} is not mentioned again`,
  `${town} closes its gates to ${from}. ${who} inside call themselves ${now}`,
  `${now} begins in ${town}, where ${who.replace(/^The /, 'the ')} no longer obey ${from}`,
  `The garrison of ${from} in ${town} may leave with its boots on. It is the first day of ${now}`,
  `${who} meet in the fields outside ${town}. When they go home, ${from} is a neighbour and ${now} is a country`,
  `${from} loses ${town}. ${who} there swear an oath to ${now}`,
  `In ${town} the flag of ${from} comes down in the afternoon. ${who} had no other ready, and raise ${now} under a tablecloth`,
  `${from} sends ${town} a new governor. ${who} there have one already, and an army, and a name: ${now}`,
];
/** What sickness does to an old faith. */
export const burials = (town: string, old: string, god: string, faith: string) => [
  [
    `The sick of ${town} prayed to ${old} and died anyway. The living try ${god}`,
    `After the burials ${town} goes over to ${faith}`,
    `The followers of ${god} nurse the sick of ${town}, and stay when others leave`,
    `Half the benches before ${old} are empty in ${town} when the sickness ends, and not only from the dying. People are praying to ${god}`,
    `In ${town} those who prayed to ${god} seem to have died less. ${faith} has the town by winter`,
  ],
  [
    '',
    '. The old priests cannot say why it happened',
    '. The city does not forget who came to its doors',
    '. Nobody makes a speech about it',
    '. The old altar is kept, in case',
    '. The new hymns are sung a little too loudly',
    '. Families are divided over it, mostly at table',
  ],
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
        `${old} is lost to ${lost}. In ${town} a school is cleared, and ${p} is governed from the small desks`,
        `In ${town} the rents double. ${p} has moved in, since ${old} belongs to ${lost}`,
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
    `A prisoner explains ${way} to the officers of ${p}, for a warm coat. ${what}`,
    `The army of ${p} spends a wet summer practising ${way}. ${what}`,
    `Somebody in ${p} finally asks the survivors what happened. The answer is ${way}. ${what}`,
    `The young officers of ${p} want ${way}, and the old ones have run out of battles to point to. ${what}`,
    `${p} buries another army and copies what buried it: ${way}. ${what}`,
  ],
];
export const hungryArmy = (a: string, d: string, place: string) => [
  [
    `The army of ${a} has marched further than its bread can, and stands near ${place}`,
    `The flour that reaches the army of ${a} near ${place} is green`,
    `Near ${place} a loaf costs a sword in the camp of ${a}, and then two`,
    `The soldiers of ${a} have eaten everything near ${place}`,
    `The generals of ${a} plan the next battle near ${place}, and the cooks ask to say a word first`,
    `The road that should feed the army of ${a} near ${place} is a week too long`,
    `Near ${place} the army of ${a} has more arrows than turnips`,
  ],
  [
    '. It begins to eat its horses',
    `. More soldiers fall to hunger than to ${d}`,
    '. The people who live there have nothing left to sell or to be robbed of',
    '. The drummers boil a drum',
    '. Every night the camp is a little smaller, and nobody is asked where the others went',
    '. Officers no longer eat where the men can see them',
    '. They dig for roots in good order, by company',
    `. ${d} only has to wait`,
  ],
];
/** A raid that went well for those who came. `herds` where there are beasts worth stealing. */
export const raidWon = (p: string, q: string, place: string, n: string, herds: boolean) => [
  [
    ...(herds
      ? [
          `Men from ${p} drive off the herds of ${place} by night`,
          `In the morning the cattle of ${place} are in ${p}, and seem content there`,
        ]
      : [
          `A mill near ${place} burns. ${p} says it was lightning`,
          `Two villages near ${place} wake up without tools, doors or seed`,
        ]),
    `The boundary stones near ${place} have moved again, and this time in daylight. Riders from ${p} stand next to them`,
    `Raiders from ${p} spend a week near ${place} taking whatever has a handle`,
    `Riders from ${p} are in ${place} before the dogs are`,
    `A party from ${p} asks the way near ${place}, and comes back at night knowing it`,
  ],
  [
    `. ${n} of ${q} die trying to follow`,
    `. ${n} die`,
    `. ${n} are dead before ${q} has its boots on`,
    `. It costs ${q} ${n} lives and a winter’s sleep`,
    `. ${q} buries ${n} and begins to sharpen things`,
    `. They leave ${n} dead, and a song about it that ${q} will not like`,
  ],
];
export const RIOTS = {
  start: {
    [PHRASE.priceOfBread]: [
      'A baker in CITY puts up the price in the middle of the queue',
      'A woman in CITY holds up a loaf the size of a fist, and the whole market follows her',
    ],
    [PHRASE.whoGetsWater]: [
      'Somebody puts a lock on a well in CITY',
      'In CITY the fountain in front of the rich houses is still running',
    ],
    'the war': [
      'A list of the dead is read out in CITY, and takes an hour',
      'The recruiters come to CITY a third time, for the younger brothers',
    ],
    [PHRASE.whoseTown]: [
      'A song is sung in the wrong language in an inn in CITY',
      'Two funerals meet in one street in CITY, and neither gives way',
    ],
    'a sermon': [
      'A priest in CITY asks from the steps who has sinned most, and people begin to point',
      'Somebody in CITY laughs during a prayer',
    ],
    [PHRASE.taxes]: [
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
/** A great beast falls on an army that came too near. */
export const campFalls = (army: string, place: string, beast: string) => [
  [
    `The army of ${army} makes camp near ${place}, in country that ${beast} thinks of as its own`,
    `The road of ${army} to the war goes past ${place}, and past ${beast}`,
    `Scouts of ${army} report that ${beast} lives near ${place}. The general says that there is no time to go round`,
    `The drums of ${army} near ${place} wake ${beast}`,
    `Soldiers of ${army} light their fires near ${place}, and ${beast} sees them from a long way off`,
  ],
  [
    '. In the morning there is no camp',
    '. The next army to come this way finds the tent pegs',
    '. The war is forgotten for that night, by those who live through it',
    '. The horses knew first, and were right to leave',
    '. Those who come home do not agree on how large it was',
    '. It takes as long as it takes to say',
  ],
];
