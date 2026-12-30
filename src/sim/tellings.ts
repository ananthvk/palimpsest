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
export const raidLost = (p: string, place: string, n: string) => [
  `Raiders from ${p} find the people of ${place} awake and waiting. ${n} do not come home`,
  `A raid from ${p} gets lost near ${place}. ${n} are found in spring`,
  `Dogs bark near ${place}, and then everybody is up. ${n} of ${p} are buried outside the fence`,
  `Riders from ${p} take a bridge near ${place} that had been sawn through that morning. ${n} drown`,
  `The herds that raiders from ${p} meant to steal near ${place} run the wrong way, over them. ${n} die`,
  `The people of ${place} have moved the road signs. ${n} of ${p} end in the marsh, or the river, or the ditch`,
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
